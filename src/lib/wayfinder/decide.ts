// How a typed question becomes an answer (SPEC 8.3, 8.5). Pure functions, no DOM and no network:
// the browser and `npm run eval` run exactly this code.
//   1. Topic screen by phrase, before anything loads.
//   2. An exact match with a written question or phrasing.
//   3. The model: nearest phrasing or nearest off-limits example. Too far from both → hand-off.
import { normalize, phrasePattern } from './text.ts';
import type { Bank, IndexEntry, Screen, Verdict } from './types.ts';

/** Lowest similarity (cosine) that counts as a match. Tuned on evals/tuning.jsonl, not on the eval set. */
export const ANSWER_MIN = 0.52;
export const SCREEN_MIN = 0.48;
/** Below this, a match is shown with other questions it might have been. */
export const SURE = 0.7;
const NEAR_MIN = 0.38;
export const HANDOFF = 'handoff';

const compiled = new WeakMap<Screen, { hit: RegExp[]; unless: RegExp[] }>();
function patterns(s: Screen) {
  let c = compiled.get(s);
  if (!c) {
    c = { hit: s.phrases.map(phrasePattern), unless: (s.unless ?? []).map(phrasePattern) };
    compiled.set(s, c);
  }
  return c;
}

/** Layer 2a: the refusal for an off-limits or hand-to-Jason topic, or null. */
export function screenByPhrase(question: string, screens: readonly Screen[]): string | null {
  const text = normalize(question);
  for (const s of screens) {
    const p = patterns(s);
    if (p.hit.some((r) => r.test(text)) && !p.unless.some((r) => r.test(text))) return s.refusal;
  }
  return null;
}

/** What can be decided without the model, or null when the model is needed. */
export function decideWithoutModel(question: string, bank: Bank): Verdict | null {
  const text = normalize(question);
  if (!text) return { kind: 'refusal', id: HANDOFF, score: 0 };
  const refusal = screenByPhrase(question, bank.screens);
  if (refusal) return { kind: 'refusal', id: refusal, score: 1 };
  const exact = Object.hasOwn(bank.exact, text) ? bank.exact[text] : undefined;
  return exact ? { kind: 'answer', id: exact, score: 1 } : null;
}

/** Layer 2b + 3: compare the question's vector with every phrasing and every off-limits example. */
export function decideByVector(
  question: string,
  vector: Float32Array,
  vectors: Int8Array,
  index: readonly IndexEntry[],
  screens: readonly Screen[],
): Verdict {
  const text = normalize(question);
  // A screen's exceptions hold for its examples too, not only its phrases.
  const excused = new Set(screens.filter((s) => patterns(s).unless.some((r) => r.test(text))).map((s) => s.id));
  const dims = vector.length;
  const best = new Map<string, number>(); // answer id → its closest phrasing
  let screen = { id: '', score: -1 };
  index.forEach((entry, i) => {
    let dot = 0;
    for (let d = 0; d < dims; d++) dot += (vector[d] ?? 0) * (vectors[i * dims + d] ?? 0);
    const score = dot / 127;
    if (entry.kind === 'answer') {
      if (score > (best.get(entry.id) ?? -1)) best.set(entry.id, score);
    } else if (score > screen.score && !excused.has(entry.id)) screen = { id: entry.id, score };
  });
  const ranked = [...best].sort((a, b) => b[1] - a[1]);
  const [id = '', top = -1] = ranked[0] ?? [];
  const answer = { id, score: top };
  if (screen.score >= SCREEN_MIN && screen.score > answer.score) {
    const refusal = screens.find((s) => s.id === screen.id)?.refusal ?? HANDOFF;
    return { kind: 'refusal', id: refusal, score: screen.score };
  }
  // An unsure match or a hand-off comes with the nearest other questions, so a miss costs one click.
  const near = ranked.filter(([, s]) => s >= NEAR_MIN).map(([a]) => a);
  if (answer.score >= ANSWER_MIN)
    return { kind: 'answer', ...answer, near: answer.score < SURE ? near.slice(1, 4) : [] };
  return { kind: 'refusal', id: HANDOFF, score: answer.score, near: near.slice(0, 3) };
}

/** Refusals add up over a visit; hand-offs and the crisis line never count. */
export const countsAsRefusal = (id: string): boolean => id !== HANDOFF && id !== 'crisis';

/** After `limit` refusals, the next one is "Nice try". */
export function escalate(v: Verdict, earlier: number, limit: number): Verdict {
  return v.kind === 'refusal' && countsAsRefusal(v.id) && earlier >= limit ? { ...v, id: 'repeated' } : v;
}
