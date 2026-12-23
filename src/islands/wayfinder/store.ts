// What the Wayfinder remembers: this visit in sessionStorage, quiet mode and the visit count in
// localStorage. Nothing here is ever sent anywhere.
import type { SiteBank } from '../../lib/wayfinder/types.ts';

export interface Visit {
  refusals: number;
  bubbles: number;
  lastBubble: number;
  used: string[];
  projects: string[];
  xrays: string[];
  /** Projects whose lead-in has been said. */
  leads: string[];
  /** Surprises already used: each happens at most once a visit. */
  once: string[];
}

const VISIT = 'offquest:wayfinder';
const QUIET = 'offquest:quiet';
const VISITS = 'offquest:visits';

function get(store: () => Storage, key: string): string | null {
  try { return store().getItem(key); } catch { return null; }
}
function put(store: () => Storage, key: string, value: string): void {
  try { store().setItem(key, value); } catch { /* storage blocked: remembered until the page closes */ }
}

const fresh: Visit = { refusals: 0, bubbles: 0, lastBubble: 0, used: [], projects: [], xrays: [], leads: [], once: [] };
function load(): { visit: Visit; isNew: boolean } {
  try {
    const raw = get(() => sessionStorage, VISIT);
    if (raw) return { visit: { ...fresh, ...(JSON.parse(raw) as Partial<Visit>) }, isNew: false };
  } catch { /* unreadable: start again */ }
  return { visit: { ...fresh }, isNew: true };
}

const loaded = load();
export const visit = loaded.visit;
/** The first page of a new visit. */
export const isNewVisit = loaded.isNew;
export const save = (): void => put(() => sessionStorage, VISIT, JSON.stringify(visit));
save();

const before = Number(get(() => localStorage, VISITS)) || 0;
export const isReturning = before > 0;
if (isNewVisit) put(() => localStorage, VISITS, String(before + 1));

let quiet = get(() => localStorage, QUIET) === '1';
export const isQuiet = (): boolean => quiet;
export function setQuiet(on: boolean): void {
  quiet = on;
  put(() => localStorage, QUIET, on ? '1' : '0');
}

let bank: Promise<SiteBank> | undefined;
/** Everything the Wayfinder can say; fetched once, the first time it speaks. */
export function getBank(): Promise<SiteBank> {
  bank ??= fetch('/wayfinder/bank.json').then((r) => {
    if (!r.ok) throw new Error(`bank.json: HTTP ${r.status}`);
    return r.json() as Promise<SiteBank>;
  });
  bank.catch(() => { bank = undefined; });
  return bank;
}

export const reduced = matchMedia('(prefers-reduced-motion: reduce)');

/** "Pause the Wayfinder" (public/js/wayfinder.js). Lasts until Play or the next page. */
export const isPaused = (): boolean => document.documentElement.hasAttribute('data-wf-paused');
/** No movement: reduced motion, or paused. It appears and disappears in place. */
export const motionless = (): boolean => reduced.matches || isPaused();
