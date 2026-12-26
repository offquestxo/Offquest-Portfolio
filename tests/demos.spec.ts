// M5: the mini demos (decision 018).
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import demos from '../src/content/demos/demos.json' with { type: 'json' };
import pitch from '../src/content/demos/pitch.json' with { type: 'json' };
import replay from '../src/content/demos/wyrd-replay.json' with { type: 'json' };
import trivia from '../src/content/demos/trivia.json' with { type: 'json' };
import { needleFor, SHAPES, sideOf, type Tone, traceOf } from '../src/islands/demos/shapes';
import { detectPitch } from '../src/islands/demos/vendor/thanhviet/pitch';
import { settle, soundWorks, tabKey } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
const slot = (page: Page, slug: string) => page.locator(`#demo-${slug}`);
/** What the needle says after a hum: the site's silent version where the test browser has no sound. */
const afterHum = async (page: Page) => ((await soundWorks(page)) ? pitch.centre : pitch.noAudio);
/** Load the page with the companion quiet, open a project's demo, then wait until it's ready. */
async function open(page: Page, slug: keyof typeof demos.demos): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
  await page.goto(slug === 'goodcompany' ? '/' : `/#work/${slug}`, { waitUntil: 'networkidle' });
  await page.locator(`${slug === 'goodcompany' ? '#arcade' : '#work'} [data-demo-open="${slug}"]`).click();
  await expect(slot(page, slug).locator('[data-demo-body] button').first()).toBeVisible();
}

test.describe('copied code', () => {
  const same: [string, string][] = [
    ['thanhviet/pitch.ts', 'f8c5aa86b6bf587c0d46b0e938a81bbfd1b9d52e642e34662ac35384ed4435c9'],
    ['goodcompany/games/trivia.ts', '78c129d76f8206edf70e47b7b15d07d1566461d2ded3064ae8a86ce4f4a9ca9b'],
    ['goodcompany/util.ts', '50de06f5d64e8e0b84fecc0f4b483a539c58ba8d4adff191888ea4e1f6927b60'],
  ];
  for (const [file, sha] of same) {
    test(`${file} is unchanged from its project`, () => {
      const text = readFileSync(`src/islands/demos/vendor/${file}`, 'utf8').split('\n').slice(2).join('\n');
      expect(createHash('sha256').update(text).digest('hex')).toBe(sha);
    });
  }
});

test.describe('loading', () => {
  for (const slug of Object.keys(demos.demos) as (keyof typeof demos.demos)[]) {
    test(`${slug}: nothing loads before the press; then it works with the network cut`, async ({ page, context }) => {
      const said = await afterHum(page);
      const urls: string[] = [];
      page.on('request', (r) => urls.push(new URL(r.url()).pathname));
      await page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
      await page.goto(`/#work/${slug}`, { waitUntil: 'networkidle' });
      const button = page.locator(`#work [data-demo-open="${slug}"]`);
      await button.hover();
      expect(urls.filter((u) => u.startsWith('/demos/'))).toEqual([]);
      await button.click();
      const s = slot(page, slug);
      await expect(s.locator('[data-demo-body] button').first()).toBeVisible();
      for (const n of demos.demos[slug].notes) await expect(s.locator('.demo-notes')).toContainText(n);
      await context.setOffline(true);
      urls.length = 0;
      if (slug === 'thanh-viet') {
        await s.getByRole('button', { name: pitch.hear }).click();
        await expect(s.locator('[role="status"]')).toHaveText(said, { timeout: 8000 });
      } else if (slug === 'wyrd') {
        await s.getByRole('button', { name: replay.skip }).click();
        await expect(s).toContainText('41/41');
      } else {
        await playRound(page);
      }
      expect(urls).toEqual([]);
    });
  }

  test('if a demo can’t load, it says so and Try again works', async ({ page }) => {
    let block = true;
    await page.route('**/demos/replay.js*', (r) => (block ? r.abort() : r.continue()));
    await page.addInitScript(() => localStorage.setItem('offquest:quiet', '1'));
    await page.goto('/#work/wyrd', { waitUntil: 'networkidle' });
    await page.locator('#work [data-demo-open="wyrd"]').click();
    await expect(slot(page, 'wyrd')).toContainText(demos.failed);
    await expect(page.locator('[id="work/wyrd"] .preview')).toBeVisible();
    block = false;
    await slot(page, 'wyrd').getByRole('button', { name: demos.retry }).click();
    await expect(slot(page, 'wyrd').locator('.rp-steps')).toBeVisible();
  });

  test('one at a time; Escape and moving to another project close it; focus returns', async ({ page, isMobile }) => {
    await open(page, 'wyrd');
    await expect(slot(page, 'wyrd').locator('[data-demo-title]')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(slot(page, 'wyrd')).toBeHidden();
    const button = page.locator('#work [data-demo-open="wyrd"]');
    await expect(button).toBeFocused();
    await button.click();
    await page.locator('#arcade [data-demo-open="goodcompany"]').click();
    await expect(slot(page, 'wyrd')).toBeHidden();
    await expect(slot(page, 'goodcompany')).toBeVisible();
    await button.click();
    if (isMobile) await page.locator('[data-deck-next]').click();
    else await page.locator('[data-dial-tab="gis"]').click();
    await expect(slot(page, 'wyrd')).toBeHidden();
  });

  test('no layout shift when a slow demo arrives', async ({ page }) => {
    await page.route('**/demos/*', async (r) => { await new Promise((ok) => setTimeout(ok, 900)); await r.continue(); });
    await page.addInitScript(() => {
      localStorage.setItem('offquest:quiet', '1');
      const w = window as unknown as { cls: number };
      w.cls = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/#work/wyrd', { waitUntil: 'networkidle' });
    await page.locator('#work [data-demo-open="wyrd"]').click();
    await expect(slot(page, 'wyrd').locator('.rp-steps')).toBeVisible();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => (window as unknown as { cls: number }).cls)).toBeLessThan(0.02);
  });
});

test.describe('pitch needle', () => {
  test('tones at known pitches read correctly, and silence reads as nothing', () => {
    for (const rate of [44_100, 48_000]) {
      for (const hz of [80, 120, 180, 240, 330, 450]) {
        const frame = Float32Array.from({ length: 2048 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * hz * i) / rate));
        const got = detectPitch(frame, rate) as number;
        expect(Math.abs(got - hz) / hz, `${hz} Hz at ${rate}`).toBeLessThan(0.01);
      }
    }
    expect(detectPitch(new Float32Array(2048), 48_000)).toBeNull();
  });

  test('each tone shape lands near the centre, and the wrong shape does not', () => {
    for (const tone of Object.keys(SHAPES) as Tone[]) {
      const v = needleFor(tone, traceOf(tone));
      expect(v, tone).not.toBeNull();
      expect(sideOf(v!), `${tone} ${v}`).toBe('centre');
    }
    expect(sideOf(needleFor('sac', traceOf('ngang'))!)).toBe('left'); // flat isn't rising
    expect(sideOf(needleFor('huyen', traceOf('sac'))!)).toBe('left');
    expect(sideOf(needleFor('nga', traceOf('sac'))!)).toBe('left'); // no break
  });

  test('hearing each shape moves the needle to the centre and says so', async ({ page }) => {
    test.slow();
    const said = await afterHum(page);
    await open(page, 'thanh-viet');
    const s = slot(page, 'thanh-viet');
    for (const t of pitch.tones) {
      await s.locator('.pn-tone').filter({ hasText: t.vi }).click();
      await s.getByRole('button', { name: pitch.hear }).click();
      await expect(s.locator('[role="status"]'), t.vi).toHaveText(said, { timeout: 8000 });
    }
    await expect(s).toContainText(pitch.hearNote);
  });

  test('if sound is stuck, the needle still shows the shape and says it is silent', async ({ page }) => {
    await page.addInitScript(() => { AudioContext.prototype.resume = () => Promise.resolve(); const o = OscillatorNode.prototype; o.start = () => {}; o.stop = () => {}; });
    await open(page, 'thanh-viet');
    await slot(page, 'thanh-viet').getByRole('button', { name: pitch.hear }).click();
    await expect(slot(page, 'thanh-viet').locator('[role="status"]')).toHaveText(pitch.noAudio, { timeout: 8000 });
    await expect(slot(page, 'thanh-viet').locator('.pn-verdict')).toHaveText(pitch.centre);
  });

  /** Stand in for the microphone: a steady tone, or a refusal. */
  const fakeMic = (page: Page, mode: string) => page.addInitScript((m) => {
    const w = window as unknown as { tracks: MediaStreamTrack[]; recorders: number; asked: number };
    w.tracks = []; w.recorders = 0; w.asked = 0;
    const R = window.MediaRecorder;
    // Playwright's Linux WebKit has no recorder at all.
    if (R) window.MediaRecorder = new Proxy(R, { construct(...a) { w.recorders++; return Reflect.construct(...a) as object; } });
    if (m === 'unsupported') { Object.defineProperty(navigator, 'mediaDevices', { value: undefined }); return; }
    // On the prototype: Safari can drop what's set on navigator.mediaDevices itself.
    MediaDevices.prototype.getUserMedia = async () => {
      w.asked++;
      if (m !== 'tone') throw new DOMException('no', m);
      const ac = new AudioContext();
      const osc = ac.createOscillator();
      osc.frequency.value = 180;
      const out = ac.createMediaStreamDestination();
      osc.connect(out);
      osc.start();
      w.tracks.push(...out.stream.getTracks());
      return out.stream;
    };
  }, mode);

  for (const [mode, text] of [['NotAllowedError', pitch.denied], ['NotFoundError', pitch.missing], ['unsupported', pitch.unsupported]] as const) {
    test(`microphone ${mode}: a clear message, and the hum still works`, async ({ page }) => {
      const said = await afterHum(page);
      await fakeMic(page, mode);
      await open(page, 'thanh-viet');
      const s = slot(page, 'thanh-viet');
      await s.getByRole('button', { name: pitch.mic }).click();
      await expect(s.locator('[role="status"]')).toHaveText(text);
      await s.getByRole('button', { name: pitch.hear }).click();
      await expect(s.locator('[role="status"]')).toHaveText(said, { timeout: 8000 });
    });
  }

  test('the mic opens only on a press; it is off after Stop, 5 s, hiding the tab and closing; nothing is recorded or sent', async ({ page }) => {
    const sound = await soundWorks(page);
    await fakeMic(page, 'tone');
    await open(page, 'thanh-viet');
    const s = slot(page, 'thanh-viet');
    const sent: string[] = [];
    page.on('request', (r) => sent.push(r.url()));
    const live = () => page.evaluate(() => (window as unknown as { tracks: MediaStreamTrack[] }).tracks.filter((t) => t.readyState === 'live').length);
    const start = async () => {
      await s.getByRole('button', { name: pitch.mic }).click();
      await expect(s.locator('[role="status"]')).toHaveText(pitch.listening);
      expect(await live()).toBe(1);
    };
    expect(await page.evaluate(() => (window as unknown as { asked: number }).asked)).toBe(0);
    await s.locator('.pn-tone').first().click(); // ngang: a steady voice is about right
    await start();
    if (sound) await expect(s.locator('.pn-verdict')).toHaveText(pitch.centre); // the fake voice needs sound
    await s.getByRole('button', { name: pitch.stop, exact: true }).click();
    expect(await live()).toBe(0);
    await start();
    await expect.poll(live, { timeout: 7000 }).toBe(0);
    await start();
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    expect(await live()).toBe(0);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: false, configurable: true }); });
    await start();
    await s.getByRole('button', { name: demos.close }).click();
    expect(await live()).toBe(0);
    expect(await page.evaluate(() => (window as unknown as { recorders: number }).recorders)).toBe(0);
    expect(sent).toEqual([]);
  });
});

test.describe('Wyrd replay', () => {
  test('every number is in the facts file', () => {
    const facts: string[] = readFileSync('docs/gathered/project-facts.md', 'utf8').match(/\d+(?:[.,]\d+)*/g) ?? [];
    const said = JSON.stringify([replay.date, replay.steps]).match(/\d+(?:[.,]\d+)*/g) ?? [];
    expect(said.filter((n) => !facts.includes(n))).toEqual([]);
  });

  test('it waits for approval, then plays by itself; pause holds it', async ({ page }) => {
    await open(page, 'wyrd');
    const s = slot(page, 'wyrd');
    const steps = s.locator('.rp-steps > li');
    await expect(steps).toHaveCount(2, { timeout: 6000 });
    await page.waitForTimeout(4200);
    await expect(steps).toHaveCount(2); // nothing runs until the visitor approves
    await s.getByRole('button', { name: replay.approve }).click();
    await expect(steps).toHaveCount(3);
    await s.getByRole('button', { name: replay.pause, exact: true }).click();
    await page.waitForTimeout(4200);
    await expect(steps).toHaveCount(3);
    await s.getByRole('button', { name: replay.next }).click();
    await expect(steps).toHaveCount(4);
    await s.getByRole('button', { name: replay.skip }).click();
    await expect(steps).toHaveCount(replay.steps.length);
    await expect(s).toContainText('31 passed');
    await expect(s).toContainText('41/41');
    await expect(s.getByRole('button', { name: replay.restart })).toBeFocused();
    await s.getByRole('button', { name: replay.restart }).click();
    await expect(steps).toHaveCount(1);
  });

  test('reduced motion: steps advance only by button', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, 'wyrd');
    const s = slot(page, 'wyrd');
    await page.waitForTimeout(4200);
    await expect(s.locator('.rp-steps > li')).toHaveCount(1);
    await expect(s.getByRole('button', { name: replay.pause, exact: true })).toBeHidden();
    await s.getByRole('button', { name: replay.next }).click();
    await expect(s.locator('.rp-steps > li')).toHaveCount(2);
  });
});

/** Plays all three questions, right every time, by keyboard if asked. Returns the points shown each time. */
async function playRound(page: Page, press: (name: string) => Promise<void> = async (name) => {
  await slot(page, 'goodcompany').locator('.tr-phone').getByRole('button', { name }).click();
}): Promise<number[]> {
  const s = slot(page, 'goodcompany');
  await press(trivia.categories[1]!.label);
  const points: number[] = [];
  for (let i = 0; i < 3; i++) {
    const q = (await s.locator('.tr-tv h4').textContent()) ?? '';
    await press(trivia.questions.find((x) => x.q === q)!.a);
    points.push(Number(/\+(\d+)/.exec((await s.locator('.tr-said').textContent()) ?? '')?.[1]));
    await press(i < 2 ? trivia.next : trivia.finish);
  }
  await expect(s.locator('.tr-tv')).toContainText('3 of 3 right');
  return points;
}

test.describe('trivia round', () => {
  test('No timer: full speed points and the streak bonus, by the game’s rules', async ({ page }) => {
    await open(page, 'goodcompany');
    await slot(page, 'goodcompany').getByRole('switch', { name: trivia.noTimer }).click();
    expect(await playRound(page)).toEqual([1000, 1100, 1200]);
    await expect(slot(page, 'goodcompany').locator('.tr-big')).toHaveText('3,300');
  });

  test('timed: speed counts, and running out of time scores nothing', async ({ page }) => {
    await page.clock.install();
    await open(page, 'goodcompany');
    const s = slot(page, 'goodcompany');
    await s.getByRole('button', { name: trivia.categories[2]!.label }).click();
    const q = (await s.locator('.tr-tv h4').textContent()) ?? '';
    await page.clock.runFor(15_000);
    await s.locator('.tr-phone').getByRole('button', { name: trivia.questions.find((x) => x.q === q)!.a }).click();
    const got = Number(/\+(\d+)/.exec((await s.locator('.tr-said').textContent()) ?? '')?.[1]);
    expect(got).toBeGreaterThan(700); // half the time left: 500 + about 250
    expect(got).toBeLessThanOrEqual(752);
    await s.getByRole('button', { name: trivia.next }).click();
    await page.clock.runFor(30_500);
    await expect(s.locator('.tr-said')).toContainText(trivia.late);
    await expect(s.locator('.tr-score strong')).toHaveText(String(got));
  });

  test('playable by keyboard alone', async ({ page, isMobile, browserName }) => {
    test.skip(isMobile, 'keyboard');
    await open(page, 'goodcompany');
    await playRound(page, async (name) => {
      for (let i = 0; i < 12; i++) {
        const on = await page.evaluate(() => (document.activeElement?.closest('.tr-phone') ? document.activeElement.textContent : ''));
        if (on?.endsWith(name)) { await page.keyboard.press('Enter'); return; }
        await page.keyboard.press(tabKey(browserName));
      }
      throw new Error(`Tab never reached "${name}"`);
    });
  });
});

for (const scheme of ['light', 'dark'] as const) {
  test(`axe: every demo, in use (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    const check = async (slug: string) => {
      await settle(page);
      expect((await new AxeBuilder({ page }).withTags(wcag).include(`#demo-${slug}`).analyze()).violations, slug).toEqual([]);
    };
    await open(page, 'thanh-viet');
    await check('thanh-viet');
    await page.goto('about:blank');
    await open(page, 'wyrd');
    await slot(page, 'wyrd').getByRole('button', { name: replay.skip }).click();
    await check('wyrd');
    await page.goto('about:blank');
    await open(page, 'goodcompany');
    await check('goodcompany');
    await slot(page, 'goodcompany').locator('.tr-option').first().click();
    await check('goodcompany');
    await slot(page, 'goodcompany').locator('.tr-option').first().click();
    await check('goodcompany');
  });
}

test('360 px: no demo overflows', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const slug of ['thanh-viet', 'wyrd', 'goodcompany'] as const) {
    await open(page, slug);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), slug).toBeLessThanOrEqual(360);
    await page.goto('about:blank');
  }
});
