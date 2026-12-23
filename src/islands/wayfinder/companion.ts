// When the companion turns up (SPEC 8.2). What it then does is visits.ts; how much it may say is budget.ts.
//   At most 6 unprompted lines a visit, 40 s apart, never the same one twice.
//   Errors beat X-Rays, X-Rays beat hovers, hovers beat chatter. Phones: never while scrolling.
//   Something the visitor asked for (a definition, "Copied") is not rationed.
import type { SiteBank } from '../../lib/wayfinder/types.ts';
import { pick, wait as budget } from './budget.ts';
import { h, must } from './dom.ts';
import { isOpen } from './panel.ts';
import { perform } from './site-actions.ts';
import { getBank, isNewVisit, isPaused, isQuiet, isReturning, reduced, save, visit } from './store.ts';
import { chat, dive, glitch, here, isOut, leadIn, leanIn, nextArrival, projectOnScreen, setup as visits, snap, tellNow } from './visits.ts';

/** A line about what just happened is dropped if it can't be said within this. */
const STALE = 5_000;
const IDLE = 45_000;
/** A project has to be on screen this long before it offers anything. */
const LOOK = 1_500;
const PRIORITY: Record<string, number> = {
  error: 3, 'slow-load': 3,
  'x-ray-opened': 2, 'ai-projects-wyrd': 2, 'hover-on-an-x-ray-button': 1, 'hover-on-a-project': 1,
};

const dock = must<HTMLElement>(document, '[data-wf-dock]');
const phone = matchMedia('(max-width: 759px), (pointer: coarse)');
let lastScroll = -Infinity;
let lastActive = Date.now();

/** Milliseconds until it may turn up: the budget, plus "never while scrolling" on phones. */
const wait = (): number => Math.max(budget(), phone.matches ? lastScroll + 1000 - Date.now() : 0);
/** The 30-second version is for someone in a hurry, so nothing turns up over it. */
const busy = (): boolean => document.documentElement.dataset['view'] === 'hurry' || isQuiet() || isPaused() || isOpen() || isOut();

// ---- lines about what just happened ----
interface Wish { trigger: string; priority: number; until: number; about: Element | null; action: (() => void) | null }
let wish: Wish | null = null;
let timer = 0;

/** Ask to say a line for this trigger; it may lose to something more important, or never fit. */
function say(trigger: string, about: Element | null = null, action: (() => void) | null = null): void {
  if (busy() || budget() === Infinity) return;
  const priority = PRIORITY[trigger] ?? 0;
  if (wish && wish.until > Date.now() && wish.priority >= priority) return;
  // A project's own offer comes before small talk about it.
  if (priority < 2 && offerDue()) return;
  wish = { trigger, priority, until: Date.now() + STALE, about, action };
  schedule(250); // a moment for something more important to turn up
}
function schedule(ms: number): void { clearTimeout(timer); timer = window.setTimeout(() => void attempt(), ms); }

async function attempt(): Promise<void> {
  const w = wish;
  if (!w) return;
  const ms = wait();
  if (busy() || ms > w.until - Date.now()) { wish = null; return; }
  if (ms > 0) { schedule(ms); return; }
  let bank: SiteBank;
  try { bank = await getBank(); } catch { wish = null; return; }
  if (w !== wish) return;
  wish = null;
  const line = pick(bank.lines[w.trigger]);
  if (!line || busy() || wait() > 0) return;
  // Rarely, it glitches instead of making small talk.
  const oops = pick(bank.lines['glitch']);
  if (oops && w.priority === 0 && visit.bubbles > 0 && !w.action && !reduced.matches && !visit.once.includes('glitch') && Math.random() < 1 / 12) {
    visit.once.push('glitch');
    save();
    glitch(oops);
    return;
  }
  const seat = w.trigger === 'arcade' || w.trigger === 'end-of-page';
  if (seat) { visit.once.push(w.trigger); save(); }
  chat(
    line, w.about?.checkVisibility() ? w.about : here(),
    seat ? 'perch' : w.trigger.endsWith('-visit') ? 'flick' : nextArrival(),
    w.trigger === 'end-of-page' ? dive : snap,
    w.action && { label: bank.ui.show, go: w.action },
  );
}

// ---- a project's lead-in: once it has been on screen for a moment, and there's room to speak ----
let offerT = 0;
function offerDue(): boolean {
  const p = projectOnScreen();
  return !!p && !visit.leads.includes(p.slug);
}
function lookAgain(ms = LOOK): void { clearTimeout(offerT); offerT = window.setTimeout(() => void offer(), ms); }
async function offer(): Promise<void> {
  const p = projectOnScreen();
  if (!p || visit.leads.includes(p.slug) || isQuiet() || budget() === Infinity) return;
  const ms = wait();
  if (ms > 0 || busy() || wish || document.hidden) { lookAgain(Math.max(ms, 1000)); return; }
  const bank = await getBank().catch(() => null);
  if (bank && !busy() && wait() <= 0 && projectOnScreen()?.slug === p.slug) leadIn(bank, p.slug, p.result);
}

// ---- 45 s with nothing happening: it leans in, once ----
async function idle(): Promise<void> {
  if (visit.once.includes('idle') || isQuiet() || budget() === Infinity) return;
  const ms = Math.max(lastActive + IDLE - Date.now(), wait());
  if (ms > 0 || busy() || document.hidden) { setTimeout(() => void idle(), Math.max(ms, 1000)); return; }
  const line = pick((await getBank().catch(() => null))?.lines['idle-lean']);
  if (!line || busy()) return;
  visit.once.push('idle');
  save();
  leanIn(line);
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
  visits();
  document.addEventListener('oq:ask-open', () => { wish = null; });

  const mood = (state: string): void => { document.dispatchEvent(new CustomEvent('oq:wayfinder', { detail: { state } })); };

  // Someone who followed a link to a project came for that, so it skips the welcome.
  if (isNewVisit && !location.hash) {
    const welcome = (): void => say(isReturning ? 'return-visit' : 'first-visit', document.querySelector('h1'));
    // On a phone a bubble would cover the hero's buttons, so the welcome waits for the first scroll.
    if (phone.matches) addEventListener('scroll', () => setTimeout(welcome, 800), { once: true, passive: true });
    else setTimeout(welcome, 2500);
  }
  if (document.readyState !== 'complete') setTimeout(() => { if (document.readyState !== 'complete') say('slow-load'); }, 3000);

  // Projects and X-Rays.
  const note = (list: string[], slug: string): void => { if (slug && !list.includes(slug)) { list.push(slug); save(); } };
  const opened = document.querySelector<HTMLElement>('[data-xray-slot]:not([hidden])'); // by a direct link, before this ran
  if (opened?.querySelector('[data-xray]')) note(visit.xrays, opened.dataset['xraySlot'] ?? '');
  document.addEventListener('oq:explore', (e) => {
    const id = (e as CustomEvent<{ id?: string }>).detail?.id ?? '';
    if (id.startsWith('project:')) {
      const slug = id.slice(8);
      note(visit.projects, slug);
      say(visit.projects.length === 3 ? 'several-projects-opened' : slug === 'wyrd' ? 'wyrd-engine-opened' : 'another-project-opened');
    } else if (id === 'deeper') {
      const slug = /^#work\/([\w-]+)/.exec(location.hash)?.[1] ?? '';
      note(visit.xrays, slug);
      if (!reduced.matches) mood('excited');
      say(slug === 'wyrd' ? 'ai-projects-wyrd' : 'x-ray-opened', document.querySelector('[data-xray-slot]:not([hidden]) [data-xray-heading]'));
    }
  });

  // Hovers: mouse only, and only once the pointer settles.
  const hover = (selector: string, trigger: string): void => {
    for (const el of document.querySelectorAll(selector)) {
      let t = 0;
      el.addEventListener('pointerenter', (e) => {
        if ((e as PointerEvent).pointerType === 'mouse') t = window.setTimeout(() => say(trigger, el), 700);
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
    if (!t || t.closest('[data-deck-prev], [data-deck-next], [data-wf-dock]')) return;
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
      const trigger = e.target.id === 'arcade-title' ? 'arcade' : 'end-of-page';
      // No room to speak the first time? It tries again when the visitor comes back.
      if (visit.once.includes(trigger)) seen.unobserve(e.target);
      else say(trigger, e.target);
    }
  }, { threshold: 1, rootMargin: '-80px 0px -15% 0px' }); // the heading itself: a share of the section is never on screen on a phone
  for (const id of ['arcade-title', 'contact-title']) { const el = document.getElementById(id); if (el) seen.observe(el); }

  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt >= 3000) {
      const slug = visit.projects.at(-1) ?? document.querySelector<HTMLElement>('[data-work-dial]')?.dataset['default'] ?? '';
      say('return-from-another-tab', null, slug ? () => perform(`open_xray(${slug})`, () => {}) : null);
    }
  });
  document.documentElement.addEventListener('mouseleave', (e) => {
    if (e.clientY <= 0 && !phone.matches) say('leaving-once-desktop');
  });

  addEventListener('error', () => say('error'));
  document.addEventListener('oq:error', () => { mood('surprised'); say('error'); });
  document.addEventListener('oq:email-copied', () => {
    if (busy()) return;
    void getBank().then((b) => {
      const words = pick(b.lines['email-copied']) ?? b.lines['email-copied']?.[0];
      if (words) tellNow(words, document.querySelector('[data-email]') ?? here(), { ms: 2600 });
    });
  });

  document.addEventListener('oq:pause', () => { wish = null; lookAgain(); });
  // Projects: look again after each scroll and each turn of the dial.
  addEventListener('scroll', () => lookAgain(), { passive: true });
  document.addEventListener('oq:explore', () => lookAgain());
  lookAgain();
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(e, () => { lastActive = Date.now(); }, { passive: true });
  setTimeout(() => void idle(), IDLE);

  glossary();
  stateLabel();
}

// ---- glossary: highlight a term, or press its button inside an X-Ray ----
function glossary(): void {
  const clean = (s: string): string => s.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, '').trim();
  const define = async (word: string, near: Element): Promise<void> => {
    const b = await getBank();
    const g = b.glossary.find((x) => [x.term, ...x.aliases].some((t) => clean(t) === clean(word)));
    // Definitions are asked for, so quiet mode and the budget don't apply.
    if (g) tellNow(`${g.term}: ${g.definition}`, near, { close: b.ui.dismiss });
  };

  let t = 0;
  document.addEventListener('selectionchange', () => {
    clearTimeout(t);
    t = window.setTimeout(() => {
      const sel = document.getSelection();
      const s = sel?.toString().trim() ?? '';
      const near = sel?.anchorNode?.parentElement;
      if (near && !near.closest('[data-wf-dock]') && s.length >= 3 && s.length <= 40 && !isOpen()) void define(s, near);
    }, 350);
  });

  // Keyboard and touch: the first mention of each term in an X-Ray's text becomes a button.
  const markTerms = (): void => {
    const slot = document.querySelector<HTMLElement>('[data-xray-slot]:not([hidden])');
    if (!slot?.querySelector('[data-xray]') || slot.dataset['glossed']) return;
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
            btn.addEventListener('click', () => void define(g.term, btn));
            word.replaceWith(btn);
            break;
          }
        }
      }
    });
  };
  document.addEventListener('oq:explore', (e) => { if ((e as CustomEvent<{ id?: string }>).detail?.id === 'deeper') markTerms(); });
  markTerms(); // a direct link may have opened one before this script ran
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
