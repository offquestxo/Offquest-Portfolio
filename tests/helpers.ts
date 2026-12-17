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
