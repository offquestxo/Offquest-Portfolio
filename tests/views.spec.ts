// M5: "In a hurry?", "X-Ray this site" and the Wayfinder's way into them and the demos (decision 018).
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import hurry from '../src/content/hurry.json' with { type: 'json' };
import siteXray from '../src/content/site-xray.json' with { type: 'json' };
import { settle } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const quiet = (page: Page) => page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
const link = (page: Page, name: string) => page.locator('.site-header').getByRole('link', { name });
async function ask(page: Page, q: string): Promise<void> {
  await page.locator('[data-wf-open]').click();
  await page.locator('#wf-ask').fill(q);
  await page.locator('#wf-ask').press('Enter');
}

test('In a hurry?: swaps the page, moves focus to its heading, and Back returns to the same place', async ({ page, isMobile }) => {
  await quiet(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  if (!isMobile) await page.evaluate(() => scrollTo({ top: 1400, behavior: 'instant' })); // the header is sticky only on wide screens
  const was = await page.evaluate(() => scrollY);
  await link(page, hurry.open).evaluate((a) => (a as HTMLElement).click()); // Playwright's own click may scroll first
  await expect(page).toHaveURL(/#hurry$/);
  await expect(page.locator('#hurry-title')).toBeFocused();
  await expect(page.locator('#hurry-title')).toBeInViewport();
  for (const id of ['top', 'work', 'arcade', 'workshop', 'contact']) await expect(page.locator(`#${id}`)).toBeHidden();
  for (const line of Object.values(hurry.lines)) await expect(page.locator('#hurry')).toContainText(line);
  await page.goBack();
  await expect(page.locator('#hurry')).toBeHidden();
  await expect(page.locator('#work')).toBeVisible();
  await expect(link(page, hurry.open)).toBeFocused();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(was - 5);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(was + 5);
});

test('In a hurry?: a direct link shows it from the first paint; its links lead back into the page', async ({ page }) => {
  await quiet(page);
  await page.goto('/#hurry', { waitUntil: 'networkidle' });
  await expect(page.locator('#hurry')).toBeVisible();
  await expect(page.locator('#top')).toBeHidden();
  await page.locator('#hurry').getByRole('link', { name: 'Wyrd Engine' }).click();
  await expect(page.locator('[id="work/wyrd"]')).toBeInViewport();
  await page.goto('/?again#hurry', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: hurry.all }).click();
  await expect(page.locator('#hero-title')).toBeInViewport();
  await expect(page.locator('#hurry')).toBeHidden();
});

test('X-Ray this site: measured values, cached files counted as cached, and it closes again', async ({ page }) => {
  await quiet(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  const opener = link(page, siteXray.open);
  await opener.click();
  const box = page.locator('#xray-site');
  await expect(page.locator('#xray-site-title')).toBeFocused();
  const real = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const all = [nav, ...(performance.getEntriesByType('resource') as PerformanceResourceTiming[])];
    return { requests: all.length, interactive: Math.round(nav.domInteractive), kb: Math.round(all.reduce((n, f) => n + f.transferSize, 0) / 1024) };
  });
  const shown = async (id: string) => Number(((await box.locator(`[data-measure="${id}"]`).textContent()) ?? '').replaceAll(',', ''));
  expect(await shown('requests')).toBe(real.requests);
  expect(await shown('interactive')).toBe(real.interactive);
  expect(await shown('kb')).toBe(real.kb);
  expect(real.kb).toBeGreaterThan(50);
  expect(await shown('elements')).toBeGreaterThan(500);
  await expect(box).toContainText(siteXray.cost.value);
  await expect(page.locator('#governed')).toBeVisible();
  await expect(page.locator('#work')).toBeVisible(); // a panel, not a page swap
  await box.getByRole('button', { name: siteXray.close }).click();
  await expect(box).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await opener.click(); // the link is also the way out
  await expect(box).toBeHidden();
  await page.reload({ waitUntil: 'networkidle' });
  await opener.click();
  await expect(box.locator('[data-note="cached"]')).toContainText('cache');
});

test('X-Ray this site: a value the browser won’t give shows a dash, never a zero', async ({ page }) => {
  await quiet(page);
  await page.addInitScript(() => { performance.getEntriesByType = () => []; });
  await page.goto('/#xray-site', { waitUntil: 'networkidle' });
  for (const id of ['kb', 'requests', 'interactive']) await expect(page.locator(`[data-measure="${id}"]`)).toHaveText(siteXray.noValue);
  await expect(page.locator('[data-note-blocked]')).toBeVisible();
});

test('without JavaScript both still open from their links', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
  await page.goto('/');
  await expect(page.locator('#hurry')).toBeHidden();
  await link(page, hurry.open).click();
  await expect(page.locator('#hurry')).toBeVisible();
  await expect(page.locator('#work')).toBeHidden();
  await page.getByRole('link', { name: hurry.all }).click();
  await expect(page.locator('#work')).toBeVisible();
  await link(page, siteXray.open).click();
  await expect(page.locator('#xray-site noscript p')).toBeVisible();
  expect(await page.locator('#xray-site noscript').innerHTML()).toContain(siteXray.noJs);
  await expect(page.locator('[data-demo-open]').first()).toBeHidden();
  await page.close();
});

test('the Wayfinder opens the real thing', async ({ page }) => {
  await quiet(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await ask(page, 'Give me the short version.');
  await expect(page.locator('#hurry')).toBeVisible();
  await page.goto('/?2', { waitUntil: 'networkidle' });
  await ask(page, 'What won’t you talk about?');
  await expect(page.locator('#governed')).toBeVisible();
  for (const [q, slug] of [['What is Thanh Việt?', 'thanh-viet'], ['What is Wyrd Engine?', 'wyrd'], ['What is GoodCompany&Ette?', 'goodcompany']] as const) {
    await page.goto(`/?${slug}`, { waitUntil: 'networkidle' });
    await ask(page, q);
    await expect(page.locator(`#demo-${slug} [data-demo-body] button`).first()).toBeVisible();
    await expect(page.locator(`#demo-${slug}`)).toBeInViewport();
  }
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: both views (${scheme})`, async ({ page }) => {
    await quiet(page);
    await page.emulateMedia({ colorScheme: scheme });
    for (const v of ['hurry', 'xray-site']) {
      await page.goto(`/?${v}#${v}`, { waitUntil: 'networkidle' });
      await settle(page);
      expect((await new AxeBuilder({ page }).withTags(wcag).include(`#${v}`).include('.site-header').analyze()).violations, v).toEqual([]);
    }
  });
}

test('360 px and the header from 760 px up: nothing overflows, one row', async ({ page }) => {
  await quiet(page);
  for (const v of ['hurry', 'xray-site']) {
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto(`/?${v}#${v}`, { waitUntil: 'networkidle' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), v).toBeLessThanOrEqual(360);
  }
  for (const width of [760, 860, 1100, 1240]) {
    await page.setViewportSize({ width, height: 740 });
    expect(await page.locator('.site-header').evaluate((e) => (e as HTMLElement).offsetHeight), `${width}`).toBeLessThanOrEqual(64);
  }
});
