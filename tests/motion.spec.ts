// M2 motion (decision 014): Wayfinder states, finds north, cursor tracking, greeting,
// Pause control, reduced motion.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import site from '../src/content/site.json' with { type: 'json' };
import { settle } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const mark = (page: Page) => page.locator('#hero-wayfinder');
const aim = (page: Page) => mark(page).evaluate((el) => (el as HTMLElement).style.getPropertyValue('--wf-aim'));
const state = (page: Page) => mark(page).getAttribute('data-state');

test.describe('hero Wayfinder', () => {
  test('finds north, then settles on the first chip, which pulses', async ({ page }) => {
    await page.goto('/');
    const chip = page.locator('[data-north]');
    await expect(chip).toHaveClass(/ping/, { timeout: 4000 });
    await expect(mark(page).locator('.find-north')).toHaveCount(0);
    // The needle points at the chip: its bearing from the hub matches --wf-aim + 45.
    const [want, got] = await page.evaluate(() => {
      const m = document.getElementById('hero-wayfinder')!;
      const c = document.querySelector('[data-north]')!.getBoundingClientRect();
      const r = m.getBoundingClientRect();
      const b = (Math.atan2(c.top + c.height / 2 - (r.top + r.height * 0.46), c.left + c.width / 2 - (r.left + r.width * 0.46)) * 180) / Math.PI;
      const a = parseFloat(m.style.getPropertyValue('--wf-aim')) + 45;
      return [((b % 360) + 360) % 360, ((a % 360) + 360) % 360];
    });
    expect(Math.abs(want - got)).toBeLessThan(1);
    await expect(chip).not.toHaveClass(/ping/, { timeout: 4000 });
  });

  test('tracks the cursor over the hero and points at a chip on hover or focus', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse only; phones get the tap test');
    await page.goto('/');
    const start = await aim(page);
    const box = (await page.locator('[data-hero]').boundingBox())!;
    await page.mouse.move(box.x + 20, box.y + box.height - 20);
    await page.mouse.move(box.x + box.width - 10, box.y + 10, { steps: 4 });
    await expect.poll(() => state(page)).toBe('curious');
    await expect.poll(() => aim(page)).not.toBe(start);
    await page.locator('[data-north]').focus();
    await expect.poll(() => state(page)).toBe('exploring');
    await page.locator('[data-north]').blur();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 300);
    await expect.poll(() => state(page), { timeout: 3000 }).toBe('idle');
  });

  test('on touch, a tap in the hero turns the needle toward it', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await page.goto('/');
    await page.waitForTimeout(2200);
    const before = await aim(page);
    const h1 = (await page.locator('#hero-title').boundingBox())!;
    await page.touchscreen.tap(h1.x + h1.width - 10, h1.y + 10);
    await expect.poll(() => aim(page)).not.toBe(before);
    await expect.poll(() => state(page)).toBe('curious');
  });

  test('the greeting plays Hi → Xin chào → ASL once and stays on "Hi,"', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    const greet = page.locator('[data-greet]');
    await expect(greet).toHaveAttribute('data-greet', '0');
    await page.clock.runFor(1700);
    await expect(greet).toHaveAttribute('data-greet', '1');
    await expect(greet.locator('[lang="vi"]')).toBeVisible();
    await page.clock.runFor(1600);
    await expect(greet).toHaveAttribute('data-greet', '2');
    await expect(greet.getByRole('img', { name: site.greetingAsl.label })).toBeVisible();
    await page.clock.runFor(1600);
    await expect(greet).toHaveAttribute('data-greet', '0');
    await page.clock.runFor(10000);
    await expect(greet).toHaveAttribute('data-greet', '0');
    await expect(greet.getByText(site.greeting)).toBeVisible();
  });

  test('Pause stops the continuous motion and says so', async ({ page }) => {
    await page.goto('/');
    const btn = page.getByRole('button', { name: site.hero.pause.pause });
    await btn.click();
    await expect(page.getByRole('button', { name: site.hero.pause.play })).toHaveAttribute('aria-pressed', 'true');
    await expect(mark(page)).toHaveClass(/wf-paused/);
    const running = await mark(page).evaluate((el) =>
      el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running' && (a.effect?.getComputedTiming().iterations ?? 1) === Infinity).length,
    );
    expect(running).toBe(0);
  });

  test('axe: hero', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    expect((await new AxeBuilder({ page }).include('[data-hero]').withTags(wcag).analyze()).violations).toEqual([]);
  });
});

test.describe('Wayfinder states', () => {
  test('sleeps after 60 s without activity and wakes on the next move', async ({ page }) => {
    await page.clock.install();
    await page.goto('/');
    await page.clock.runFor(61000);
    await expect(mark(page)).toHaveAttribute('data-state', 'sleeping');
    await page.keyboard.press('Shift');
    await expect(mark(page)).not.toHaveAttribute('data-state', 'sleeping');
  });

  test('four quick clicks make it sarcastic; a page event can surprise it or make it nod', async ({ page }) => {
    await page.goto('/');
    await mark(page).click({ clickCount: 1 });
    for (let i = 0; i < 3; i++) await mark(page).click();
    await expect(mark(page)).toHaveAttribute('data-state', 'sarcastic');
    await expect(mark(page)).toHaveAttribute('data-state', /idle|curious|exploring/, { timeout: 3000 });
    await page.evaluate(() => document.dispatchEvent(new CustomEvent('oq:wayfinder', { detail: { state: 'surprised', nod: true } })));
    await expect(mark(page)).toHaveAttribute('data-state', 'surprised');
    await expect(mark(page)).toHaveAttribute('data-nod', /a|b/);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('the hero is still: no spin, no loops, no greeting cycle, no Pause control', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2500);
    const anims = await page.locator('[data-hero]').evaluate((el) => el.getAnimations({ subtree: true }).length);
    expect(anims).toBe(0);
    await expect(page.locator('[data-greet]')).toHaveAttribute('data-greet', '0');
    await expect(page.locator('[data-wf-pause]')).toBeHidden();
    await expect(page.locator('[data-north]')).not.toHaveClass(/ping/);
  });

  test('the needle does not follow the cursor', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse only');
    await page.goto('/');
    const before = await aim(page);
    const box = (await page.locator('[data-hero]').boundingBox())!;
    await page.mouse.move(box.x + box.width - 10, box.y + 10, { steps: 4 });
    await page.waitForTimeout(300);
    expect(await aim(page)).toBe(before);
  });
});

test.describe('bearing odometer', () => {
  test('rolls to the section in view (wide screens)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'the odometer is shown from 760 px');
    await page.goto('/');
    const text = page.locator('[data-odo-text]');
    await expect(text).toHaveText('000° N · Start');
    for (const s of site.sections.slice(1)) {
      await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), s.id);
      await expect(text).toHaveText(`${s.bearing} ${s.compass} · ${s.name}`);
      const digits = await page.locator('.odo .col').evaluateAll((cols) => cols.map((c) => (c as HTMLElement).style.getPropertyValue('--d')).join(''));
      expect(digits).toBe(s.bearing.replace('°', ''));
    }
    await expect(page.locator('.site-header')).toBeInViewport();
  });
});
