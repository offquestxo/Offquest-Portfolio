// One question in, one approved reply out: the topic screen, the exact match, then the matcher.
// The Ask panel and the companion's bubble both use this, so there is one path and one set of guardrails.
import { countsAsRefusal, decideWithoutModel, escalate, HANDOFF } from '../../lib/wayfinder/decide.ts';
import { normalize } from '../../lib/wayfinder/text.ts';
import type { SiteBank, Verdict } from '../../lib/wayfinder/types.ts';
import { save, visit } from './store.ts';

export interface Reply {
  kind: 'answer' | 'refusal';
  id: string;
  text: string;
  /** The prepared question it was matched to, when that isn't what was typed. */
  matched: string | null;
  /** Said first, when something went wrong. */
  lead: string;
  near: string[];
  action: string | null;
  failed: boolean;
}

const any = (lines: string[] | undefined): string => lines?.[Math.floor(Math.random() * lines.length)] ?? '';

// ---- the matcher's worker ----
let worker: Worker | undefined;
let count = 0;
const waiting = new Map<number, { resolve(v: Verdict): void; reject(e: Error): void }>();
function match(question: string): Promise<Verdict> {
  const n = ++count;
  if (!worker) {
    const w = new Worker('/wayfinder/matcher.js', { type: 'module' });
    w.addEventListener('message', (e: MessageEvent<{ n: number; verdict?: Verdict; error?: string }>) => {
      const p = waiting.get(e.data.n);
      waiting.delete(e.data.n);
      if (e.data.verdict) p?.resolve(e.data.verdict);
      else p?.reject(new Error(e.data.error));
    });
    w.addEventListener('error', () => {
      waiting.forEach((p) => p.reject(new Error('The matcher failed to start')));
      waiting.clear();
      w.terminate();
      worker = undefined;
    });
    worker = w;
  }
  worker.postMessage({ n, question });
  return new Promise((resolve, reject) => waiting.set(n, { resolve, reject }));
}

function refusal(id: string, bank: SiteBank, near: string[] = [], lead = ''): Reply {
  if (countsAsRefusal(id)) { visit.refusals++; save(); }
  const r = bank.refusals.find((x) => x.id === id);
  return { kind: 'refusal', id, text: r?.line ?? '', matched: null, lead, near, action: r?.action ?? null, failed: !!lead };
}

/**
 * `current` says whether the visitor is still waiting for this one; if not, the result is null.
 * `thinking` runs only if the matcher is needed, `slow` if it takes 3 s.
 */
export async function reply(
  question: string, bank: SiteBank,
  on: { current(): boolean; thinking(): void; slow(line: string): void },
): Promise<Reply | null> {
  let v = decideWithoutModel(question, bank);
  if (!v) {
    on.thinking();
    const slow = window.setTimeout(() => { if (on.current()) on.slow(any(bank.lines['slow-load'])); }, 3000);
    try {
      v = await match(question);
    } catch {
      return on.current() ? refusal(HANDOFF, bank, [], any(bank.lines['error'])) : null;
    } finally {
      clearTimeout(slow);
    }
    if (!on.current()) return null;
  }
  v = escalate(v, visit.refusals, bank.refusalsBeforeRepeated);
  if (v.kind === 'refusal') return refusal(v.id, bank, v.near);
  const a = bank.answers.find((x) => x.id === v.id);
  if (!a) return refusal(HANDOFF, bank);
  return {
    kind: 'answer', id: a.id, text: a.answer, lead: '', near: v.near ?? [], action: a.action, failed: false,
    matched: normalize(question) === normalize(a.question) ? null : a.question,
  };
}
