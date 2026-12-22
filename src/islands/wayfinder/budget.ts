// How much the Wayfinder may say unasked (SPEC 8.2): 6 lines a visit, 40 s apart, never the same one twice.
import { save, visit } from './store.ts';

const MAX = 6;
const GAP = 40_000;

/** Milliseconds until it may speak unasked again; Infinity once this visit's lines are used up. */
export const wait = (): number => (visit.bubbles >= MAX ? Infinity : Math.max(0, visit.lastBubble + GAP - Date.now()));

/** A line it hasn't used this visit, or undefined. */
export function pick(lines: readonly string[] | undefined): string | undefined {
  const left = (lines ?? []).filter((l) => !visit.used.includes(l));
  return left[Math.floor(Math.random() * left.length)];
}

/** Count a line at the moment it's said. */
export function spend(line: string): void {
  visit.used.push(line);
  visit.bubbles++;
  visit.lastBubble = Date.now();
  save();
}
