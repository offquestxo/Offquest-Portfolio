// all-MiniLM-L6-v2 (8-bit), run with ONNX Runtime's WebAssembly build. The build script, the evals
// and the browser's worker all use this file, so vectors are the same everywhere.
import * as ort from 'onnxruntime-web/wasm';
import { Tokenizer } from '@huggingface/tokenizers';

export const DIMS = 384;
const MAX_TOKENS = 128;

export type Embed = (text: string) => Promise<Float32Array>;

export async function createEmbedder(files: {
  model: Uint8Array;
  tokenizer: object;
  tokenizerConfig: object;
  /** Where the runtime's .wasm file is (browser) or its bytes (Node). */
  wasm: string | ArrayBuffer;
}): Promise<Embed> {
  ort.env.wasm.numThreads = 1; // threads need cross-origin isolation, which the site doesn't use
  if (typeof files.wasm === 'string') ort.env.wasm.wasmPaths = { wasm: files.wasm };
  else ort.env.wasm.wasmBinary = files.wasm;
  const tokenizer = new Tokenizer(files.tokenizer, files.tokenizerConfig);
  const session = await ort.InferenceSession.create(files.model, { executionProviders: ['wasm'] });

  return async (text) => {
    const all = tokenizer.encode(text).ids;
    // Keep the closing [SEP] when a long question is cut.
    const ids = all.length > MAX_TOKENS ? [...all.slice(0, MAX_TOKENS - 1), ...all.slice(-1)] : all;
    const n = ids.length;
    const tensor = (values: (i: number) => number) =>
      new ort.Tensor('int64', BigInt64Array.from({ length: n }, (_, i) => BigInt(values(i))), [1, n]);
    const out = await session.run({
      input_ids: tensor((i) => ids[i] ?? 0),
      attention_mask: tensor(() => 1),
      token_type_ids: tensor(() => 0),
    });
    const hidden = out['last_hidden_state']?.data as Float32Array;
    // Mean over the tokens, then unit length: cosine similarity becomes a dot product.
    const v = new Float32Array(DIMS);
    for (let t = 0; t < n; t++) for (let d = 0; d < DIMS; d++) v[d] = (v[d] ?? 0) + (hidden[t * DIMS + d] ?? 0) / n;
    const len = Math.hypot(...v) || 1;
    return v.map((x) => x / len);
  };
}
