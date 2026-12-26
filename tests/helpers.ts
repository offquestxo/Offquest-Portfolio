import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const CONTENT_DIR = 'src/content';

export const slugs = readdirSync(join(CONTENT_DIR, 'projects')).filter((d) =>
  statSync(join(CONTENT_DIR, 'projects', d)).isDirectory(),
);

/** Every content file's text, for checking that numbers on the page come from content. */
export function contentCorpus(dir = CONTENT_DIR): string {
  return readdirSync(dir)
    .map((name) => {
      const p = join(dir, name);
      return statSync(p).isDirectory() ? contentCorpus(p) : readFileSync(p, 'utf8');
    })
    .join('\n');
}

/** Hosts the site may contact: itself, plus Cloudflare Web Analytics (production only). */
export const ALLOWED_THIRD_PARTY = ['static.cloudflareinsights.com', 'cloudflareinsights.com'];

/** Safari on a Mac skips links and buttons on Tab unless Option is held (or a setting is on). */
export const tabKey = (browserName: string) => (browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');

/** False for data: and blob: addresses, which never leave the browser. Safari draws its video controls from blobs. */
export const isNetwork = (url: string) => /^(https?|wss?):/.test(url);

/**
 * Wait until every finite CSS transition/animation has finished, so axe never
 * measures contrast halfway through a colour crossfade (e.g. the selected tab
 * fading in on a deep link). Looping attract/illustration animations are ignored.
 */
export async function settle(page: import('@playwright/test').Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  );
}

/**
 * False where the test browser has no working sound: Playwright's WebKit reports a running AudioContext whose
 * clock never moves, even on an empty page. There the site shows its silent version, so tests that need the
 * hum or a fake voice are skipped; Safari's sound is checked by hand (decision 019).
 */
export async function soundWorks(page: import('@playwright/test').Page): Promise<boolean> {
  await page.goto('about:blank');
  await page.setContent('<button>go</button>');
  await page.evaluate(() => document.querySelector('button')!.addEventListener('click', () => {
    const ac = new AudioContext();
    void ac.resume();
    (window as unknown as { ac: AudioContext }).ac = ac;
  }));
  await page.click('button');
  await page.waitForTimeout(600);
  return page.evaluate(() => (window as unknown as { ac: AudioContext }).ac.currentTime > 0);
}
