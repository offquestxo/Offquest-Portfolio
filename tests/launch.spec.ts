// M6 (decision 019): project links that don't jump, no unfinished text, and the small launch pieces.
import { test, expect } from '@playwright/test';
import site from '../src/content/site.json' with { type: 'json' };
import { slugs } from './helpers';

test('no page or X-Ray shows a [TODO] to visitors', async ({ request }) => {
  for (const path of ['/', '/no-such-page', ...slugs.flatMap((s) => [`/work/${s}/`, `/xray/${s}/`])]) {
    expect(await (await request.get(path)).text(), path).not.toContain('[TODO');
  }
});

test('project addresses in the sitemap answer directly and name themselves as canonical', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
  expect(listed).toHaveLength(slugs.length + 1);
  for (const url of listed) {
    const res = await request.get(new URL(url).pathname, { maxRedirects: 0 });
    expect(res.status(), url).toBe(200);
    expect(await res.text()).toContain(`<link rel="canonical" href="${url}"`);
  }
});

test('the homepage keeps its height when its fonts arrive', async ({ page }) => {
  // Without the web fonts the greeting must take the same number of lines as with them.
  const heroIntro = () => page.locator('[data-hero] .intro').evaluate((el) => el.getBoundingClientRect().height);
  await page.route('**/fonts/**', (r) => r.abort());
  await page.goto('/');
  const before = await heroIntro();
  await page.unroute('**/fonts/**');
  await page.goto('/?fonts');
  await page.evaluate(() => document.fonts.ready);
  expect(Math.abs((await heroIntro()) - before)).toBeLessThanOrEqual(4);
});

test('following a project link moves nothing on screen (CLS 0.05 or less)', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports layout shifts');
  await page.addInitScript(() => {
    const w = window as unknown as { cls: number };
    w.cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) w.cls += (e as unknown as { value: number }).value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  // Scripts arrive late, as on a slow phone, so the page paints before they run.
  await page.route('**/js/work-dial.js', async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.continue();
  });
  for (const slug of slugs) {
    await page.goto(`/work/${slug}/`);
    await page.waitForURL(`**/#work/${slug}`);
    await expect(page.locator('[data-work-dial]')).toHaveClass(/is-(tabs|deck)/);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls), slug).toBeLessThanOrEqual(0.05);
  }
});

test('engineers get one note in the console', async ({ page }) => {
  const notes: string[] = [];
  page.on('console', (m) => { if (m.type() === 'log') notes.push(m.text()); });
  await page.goto('/');
  await expect.poll(() => notes).toEqual([site.console.join('\n')]);
});

test('the iPhone home-screen icon is a 180 px picture', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href');
  const png = await (await request.get(href!)).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([180, 180]);
});

test('the longer greetings never cover the name', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const greet = page.locator('[data-greet]');
  for (const k of ['0', '1', '2']) {
    await expect(greet).toHaveAttribute('data-greet', k);
    await page.clock.runFor(500); // the slide beside it ends
    await expect.poll(() => greet.evaluate((el) => {
      const shown = [...el.querySelectorAll('.g')].find((g) => getComputedStyle(g).visibility === 'visible')!;
      return el.nextElementSibling!.getBoundingClientRect().left - shown.getBoundingClientRect().right;
    }), k).toBeGreaterThanOrEqual(4);
    await page.clock.runFor(1200);
  }
});
