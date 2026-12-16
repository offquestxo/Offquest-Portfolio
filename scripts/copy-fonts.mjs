// Copies the self-hosted font files from the Fontsource packages into public/fonts/.
// Latin subset only for M0. Vietnamese subsets are added in M1 (see docs/decisions/003).
// Run with `npm run fonts` after changing font versions; the output is committed.
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const fonts = [
  ['space-grotesk', [500, 600, 700]],
  ['inter', [400, 500, 600]],
  ['jetbrains-mono', [400, 500]],
  ['mrs-saint-delafield', [400]],
];

const out = 'public/fonts';
mkdirSync(out, { recursive: true });
for (const [name, weights] of fonts) {
  for (const w of weights) {
    const file = `${name}-latin-${w}-normal.woff2`;
    copyFileSync(join('node_modules/@fontsource', name, 'files', file), join(out, file));
    console.log(`copied ${file}`);
  }
}
