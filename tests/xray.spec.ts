// M3 X-Ray (decision 015): deep links to every part, one open at a time, focus in and out,
// Back/Forward, lazy loading, no-JS link, reduced motion, axe in both themes.
import { test, expect, type Page, type BrowserContextOptions } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { slugs, settle, tabKey } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
type XRay = { heading: string; defaultPart: string; parts: { id: string; title: string; desc: string }[] };
const xrays = Object.fromEntries(
  slugs.map((s) => [s, JSON.parse(readFileSync(`src/content/projects/${s}/xray.json`, 'utf8')) as XRay]),
);

const sw = (page: Page, slug: string) => page.locator(`[data-xray-switch="${slug}"]`);
const slot = (page: Page, slug: string) => page.locator(`[data-xray-slot="${slug}"]`);
const hash = (page: Page) => page.evaluate(() => decodeURIComponent(location.hash));

/** The dial shows this project: the selected tab on wide screens, the counter on phones. */
async function expectSelected(page: Page, slug: string, isMobile: boolean) {
  if (isMobile) {
    const n = await page.locator('[data-dial-tab]').evaluateAll((els, s) => els.findIndex((e) => (e as HTMLElement).dataset.dialTab === s) + 1, slug);
    await expect(page.locator('[data-deck-count]')).toHaveText(new RegExp(`^${n} / `));
  } else {
    await expect(page.locator(`[data-dial-tab="${slug}"]`)).toHaveAttribute('aria-selected', 'true');
  }
}

test('every project has an X-Ray with its default part among its parts', () => {
  expect(slugs.length).toBe(6);
  for (const s of slugs) expect(xrays[s]!.parts.map((p) => p.id), s).toContain(xrays[s]!.defaultPart);
});

test('deep links open the right project, the X-Ray and the right part (every part)', async ({ page, isMobile }) => {
  test.slow(); // one load per part, 22 in all
  for (const s of slugs) {
    for (const part of xrays[s]!.parts) {
      await page.goto(`/?p=${s}-${part.id}#work/${s}/xray/${part.id}`); // a query forces a real load
      await expectSelected(page, s, isMobile);
      await expect(sw(page, s)).toHaveAttribute('aria-checked', 'true');
      const btn = slot(page, s).locator(`[data-part="${part.id}"]`);
      await expect(btn).toHaveAttribute('aria-pressed', 'true');
      await expect(slot(page, s).locator(`[data-part-detail="${part.id}"]`)).toBeVisible();
      await expect(slot(page, s).locator('[data-part-detail]:visible')).toHaveCount(1);
      expect(await hash(page)).toBe(`#work/${s}/xray/${part.id}`);
    }
  }
});

test('#work/<slug>/xray opens the default part; an unknown part falls back to it', async ({ page }) => {
  for (const [path, s] of [['/#work/interphq/xray', 'interphq'], ['/?u=1#work/wyrd/xray/nope', 'wyrd']] as const) {
    await page.goto(path);
    const def = xrays[s]!.defaultPart;
    await expect(slot(page, s).locator(`[data-part="${def}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => hash(page)).toBe(`#work/${s}/xray/${def}`);
  }
});

test('lazy: no blueprint in the page; fetched once, on first open', async ({ page, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).not.toContain('xr-blueprint');
  const fetched: string[] = [];
  page.on('request', (r) => { if (new URL(r.url()).pathname.startsWith('/xray/')) fetched.push(new URL(r.url()).pathname); });
  await page.goto('/#work/touch-grass');
  await settle(page);
  expect(fetched).toEqual([]);
  await sw(page, 'touch-grass').click();
  await expect(slot(page, 'touch-grass').locator('.xr-blueprint')).toBeVisible();
  await sw(page, 'touch-grass').click(); // close
  await expect(slot(page, 'touch-grass')).toBeHidden();
  await sw(page, 'touch-grass').click(); // reopen from the cache
  await expect(slot(page, 'touch-grass').locator('.xr-blueprint')).toBeVisible();
  expect(fetched).toEqual(['/xray/touch-grass/']);
});

test('picking a part shows its detail and updates the address without adding history', async ({ page }) => {
  await page.goto('/#work/thanh-viet');
  await sw(page, 'thanh-viet').click();
  const len = await page.evaluate(() => history.length);
  const tracker = slot(page, 'thanh-viet').locator('[data-part="tracker"]');
  await tracker.click();
  await expect(tracker).toHaveAttribute('aria-pressed', 'true');
  await expect(slot(page, 'thanh-viet').locator('[data-part-detail="tracker"]')).toContainText('Reads the microphone about 40 times');
  expect(await hash(page)).toBe('#work/thanh-viet/xray/tracker');
  expect(await page.evaluate(() => history.length)).toBe(len);
});

test.describe('wide screens', () => {
  test.skip(({ isMobile }) => isMobile, 'tabs mode');

  test('one X-Ray open at a time; switching projects closes it', async ({ page }) => {
    await page.goto('/#work/gis/xray');
    await expect(slot(page, 'gis')).toBeVisible();
    await page.locator('[data-dial-tab="wyrd"]').click();
    await expect(slot(page, 'gis')).toBeHidden();
    await expect(sw(page, 'gis')).toHaveAttribute('aria-checked', 'false');
    expect(await hash(page)).toBe('#work/wyrd');
    await sw(page, 'wyrd').click();
    await expect(slot(page, 'wyrd')).toBeVisible();
    // Another X-Ray by address: still only one.
    await page.evaluate(() => { location.hash = '#work/interphq/xray/sync'; });
    await expect(slot(page, 'interphq')).toBeVisible();
    await expect(page.locator('[data-xray-slot]:visible')).toHaveCount(1);
    await expect(page.locator('[data-xray-switch][aria-checked="true"]')).toHaveCount(1);
  });

  test('keyboard: focus moves into the X-Ray and back to the switch (Escape, the switch)', async ({ page, browserName }) => {
    await page.goto('/#work/goodcompany');
    await sw(page, 'goodcompany').focus();
    await page.keyboard.press('Space');
    const heading = slot(page, 'goodcompany').locator('[data-xray-heading]');
    await expect(heading).toBeFocused();
    await page.keyboard.press(tabKey(browserName));
    await expect(slot(page, 'goodcompany').locator('[data-part]').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(slot(page, 'goodcompany')).toBeHidden();
    await expect(sw(page, 'goodcompany')).toBeFocused();
    await expect.poll(() => hash(page)).toBe('#work/goodcompany');
    await page.keyboard.press('Enter');
    await expect(heading).toBeFocused();
    await sw(page, 'goodcompany').focus();
    await page.keyboard.press('Space');
    await expect(slot(page, 'goodcompany')).toBeHidden();
    await expect(sw(page, 'goodcompany')).toBeFocused();
  });
});

test('Back closes the X-Ray (focus returns to the switch); Forward reopens it', async ({ page }) => {
  await page.goto('/#work/interphq');
  await sw(page, 'interphq').click();
  await slot(page, 'interphq').locator('[data-part="offline"]').click();
  await page.goBack();
  await expect(slot(page, 'interphq')).toBeHidden();
  await expect(sw(page, 'interphq')).toHaveAttribute('aria-checked', 'false');
  await expect(sw(page, 'interphq')).toBeFocused();
  expect(await hash(page)).toBe('#work/interphq');
  await page.goForward();
  await expect(slot(page, 'interphq')).toBeVisible();
  await expect(slot(page, 'interphq').locator('[data-part="offline"]')).toHaveAttribute('aria-pressed', 'true');
});

test('every X-Ray shows its hard part, and a "why" for each part', async ({ request }) => {
  const count = (html: string, cls: string) => html.split(`class="${cls}"`).length - 1;
  for (const slug of slugs) {
    const html = await (await request.get(`/xray/${slug}/`)).text();
    expect(count(html, 'xr-hard'), slug).toBe(1);
    expect(count(html, 'xr-why'), slug).toBe(xrays[slug]!.parts.length);
  }
  expect(await (await request.get('/xray/thanh-viet/')).text()).toContain('33% → 94%');
});

test('reduced motion: no scan line and no packet; the blueprint in its end state', async ({ browser }, info) => {
  const ctx = await browser.newContext({ ...(info.project.use as BrowserContextOptions), reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto('/#work/wyrd');
  await sw(page, 'wyrd').click();
  const x = slot(page, 'wyrd').locator('[data-xray]');
  await expect(x).toBeVisible();
  await expect(x).not.toHaveClass(/is-scanning/);
  const anims = await x.evaluate((el) =>
    ['.xr-scan', '.xr-packet'].map((q) => getComputedStyle(el.querySelector(q)!).animationName),
  );
  expect(anims).toEqual(['none', 'none']);
  await ctx.close();
});

test('the packet stops by itself within 5 s (WCAG 2.2.2)', async ({ page }) => {
  await page.goto('/#work/gis/xray');
  const it = await slot(page, 'gis').locator('.xr-packet').evaluate((el) => {
    const s = getComputedStyle(el);
    return parseFloat(s.animationDuration) * Number(s.animationIterationCount);
  });
  expect(it).toBeLessThanOrEqual(5);
});

test('opening an X-Ray earns the Arcade coin', async ({ page }) => {
  await page.goto('/#work/gis');
  await sw(page, 'gis').click();
  await expect(page.locator('[data-coin-status]')).toContainText('+1 coin: an X-Ray.');
});

test.describe('no JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('a link to the static X-Ray instead of the switch; every part listed there', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-xray-switch]').first()).toBeHidden();
    const link = page.locator('[id="work/gis"] .xray-link');
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', '/work/gis/#xray');
    await link.click();
    const section = page.locator('#xray');
    await expect(section).toBeVisible();
    for (const p of xrays['gis']!.parts) await expect(section.getByText(p.desc)).toBeVisible();
    await expect(section).not.toContainText('CLICK A PART');
  });
});

test('/work/<slug>#xray with JS lands on the open X-Ray', async ({ page }) => {
  await page.goto('/work/touch-grass#xray');
  await expect.poll(() => hash(page)).toMatch(/^#work\/touch-grass\/xray/);
  await expect(slot(page, 'touch-grass')).toBeVisible();
});

test('/xray/<slug>/ fragments are noindex', async ({ request }) => {
  const r = await request.get('/xray/gis/');
  expect(r.ok()).toBe(true);
  expect(r.headers()['x-robots-tag']).toBe('noindex');
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: every X-Ray open (${scheme})`, async ({ browser }, info) => {
    test.slow();
    const ctx = await browser.newContext({ ...(info.project.use as BrowserContextOptions), colorScheme: scheme });
    const page = await ctx.newPage();
    for (const s of slugs) {
      await page.goto(`/?a=${s}#work/${s}/xray`);
      await expect(slot(page, s).locator('.xr-blueprint')).toBeVisible();
      await settle(page);
      expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations, `${s} ${scheme}`).toEqual([]);
    }
    await ctx.close();
  });
}

test('no layout shift when the blueprint arrives late after a click (900 ms fetch)', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });
  await page.route('**/xray/**', async (r) => { await new Promise((x) => setTimeout(x, 900)); await r.continue(); });
  await page.goto('/#work/wyrd');
  await settle(page);
  await page.evaluate(() => { (window as unknown as { __cls: number }).__cls = 0; });
  await sw(page, 'wyrd').click();
  await expect(slot(page, 'wyrd').locator('.xr-blueprint')).toBeVisible();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.001);
});

test('360 px: nothing overflows with an X-Ray open', async ({ browser }, info) => {
  const ctx = await browser.newContext({ ...(info.project.use as BrowserContextOptions), viewport: { width: 360, height: 760 } });
  const page = await ctx.newPage();
  for (const s of slugs) {
    await page.goto(`/?w=${s}#work/${s}/xray`);
    await expect(slot(page, s).locator('.xr-blueprint')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth), s).toBeLessThanOrEqual(360);
  }
  await ctx.close();
});
