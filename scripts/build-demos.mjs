// Builds the mini demos into public/demos/ (generated, git-ignored) before `astro build` and `astro dev`.
// One file per demo with its content inside, so an open demo makes no further requests. Decision 018.
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/demos');
rmSync(out, { recursive: true, force: true });
await build({
  absWorkingDir: root,
  entryPoints: ['pitch.ts', 'replay.ts', 'trivia.ts', 'demos.css'].map((f) => `src/islands/demos/${f}`),
  outdir: out,
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  alias: { '@famjam/content': './src/islands/demos/vendor/goodcompany/content.ts' },
  logLevel: 'warning',
});
