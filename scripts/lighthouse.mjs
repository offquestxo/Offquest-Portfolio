// Lighthouse budgets (SPEC 10), mobile profile, against `wrangler dev` or LIGHTHOUSE_BASE_URL.
//   npm run lighthouse
// A page that misses a budget is measured again, up to three times: shared CI machines are noisy.
// A real regression misses every time.
import { chromium } from '@playwright/test';
import lighthouse from 'lighthouse';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { request } from 'node:http';
import { createSecureServer } from 'node:http2';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * Production speaks HTTP/2; `wrangler dev` only HTTP/1.1, which Lighthouse's simulated phone network charges
 * about a second for. So measure through a small HTTP/2 front door with a throwaway certificate.
 */
async function http2Front(target) {
  const dir = mkdtempSync(join(tmpdir(), 'lighthouse-'));
  const [key, cert] = ['key.pem', 'cert.pem'].map((f) => join(dir, f));
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '1', '-subj', '/CN=127.0.0.1', '-keyout', key, '-out', cert], { stdio: 'ignore' });
  const server = createSecureServer({ key: readFileSync(key), cert: readFileSync(cert) }, (req, res) => {
    const headers = Object.fromEntries(Object.entries(req.headers).filter(([k]) => !k.startsWith(':')));
    const up = request(target + req.url, { method: req.method, headers: { ...headers, host: new URL(target).host } }, (r) => {
      const { connection, 'keep-alive': _, 'transfer-encoding': __, ...rest } = r.headers; // HTTP/1.1 only
      res.writeHead(r.statusCode, rest);
      r.pipe(res);
    });
    up.on('error', () => res.stream.destroyed || res.stream.close());
    req.pipe(up);
  });
  rmSync(dir, { recursive: true });
  await new Promise((ready) => server.listen(0, '127.0.0.1', ready));
  return { server, url: `https://127.0.0.1:${server.address().port}` };
}

const remote = process.env.LIGHTHOUSE_BASE_URL;
const front = remote ? null : await http2Front('http://127.0.0.1:8787');
const base = remote ?? front.url;
const port = 9333;
const slugs = readdirSync('src/content/projects');
const pages = ['/', '/#hurry', '/#xray-site', ...slugs.map((s) => `/work/${s}/`)];

const atLeast = { performance: 95, accessibility: 100, 'best-practices': 95, seo: 95 };
const atMost = { lcpMs: 2000, cls: 0.05, jsKB: 60 };
// Links to projects with a clip: the picture is the biggest thing on screen, and against a local server Lighthouse's
// model puts it about 0.45 s later than on Cloudflare (2.4 s here, 1.9-2.05 s there; decision 019). The 2.0 s budget
// holds with LIGHTHOUSE_BASE_URL; here this looser limit still catches a real slowdown.
const LOCAL_CLIP_LCP = 2600;
const withClip = new Set(slugs.filter((s) => /^clip:/m.test(readFileSync(`src/content/projects/${s}/index.md`, 'utf8'))).map((s) => `/work/${s}/`));

const browser = await chromium.launch({ args: [`--remote-debugging-port=${port}`, ...(front ? ['--ignore-certificate-errors'] : [])] });
let failed = false;
for (const path of pages) {
  const most = front && withClip.has(path) ? { ...atMost, lcpMs: LOCAL_CLIP_LCP } : atMost;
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
      ...Object.keys(most).filter((k) => got[k] > most[k]),
    ];
    if (!misses.length) break;
    const why = Object.values(lhr.audits).filter((a) => a.score !== null && a.score < 0.9).map((a) => a.id);
    console.log(`  ${path} attempt ${attempt} missed ${misses.join(', ')} (${why.join(', ')})`);
  }
  if (misses.length) failed = true;
  console.log(`${misses.length ? 'FAIL' : 'ok  '} ${path} ${JSON.stringify(got)}`);
}
await browser.close();
front?.server.close();
process.exit(failed ? 1 : 0);
