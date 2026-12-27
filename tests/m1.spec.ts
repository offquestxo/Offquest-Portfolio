// M1 acceptance checks (SPEC 11): facts trace to content, axe on every route,
// works without JavaScript, keyboard walkthrough, 360 px, link previews, 404.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import site from '../src/content/site.json' with { type: 'json' };
import { contentCorpus, slugs, tabKey } from './helpers';

const axe = (page: import('@playwright/test').Page) =>
  new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

test('every project has exactly one panel on the homepage', async ({ page }) => {
  await page.goto('/');
  for (const slug of slugs) await expect(page.locator(`[id="work/${slug}"]`)).toHaveCount(1);
});

test('every number on every page appears in src/content', async ({ browser }) => {
  const corpus = contentCorpus();
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  const missing: string[] = [];
  for (const path of ['/', ...slugs.map((s) => `/work/${s}`), '/no-such-page']) {
    await page.goto(path);
    const text = await page.locator('body').innerText();
    for (const n of text.match(/\d+(?:[.,]\d+)*/g) ?? []) {
      if (!corpus.includes(n)) missing.push(`${path}: ${n}`);
    }
  }
  await ctx.close();
  expect(missing).toEqual([]);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('homepage shows every section and hides the copy button', async ({ page }) => {
    await page.goto('/');
    for (const id of ['top', 'work', 'arcade', 'workshop', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();
    await expect(page.getByRole('button', { name: site.contact.copyLabel })).toBeHidden();
    await expect(page.getByRole('link', { name: site.email })).toBeVisible();
  });

  for (const slug of slugs) {
    test(`/work/${slug} shows the project with link preview tags`, async ({ page, request }) => {
      const res = await page.goto(`/work/${slug}`);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(page.getByRole('link', { name: 'See it on the homepage' })).toHaveAttribute('href', `/#work/${slug}`);
      const og = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect(og).toBe(`${site.url}/og/${slug}.png`);
      const img = await request.get(`/og/${slug}.png`);
      expect(img.status()).toBe(200);
      const png = await img.body();
      expect(png.readUInt32BE(16)).toBe(1200); // IHDR width
      expect(png.readUInt32BE(20)).toBe(630); // IHDR height
    });
  }
});

// axe needs JavaScript, and with JavaScript the page moves to the homepage. So stub out
// the redirect script (test only) and audit what no-JS visitors see.
for (const slug of slugs) {
  test(`/work/${slug} passes axe`, async ({ page }) => {
    await page.route('**/js/to-home.js', (route) =>
      route.fulfill({ contentType: 'text/javascript', body: '' }),
    );
    await page.goto(`/work/${slug}`);
    await expect(page).toHaveURL(new RegExp(`/work/${slug}/?$`));
    expect((await axe(page)).violations).toEqual([]);
  });
}

test('/work/<slug> moves to the card on the homepage when JavaScript runs', async ({ page }) => {
  await page.goto('/work/wyrd');
  await page.waitForURL('**/#work/wyrd');
  await expect(page.locator('[id="work/wyrd"]')).toBeInViewport();
});

test('unknown pages get the 404 page', async ({ page }) => {
  const res = await page.goto('/no-such-page');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(site.notFound.title);
  expect((await axe(page)).violations).toEqual([]);
});

test('sitemap and robots.txt list the site', async ({ request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  for (const slug of slugs) expect(sitemap).toContain(`<loc>${site.url}/work/${slug}/</loc>`);
  expect(await (await request.get('/robots.txt')).text()).toContain(`${site.url}/sitemap.xml`);
});

test('no horizontal scrolling at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ['/', '/work/thanh-viet', '/no-such-page']) {
    await page.goto(path.startsWith('/work') ? `${path}?` : path, { waitUntil: 'networkidle' });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const wide = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5 && !e.closest('.panels'))
      .map((e) => `${e.tagName}.${e.getAttribute('class')} ${e.getBoundingClientRect().right.toFixed(1)}`).slice(0, 12).join('\n'));
    expect(overflow, `${path} ${wide}`).toBeLessThanOrEqual(0);
  }
});

test('"Thanh Việt" renders in the Vietnamese subset of Space Grotesk', async ({ page }) => {
  const fonts: string[] = [];
  page.on('request', (r) => { if (r.url().includes('/fonts/')) fonts.push(r.url()); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  expect(fonts.some((f) => f.includes('space-grotesk-vietnamese-600'))).toBe(true);
  expect(await page.evaluate(() => document.fonts.check('600 30px "Space Grotesk"', 'ệ'))).toBe(true);
});

test('keyboard walkthrough reaches every control with a visible focus ring', async ({ page, browserName }, info) => {
  test.skip(!!info.project.use.isMobile, 'keyboard walkthrough runs on desktop');
  // Quiet mode: a companion bubble arriving mid-walk would change the count.
  await page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
  await page.goto('/', { waitUntil: 'networkidle' });
  const expected = await page.evaluate(() =>
    // Roving tabindex (the Work dial) leaves only the selected tab in the Tab order.
    [...document.querySelectorAll<HTMLElement>('a[href]:not([tabindex="-1"]), button:not([tabindex="-1"]), summary, input, [tabindex="0"], video[controls]')]
      .filter((el) => !el.closest('[hidden], [inert]') && !el.closest('details:not([open]) > :not(summary)') && !el.hidden && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden').length,
  );
  const seen: string[] = [];
  // A video's native controls take several Tab presses while the video stays the active element.
  for (let i = 0; i < expected + 2 + 8 * (await page.locator('video[controls]').count()); i++) {
    await page.keyboard.press(tabKey(browserName));
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return { key: `${el.tagName}:${el.textContent?.trim()}:${el.getAttribute('href') ?? ''}:${Math.round(r.top + scrollY)}:${Math.round(r.left)}`, outline: cs.outlineStyle, w: r.width, h: r.height };
    });
    if (!info) break;
    if (info.key.startsWith('VIDEO') && seen.at(-1) === info.key) continue;
    if (seen.includes(info.key)) break;
    expect(info.outline, info.key).not.toBe('none');
    expect(info.h, `${info.key} target height`).toBeGreaterThanOrEqual(24);
    seen.push(info.key);
  }
  expect(seen[0]).toContain('Skip to content');
  expect(seen.length).toBe(expected);
});

test('Copy email copies the address', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('button', { name: site.contact.copyLabel }).click();
  await expect(page.getByRole('button', { name: site.contact.copiedLabel })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(site.email);
});

test('analytics beacon is configured for the production host only', async ({ page }) => {
  const res = await page.goto('/');
  const html = (await res?.text()) ?? '';
  expect(html).toContain(site.analytics.token);
  expect(html).toContain(`"${site.analytics.host}"`);
});

test('on the production host the beacon loads with SPA tracking off, so dial moves send nothing', async ({ page, baseURL }) => {
  // Serve this build under the production hostname so analytics.js takes its production path,
  // and stub the beacon itself: nothing leaves the machine.
  const local = baseURL ?? 'http://127.0.0.1:8787';
  // Automated browsers get no beacon; here we stand in for a visitor.
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }));
  await page.route(`https://${site.analytics.host}/**`, async (route) => {
    const u = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: new URL(u.pathname + u.search, local).href }) });
  });
  await page.route('https://static.cloudflareinsights.com/**', (route) =>
    route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }),
  );
  await page.goto(`https://${site.analytics.host}/`);
  const cfg = await page.locator('script[data-cf-beacon]').getAttribute('data-cf-beacon');
  expect(JSON.parse(cfg ?? '{}')).toEqual({ token: site.analytics.token, spa: false });
  // Files still on their way when the test ends must not fail the next one.
  await page.unrouteAll({ behavior: 'ignoreErrors' });
});
