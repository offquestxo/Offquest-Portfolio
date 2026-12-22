// The matcher, in a Web Worker so the page never freezes. Started by the first typed question that
// needs it; everything it fetches is the site's own (/models/, /wayfinder/). Questions stay here.
import { createEmbedder, type Embed } from '../../lib/wayfinder/embed.ts';
import { decideByVector } from '../../lib/wayfinder/decide.ts';
import type { IndexEntry, Screen } from '../../lib/wayfinder/types.ts';

interface Setup {
  model: string;
  tokenizer: string;
  tokenizerConfig: string;
  wasm: string;
  vectors: string;
  index: IndexEntry[];
  screens: Screen[];
}

async function get(url: string): Promise<Response> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return r;
}

let ready: Promise<{ embed: Embed; vectors: Int8Array; setup: Setup }> | undefined;

async function start(): Promise<{ embed: Embed; vectors: Int8Array; setup: Setup }> {
  const setup = (await (await get('/wayfinder/matcher.json')).json()) as Setup;
  const [model, tokenizer, tokenizerConfig, vectors] = await Promise.all([
    get(setup.model).then((r) => r.arrayBuffer()),
    get(setup.tokenizer).then((r) => r.json() as Promise<object>),
    get(setup.tokenizerConfig).then((r) => r.json() as Promise<object>),
    get(setup.vectors).then((r) => r.arrayBuffer()),
  ]);
  const embed = await createEmbedder({ model: new Uint8Array(model), tokenizer, tokenizerConfig, wasm: setup.wasm });
  return { embed, vectors: new Int8Array(vectors), setup };
}

self.addEventListener('message', async (e: MessageEvent<{ n: number; question: string }>) => {
  const { n, question } = e.data;
  try {
    ready ??= start();
    const { embed, vectors, setup } = await ready;
    const verdict = decideByVector(question, await embed(question), vectors, setup.index, setup.screens);
    self.postMessage({ n, verdict });
  } catch (err) {
    ready = undefined; // a later question may try again
    self.postMessage({ n, error: String(err) });
  }
});
