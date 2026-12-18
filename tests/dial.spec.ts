// M1.5 Work dial (decision 011): tabs on wide screens, swipe deck on phones,
// keyboard, deep links, reduced motion, no-JS fallback, axe.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import { slugs, settle } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Slugs in dial order (by `order` in each project's frontmatter). */
const ordered = slugs
  .map((s) => {
    const md = readFileSync(`src/content/projects/${s}/index.md`, 'utf8');
    return { s, order: Number(/^order: (\d+)/m.exec(md)?.[1]), bearing: /^bearing: "(\d{3})"/m.exec(md)?.[1] ?? '' };
  })
  .sort((a, b) => a.order - b.order);

/** The project the dial starts on (site.json work.defaultProject); not necessarily the first in order. */
const site = JSON.parse(readFileSync('src/content/site.json', 'utf8')) as { sections: { id: string; defaultProject?: string }[] };
const home = site.sections.find((x) => x.id === 'work')?.defaultProject ?? ordered[0]!.s;
const homeBearing = ordered.find((o) => o.s === home)!.bearing;

const needleRot = (page: Page) =>
  page.locator('[data-work-dial]').evaluate((el) => getComputedStyle(el).getPropertyValue('--needle-rot').trim());

test.describe('wide screens: tabs', () => {
  test.skip(({ isMobile }) => isMobile, 'tabs mode is for wide screens');

  test('six tabs, the default project selected, one panel visible', async ({ page }) => {
    expect(home).toBe('gis'); // Georgia leads; Thanh Việt stays on the dial
    expect(ordered[0]!.s).toBe('gis'); // and is 1 / 6 in the tab and deck order
    await page.goto('/');
    const tabs = page.getByRole('tablist', { name: 'Projects' }).getByRole('tab');
    await expect(tabs).toHaveCount(ordered.length);
    await expect(page.locator(`[data-dial-tab="${home}"]`)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`[data-dial-tab="thanh-viet"]`)).toHaveAttribute('aria-selected', 'false');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await expect(page.locator(`[id="work/${home}"]`)).toBeVisible();
    expect(await needleRot(page)).toBe(`${Number(homeBearing) - 135}deg`);
  });

  test('#work and an unknown #work/<slug> fall back to the default project', async ({ page }) => {
    for (const hash of ['#work', '#work/no-such-project']) {
      await page.goto(`/?fallback=${hash.length}${hash}`);
      await expect(page.locator(`[data-dial-tab="${home}"]`)).toHaveAttribute('aria-selected', 'true');
      await expect(page.locator(`[id="work/${home}"]`)).toBeVisible();
    }
    await page.goto('/#work/thanh-viet'); // a real deep link still wins
    await expect(page.locator('[data-dial-tab="thanh-viet"]')).toHaveAttribute('aria-selected', 'true');
  });

  test('arrow keys, Home and End move selection, focus, panel, hash and needle', async ({ page }) => {
    await page.goto('/');
    const tab = (i: number) => page.locator(`[data-dial-tab="${ordered[i]!.s}"]`);
    await tab(0).focus();
    await page.keyboard.press('ArrowRight');
    await expect(tab(1)).toBeFocused();
    await expect(tab(1)).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator(`[id="work/${ordered[1]!.s}"]`)).toBeVisible();
    await expect(page.locator(`[id="work/${ordered[0]!.s}"]`)).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`#work/${ordered[1]!.s}$`));
    expect(await needleRot(page)).toBe(`${Number(ordered[1]!.bearing) - 135}deg`);

    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft'); // wraps to the last
    await expect(tab(ordered.length - 1)).toBeFocused();
    await page.keyboard.press('Home');
    await expect(tab(0)).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press('End');
    await expect(tab(ordered.length - 1)).toHaveAttribute('aria-selected', 'true');
    // Only the selected tab is in the Tab order.
    await expect(page.locator('[data-dial-tab][tabindex="0"]')).toHaveCount(1);
  });

  test('clicking a project selects it', async ({ page }) => {
    await page.goto('/');
    const last = ordered[ordered.length - 1]!.s;
    await page.locator(`[data-dial-tab="${last}"]`).click();
    await expect(page.locator(`[id="work/${last}"]`)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`#work/${last}$`));
  });

  test('a deep link selects its project', async ({ page }) => {
    await page.goto('/#work/wyrd');
    await expect(page.locator('[data-dial-tab="wyrd"]')).toHaveAttribute('aria-selected', 'true');
    await expect(page.locator('[id="work/wyrd"]')).toBeInViewport();
  });

  test('the needle swings, except under reduced motion', async ({ page }) => {
    await page.goto('/');
    // Seconds; the global reduced-motion rule uses 0.001ms rather than exactly 0.
    const dur = () =>
      page.locator('[data-work-dial] .needle').evaluate((el) => parseFloat(getComputedStyle(el).transitionDuration));
    expect(await dur()).toBeGreaterThan(0.1);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await dur()).toBeLessThan(0.01);
  });

  test('switching projects never changes the section height', async ({ page }) => {
    await page.goto('/');
    const heights = new Set<number>();
    for (const { s: slug } of ordered) {
      await page.locator(`[data-dial-tab="${slug}"]`).click();
      heights.add(Math.round((await page.locator('#work').boundingBox())!.height));
    }
    expect([...heights]).toHaveLength(1);
  });

  test('hovering a label leans the needle; reduced motion does not', async ({ page }) => {
    await page.goto('/');
    const lean = () => page.locator('[data-work-dial]').evaluate((el) => el.style.getPropertyValue('--needle-lean'));
    const others = ordered.filter((o) => o.s !== home); // hovering the selected label leans nothing
    await page.locator(`[data-dial-tab="${others[0]!.s}"]`).hover();
    expect(parseFloat(await lean())).not.toBe(0);
    await page.mouse.move(0, 0);
    expect(parseFloat(await lean())).toBe(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.locator(`[data-dial-tab="${others[1]!.s}"]`).hover();
    expect(parseFloat((await lean()) || '0')).toBe(0);
  });

  test('the result number stays on one line', async ({ page }) => {
    await page.goto('/');
    for (const { s: slug } of ordered) {
      await page.locator(`[data-dial-tab="${slug}"]`).click();
      const lines = await page
        .locator(`[id="work/${slug}"] .result-value`)
        .evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight)));
      expect(lines, slug).toBe(1);
    }
  });

  test('one tap deeper: the hard part and numbers open, and close when switching', async ({ page }) => {
    await page.goto('/#work/thanh-viet');
    const panel = page.locator('[id="work/thanh-viet"]');
    const toggle = panel.locator('summary');
    await expect(panel.getByText('The first scoring rule failed')).toBeHidden();
    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(panel.locator('details')).toHaveAttribute('open', '');
    await expect(panel.getByText('The first scoring rule failed')).toBeVisible();
    await expect(panel.getByText('tone-engine tests in the public repo')).toBeVisible();
    await page.locator('[data-dial-tab="wyrd"]').click();
    await page.locator('[data-dial-tab="thanh-viet"]').click();
    await expect(panel.locator('details')).not.toHaveAttribute('open', '');
  });

  test('axe: deeper layer open', async ({ page }) => {
    await page.goto('/#work/thanh-viet');
    await page.locator('[id="work/thanh-viet"] summary').click();
    await settle(page);
    expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations).toEqual([]);
  });

  test('axe: dial in tabs mode', async ({ page }) => {
    await page.goto('/#work/interphq');
    await settle(page);
    expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations).toEqual([]);
  });
});

test.describe('previews', () => {
  test.skip(({ isMobile }) => isMobile, 'checked on desktop');

  test('Thanh Việt: the illustration loops with a Pause control; none under reduced motion', async ({ page }) => {
    await page.goto('/#work/thanh-viet');
    const pv = page.locator('[id="work/thanh-viet"]');
    await expect(pv.getByText('Illustration', { exact: true })).toBeVisible();
    const pause = pv.getByRole('button', { name: 'Pause' });
    await expect(pause).toBeVisible();
    await pause.click();
    await expect(pv.getByRole('button', { name: 'Play' })).toBeVisible();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload();
    await expect(pv.getByRole('button', { name: 'Pause' })).toBeHidden();
  });

  test('Wyrd: the ticker ends on the real result', async ({ page }) => {
    await page.goto('/#work/wyrd');
    await expect(page.locator('[id="work/wyrd"] .done')).toHaveClass(/on/, { timeout: 6000 });
    await expect(page.locator('[id="work/wyrd"] .done')).toContainText('41/41 verified');
  });

  test('Georgia: Broadband recolors the map and swaps the legend', async ({ page }) => {
    await page.goto('/#work/gis');
    const pv = page.locator('[id="work/gis"]');
    await pv.getByRole('button', { name: 'Broadband' }).click();
    await expect(pv.getByRole('button', { name: 'Broadband' })).toHaveAttribute('aria-pressed', 'true');
    await expect(pv.locator('[data-map]')).toHaveAttribute('data-indicator', 'broadband');
    await expect(pv.getByText('Households with broadband, 159 Georgia counties')).toBeVisible();
    await expect(pv.locator('[data-map] path')).toHaveCount(159);
  });

  test('InterpHQ: the card flips and only the face showing is read', async ({ page }) => {
    await page.goto('/#work/interphq');
    const pv = page.locator('[id="work/interphq"]');
    await pv.getByRole('button', { name: 'Flip the card' }).click();
    await expect(pv.getByRole('button', { name: 'Flip the card' })).toHaveAttribute('aria-pressed', 'true');
    await expect(pv.locator('[data-face="back"]')).toHaveAttribute('aria-hidden', 'false');
    await expect(pv.locator('[data-face="front"]')).toHaveAttribute('aria-hidden', 'true');
  });

  test('InterpHQ: the sample term from the signed-off deck, Spanish marked lang="es"', async ({ page }) => {
    await page.goto('/#work/interphq');
    const pv = page.locator('[id="work/interphq"]');
    await expect(pv.locator('[data-face="front"]')).toContainText('felony');
    const back = pv.locator('[data-face="back"]');
    await expect(back).toContainText('delito grave — not felonía (treachery)');
    await expect(back.locator('[lang="es"]')).toHaveText(['delito grave', 'felonía']);
    await expect(back).toContainText('FSRS spaced repetition');
    await expect(pv.locator('[data-flip]').getByText(/\[TODO/)).toHaveCount(0);
    // The guest demo link waits for M5 (its host isn't live yet).
    await expect(pv.locator('a[href*="flashcards.offquest-dev.app"]')).toHaveCount(0);
  });

  test('axe: every panel with its preview', async ({ page }) => {
    test.slow(); // six page loads and six axe scans; over 30 s on a shared CI runner
    for (const { s: slug } of ordered) {
      // A query string forces a real load; a hash-only change would play the swap fade mid-scan.
      await page.goto(`/?axe=${slug}#work/${slug}`);
      await settle(page);
      expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations, slug).toEqual([]);
    }
  });
});

test.describe('phones: swipe deck', () => {
  test.skip(({ isMobile }) => !isMobile, 'deck mode is for phones');

  test('Previous/Next, counter, hash and needle; no tab roles', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('tab')).toHaveCount(0);
    const count = page.locator('[data-deck-count]');
    const h = ordered.findIndex((o) => o.s === home); // the deck opens on the default project
    const nextUp = ordered[(h + 1) % ordered.length]!;
    await expect(count).toHaveText(`${h + 1} / ${ordered.length}`);
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(count).toHaveText(`${((h + 1) % ordered.length) + 1} / ${ordered.length}`);
    await expect(page).toHaveURL(new RegExp(`#work/${nextUp.s}$`));
    await expect.poll(() => needleRot(page)).toBe(`${Number(nextUp.bearing) - 135}deg`);
    await page.getByRole('button', { name: 'Previous' }).click();
    await expect(count).toHaveText(`${h + 1} / ${ordered.length}`);
  });

  test('swiping (scrolling the deck) updates the counter', async ({ page }) => {
    await page.goto('/');
    const track = page.locator('[data-dial-panels]');
    await track.evaluate((t) => t.scrollTo({ left: (t.children[3] as HTMLElement).offsetLeft, behavior: 'auto' }));
    await expect(page.locator('[data-deck-count]')).toHaveText(`4 / ${ordered.length}`);
  });

  test('a deep link opens its slide', async ({ page }) => {
    await page.goto('/#work/touch-grass');
    const i = ordered.findIndex((o) => o.s === 'touch-grass');
    await expect(page.locator('[data-deck-count]')).toHaveText(`${i + 1} / ${ordered.length}`);
    await expect(page.locator('[id="work/touch-grass"]')).toBeInViewport();
  });

  test('axe: dial in deck mode', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations).toEqual([]);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('all panels are stacked and visible; no deck controls', async ({ page }) => {
    await page.goto('/');
    for (const { s } of ordered) await expect(page.locator(`[id="work/${s}"]`)).toBeVisible();
    await expect(page.locator('[data-deck-controls]')).toBeHidden();
  });
});
