// Content round 2: CSP headers (decision 010) and the click-to-play YouTube facade (decision 009).
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import workshop from '../src/content/workshop.json' with { type: 'json' };
import { isNetwork } from './helpers';

const YT = 'www.youtube-nocookie.com';
const ANALYTICS_HOSTS = ['static.cloudflareinsights.com', 'cloudflareinsights.com'];

function htmlFiles(dir = 'dist'): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? htmlFiles(p) : p.endsWith('.html') ? [p] : [];
  });
}

test('every page is served with the CSP and security headers', async ({ request }) => {
  for (const path of ['/', '/work/wyrd', '/no-such-page']) {
    const res = await request.get(path);
    const csp = res.headers()['content-security-policy'] ?? '';
    expect(csp, path).toContain("default-src 'self'");
    expect(csp, path).toContain("script-src 'self' https://static.cloudflareinsights.com");
    expect(csp, path).toContain(`frame-src https://${YT}`);
    expect(csp, path).toContain("object-src 'none'");
    expect(csp, path).toContain("frame-ancestors 'none'");
    expect(res.headers()['x-content-type-options'], path).toBe('nosniff');
  }
});

test('built HTML has no inline scripts (so the CSP needs no unsafe-inline for scripts)', () => {
  const files = htmlFiles();
  expect(files.length).toBeGreaterThan(0);
  for (const f of files) {
    const inline = readFileSync(f, 'utf8').match(/<script(?![^>]*\ssrc=)[^>]*>/g);
    expect(inline, f).toBeNull();
  }
});

test('no CSP violations on the homepage', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (m) => {
    if (/Content Security Policy/i.test(m.text())) violations.push(m.text());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(violations).toEqual([]);
});

test('analytics beacon does not load off the production host', async ({ page, baseURL }) => {
  test.skip(new URL(baseURL ?? 'http://x').hostname === 'offquest-dev.app', 'production loads it by design');
  const beacons: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('cloudflareinsights.com')) beacons.push(r.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(beacons).toEqual([]);
  await expect(page.locator('script[src*="cloudflareinsights"]')).toHaveCount(0);
});

test('YouTube facade: nothing from YouTube before the click, only youtube-nocookie.com after', async ({
  page,
  baseURL,
}) => {
  const siteHost = new URL(baseURL ?? 'http://127.0.0.1').hostname;
  // Serve a stub for the embed so the test is deterministic and offline-safe.
  await page.route(`https://${YT}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>stub</title>' }),
  );
  const hosts: string[] = [];
  page.on('request', (r) => { if (isNetwork(r.url())) hosts.push(new URL(r.url()).hostname); });

  await page.goto('/');
  await page.waitForLoadState('networkidle');
  // On production the approved analytics beacon (decision 008) may load; nothing else may.
  const allowed = (h: string) => h === siteHost || ANALYTICS_HOSTS.includes(h);
  expect(hosts.filter((h) => !allowed(h))).toEqual([]);
  await expect(page.locator('iframe')).toHaveCount(0);

  const play = page.getByRole('button', { name: workshop.video.short.playLabel });
  await play.scrollIntoViewIfNeeded();
  await expect(play).toBeVisible();
  hosts.length = 0;
  await play.click();

  const frame = page.locator(`iframe[src^="https://${YT}/embed/${workshop.video.short.id}"]`);
  await expect(frame).toHaveCount(1);
  await expect(frame).toHaveAttribute('title', /YouTube Short/);
  await expect(frame).toBeFocused();
  // Wait for the embed itself to load (the stub has no subresources). Page-level networkidle can
  // stall here once the lazy poster has been swapped out, though nothing is in flight.
  await (await frame.elementHandle())!.contentFrame().then((f) => f!.waitForLoadState('load'));
  expect([...new Set(hosts.filter((h) => !allowed(h)))]).toEqual([YT]);
});

test('YouTube facade is keyboard and screen-reader friendly', async ({ page }, info) => {
  test.skip(!!info.project.use.isMobile, 'keyboard test runs on desktop');
  await page.route(`https://${YT}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>stub</title>' }),
  );
  await page.goto('/');
  const play = page.getByRole('button', { name: workshop.video.short.playLabel });
  await expect(play).toHaveAttribute('aria-describedby', 'yt-note');
  const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
  expect((await new AxeBuilder({ page }).include('#video').withTags(wcag).analyze()).violations).toEqual([]);
  await play.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator(`iframe[src*="${YT}"]`)).toBeFocused();
});

test('without JavaScript the play button stays hidden and the YouTube link works', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.getByRole('button', { name: workshop.video.short.playLabel })).toHaveCount(0);
  await expect(page.getByRole('link', { name: workshop.video.short.watchLabel })).toHaveAttribute(
    'href',
    workshop.video.short.url,
  );
  await ctx.close();
});

test('the Short shows its self-hosted poster with alt text, not the placeholder', async ({ page }) => {
  await page.goto('/#video');
  const frame = page.locator('[data-yt-frame]');
  const img = frame.locator('img');
  await expect(img).toHaveAttribute('alt', workshop.video.posterAlt);
  expect(await img.getAttribute('src')).toMatch(/^\/_astro\//); // self-hosted, through astro:assets
  await img.scrollIntoViewIfNeeded();
  expect(await img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(frame.getByText('[TODO: poster image]')).toHaveCount(0);
});

test('Video & animation sits between Work and Arcade, as its own section', async ({ page }) => {
  await page.goto('/');
  const order = await page.evaluate(() => [...document.querySelectorAll('main > section[id], body section[id]')].filter((s) => !s.matches('.view, [data-demo-slot]')).map((s) => s.id));
  const at = (id: string) => order.indexOf(id);
  expect(at('video')).toBe(at('work') + 1);
  expect(at('arcade')).toBe(at('video') + 1);
  await expect(page.getByRole('heading', { level: 2, name: workshop.video.title })).toBeVisible();
  await expect(page.locator('#workshop [data-yt-frame]')).toHaveCount(0);
});
