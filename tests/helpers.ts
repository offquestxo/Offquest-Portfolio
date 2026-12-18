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
