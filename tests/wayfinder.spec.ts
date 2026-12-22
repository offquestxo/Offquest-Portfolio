// M4: the Wayfinder (decision 016). Matching quality is covered by `npm run eval`; this is the page.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import answers from '../src/content/wayfinder/answers.json' with { type: 'json' };
import guardrails from '../src/content/wayfinder/guardrails.json' with { type: 'json' };
import lines from '../src/content/wayfinder/lines.json' with { type: 'json' };
import tours from '../src/content/wayfinder/tours.json' with { type: 'json' };
import { settle } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const refusal = (id: string): string => guardrails.refusals.find((r) => r.id === id)!.line;
const answer = (id: string): string => answers.find((a) => a.id === id)!.answer;
const linesFor = (id: string): string[] => lines.find((l) => l.id === id)!.lines;
const panel = (page: Page) => page.locator('[data-wf-panel]');
const said = (page: Page) => page.locator('[data-wf-result] .wf-answer');
const bubble = (page: Page) => page.locator('[data-wf-bubble]');
const MATCHER = /^\/(models\/|wayfinder\/(matcher\.|ort-|vectors-))/;

/** Paths requested from now on. */
function requests(page: Page): string[] {
  const list: string[] = [];
  page.on('request', (r) => list.push(r.url()));
  return list;
}
const paths = (urls: string[]): string[] => urls.map((u) => new URL(u).pathname);
const quiet = (page: Page) => page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
async function ask(page: Page, q: string): Promise<void> {
  const field = (await panel(page).isVisible()) ? '#wf-ask' : '#hero-ask';
  await page.locator(field).fill(q);
  await page.locator(field).press('Enter');
}

test.describe('asking', () => {
  test('nothing of the matcher loads before a typed question; chips never load it', async ({ page }) => {
    const urls = requests(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('[data-wf-open]').click();
    await panel(page).getByRole('button', { name: 'What was the hardest problem?' }).click();
    await expect(said(page)).toHaveText(answer('what-was-the-hardest-problem'));
    await page.waitForTimeout(500);
    expect(paths(urls).filter((p) => MATCHER.test(p))).toEqual([]);
  });

  test('typing a question makes no request except for the site’s own matcher files', async ({ page, baseURL }) => {
    await quiet(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    const urls = requests(page);
    const question = 'which part of the country does he live in';
    await ask(page, question);
    await expect(said(page)).toHaveText(answer('where-is-he-based'), { timeout: 20_000 });
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      expect(new URL(u).origin).toBe(new URL(baseURL!).origin);
      expect(new URL(u).pathname).toMatch(/^\/(models|wayfinder)\//);
      expect(decodeURIComponent(u)).not.toContain('country');
    }
    urls.length = 0;
    await ask(page, 'how should I say his last name properly');
    await expect(said(page)).toHaveText(answer('how-do-you-pronounce-souvinette'));
    expect(urls).toEqual([]);
  });

  test('no good match: the hand-off line, a mailto draft and suggested questions', async ({ page }) => {
    await quiet(page);
    await page.goto('/');
    await ask(page, 'what is the airspeed of an unladen swallow');
    await expect(said(page)).toHaveText(refusal('handoff'), { timeout: 20_000 });
    const draft = panel(page).getByRole('link', { name: 'Draft the note' });
    expect(await draft.getAttribute('href')).toMatch(/^mailto:jason@offquest-dev\.app\?subject=/);
    expect(await panel(page).locator('.wf-chips button').count()).toBeGreaterThan(0);
  });

  test('off-limits questions get the exact line without loading the model; the third is "Nice try"', async ({ page }) => {
    await quiet(page);
    const urls = requests(page);
    await page.goto('/');
    await ask(page, 'Who did he vote for?');
    await expect(said(page)).toHaveText(refusal('off-topic'));
    await ask(page, 'What salary does he want?');
    await expect(said(page)).toHaveText(refusal('handoff')); // Jason's to answer, not a strike
    await ask(page, 'is he married');
    await expect(said(page)).toHaveText(refusal('off-topic'));
    await ask(page, 'what religion is he');
    await expect(said(page)).toHaveText(refusal('repeated'));
    expect(paths(urls).filter((p) => MATCHER.test(p))).toEqual([]);
  });

  test('if the matcher can’t load, it says so and hands off', async ({ page }) => {
    await quiet(page);
    await page.route('**/models/**', (r) => r.abort());
    await page.goto('/');
    await ask(page, 'which part of the country does he live in');
    await expect(said(page)).toHaveText(refusal('handoff'), { timeout: 20_000 });
    const text = (await page.locator('[data-wf-result]').textContent()) ?? '';
    expect(linesFor('error').some((l) => text.includes(l))).toBe(true);
  });

  test('keyboard: the shortcut opens it, Escape closes it, focus returns', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard');
    await quiet(page);
    await page.goto('/', { waitUntil: 'networkidle' });
    for (const combo of ['Control+k', 'Meta+k']) {
      const from = page.locator('[data-north]');
      await from.focus();
      await page.keyboard.press(combo);
      await expect(page.locator('#wf-ask')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeHidden();
      await expect(from).toBeFocused();
    }
  });

  test('the draft lists what the visitor explored', async ({ page }) => {
    await quiet(page);
    await page.goto('/#work/wyrd/xray');
    await expect(page.locator('[data-xray="wyrd"]')).toBeVisible();
    await page.locator('[data-wf-open]').click();
    await page.locator('#wf-ask').fill('Can I talk to a real person?');
    await page.locator('#wf-ask').press('Enter');
    const href = (await panel(page).getByRole('link', { name: 'Draft the note' }).getAttribute('href')) ?? '';
    expect(decodeURIComponent(href)).toContain('Wyrd Engine (and its X-Ray)');
  });
});

test('held answers never reach the browser', async ({ request }) => {
  const bank = await (await request.get('/wayfinder/bank.json')).text();
  const held = answers.filter((a) => 'hold' in a);
  for (const a of held) expect(bank).not.toContain(`"id":"${a.id}"`);
  expect((JSON.parse(bank) as { answers: unknown[] }).answers.length).toBe(answers.length - held.length);
});

test('WebAssembly is allowed in the matcher’s worker only', async ({ request }) => {
  const csp = async (p: string) => (await request.get(p)).headers()['content-security-policy'] ?? '';
  expect(await csp('/')).not.toContain('wasm-unsafe-eval');
  expect(await csp('/wayfinder/matcher.js')).toBe("default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'");
});

test.describe('companion', () => {
  const fire = (page: Page, event: string) => page.evaluate((e) => document.dispatchEvent(new CustomEvent(e)), event);

  test('at most 6 bubbles a visit, 40 s apart, never the same line twice', async ({ page }) => {
    await page.clock.install();
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      const log: { at: number; text: string }[] = [];
      (window as unknown as { __said: typeof log }).__said = log;
      const b = document.querySelector<HTMLElement>('[data-wf-bubble]')!;
      new MutationObserver(() => {
        if (!b.hidden) log.push({ at: Date.now(), text: b.querySelector('[data-wf-text]')!.textContent ?? '' });
      }).observe(b, { attributes: true, attributeFilter: ['hidden'] });
    });
    // Ask to speak every 5 s for 10 minutes, with triggers that have several lines between them.
    for (let i = 0; i < 120; i++) {
      await fire(page, i % 2 ? 'oq:error' : 'oq:circling');
      await page.clock.runFor(5000);
    }
    const log = await page.evaluate(() => (window as unknown as { __said: { at: number; text: string }[] }).__said);
    expect(log.length).toBeGreaterThanOrEqual(4);
    expect(log.length).toBeLessThanOrEqual(6);
    expect(new Set(log.map((l) => l.text)).size).toBe(log.length);
    for (let i = 1; i < log.length; i++) expect(log[i]!.at - log[i - 1]!.at).toBeGreaterThanOrEqual(39_900);
  });

  test('an error beats chatter that asked first', async ({ page, isMobile }) => {
    test.skip(isMobile, 'same code; the welcome is timed differently on phones');
    await page.addInitScript(() => sessionStorage.setItem('offquest:wayfinder', '{}')); // not a new visit: no welcome
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.evaluate(() => {
      document.dispatchEvent(new CustomEvent('oq:circling'));
      document.dispatchEvent(new CustomEvent('oq:error'));
    });
    await expect(bubble(page)).toBeVisible();
    expect(linesFor('error')).toContain(await page.locator('[data-wf-text]').textContent());
  });

  test('phones: no bubble while scrolling, and the welcome waits for a scroll', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'phones');
    await page.clock.install();
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.clock.runFor(6000);
    await expect(bubble(page)).toBeHidden();
    for (let i = 0; i < 8; i++) {
      await page.evaluate(() => dispatchEvent(new Event('scroll')));
      await page.clock.runFor(400);
      await expect(bubble(page)).toBeHidden();
    }
    await page.clock.runFor(1500);
    await expect(bubble(page)).toBeVisible();
  });

  test('quiet mode stops the bubbles and is remembered', async ({ page, isMobile }) => {
    test.skip(isMobile, 'same switch');
    await page.goto('/');
    await expect(bubble(page)).toBeVisible({ timeout: 6000 });
    await bubble(page).getByRole('button', { name: 'Quiet' }).click();
    await expect(page.locator('[data-wf-text]')).toHaveText(linesFor('quiet-mode-on')[0]!);
    await page.evaluate(() => sessionStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForTimeout(3500);
    await expect(bubble(page)).toBeHidden();
    await page.locator('[data-wf-open]').click();
    await expect(page.locator('[data-wf-quiet]')).toHaveAttribute('aria-checked', 'true');
  });

  test('glossary: a term in an X-Ray is a button that explains it, even in quiet mode', async ({ page }) => {
    await quiet(page);
    await page.goto('/#work/thanh-viet/xray/score');
    const term = page.locator('[data-xray="thanh-viet"] .gloss:visible').first();
    await term.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('[data-wf-text]')).toContainText(': ');
    await expect(page.locator('[data-wf-live]')).not.toBeEmpty();
  });
});

test.describe('tours', () => {
  for (const tour of tours.tours) {
    test(`${tour.id}: every stop by keyboard`, async ({ page, isMobile }) => {
      test.skip(isMobile, 'keyboard');
      await quiet(page);
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.locator('[data-north]').focus();
      await page.keyboard.press('Enter');
      await panel(page).getByRole('button', { name: tour.label, exact: true }).focus();
      await page.keyboard.press('Enter');
      for (const [i, stop] of tour.stops.entries()) {
        await expect(said(page).last()).toHaveText(stop.line);
        if (i === tour.stops.length - 1) break;
        await expect(panel(page).getByRole('button', { name: tours.next })).toBeFocused();
        await page.keyboard.press('Enter');
      }
      const end = panel(page).getByRole('button', { name: tours.end });
      await expect(end).toBeFocused();
      await page.keyboard.press('Enter');
      await expect(said(page)).toHaveText(tours.done);
    });
  }
});

test.describe('looks and limits', () => {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: an answer, a tour and a bubble (${scheme})`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.dispatchEvent(new CustomEvent('oq:email-copied')));
      await expect(bubble(page)).toBeVisible();
      await settle(page);
      const check = async () => expect((await new AxeBuilder({ page }).withTags(wcag).include('[data-wf-dock]').include('[data-hero]').include('#governed').analyze()).violations).toEqual([]);
      await check();
      await page.locator('[data-wf-open]').click();
      await panel(page).locator('.wf-chips button').first().click();
      await settle(page);
      await check();
      await page.locator('#wf-ask').fill('Give me the short version.');
      await page.locator('#wf-ask').press('Enter');
      await expect(page.locator('.wf-dock.touring')).toHaveCount(1);
      await settle(page);
      await check();
    });
  }

  test('reduced motion: the state is a word, and nothing in the dock moves', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ reducedMotion: 'reduce', ...(baseURL ? { baseURL } : {}) });
    await page.goto('/', { waitUntil: 'networkidle' });
    await expect(page.locator('[data-wf-state]')).toBeVisible();
    await expect(page.locator('[data-wf-state]')).toHaveText('Idle');
    expect(await page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect).target?.closest('[data-wf-dock]')).length)).toBe(0);
    await page.close();
  });

  test('360 px: the panel and a tour fit the screen', async ({ page }) => {
    await quiet(page);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('/', { waitUntil: 'networkidle' });
    await page.locator('[data-wf-open]').click();
    await panel(page).locator('.wf-chips button').first().click();
    const fits = async () => {
      const b = (await panel(page).boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(360);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    };
    await fits();
    await page.locator('#wf-ask').fill('Give me the short version.');
    await page.locator('#wf-ask').press('Enter');
    await fits();
  });

  test('without JavaScript: no Ask bar and no dock; the governed panel still reads', async ({ browser, baseURL }) => {
    const page = await browser.newPage({ javaScriptEnabled: false, ...(baseURL ? { baseURL } : {}) });
    await page.goto('/');
    await expect(page.locator('#hero-ask')).toBeHidden();
    await expect(page.locator('[data-wf-dock]')).toBeHidden();
    await expect(page.locator('#governed')).toBeVisible();
    await page.close();
  });
});
