// Shared by scripts/build-wayfinder.mjs and evals/run.mjs: the pinned model files, and the bank and
// vector index built from src/content/.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEmbedder, DIMS } from '../src/lib/wayfinder/embed.ts';
import { normalize } from '../src/lib/wayfinder/text.ts';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

// The model: sentence-transformers/all-MiniLM-L6-v2 (Apache-2.0), 8-bit ONNX export by Xenova.
// Pinned to one revision; every file is checked against its SHA-256 before use.
const REVISION = '751bff37182d3f1213fa05d7196b954e230abad9';
const SOURCE = `https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/${REVISION}`;
export const MODEL_DIR = `models/all-MiniLM-L6-v2-${REVISION.slice(0, 8)}`;
export const MODEL_FILES = {
  model: { from: 'onnx/model_quantized.onnx', as: 'model.onnx', sha256: 'afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1' },
  tokenizer: { from: 'tokenizer.json', as: 'tokenizer.json', sha256: 'da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0' },
  tokenizerConfig: { from: 'tokenizer_config.json', as: 'tokenizer_config.json', sha256: '9261e7d79b44c8195c1cada2b453e55b00aeb81e907a6664974b4d7776172ab3' },
};
export const WASM = join(root, 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm');

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** The model files, from public/ when they're already there and intact, else from Hugging Face. */
export async function modelFiles() {
  const out = {};
  for (const [key, f] of Object.entries(MODEL_FILES)) {
    const path = join(root, 'public', MODEL_DIR, f.as);
    let buf = existsSync(path) ? readFileSync(path) : null;
    if (!buf || sha256(buf) !== f.sha256) {
      const res = await fetch(`${SOURCE}/${f.from}`, { signal: AbortSignal.timeout(120_000) });
      if (!res.ok) throw new Error(`Wayfinder model: ${f.from}: HTTP ${res.status}`);
      buf = Buffer.from(await res.arrayBuffer());
      if (sha256(buf) !== f.sha256) throw new Error(`Wayfinder model: ${f.from} doesn't match its SHA-256 (got ${sha256(buf)})`);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, buf);
    }
    out[key] = buf;
  }
  return out;
}

export async function embedder() {
  const files = await modelFiles();
  const wasm = readFileSync(WASM);
  return createEmbedder({
    model: new Uint8Array(files.model),
    tokenizer: JSON.parse(files.tokenizer.toString('utf8')),
    tokenizerConfig: JSON.parse(files.tokenizerConfig.toString('utf8')),
    wasm: wasm.buffer.slice(wasm.byteOffset, wasm.byteOffset + wasm.byteLength),
  });
}

/** Everything the Wayfinder can say. Answers with a `hold` reason are left out entirely. */
export function buildBank() {
  const answers = read('src/content/wayfinder/answers.json').filter((a) => !a.hold);
  const guardrails = read('src/content/wayfinder/guardrails.json');
  const projects = Object.fromEntries(
    readdirSync(join(root, 'src/content/projects')).filter((d) => !d.startsWith('.')).map((slug) => {
      const md = readFileSync(join(root, 'src/content/projects', slug, 'index.md'), 'utf8');
      return [slug, /^title: (.+)$/m.exec(md)[1].trim()];
    }),
  );
  const exact = {};
  for (const a of answers) {
    for (const q of [a.question, ...a.alternatives]) {
      const key = normalize(q);
      if (exact[key] && exact[key] !== a.id) throw new Error(`"${q}" is listed under both ${exact[key]} and ${a.id}`);
      exact[key] = a.id;
    }
  }
  const bank = {
    answers: answers.map(({ id, question, answer, action }) => ({ id, question, answer, action })),
    exact,
    refusals: guardrails.refusals.map(({ id, line, action }) => ({ id, line, action })),
    screens: guardrails.screens,
    refusalsBeforeRepeated: guardrails.refusalsBeforeRepeated,
    lines: Object.fromEntries(read('src/content/wayfinder/lines.json').map((l) => [l.id, l.lines])),
    glossary: read('src/content/wayfinder/glossary.json'),
    tours: read('src/content/wayfinder/tours.json'),
    projects,
  };
  return { bank, answers };
}

/** One 8-bit vector per phrasing and per off-limits example. */
export async function buildIndex(embed, answers, screens) {
  const texts = [];
  const index = [];
  for (const a of answers) for (const q of [a.question, ...a.alternatives]) { texts.push(q); index.push({ kind: 'answer', id: a.id }); }
  for (const s of screens) for (const q of s.anchors) { texts.push(q); index.push({ kind: 'screen', id: s.id }); }
  const vectors = new Int8Array(texts.length * DIMS);
  for (const [i, t] of texts.entries()) (await embed(t)).forEach((x, d) => { vectors[i * DIMS + d] = Math.round(x * 127); });
  return { index, vectors };
}
