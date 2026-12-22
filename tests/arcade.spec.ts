// M1.5 Arcade checks (SPEC 11): cabinets, INSERT COIN, attract-mode pause, coins (localStorage
// only, no network), the two unlocks, reduced motion, no-JS, axe.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settle } from './helpers';
import arcade from '../src/content/arcade.json' with { type: 'json' };

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const ANALYTICS_HOSTS = ['static.cloudflareinsights.com', 'cloudflareinsights.com'];

/** Move to the next project the way a visitor would on this device. */
async function nextProject(page: Page, isMobile: boolean, slug: string) {
  if (isMobile) await page.getByRole('button', { name: 'Next', exact: true }).click();
  else await page.locator(`[data-dial-tab="${slug}"]`).click();
}

async function earn(page: Page, isMobile: boolean, n: number) {
  // The dial opens on Georgia (slide 1), which isn't a visit yet; step forward one slide at a
  // time, so a deck swipe never passes an unvisited slide.
  const dial = ['gis', 'thanh-viet', 'wyrd', 'interphq', 'touch-grass', 'goodcompany'];
  const order = dial.slice(1);
  for (const slug of order.slice(0, n)) {
    await nextProject(page, isMobile, slug);
    // On the phone deck, wait for the slide to land, as a visitor would, before the next tap.
    // The counter changes on tap; the smooth scroll takes longer, so wait for the scroll itself.
    if (isMobile) {
      const k = dial.indexOf(slug);
      await expect(page.locator('[data-deck-count]')).toHaveText(`${k + 1} / 6`);
      await page.waitForFunction((k) => {
        const track = document.querySelector<HTMLElement>('[data-dial-panels]');
        const panel = document.querySelectorAll<HTMLElement>('[data-dial-panel]')[k];
        return !!track && !!panel && Math.abs(track.scrollLeft - panel.offsetLeft) < 2;
      }, k);
    }
  }
  await expect(page.locator('[data-coin-count]')).toHaveText(String(n));
}

test('nothing leaves the site before INSERT COIN, and coin events make no requests at all', async ({ page, isMobile, baseURL }) => {
  // Quiet mode, so the Wayfinder doesn't fetch its lines (same site) in the middle of this.
  await page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
  const ownHost = new URL(baseURL ?? 'http://127.0.0.1').hostname;
  const thirdParty: string[] = [];
  const all: string[] = [];
  page.on('request', (r) => {
    const host = new URL(r.url()).hostname;
    // Same-site lazy images (the Short's poster) load when the phone deck scrolls; not a coin event.
    if (!(host === ownHost && r.resourceType() === 'image')) all.push(r.url());
    if (host !== ownHost && !ANALYTICS_HOSTS.includes(host) && !r.url().startsWith('data:'))
      thirdParty.push(r.url());
  });
  await page.goto('/');
  await page.locator('#arcade').scrollIntoViewIfNeeded();
  await page.waitForLoadState('networkidle');
  const before = all.length;
  await earn(page, isMobile, 3);
  await page.getByRole('button', { name: /Chess puzzle/ }).click();
  await page.getByRole('button', { name: /Re8#/ }).click();
  await page.getByRole('button', { name: arcade.bonus.forget }).click();
  expect(all.slice(before)).toEqual([]);
  expect(thirdParty).toEqual([]);
});

test('coins persist in localStorage, unlock the eggs, and can be forgotten', async ({ page, isMobile }) => {
  await page.goto('/');
  const chess = page.getByRole('button', { name: /Chess puzzle/ });
  await expect(chess).toHaveAttribute('aria-disabled', 'true');
  await chess.focus();
  await page.keyboard.press('Enter'); // still focusable and pressable; it explains what's needed
  await expect(page.locator('[data-coin-status]')).toContainText('locked');
  await expect(page.locator('#egg-chess')).toBeHidden();

  await earn(page, isMobile, arcade.chess.cost);
  await expect(chess).not.toHaveAttribute('aria-disabled', 'true');
  await expect(page.getByRole('button', { name: /Coffee card/ })).toHaveAttribute('aria-disabled', 'true');

  await page.reload();
  await expect(page.locator('[data-coin-count]')).toHaveText(String(arcade.chess.cost));
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('offquest:arcade-coins') ?? '[]'));
  expect(stored).toHaveLength(arcade.chess.cost);

  await page.getByRole('button', { name: arcade.bonus.forget }).click();
  await expect(page.locator('[data-coin-count]')).toHaveText('0');
  expect(await page.evaluate(() => localStorage.getItem('offquest:arcade-coins'))).toBeNull();
});

test('the chess puzzle accepts only the mate', async ({ page, isMobile }) => {
  await page.goto('/');
  await earn(page, isMobile, arcade.chess.cost);
  await page.getByRole('button', { name: /Chess puzzle/ }).click();
  await expect(page.getByRole('img', { name: arcade.chess.description })).toBeVisible();
  await page.getByRole('button', { name: /Bxg7/ }).click();
  await expect(page.locator('[data-verdict]')).toHaveText(arcade.chess.wrong);
  await page.getByRole('button', { name: /Re8#/ }).click();
  await expect(page.locator('[data-verdict]')).toHaveText(arcade.chess.right);
});

test('the coffee card unlocks at its cost and shows how Jason brews', async ({ page, isMobile }) => {
  await page.goto('/');
  await earn(page, isMobile, 5);
  await page.goto('/#work/interphq');
  await page.getByRole('button', { name: 'Flip the card' }).click();
  // At least the cost: on the phone deck the jump can also count the slide it passes.
  await expect(page.getByRole('button', { name: /Coffee card/ })).not.toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('button', { name: /Coffee card/ }).click();
  for (const m of arcade.coffee.methods) await expect(page.locator('#egg-coffee')).toContainText(m);
  await expect(page.locator('#egg-coffee a')).toHaveCount(0); // no tip or payment link
});

test('INSERT COIN: touch grass links out; GoodCompany plays its clip', async ({ page }) => {
  // Record play/pause calls (headless Chromium can't decode H.264, so watch the calls, not frames).
  await page.addInitScript(() => {
    const w = window as unknown as { __media: string[] };
    w.__media = [];
    HTMLMediaElement.prototype.play = function () { w.__media.push('play'); return Promise.resolve(); };
    HTMLMediaElement.prototype.pause = function () { w.__media.push('pause'); };
  });
  await page.goto('/');
  await expect(page.locator('[id="arcade/touch-grass"] a.coin')).toHaveAttribute('href', 'https://offquest.dev');
  const coin = page.locator('[id="arcade/goodcompany"] [data-insert-coin]');
  const screen = page.locator('[id="arcade/goodcompany"] [data-now-playing]');
  await expect(page.locator('[id="arcade/goodcompany"] video')).toHaveCount(1);
  await coin.click();
  await expect(coin).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => (window as unknown as { __media: string[] }).__media)).toEqual(['play']);
  await expect(screen).toBeHidden(); // the clip plays instead of the launch card
  await coin.click();
  await expect(coin).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => (window as unknown as { __media: string[] }).__media)).toEqual(['play', 'pause']);
});

test('INSERT COIN: if the browser cannot play the clip, the launch card shows instead', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('unsupported', 'NotSupportedError'));
  });
  await page.goto('/');
  await page.locator('[id="arcade/goodcompany"] [data-insert-coin]').click();
  await expect(page.locator('[id="arcade/goodcompany"] [data-now-playing]')).toContainText('Launches spring 2027');
});

test('attract mode has a Pause control; reduced motion stops it and hides the control', async ({ page }) => {
  await page.goto('/');
  const pause = page.getByRole('button', { name: arcade.pause.pause });
  await pause.click();
  await expect(page.locator('#arcade')).toHaveClass(/paused/);
  await expect(page.locator('#arcade .attract').first()).toHaveCSS('animation-play-state', 'paused');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.locator('[data-arcade-pause]')).toBeHidden();
  await expect(page.locator('#arcade .attract').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('#arcade .scan').first()).toHaveCSS('animation-name', 'none');
});

test('without JavaScript: no Bonus round, the status shows instead of INSERT COIN', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  await expect(page.locator('[data-bonus]')).toBeHidden();
  await expect(page.locator('[data-insert-coin]')).toBeHidden();
  await expect(page.locator('[id="arcade/goodcompany"] [data-no-js]')).toHaveText('Launches spring 2027');
  await ctx.close();
});

test('axe: Arcade with both eggs open and INSERT COIN pressed', async ({ page, isMobile }) => {
  await page.goto('/');
  await earn(page, isMobile, 5);
  await page.goto('/?axe=1#work/interphq');
  await page.getByRole('button', { name: 'Flip the card' }).click();
  await page.getByRole('button', { name: /Chess puzzle/ }).click();
  await page.getByRole('button', { name: /Re8#/ }).click();
  await page.getByRole('button', { name: /Coffee card/ }).click();
  await page.locator('[id="arcade/goodcompany"] [data-insert-coin]').click();
  await settle(page);
  expect((await new AxeBuilder({ page }).include('#arcade').withTags(wcag).analyze()).violations).toEqual([]);
});
