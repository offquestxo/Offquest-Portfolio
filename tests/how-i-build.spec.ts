// M1.5: How I build. The Verify total is computed from every project's `tests` in content.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import workshop from '../src/content/workshop.json' with { type: 'json' };
import { slugs } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

function contentTotal(): number {
  let sum = 0;
  for (const slug of slugs) {
    const md = readFileSync(`src/content/projects/${slug}/index.md`, 'utf8');
    const block = md.match(/^tests:\n((?: {2}.*\n)+)/m)?.[1] ?? '';
    for (const m of block.matchAll(/count: (\d+)/g)) sum += Number(m[1]);
  }
  return sum;
}

test('the four steps render in order, with the total summed from content', async ({ page }) => {
  await page.goto('/');
  const hib = page.locator('.hib');
  await expect(hib.getByRole('heading', { level: 3 })).toHaveText(workshop.howIBuild.title);
  await expect(hib.getByRole('heading', { level: 4 })).toHaveText(workshop.howIBuild.steps.map((s) => s.name));
  const total = contentTotal();
  expect(total).toBe(workshop.howIBuild.total.expected);
  // Screen readers get the final figure at once; the visible one counts up when scrolled into view.
  const shown = total.toLocaleString('en-US');
  await expect(hib.locator('[data-test-total] .visually-hidden')).toHaveText(shown);
  await hib.locator('[data-test-total]').scrollIntoViewIfNeeded();
  await expect(hib.locator('[data-test-total] .count-run')).toHaveText(shown);
  await expect(hib.locator('.split li')).toHaveCount(slugs.length);
});

test('works without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('[data-test-total]')).toHaveText('970');
  await ctx.close();
});

test('axe: How I build', async ({ page }) => {
  await page.goto('/');
  expect((await new AxeBuilder({ page }).include('.hib').withTags(wcag).analyze()).violations).toEqual([]);
});
