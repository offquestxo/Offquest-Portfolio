// The companion (SPEC 8.2): scripted pop-ins with a strict budget. Movement is free; words aren't.
//   At most 6 unprompted bubbles a visit, 40 s apart, never the same line twice.
//   Errors beat X-Rays, X-Rays beat hovers, hovers beat chatter. Phones: never while scrolling.
//   Something the visitor asked for (a definition, "Copied") is not rationed.
import type { SiteBank } from '../../lib/wayfinder/types.ts';
import { h, must } from './dom.ts';
import { isOpen } from './panel.ts';
import { perform } from './site-actions.ts';
import { getBank, isNewVisit, isQuiet, isReturning, reduced, save, setQuiet, visit } from './store.ts';

const MAX = 6;
const GAP = 40_000;
const SHOWN = 9_000;
/** A line about what just happened is dropped if it can't be said within this. */
const STALE = 5_000;
const PRIORITY: Record<string, number> = {
  error: 3, 'slow-load': 3,
  'x-ray-opened': 2, 'ai-projects-wyrd': 2, 'hover-on-an-x-ray-button': 1, 'hover-on-a-project': 1,
};

const dock = must<HTMLElement>(document, '[data-wf-dock]');
const bubble = must<HTMLElement>(dock, '[data-wf-bubble]');
const text = must<HTMLElement>(bubble, '[data-wf-text]');
const showMe = must<HTMLButtonElement>(bubble, '[data-wf-show]');
const live = must<HTMLElement>(dock, '[data-wf-live]');
const quietSwitch = must<HTMLButtonElement>(dock, '[data-wf-quiet]');
const phone = matchMedia('(max-width: 759px), (pointer: coarse)');

let hideT = 0;
let onShow: (() => void) | null = null;
export function hide(): void {
  clearTimeout(hideT);
  // Never strand focus on a control that's about to disappear.
  if (bubble.contains(document.activeElement)) must<HTMLElement>(dock, '[data-wf-open]').focus({ preventScroll: true });
  bubble.hidden = true;
}
function keep(): void { clearTimeout(hideT); }
function fade(): void { clearTimeout(hideT); hideT = window.setTimeout(hide, SHOWN); }

/** Show words now. `stay` keeps them until dismissed; `inform` also tells screen readers. */
export function speak(words: string, { action = null as (() => void) | null, stay = false, inform = false } = {}): void {
  text.textContent = words;
  onShow = action;
  showMe.hidden = !action;
  bubble.hidden = false;
  live.textContent = inform ? words : '';
  if (stay) keep(); else fade();
}

// ---- the budget ----
interface Wish { trigger: string; priority: number; until: number; action: (() => void) | null }
let wish: Wish | null = null;
let timer = 0;
let lastScroll = -Infinity;

/** Ask to say a line for this trigger; it may lose to something more important, or never fit. */
export function say(trigger: string, action: (() => void) | null = null): void {
  if (isQuiet() || isOpen() || visit.bubbles >= MAX) return;
  const priority = PRIORITY[trigger] ?? 0;
  if (wish && wish.until > Date.now() && wish.priority >= priority) return;
  wish = { trigger, priority, until: Date.now() + STALE, action };
  schedule(250); // a moment for something more important to turn up
}
function schedule(ms: number): void { clearTimeout(timer); timer = window.setTimeout(() => void attempt(), ms); }

async function attempt(): Promise<void> {
  const w = wish;
  if (!w) return;
  const now = Date.now();
  if (isQuiet() || isOpen() || visit.bubbles >= MAX) { wish = null; return; }
  const wait = Math.max(visit.lastBubble + GAP - now, phone.matches ? lastScroll + 1000 - now : 0);
  if (wait > 0) {
    if (now + wait <= w.until) schedule(wait); else wish = null;
    return;
  }
  let bank: SiteBank;
  try { bank = await getBank(); } catch { wish = null; return; }
  if (w !== wish) return;
  wish = null;
  const left = (bank.lines[w.trigger] ?? []).filter((l) => !visit.used.includes(l));
  const line = left[Math.floor(Math.random() * left.length)];
  if (!line || isOpen() || isQuiet()) return;
  visit.used.push(line);
  visit.bubbles++;
  visit.lastBubble = Date.now();
  save();
  speak(line, { action: w.action });
}

// ---- quiet mode ----
function quiet(on: boolean): void {
  setQuiet(on);
  quietSwitch.setAttribute('aria-checked', String(on));
  hide();
}

// ---- what it notices (nothing about the visitor, only what happens on the page) ----
function currentSection(): string {
  let id = '';
  for (const s of document.querySelectorAll<HTMLElement>('#top, #work, #video, #arcade, #workshop, #contact')) {
    if (s.getBoundingClientRect().top < innerHeight * 0.45) id = s.id;
  }
  return id;
}

export function setup(): void {
  quietSwitch.setAttribute('aria-checked', String(isQuiet()));
  quietSwitch.addEventListener('click', () => quiet(!isQuiet()));
  must(bubble, '[data-wf-hush]').addEventListener('click', () => {
    quiet(true);
    void getBank().then((b) => speak(b.lines['quiet-mode-on']?.[0] ?? '', { inform: true }));
  });
  must(bubble, '[data-wf-dismiss]').addEventListener('click', hide);
  showMe.addEventListener('click', () => { const go = onShow; hide(); go?.(); });
  bubble.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  // Time to read: it stays while the pointer or focus is on it.
  bubble.addEventListener('pointerenter', keep);
  bubble.addEventListener('pointerleave', fade);
  bubble.addEventListener('focusin', keep);
  bubble.addEventListener('focusout', fade);
  document.addEventListener('oq:ask-open', () => { wish = null; hide(); });

  const mood = (state: string): void => { document.dispatchEvent(new CustomEvent('oq:wayfinder', { detail: { state } })); };

  if (isNewVisit) {
    const welcome = (): void => say(isReturning ? 'return-visit' : 'first-visit');
    // On a phone a bubble would cover the hero's buttons, so the welcome waits for the first scroll.
    if (phone.matches) addEventListener('scroll', () => setTimeout(welcome, 800), { once: true, passive: true });
    else setTimeout(welcome, 2500);
  }
  if (document.readyState !== 'complete') setTimeout(() => { if (document.readyState !== 'complete') say('slow-load'); }, 3000);

  // Projects and X-Rays.
  document.addEventListener('oq:explore', (e) => {
    const id = (e as CustomEvent<{ id?: string }>).detail?.id ?? '';
    const note = (list: string[], slug: string): void => { if (slug && !list.includes(slug)) { list.push(slug); save(); } };
    if (id.startsWith('project:')) {
      const slug = id.slice(8);
      note(visit.projects, slug);
      say(visit.projects.length === 3 ? 'several-projects-opened' : slug === 'wyrd' ? 'wyrd-engine-opened' : 'another-project-opened');
    } else if (id === 'deeper') {
      const slug = /^#work\/([\w-]+)/.exec(location.hash)?.[1] ?? '';
      note(visit.xrays, slug);
      if (!reduced.matches) mood('excited');
      say(slug === 'wyrd' ? 'ai-projects-wyrd' : 'x-ray-opened');
    }
  });

  // Hovers: mouse only, and only once the pointer settles.
  const hover = (selector: string, trigger: string): void => {
    for (const el of document.querySelectorAll(selector)) {
      let t = 0;
      el.addEventListener('pointerenter', (e) => {
        if ((e as PointerEvent).pointerType === 'mouse') t = window.setTimeout(() => say(trigger), 700);
      }, { passive: true });
      el.addEventListener('pointerleave', () => clearTimeout(t), { passive: true });
    }
  };
  hover('[data-dial-tab], [data-cabinet]', 'hover-on-a-project');
  hover('[data-xray-switch]', 'hover-on-an-x-ray-button');

  // The same thing clicked 4 times in 2 s (stepping through projects or a tour is not that).
  let clicks: { el: EventTarget | null; at: number }[] = [];
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t || t.closest('[data-deck-prev], [data-deck-next], [data-wf-panel]')) return;
    const at = Date.now();
    const el = t.closest('a, button') ?? t;
    clicks = [...clicks.filter((c) => c.el === el && at - c.at < 2000), { el, at }];
    if (clicks.length >= 4) { clicks = []; say('rage-click'); }
  });
  document.addEventListener('oq:circling', () => say('cursor-circling-the-wayfinder'));

  // Reading for 45 s in one section, with scrolling.
  let section = '';
  let since = Date.now();
  let pending = false;
  addEventListener('scroll', () => {
    lastScroll = Date.now();
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const now = currentSection();
      if (now !== section) { section = now; since = Date.now(); } else if (Date.now() - since >= 45_000) { since = Date.now(); say('long-reading'); }
    });
  }, { passive: true });

  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      say(e.target.id === 'arcade' ? 'arcade' : 'end-of-page');
    }
  }, { threshold: 0.35 });
  for (const id of ['arcade', 'contact']) { const el = document.getElementById(id); if (el) seen.observe(el); }

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= 3000) {
      const slug = visit.projects.at(-1) ?? document.querySelector<HTMLElement>('[data-work-dial]')?.dataset['default'] ?? '';
      say('return-from-another-tab', slug ? () => perform(`open_xray(${slug})`, () => {}) : null);
    }
  });
  document.documentElement.addEventListener('mouseleave', (e) => {
    if (e.clientY <= 0 && !phone.matches) say('leaving-once-desktop');
  });

  addEventListener('error', () => say('error'));
  document.addEventListener('oq:error', () => { mood('surprised'); say('error'); });
  document.addEventListener('oq:email-copied', () => {
    if (isQuiet() || isOpen()) return;
    void getBank().then((b) => {
      const lines = b.lines['email-copied'] ?? [];
      speak(lines[Math.floor(Math.random() * lines.length)] ?? '');
    });
  });

  glossary();
  stateLabel();
}

// ---- glossary: highlight a term, or press its button inside an X-Ray ----
function glossary(): void {
  const clean = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').trim();
  const define = async (word: string): Promise<void> => {
    const b = await getBank();
    const g = b.glossary.find((x) => [x.term, ...x.aliases].some((t) => clean(t) === clean(word)));
    // Definitions are asked for, so quiet mode and the budget don't apply.
    if (g) speak(`${g.term}: ${g.definition}`, { stay: true, inform: true });
  };

  let t = 0;
  document.addEventListener('selectionchange', () => {
    clearTimeout(t);
    t = window.setTimeout(() => {
      const s = document.getSelection()?.toString().trim() ?? '';
      if (s.length >= 3 && s.length <= 40 && !isOpen()) void define(s);
    }, 350);
  });

  // Keyboard and touch: the first mention of each term in an X-Ray's text becomes a button.
  document.addEventListener('oq:explore', (e) => {
    if ((e as CustomEvent<{ id?: string }>).detail?.id !== 'deeper') return;
    const slot = document.querySelector<HTMLElement>('[data-xray-slot]:not([hidden])');
    if (!slot || slot.dataset['glossed']) return;
    slot.dataset['glossed'] = '';
    void getBank().then((b) => {
      for (const area of slot.querySelectorAll('[data-part-detail], .xr-story-text')) {
        for (const g of b.glossary) {
          const words = [g.term, ...g.aliases].map((w) => w.replace(/[^\p{L}\p{N} -]/gu, '')).join('|');
          const re = new RegExp(`(?<![\\p{L}\\p{N}-])(?:${words})(?![\\p{L}\\p{N}-])`, 'iu');
          const walk = document.createTreeWalker(area, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
            const m = re.exec(n.data);
            if (!m || n.parentElement?.closest('button, a')) continue;
            const word = n.splitText(m.index);
            word.splitText(m[0].length);
            const btn = h('button', { type: 'button', className: 'gloss' }, m[0]);
            btn.addEventListener('click', () => void define(g.term));
            word.replaceWith(btn);
            break;
          }
        }
      }
    });
  });
}

/** Reduced motion: the state is a word instead of a movement (CSS shows it only then). */
function stateLabel(): void {
  const mark = must<SVGElement>(dock, '.wayfinder');
  const label = must<HTMLElement>(dock, '[data-wf-state]');
  const names = JSON.parse(label.dataset['names'] ?? '{}') as Record<string, string>;
  const sync = (): void => { label.textContent = names[mark.dataset['state'] ?? 'idle'] ?? ''; };
  new MutationObserver(sync).observe(mark, { attributes: true, attributeFilter: ['data-state'] });
  sync();
}
