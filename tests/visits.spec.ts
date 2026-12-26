// The companion's visits (decision 017): how it arrives, what it offers, how it leaves.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import answers from '../src/content/wayfinder/answers.json' with { type: 'json' };
import guardrails from '../src/content/wayfinder/guardrails.json' with { type: 'json' };
import lines from '../src/content/wayfinder/lines.json' with { type: 'json' };
import visits from '../src/content/wayfinder/visits.json' with { type: 'json' };
import { settle } from './helpers';

const say = visits.buttons;
const answer = (id: string) => answers.find((a) => a.id === id)!;
const linesFor = (id: string): string[] => lines.find((l) => l.id === id)!.lines;
const refusal = (id: string): string => guardrails.refusals.find((r) => r.id === id)!.line;
const bubble = (page: Page) => page.locator('[data-wf-bubble].on');
const words = (page: Page) => bubble(page).locator('[data-wf-text]');
const wf = (page: Page) => page.locator('[data-wf-companion]');
const press = (page: Page, name: string) => bubble(page).getByRole('button', { name, exact: true }).click();
const slugs = Object.keys(visits.projects) as (keyof typeof visits.projects)[];

/** Not a new visit, so there's no welcome; and note every place the companion goes. */
async function begin(page: Page, path = '/#work/gis', store: Record<string, unknown> = {}): Promise<void> {
  await page.addInitScript((s) => {
    if (!sessionStorage.getItem('offquest:wayfinder')) sessionStorage.setItem('offquest:wayfinder', JSON.stringify(s));
    const modes: string[] = [];
    (window as unknown as { __modes: string[] }).__modes = modes;
    addEventListener('DOMContentLoaded', () => {
      const el = document.querySelector<HTMLElement>('[data-wf-companion]')!;
      new MutationObserver(() => modes.push(el.dataset['mode']!)).observe(el, { attributes: true, attributeFilter: ['data-mode'] });
    });
  }, store);
  await page.goto(path);
}
const modes = (page: Page) => page.evaluate(() => (window as unknown as { __modes: string[] }).__modes.join(' '));

test.describe('arriving and leaving', () => {
  test('compass flick, then "Not now" and a snap shut; focus never moves', async ({ page }) => {
    await begin(page);
    await expect(words(page)).toHaveText(visits.projects.gis.line);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
    await expect(page.locator('[data-wf-live]')).toBeEmpty();
    await press(page, say.notNow);
    await expect(words(page)).toHaveText(linesFor('not-now')[0]!);
    await expect(wf(page)).toHaveAttribute('data-mode', 'away', { timeout: 8000 });
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 6000 });
    expect(await modes(page)).toMatch(/out away home$/);
  });

  test('the next one peeks in from the edge, no sooner than 40 s later', async ({ page, isMobile }) => {
    test.skip(isMobile, 'same movement');
    await page.clock.install();
    await begin(page);
    await expect.poll(async () => { await page.clock.runFor(500); return words(page).count(); }).toBe(1);
    await page.locator('[data-dial-tab="wyrd"]').click();
    await page.clock.runFor(30_000);
    await expect(wf(page)).toHaveAttribute('data-mode', 'home');
    let edge = false;
    for (let i = 0; i < 160 && !(await bubble(page).count()); i++) {
      await page.clock.runFor(100);
      if ((await wf(page).getAttribute('data-mode')) !== 'out') continue;
      const b = (await wf(page).boundingBox())!;
      edge ||= b.x < 0 || b.x + b.width > 1280;
    }
    expect(edge).toBe(true);
    await expect(words(page)).toHaveText(visits.projects.wyrd.line);
  });

  test('already there, on the Arcade heading', async ({ page }) => {
    await begin(page, '/');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.getElementById('arcade')!.scrollIntoView({ behavior: 'instant' }));
    await expect(bubble(page)).toBeVisible({ timeout: 9000 });
    expect(linesFor('arcade')).toContain((await words(page).textContent())!);
    const h = (await page.locator('#arcade-title').boundingBox())!;
    const m = (await wf(page).boundingBox())!;
    expect(m.y).toBeLessThan(h.y);
    expect(m.y + m.height).toBeGreaterThan(h.y - 10);
  });

  test('the end of the page: it dives home into the dock', async ({ page }) => {
    await begin(page, '/');
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.getElementById('contact')!.scrollIntoView({ behavior: 'instant' }));
    await expect(bubble(page)).toBeVisible({ timeout: 9000 });
    expect(linesFor('end-of-page')).toContain((await words(page).textContent())!);
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 12_000 });
    expect(await modes(page)).toMatch(/out home$/);
  });

  test('scrolling away snaps it shut mid-sentence, but not while a question is being typed', async ({ page }) => {
    await begin(page);
    await expect(bubble(page)).toBeVisible();
    await page.evaluate(() => scrollBy({ top: 400, behavior: 'instant' }));
    await expect(bubble(page)).toHaveCount(0, { timeout: 1000 });
    await expect(wf(page)).toHaveAttribute('data-mode', 'away');

    await page.evaluate(() => document.getElementById('work')!.scrollIntoView({ behavior: 'instant' }));
    await page.evaluate(() => sessionStorage.setItem('offquest:wayfinder', '{}'));
    await page.reload();
    // A reload may restore a spot just above the project's result, where it rightly has nothing to say.
    await page.evaluate(() => document.querySelector('[data-dial-panel="gis"] .result')!.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(bubble(page)).toBeVisible({ timeout: 9000 });
    await press(page, say.goOn);
    await press(page, say.askOwn);
    const field = bubble(page).getByRole('textbox');
    await expect(field).toBeFocused();
    await field.pressSequentially('Who did');
    await page.evaluate(() => scrollBy({ top: 500, behavior: 'instant' }));
    await page.waitForTimeout(700);
    await expect(field).toBeVisible();
    await expect(field).toHaveValue('Who did');
  });

  test('its empty spot in the dock says "Ask" and still works', async ({ page }) => {
    await begin(page);
    await expect(bubble(page)).toBeVisible();
    const spot = page.locator('[data-wf-open]');
    await expect(spot.getByText('Ask', { exact: true })).toBeVisible();
    await spot.click();
    await expect(page.locator('[data-wf-panel]')).toBeVisible();
    await expect(page.locator('#wf-ask')).toBeFocused();
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 4000 });
    await expect(spot.getByText('Ask', { exact: true })).toBeHidden();
  });
});

test.describe('on a project', () => {
  for (const slug of slugs) {
    test(`${slug}: the lead-in, then "Go on" shows the answer and its X-Ray part`, async ({ page }) => {
      const v = visits.projects[slug];
      await begin(page, `/#work/${slug}`);
      await expect(words(page)).toHaveText(v.line, { timeout: 9000 });
      await press(page, say.goOn);
      await expect(words(page)).toHaveText(answer(v.asks[0]!.answer).answer, { timeout: 9000 });
      const part = page.locator(`[data-xray="${slug}"] [data-part="${v.asks[0]!.part}"]`);
      await expect(part).toHaveAttribute('aria-pressed', 'true');
      await expect(part).toBeInViewport();
      expect(new URL(page.url()).hash).toBe(`#work/${slug}/xray/${v.asks[0]!.part}`);
      await press(page, answer(v.asks[1]!.answer).question);
      await expect(words(page)).toHaveText(answer(v.asks[1]!.answer).answer, { timeout: 9000 });
      await press(page, say.thatsAll);
      await expect(words(page)).toHaveText(linesFor('thats-all')[0]!);
      await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 9000 });
    });
  }

  test('"Ask my own": the same guardrails and matcher as the Ask panel', async ({ page }) => {
    await begin(page);
    await press(page, say.goOn);
    await press(page, say.askOwn);
    await expect(words(page)).toHaveText(linesFor('ask-my-own')[0]!);
    const ask = async (q: string) => { await bubble(page).getByRole('textbox').fill(q); await page.keyboard.press('Enter'); };
    await ask('Who did he vote for?');
    await expect(words(page)).toHaveText(refusal('off-topic'));
    await press(page, say.askElse);
    await ask('which part of the country does he live in');
    await expect(words(page)).toHaveText(answer('where-is-he-based').answer, { timeout: 20_000 });
    await press(page, say.askElse);
    await ask('what is the airspeed of an unladen swallow');
    await expect(words(page)).toHaveText(refusal('handoff'), { timeout: 9000 });
    await expect(bubble(page).getByRole('link', { name: 'Draft the note' })).toBeVisible();
    await press(page, say.askElse);
    await ask('I want to kill myself');
    await expect(words(page)).toHaveText(refusal('crisis'));
    await expect(bubble(page).getByRole('button')).toHaveText(['Close']);
  });
});

test.describe('quiet', () => {
  test('stops the visits, is remembered after a reload, and asking still works', async ({ page }) => {
    await begin(page);
    await press(page, say.quiet);
    await expect(words(page)).toHaveText(linesFor('quiet-mode-on')[0]!);
    const toggle = page.getByRole('switch', { name: 'Quiet' });
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 9000 });
    await page.evaluate(() => sessionStorage.setItem('offquest:wayfinder', '{}'));
    await page.reload();
    await page.waitForTimeout(5000);
    expect(await modes(page)).not.toContain('out');
    await expect(toggle).toHaveAttribute('aria-checked', 'true');
    await page.locator('[data-wf-open]').click();
    await page.locator('#wf-ask').fill('Who did he vote for?');
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-wf-result] .wf-answer')).toHaveText(refusal('off-topic'));
    await page.locator('[data-wf-close]').click();
    await toggle.click();
    await expect(words(page)).toHaveText(linesFor('quiet-mode-off')[0]!);
  });
});

test('"Pause the Wayfinder" stops the companion too: home, still and silent until Play', async ({ page }) => {
  await page.clock.install();
  await page.goto('/', { waitUntil: 'networkidle' });
  if (page.viewportSize()!.width < 760) await page.evaluate(() => dispatchEvent(new Event('scroll')));
  await expect.poll(async () => { await page.clock.runFor(500); return bubble(page).count(); }).toBe(1); // the welcome
  await page.getByRole('button', { name: 'Pause the Wayfinder' }).click();
  await page.clock.runFor(100);
  await expect(bubble(page)).toHaveCount(0);
  await expect(wf(page)).toHaveAttribute('data-mode', 'home');
  const look = () => page.evaluate(() => [...document.querySelectorAll('.wf-live, .wf-live g, [data-wf-companion], [data-wf-tilt]')].map((e) => getComputedStyle(e).transform).join());
  const before = await look();
  for (let i = 0; i < 30; i++) {
    await page.mouse.move(200 + ((i * 97) % 150), 150 + ((i * 61) % 400));
    await page.evaluate((e) => document.dispatchEvent(new CustomEvent(e)), i % 2 ? 'oq:error' : 'oq:circling');
    await page.clock.runFor(3000);
    expect(await look()).toBe(before);
  }
  expect(await page.evaluate(() => document.querySelectorAll('.wf-live:not(.wf-paused)').length)).toBe(0);
  await page.getByRole('button', { name: 'Play the Wayfinder' }).click();
  await page.evaluate(() => document.dispatchEvent(new CustomEvent('oq:error')));
  await expect.poll(async () => { await page.clock.runFor(500); return bubble(page).count(); }).toBe(1);
});

test.describe('surprises', () => {
  test('it dodges the first mouse click, then gives in', async ({ page, isMobile }) => {
    test.skip(isMobile, 'mouse');
    await begin(page);
    await expect(bubble(page)).toBeVisible();
    await page.waitForTimeout(800);
    const click = async () => {
      const b = (await wf(page).boundingBox())!;
      await page.mouse.click(b.x + b.width * 0.46, b.y + b.height * 0.46);
      return b;
    };
    const before = await click();
    await expect(words(page)).toHaveText(linesFor('dodge')[0]!);
    expect(Math.abs((await wf(page).boundingBox())!.x - before.x)).toBeGreaterThan(80);
    await page.waitForTimeout(500);
    await click();
    await expect(words(page)).toHaveText(linesFor('caught')[0]!);
    await expect(bubble(page).getByRole('textbox')).toBeFocused();
  });

  test('never dodges touch', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'touch');
    await begin(page);
    await expect(bubble(page)).toBeVisible();
    const b = (await wf(page).boundingBox())!;
    await page.touchscreen.tap(b.x + b.width * 0.46, b.y + b.height * 0.46);
    await expect(words(page)).toHaveText(linesFor('ask-my-own')[0]!);
  });

  test('45 s idle: it leans in, once', async ({ page }) => {
    await page.clock.install();
    await begin(page, '/#work/gis', { leads: ['gis'] });
    await page.waitForLoadState('networkidle');
    await page.clock.runFor(44_000);
    expect(await modes(page)).not.toContain('out');
    let widest = 0;
    for (let i = 0; i < 60 && !(await bubble(page).count()); i++) {
      await page.clock.runFor(100);
      widest = Math.max(widest, (await wf(page).boundingBox())?.width ?? 0);
    }
    expect(widest).toBeGreaterThan((page.viewportSize()!.width < 760 ? 84 : 112) * 1.8);
    await expect(words(page)).toHaveText(linesFor('idle-lean')[0]!);
    await page.clock.runFor(120_000);
    expect((await modes(page)).match(/out/g)).toHaveLength(1);
  });

  test('rarely, it glitches to its blueprint', async ({ page, isMobile }) => {
    test.skip(isMobile, 'same movement');
    await page.addInitScript(() => { Math.random = () => 0; });
    await begin(page, '/', { bubbles: 1 });
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => {
      const el = document.querySelector('[data-wf-companion]')!;
      new MutationObserver(() => { if (el.classList.contains('blueprint')) document.documentElement.dataset['blueprint'] = '1'; }).observe(el, { attributes: true });
      document.dispatchEvent(new CustomEvent('oq:circling'));
    });
    await expect(words(page)).toHaveText(linesFor('glitch')[0]!);
    await expect(page.locator('html')).toHaveAttribute('data-blueprint', '1');
    await expect(wf(page)).not.toHaveClass(/blueprint/);
  });
});

test('keyboard only: the shortcut reaches it, Go on keeps focus with it, Escape closes it', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard');
  await begin(page);
  const from = page.locator('[data-dial-tab="gis"]');
  await from.focus();
  await expect(bubble(page)).toBeVisible();
  await expect(from).toBeFocused();
  await page.keyboard.press('Control+k');
  await expect(bubble(page).getByRole('button', { name: say.goOn })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(bubble(page)).toHaveCount(0);
  await expect(from).toBeFocused();
  await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 4000 });

  await page.evaluate(() => sessionStorage.setItem('offquest:wayfinder', '{}'));
  await page.reload();
  await expect(bubble(page)).toBeVisible({ timeout: 9000 });
  await page.keyboard.press('Control+k');
  await page.keyboard.press('Enter');
  await expect(words(page)).toHaveText(answer(visits.projects.gis.asks[0]!.answer).answer, { timeout: 9000 });
  await expect(page.locator('[data-wf-bubble]')).toBeFocused();
  await expect(page.locator('[data-wf-live]')).not.toBeEmpty();
  // A key press on the mark is never dodged.
  await wf(page).focus();
  await page.keyboard.press('Enter');
  await expect(words(page)).toHaveText(linesFor('ask-my-own')[0]!);
  await expect(bubble(page).getByRole('textbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-wf-open]')).toBeFocused();
});

test.describe('limits', () => {
  test('360 px: the bubble fits and nothing scrolls sideways', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await begin(page);
    const fits = async () => {
      await settle(page);
      const b = (await bubble(page).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
      expect(b.y + b.height).toBeLessThanOrEqual(640);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    };
    await expect(bubble(page)).toBeVisible({ timeout: 9000 });
    await fits();
    await press(page, say.goOn);
    await expect(words(page)).toHaveText(answer(visits.projects.gis.asks[0]!.answer).answer, { timeout: 9000 });
    await fits();
    await press(page, say.askOwn);
    await expect(bubble(page).getByRole('textbox')).toBeFocused();
    await fits();
  });

  test('a whole visit shifts nothing, and the animation loop stops once it’s docked', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __cls: number; __frames: number };
      w.__cls = 0; w.__frames = 0;
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (f) => { if (new Error().stack?.includes('/wayfinder/app.js')) w.__frames++; return raf(f); };
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) if (!e.hadRecentInput) w.__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await begin(page);
    const frames = () => page.evaluate(() => { const w = window as unknown as { __frames: number }; const n = w.__frames; w.__frames = 0; return n; });
    await expect(bubble(page)).toBeVisible();
    await frames();
    await page.waitForTimeout(500);
    expect(await frames()).toBeGreaterThan(5);
    await press(page, say.notNow);
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 12_000 });
    await page.waitForTimeout(2500);
    await frames();
    await page.waitForTimeout(1000);
    expect(await frames()).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThan(0.001);
  });

  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: a lead-in, its answer and the question field (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await begin(page);
      const check = async () => {
        await expect(bubble(page).locator('[data-wf-text] span:not(.said)')).toHaveCount(0, { timeout: 15_000 });
        await settle(page);
        expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).include('[data-wf-dock]').analyze()).violations).toEqual([]);
      };
      await expect(bubble(page)).toBeVisible({ timeout: 9000 });
      await bubble(page).hover(); // so it doesn't leave meanwhile
      await check();
      await press(page, say.goOn);
      await expect(words(page)).toHaveText(answer(visits.projects.gis.asks[0]!.answer).answer, { timeout: 9000 });
      await check();
      await press(page, say.askOwn);
      await expect(bubble(page).getByRole('textbox')).toBeVisible();
      await check();
    });
  }
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('it fades in and out in place: no float, dodge or lean', async ({ page }) => {
    await begin(page);
    await expect(bubble(page)).toBeVisible();
    const at = () => wf(page).evaluate((el) => el.style.transform);
    const first = await at();
    await page.waitForTimeout(700);
    expect(await at()).toBe(first);
    const moving = await page.evaluate(() => document.getAnimations()
      .filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-wf-dock]'))
      .flatMap((a) => (a.effect as KeyframeEffect).getKeyframes()).filter((k) => 'transform' in k || 'strokeDasharray' in k).length);
    expect(moving).toBe(0);
    await wf(page).click();
    await expect(words(page)).toHaveText(linesFor('ask-my-own')[0]!);
    await page.keyboard.press('Escape');
    await expect(wf(page)).toHaveAttribute('data-mode', 'home', { timeout: 2000 });
  });
});
