import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import site from '../src/content/site.json' with { type: 'json' };
import { ALLOWED_THIRD_PARTY, isNetwork } from './helpers';

test('home page loads with no console errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await page.waitForLoadState('networkidle');

  await expect(page.getByRole('heading', { level: 1 })).toContainText(site.headline.lead);
  await expect(page.getByText(`${site.name}.`, { exact: true })).toBeVisible();
  await expect(page.getByRole('img', { name: /Wayfinder/ })).toBeVisible();
  for (const id of ['work', 'arcade', 'workshop', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();

  const email = page.getByRole('link', { name: site.contact.emailLabel });
  await expect(email).toHaveAttribute('href', `mailto:${site.email}`);

  expect(errors).toEqual([]);
});

test('GET /api/health returns 200 {"ok":true}', async ({ request }) => {
  const res = await request.get('/api/health');
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toContain('application/json');
  expect(await res.json()).toEqual({ ok: true });
});

test('unknown /api route returns a JSON 404', async ({ request }) => {
  const res = await request.get('/api/does-not-exist');
  expect(res.status()).toBe(404);
});

test('axe finds zero accessibility violations', async ({ page }) => {
  await page.goto('/');
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(results.violations).toEqual([]);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('needle shows its resting state with no animation', async ({ page }) => {
    await page.goto('/');
    const needle = page.locator('#top .wayfinder .needle');
    const animation = await needle.evaluate((el) => getComputedStyle(el).animationName);
    expect(animation).toBe('none');
  });
});

test('fonts are self-hosted (no third-party requests beyond analytics)', async ({ page, baseURL }) => {
  const siteHost = new URL(baseURL ?? 'http://127.0.0.1').hostname;
  const external: string[] = [];
  page.on('request', (req) => {
    if (!isNetwork(req.url())) return;
    const url = new URL(req.url());
    if (url.hostname !== siteHost && !ALLOWED_THIRD_PARTY.includes(url.hostname)) external.push(req.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  expect(external).toEqual([]);
});
