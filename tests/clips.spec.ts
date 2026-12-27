// Project clips (decision 008, SPEC 10): every project whose content sets `clip` shows a
// muted, captionless loop with a poster and alt text in its Work panel (and its Arcade
// cabinet), loads no video bytes until played, and stays within the clip budget.
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, statSync } from 'node:fs';
import { slugs } from './helpers';

const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/** Read `clip:` from a project's frontmatter (mp4, poster, alt). */
function clipOf(slug: string) {
  const md = readFileSync(`src/content/projects/${slug}/index.md`, 'utf8');
  const block = /^clip:\n((?: {2}.*\n)+)/m.exec(md)?.[1];
  if (!block) return null;
  const field = (k: string) => {
    const raw = new RegExp(`^ {2}${k}: (.*)$`, 'm').exec(block)?.[1] ?? '';
    return raw.startsWith('"') ? (JSON.parse(raw) as string) : raw;
  };
  return { mp4: field('mp4'), poster: field('poster'), alt: field('alt') };
}
const withClips = slugs.map((s) => ({ slug: s, clip: clipOf(s) })).filter((c) => c.clip);

test('at least one project has a clip', () => {
  expect(withClips.length).toBeGreaterThan(0);
});

for (const { slug, clip } of withClips) {
  test.describe(`${slug} clip`, () => {
    test('files exist and meet the clip budget (≤ 1.5 MB, poster present)', () => {
      expect(statSync(`public${clip!.mp4}`).size).toBeLessThanOrEqual(1.5 * 1024 * 1024);
      expect(statSync(`public${clip!.poster}`).size).toBeGreaterThan(0);
    });

    test('the Work panel shows the clip, not the placeholder; no video bytes before play', async ({ page, browserName }) => {
      const videoRequests: string[] = [];
      page.on('request', (r) => { if (r.url().endsWith('.mp4')) videoRequests.push(r.url()); });
      await page.goto(`/?clip=${slug}#work/${slug}`);
      const panel = page.locator(`[data-dial-panel="${slug}"]`);
      const video = panel.locator('video');
      await expect(video).toHaveCount(1);
      await expect(video).toHaveAttribute('poster', clip!.poster);
      await expect(video).toHaveAttribute('aria-label', clip!.alt);
      await expect(video).toHaveAttribute('preload', 'none');
      expect(await video.evaluate((v: HTMLVideoElement) => v.muted && v.loop)).toBe(true);
      await expect(panel.getByText('[TODO: clip]')).toHaveCount(0);
      await page.waitForLoadState('networkidle');
      // Playwright's Linux WebKit ignores preload="none"; the Mac build, like Safari, obeys it.
      if (browserName !== 'webkit' || process.platform !== 'linux') expect(videoRequests).toEqual([]);
      await expect(page.locator('#work')).toBeVisible();
      expect((await new AxeBuilder({ page }).include('#work').withTags(wcag).analyze()).violations).toEqual([]);
    });
  });
}
