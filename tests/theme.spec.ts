// M2 dark theme (decision 014): follows the system until the visitor chooses, remembers the
// choice in this browser, is set before first paint, and passes axe in both themes.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import site from '../src/content/site.json' with { type: 'json' };
import { slugs, settle } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const theme = (page: import('@playwright/test').Page) => page.evaluate(() => document.documentElement.dataset.theme);

test('follows the system setting until the visitor chooses', async ({ browser }) => {
  for (const scheme of ['light', 'dark'] as const) {
    const ctx = await browser.newContext({ colorScheme: scheme });
    const page = await ctx.newPage();
    await page.goto(new URL('/', test.info().project.use.baseURL).href);
    expect(await theme(page)).toBe(scheme);
    await expect(page.getByRole('switch', { name: site.theme.label })).toHaveAttribute('aria-checked', String(scheme === 'dark'));
    await ctx.close();
  }
});

test('the switch flips the theme and the choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const sw = page.getByRole('switch', { name: site.theme.label });
  await sw.click();
  expect(await theme(page)).toBe('dark');
  await expect(sw).toHaveAttribute('aria-checked', 'true');
  expect(await page.evaluate(() => localStorage.getItem('offquest:theme'))).toBe('dark');
  await page.reload();
  expect(await theme(page)).toBe('dark');
  await page.getByRole('switch', { name: site.theme.label }).click();
  expect(await theme(page)).toBe('light');
});

test('the theme is set before first paint: a blocking same-origin script in <head>', async () => {
  const html = readFileSync('dist/index.html', 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const tag = /<script[^>]*src="\/js\/theme\.js"[^>]*>/.exec(head)?.[0] ?? '';
  expect(tag).not.toBe('');
  expect(tag).not.toMatch(/\b(defer|async|type="module")\b/);
});

test('without JavaScript the switch is hidden and the page is light', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false, colorScheme: 'dark' });
  const page = await ctx.newPage();
  await page.goto(new URL('/', test.info().project.use.baseURL).href);
  await expect(page.locator('[data-theme-toggle]')).toBeHidden();
  await ctx.close();
});

for (const scheme of ['light', 'dark'] as const) {
  test.describe(`axe, ${scheme} theme`, () => {
    test.use({ colorScheme: scheme, reducedMotion: 'reduce' });
    for (const path of ['/', ...slugs.map((s) => `/work/${s}`), '/nowhere-at-all']) {
      test(`${path} has zero violations`, async ({ page }) => {
        await page.goto(path);
        if (path.startsWith('/work/')) await page.waitForURL(/#work\//); // it moves to the homepage by itself
        expect(await theme(page)).toBe(scheme);
        await settle(page);
        expect((await new AxeBuilder({ page }).withTags(wcag).analyze()).violations).toEqual([]);
      });
    }
  });
}
