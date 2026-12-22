// Builds the Wayfinder's browser files into public/ before `astro build` and `astro dev`:
//   public/wayfinder/app.js        the Ask panel, companion, tours, glossary (loaded on the homepage)
//   public/wayfinder/bank.json     everything it can say (fetched when it first speaks)
//   public/wayfinder/matcher.js    the matcher's Web Worker     ┐
//   public/wayfinder/matcher.json  what each vector belongs to  │ fetched by the first typed
//   public/wayfinder/*.bin, *.wasm vectors, ONNX Runtime        │ question that needs the model
//   public/models/…                the pinned model             ┘
// All of it is generated and git-ignored. See docs/decisions/016.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';
import { buildBank, buildIndex, embedder, MODEL_DIR, MODEL_FILES, read, root, WASM } from './wayfinder-lib.mjs';

const out = join(root, 'public/wayfinder');
const started = Date.now();
const hash = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 8);

const { bank, answers } = buildBank();
const embed = await embedder(); // also puts the model files in public/models/
const { index, vectors } = await buildIndex(embed, answers, bank.screens);

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const put = (name, data) => { writeFileSync(join(out, name), data); return `/wayfinder/${name}`; };

put('bank.json', JSON.stringify({ ...bank, ui: read('src/content/wayfinder/ask.json'), visits: read('src/content/wayfinder/visits.json'), email: read('src/content/site.json').email }));
const wasm = readFileSync(WASM);
put('matcher.json', JSON.stringify({
  model: `/${MODEL_DIR}/${MODEL_FILES.model.as}`,
  tokenizer: `/${MODEL_DIR}/${MODEL_FILES.tokenizer.as}`,
  tokenizerConfig: `/${MODEL_DIR}/${MODEL_FILES.tokenizerConfig.as}`,
  wasm: put(`ort-${hash(wasm)}.wasm`, wasm),
  vectors: put(`vectors-${hash(vectors)}.bin`, vectors),
  index,
  screens: bank.screens,
}));

await build({
  absWorkingDir: root,
  entryPoints: { app: 'src/islands/wayfinder/app.ts', matcher: 'src/islands/wayfinder/matcher.worker.ts' },
  outdir: out,
  bundle: true,
  minify: true,
  format: 'esm',
  target: 'es2022',
  // The runtime's Node branches are never taken in a browser.
  external: ['node:*', 'module', 'worker_threads'],
  logLevel: 'warning',
});
console.log(`[wayfinder] ${answers.length} answers, ${index.length} vectors, ${((Date.now() - started) / 1000).toFixed(1)} s`);
