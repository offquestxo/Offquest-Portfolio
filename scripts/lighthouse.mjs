// Lighthouse budgets (SPEC 10), mobile profile, against `wrangler dev` or LIGHTHOUSE_BASE_URL.
//   npm run lighthouse
// A page that misses a budget is measured again, up to three times: shared CI machines are noisy.
// A real regression misses every time.
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { readdirSync } from 'node:fs';

const base = process.env.LIGHTHOUSE_BASE_URL ?? 'http://127.0.0.1:8787';
const port = 9333;
const slugs = readdirSync('src/content/projects');
const pages = ['/', '/#hurry', '/#xray-site', ...slugs.map((s) => `/work/${s}/`)];

const atLeast = { performance: 95, accessibility: 100, 'best-practices': 95, seo: 95 };
const atMost = { lcpMs: 2000, cls: 0.05, jsKB: 60 };

const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`] });
let failed = false;
for (const path of pages) {
  let got, misses;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const { lhr } = await lighthouse(base + path, {
      port, logLevel: 'error', onlyCategories: Object.keys(atLeast), blockedUrlPatterns: ['*cloudflareinsights.com*'],
    });
    const scripts = lhr.audits['network-requests'].details.items.filter((r) => r.resourceType === 'Script');
    got = {
      ...Object.fromEntries(Object.keys(atLeast).map((k) => [k, Math.round((lhr.categories[k].score ?? 0) * 100)])),
      lcpMs: Math.round(lhr.audits['largest-contentful-paint'].numericValue),
      cls: Number(lhr.audits['cumulative-layout-shift'].numericValue.toFixed(3)),
      jsKB: Math.round(scripts.reduce((sum, r) => sum + r.transferSize, 0) / 1024),
    };
    misses = [
      ...Object.keys(atLeast).filter((k) => got[k] < atLeast[k]),
      ...Object.keys(atMost).filter((k) => got[k] > atMost[k]),
    ];
    if (!misses.length) break;
    const why = Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 0.9).map((a) => a.id);
    console.log(`  ${path} attempt ${attempt} missed ${misses.join(', ')} (${why.join(', ')})`);
  }
  if (misses.length) failed = true;
  console.log(`${misses.length ? 'FAIL' : 'ok  '} ${path} ${JSON.stringify(got)}`);
}
await browser.close();
process.exit(failed ? 1 : 0);
