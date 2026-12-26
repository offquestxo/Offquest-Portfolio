// The companion's visits (SPEC 8.2, decision 017): it arrives, says something approved, and leaves.
// How it moves is body.ts, where it goes is place.ts, whether it may speak is companion.ts.
// Focus: a visit nobody asked for never takes it. Once the visitor uses the bubble, it stays with them.
import { parseAction } from '../../lib/actions.ts';
import type { SiteBank } from '../../lib/wayfinder/types.ts';
import * as body from './body.ts';
import { spend } from './budget.ts';
import { h, must } from './dom.ts';
import { answer as answerInPanel, draftLink, isOpen as panelOpen, open as openPanel } from './panel.ts';
import { ceiling, findSpot } from './place.ts';
import { reply, type Reply } from './replies.ts';
import { openPart, perform } from './site-actions.ts';
import { getBank, isPaused, isQuiet, save, setQuiet, motionless, visit } from './store.ts';

const { W, el, home } = body;
const dock = must<HTMLElement>(document, '[data-wf-dock]');
const bubble = must<HTMLElement>(dock, '[data-wf-bubble]');
const about = must<HTMLElement>(bubble, '[data-wf-about]');
const text = must<HTMLElement>(bubble, '[data-wf-text]');
const acts = must<HTMLElement>(bubble, '[data-wf-acts]');
const live = must<HTMLElement>(dock, '[data-wf-live]');
const quietSwitch = must<HTMLButtonElement>(dock, '[data-wf-quiet]');

export type Arrival = 'flick' | 'peek' | 'perch';
type Wait = (ms: number) => Promise<void>;
interface Said {
  about?: Element;
  acts?: HTMLElement[];
  /** The small line above: what was asked. */
  q?: string;
  /** Leave after this long, unless the pointer or focus is on the bubble. */
  ms?: number;
  then?: () => void;
  /** The visitor asked for this: tell screen readers. */
  asked?: boolean;
  focus?: boolean;
  /** Speak from right here instead of finding a spot by the subject. */
  stay?: boolean;
}

const mood = (state: string): void => window.oqWayfinder?.set(body.mark, state);
const line = (bank: SiteBank, id: string): string => bank.lines[id]?.[0] ?? '';

// ---- one scene at a time: starting another ends the one before, wherever it had got to ----
let scene = 0;
let talk = 0; // the newest question wins
async function run(steps: (wait: Wait) => Promise<void>): Promise<void> {
  const mine = ++scene;
  await steps((ms) => new Promise((done) => { setTimeout(() => { if (mine === scene) done(); }, ms); }));
}

let subject: Element = home;
let slug = ''; // the project it's talking about, if any
let typing = false; // a question is being typed or answered: it won't leave
let moving = false; // it is scrolling the page itself
let from = scrollY; // where the page was when it settled
let returnTo: HTMLElement | null = null;
let arrivals = 0;

const isTalking = (): boolean => !bubble.hidden;
export const isOut = (): boolean => W.mode === 'out' || isTalking();
/** flick, peek, flick, … */
export const nextArrival = (): Arrival => (arrivals++ % 2 ? 'peek' : 'flick');

// ---- the bubble ----
let fadeT = 0;
let fadeMs = 0;
let onFade: (() => void) | undefined;
function fade(): void {
  clearTimeout(fadeT);
  if (fadeMs && onFade && isTalking()) fadeT = window.setTimeout(onFade, fadeMs);
}
const held = (): boolean => bubble.matches(':hover') || bubble.contains(document.activeElement);

function hush(): void {
  clearTimeout(fadeT);
  talk++;
  typing = moving = false;
  onFade = undefined;
  el.classList.remove('blueprint');
  body.mark.style.transform = '';
  // Never strand focus on something that's about to disappear.
  if (bubble.contains(document.activeElement)) (returnTo?.isConnected ? returnTo : home).focus({ preventScroll: true });
  returnTo = null;
  bubble.hidden = true;
  bubble.classList.remove('on');
}

let by = 0;
let bx = 0;
const putBubble = (): void => { bubble.style.translate = `${bx}px ${by - (W.sit ? scrollY - from : 0)}px`; };
let stay = false; // it speaks from where it is
function settle(): { x: number; y: number } {
  const s = findSpot(subject, bubble.offsetWidth, bubble.offsetHeight, stay ? { x: W.tx, y: W.ty } : undefined);
  bx = s.bx; by = s.by;
  bubble.style.setProperty('--from', s.origin);
  from = scrollY;
  putBubble();
  return s;
}

function button(label: string, onClick: () => void, className = ''): HTMLButtonElement {
  const b = h('button', { type: 'button', className: `small ${className}` }, label);
  b.addEventListener('click', onClick);
  return b;
}

function speak(words: string, s: Said = {}): Promise<void> {
  subject = s.about ?? subject;
  W.look = subject;
  moving = false;
  clearTimeout(fadeT);
  onFade = undefined;
  const focus = s.focus ?? (s.asked || bubble.contains(document.activeElement));
  const spans = words.split(' ').map((w) => h('span', {}, w));
  about.hidden = !s.q;
  about.textContent = s.q ?? '';
  text.replaceChildren(...spans.flatMap((w, i) => (i ? [' ', w] : [w])));
  acts.replaceChildren(...(s.acts ?? []));
  acts.hidden = !s.acts?.length;
  if (focus) bubble.focus({ preventScroll: true }); // the button just pressed may be gone
  bubble.classList.remove('on');
  bubble.hidden = false;
  bubble.scrollTop = 0;
  stay = !!s.stay;
  const spot = settle();
  const calm = motionless();
  const move = W.sit || stay ? 0 : Math.hypot(spot.x - W.x, spot.y - W.y);

  return run(async (wait) => {
    if (W.mode !== 'out') {
      body.place(spot.x, spot.y);
      body.setMode('out');
      body.drawIn();
      await wait(calm ? 300 : 620);
    } else if (move > (calm ? 40 : 420)) {
      // A short hop floats; a long one blinks out here and back in over there.
      body.drawOut();
      await wait(calm ? 300 : body.OUT_MS);
      body.place(spot.x, spot.y);
      body.drawIn();
      await wait(calm ? 300 : 600);
    } else {
      if (move) { W.tx = spot.x; W.ty = spot.y; }
      await wait(calm ? 0 : 180);
    }
    W.ts = 1;
    bubble.classList.add('on');
    live.textContent = s.asked ? words : '';
    if (focus && !bubble.contains(document.activeElement)) bubble.focus({ preventScroll: true });
    for (const w of spans) {
      w.classList.add('said');
      if (calm) continue;
      W.talk = 1;
      await wait(/[.?!,:]$/.test(w.textContent ?? '') ? 190 : 58);
    }
    // Shown all at once, it needs the reading time the words would have taken.
    fadeMs = (s.ms ?? 0) + (calm ? spans.length * 90 : 0);
    onFade = s.ms ? s.then : undefined;
    if (!acts.childElementCount || !held()) fade();
  });
}

// ---- leaving ----
/** Snap shut: close to a dot. A little later it's back in the dock. */
export function snap(): void {
  hush();
  if (W.mode !== 'out') return;
  void run(async (wait) => {
    body.drawOut();
    await wait(motionless() ? 300 : body.OUT_MS);
    W.sit = null;
    body.setMode('away');
    body.clean();
    await wait(3200);
    body.toDock();
  });
}
/** Dive home into the dock. */
export function dive(): void {
  hush();
  W.sit = null;
  if (W.mode !== 'out') return;
  void run(async (wait) => {
    if (motionless()) { body.drawOut(); await wait(300); body.toDock(); return; }
    W.lean = 0;
    W.look = home;
    W.vy = -420; W.ts = 1.08;
    await wait(300);
    body.towardsDock();
    await wait(620);
    W.k = W.c = 0; W.look = null;
    body.setMode('home');
    body.dockSquash();
  });
}

// ---- arriving ----
function arrive(kind: Arrival, target: Element, next: () => void): void {
  hush();
  W.sit = null; W.lean = 0;
  subject = target;
  from = scrollY;
  const calm = motionless();
  if (kind === 'perch') {
    const r = target.getBoundingClientRect();
    if (r.top > ceiling() + body.size() * 0.8 && r.bottom < innerHeight) {
      const s = body.seat(target);
      body.clean();
      body.place(s.x, s.y);
      W.sit = target; W.look = 'pointer';
      body.setMode('out');
      if (calm) body.drawIn();
      void run(async (wait) => {
        await wait(calm ? 300 : 1100);
        if (!calm) { W.lean = -12; await wait(500); W.lean = 0; }
        next();
      });
      return;
    }
  }
  const s = findSpot(target, 300, 150);
  if (kind === 'peek' && !calm) {
    const right = s.x > innerWidth / 2;
    const m = body.size();
    body.clean();
    body.place(right ? innerWidth + m * 0.6 : -m * 0.6, s.y);
    W.tx = right ? innerWidth - m * 0.12 : m * 0.12;
    W.k = 30; W.c = 9;
    W.look = target;
    W.lean = right ? -26 : 26;
    body.setMode('out');
    void run(async (wait) => {
      await wait(750); W.look = 'pointer';
      await wait(650); W.look = target;
      await wait(350); W.lean = 0; W.k = W.c = 0; W.tx = s.x; W.ty = s.y;
      await wait(650); next();
    });
    return;
  }
  body.place(s.x, s.y);
  W.look = target;
  body.setMode('out');
  body.drawIn();
  void run(async (wait) => { await wait(calm ? 300 : 850); next(); });
}

const onScreen = (e: Element): boolean => {
  const r = e.getBoundingClientRect();
  return r.top < innerHeight * 0.8 && r.bottom > 90 && r.left + r.width / 2 > 0 && r.left + r.width / 2 < innerWidth
    && e.checkVisibility({ visibilityProperty: true });
};
/** The project on screen, by its headline result. On phones the panels sit side by side; one is in view. */
export function projectOnScreen(): { slug: string; result: Element } | null {
  for (const p of document.querySelectorAll<HTMLElement>('[data-dial-panel]')) {
    const result = p.querySelector('.result');
    if (result && onScreen(result)) return { slug: p.dataset['dialPanel'] ?? '', result };
  }
  return null;
}
/** Something on screen worth floating beside. */
export const here = (): Element => projectOnScreen()?.result
  ?? [...document.querySelectorAll('main :is(h1, h2, h3), footer h2')].filter(onScreen).at(-1) ?? home;

// ---- unprompted: a line, a lead-in, or a surprise. Each spends from the budget as it's said ----
export function chat(words: string, target: Element, kind: Arrival, leave: () => void, act: { label: string; go: () => void } | null = null): void {
  slug = '';
  arrive(kind, target, () => {
    spend(words);
    void getBank().then((b) => speak(words, {
      about: target, ms: act ? 11_000 : 2600, then: leave,
      acts: act ? [button(act.label, () => { dive(); act.go(); }, 'solid'), hushButton(b)] : [],
    }));
  });
}

/** What was asked for: a definition, or a word about something the visitor just did. */
export function tellNow(words: string, target: Element, { ms = 0, close = '', kind = 'flick' as Arrival } = {}): void {
  slug = '';
  const back = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
  const go = (): void => {
    // Focus stays on the term or button the visitor used; the words are announced.
    void speak(words, { about: target, asked: true, focus: false, ms, then: snap, acts: close ? [button(close, dive)] : [] });
    returnTo = back;
  };
  if (W.mode === 'out' && !W.sit) { hush(); go(); } else arrive(kind, target, go);
}

export function leadIn(bank: SiteBank, id: string, result: Element): void {
  const v = bank.visits.projects[id];
  if (!v) return;
  const b = bank.visits.buttons;
  arrive(nextArrival(), result, () => {
    slug = id;
    visit.leads.push(id);
    spend(v.line);
    void speak(v.line, {
      about: result, ms: 11_000, then: snap,
      acts: [
        button(b.goOn, () => void tell(bank, id, 0), 'solid'),
        button(b.notNow, () => void speak(line(bank, 'not-now'), { ms: 1300, then: snap })),
        hushButton(bank),
      ],
    });
  });
}

export function leanIn(words: string): void {
  if (motionless()) { chat(words, here(), 'flick', snap); return; }
  slug = '';
  arrive('flick', here(), () => void run(async (wait) => {
    W.look = 'pointer';
    W.tx = innerWidth / 2; W.ty = innerHeight / 2; W.ts = 2.3;
    await wait(900); W.lean = 14;
    await wait(700); W.lean = -10;
    await wait(500); W.lean = 0; W.ts = 1;
    spend(words);
    void speak(words, { ms: 2400, then: snap, stay: true });
  }));
}

export function glitch(words: string): void {
  slug = '';
  arrive('flick', here(), () => void run(async (wait) => {
    for (const [on, ms, x] of [[true, 110, 7], [false, 240, -4], [true, 170, -9], [false, 60, 0]] as const) {
      el.classList.toggle('blueprint', on);
      body.mark.style.transform = x ? `translateX(${x}px) skewX(${x}deg)` : '';
      await wait(ms);
    }
    spend(words);
    void speak(words, { ms: 1700, then: snap });
  }));
}

// ---- talking about a project ----
const hushButton = (bank: SiteBank): HTMLElement => button(bank.visits.buttons.quiet, () => void quiet(true), 'plain');
const byeButton = (bank: SiteBank): HTMLElement => button(bank.visits.buttons.thatsAll, () => void speak(line(bank, 'thats-all'), { ms: 900, then: dive }), 'plain');
const questionOf = (bank: SiteBank, id: string) => bank.answers.find((a) => a.id === id);

/** Bring something into view and wait for the page to stop. */
async function reveal(target: Element, wait: Wait): Promise<void> {
  const r = target.getBoundingClientRect();
  if (r.top >= ceiling() + 20 && r.bottom <= innerHeight - 20) return;
  moving = true;
  target.scrollIntoView({ block: 'center', behavior: motionless() ? 'auto' : 'smooth' });
  await pageStill(wait);
  // A smooth scroll can be cut short (Safari, when the page changes height under it): then just go there.
  const now = target.getBoundingClientRect();
  if (now.bottom < 0 || now.top > innerHeight) {
    target.scrollIntoView({ block: 'center', behavior: 'instant' });
    from = scrollY;
  }
}
async function pageStill(wait: Wait): Promise<void> {
  moving = true;
  // Still means three looks in a row: a smooth scroll can start late.
  let y = NaN;
  for (let i = 0, same = 0; i < 30 && same < 2; i++) { same = y === scrollY ? same + 1 : 0; y = scrollY; await wait(120); }
  moving = false;
  from = scrollY;
}

function tell(bank: SiteBank, id: string, i: number): Promise<void> {
  const list = bank.visits.projects[id]?.asks ?? [];
  const chosen = list[i];
  const a = chosen && questionOf(bank, chosen.answer);
  if (!a) return Promise.resolve();
  slug = id;
  typing = false;
  bubble.focus({ preventScroll: true });
  bubble.classList.remove('on');
  moving = true;
  return run(async (wait) => {
    const part = await openPart(id, chosen.part);
    await wait(0); // still wanted?
    if (part) await reveal(part, wait);
    moving = false;
    void speak(a.answer, {
      about: part ?? here(), asked: true, ...(i ? { q: a.question } : {}),
      acts: [
        ...list.flatMap((x, j) => (j === i ? [] : [button(questionOf(bank, x.answer)?.question ?? '', () => void tell(bank, id, j), 'wide')])),
        button(bank.visits.buttons.askOwn, () => askOwn(bank), 'plain'),
        byeButton(bank),
      ],
    });
  });
}

/** "Ask my own": the same screens and matcher as the Ask panel (replies.ts). */
function askOwn(bank: SiteBank, words = line(bank, 'ask-my-own')): void {
  const { ui } = bank;
  const input = h('input', { id: 'wf-own', type: 'text', placeholder: ui.placeholder, maxLength: 300, autocomplete: 'off', enterKeyHint: 'send' });
  const form = h('form', {}, h('label', { htmlFor: 'wf-own', className: 'visually-hidden' }, ui.label), input, h('button', { type: 'submit', className: 'small solid' }, ui.submit));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (q) void answer(bank, q); else input.focus();
  });
  const project = slug;
  const asks = bank.visits.projects[project]?.asks.slice(1) ?? [];
  const tips = asks.length
    ? asks.map((x) => button(questionOf(bank, x.answer)?.question ?? '', () => void tell(bank, project, bank.visits.projects[project]!.asks.indexOf(x)), 'wide'))
    : ui.suggestions.slice(0, 2).map((s) => button(questionOf(bank, s)?.question ?? '', () => void give(bank, s), 'wide'));
  void speak(words, { asked: true, acts: [form, h('p', { className: 'note' }, ui.privacy), ...tips, button(bank.visits.buttons.neverMind, dive, 'plain')] });
  typing = true;
  input.focus({ preventScroll: true });
}

async function answer(bank: SiteBank, question: string): Promise<void> {
  const n = ++talk;
  typing = true;
  bubble.focus({ preventScroll: true });
  bubble.classList.remove('on');
  W.look = null;
  mood('thinking');
  const since = performance.now();
  const r = await reply(question, bank, {
    current: () => n === talk,
    thinking: () => {},
    slow: (words) => void speak(words, { asked: true }),
  });
  if (!r) { mood('idle'); return; }
  void run(async (wait) => {
    await wait(motionless() ? 0 : Math.max(0, 750 - (performance.now() - since)));
    mood(r.failed ? 'surprised' : 'idle');
    const q = [`${bank.ui.youAsked} ${question}`, ...(r.matched ? [`${bank.ui.matched} ${r.matched}`] : [])].join('\n');
    if (r.kind === 'answer') void give(bank, r.id, q, r.near, question);
    else refuse(bank, r, q);
  });
}

function refuse(bank: SiteBank, r: Reply, q: string): void {
  const b = bank.visits.buttons;
  typing = false;
  void speak(r.lead ? `${r.lead} ${r.text}` : r.text, {
    q, asked: true,
    acts: r.id === 'crisis' ? [button(bank.ui.dismiss, dive)] : [
      ...(r.action === 'draft_intro' ? [draftLink(bank)] : []),
      ...r.near.map((id) => button(questionOf(bank, id)?.question ?? '', () => void give(bank, id), 'wide')),
      button(b.askElse, () => askOwn(bank)), byeButton(bank),
    ],
  });
}

/** One prepared answer and whatever it does on the page. */
function give(bank: SiteBank, id: string, q = questionOf(bank, id)?.question ?? '', near: string[] = [], typed: string | null = null): Promise<void> {
  const a = questionOf(bank, id);
  if (!a) return Promise.resolve();
  const { name, args } = a.action ? parseAction(a.action) : { name: '', args: [] };
  if (name === 'start_tour') { // tours live in the Ask panel
    openPanel('panel');
    answerInPanel(id, bank, typed);
    return Promise.resolve();
  }
  typing = false;
  bubble.focus({ preventScroll: true });
  bubble.classList.remove('on');
  return run(async (wait) => {
    let target: Element | null = null;
    if (name === 'open_xray') {
      moving = true;
      target = await openPart(args[0] ?? '', args[1]);
      await wait(0);
      if (target) await reveal(target, wait);
      moving = false;
    } else if (a.action && name !== 'draft_intro') {
      perform(a.action, () => {});
      await pageStill(wait);
    }
    if (!target && !onScreen(subject)) target = here();
    void speak(a.answer, {
      about: target ?? subject, q, asked: true,
      acts: [
        ...(name === 'draft_intro' ? [draftLink(bank)] : []),
        ...near.map((n) => button(questionOf(bank, n)?.question ?? '', () => void give(bank, n), 'wide')),
        button(bank.visits.buttons.askElse, () => askOwn(bank)), byeButton(bank),
      ],
    });
  });
}

// ---- quiet mode: no words and no visits, until someone asks ----
export async function quiet(on: boolean, bySwitch = false): Promise<void> {
  setQuiet(on);
  quietSwitch.setAttribute('aria-checked', String(on));
  const bank = await getBank().catch(() => null);
  if (!bank || isQuiet() !== on) return;
  const words = line(bank, on ? 'quiet-mode-on' : 'quiet-mode-off');
  if (panelOpen()) { live.textContent = words; return; }
  if (!on) tellNow(words, here(), { ms: 1800 });
  else if (W.mode === 'out') {
    typing = false;
    void speak(words, { about: home, asked: true, focus: !bySwitch && bubble.contains(document.activeElement), ms: 1300, then: dive });
  } else {
    hush();
    scene++;
    body.toDock();
    live.textContent = words;
  }
}

// ---- catching it ----
function dodge(bank: SiteBank): void {
  visit.once.push('dodge');
  const words = line(bank, 'dodge');
  visit.used.push(words);
  save();
  hush();
  W.sit = null;
  void run(async (wait) => {
    const { pointer } = body;
    const right = (W.x >= pointer.x && W.x < innerWidth - 260) || W.x < 260;
    W.look = 'pointer';
    W.k = 90; W.c = 11;
    W.tx = W.x + (right ? 190 : -190);
    W.ty = Math.max(140, W.y - 60);
    W.vy = -300;
    await wait(520);
    W.k = W.c = 0;
    void speak(words, { ms: 2600, then: snap, stay: true });
    W.look = 'pointer';
  });
}
function caught(bank: SiteBank): void {
  if (typing) { bubble.querySelector('input')?.focus({ preventScroll: true }); return; }
  W.sit = null;
  const first = visit.once.includes('dodge') && !visit.once.includes('caught');
  if (first) { visit.once.push('caught'); save(); }
  askOwn(bank, line(bank, first ? 'caught' : 'ask-my-own'));
}

export function setup(): void {
  body.toDock({ draw: false });
  quietSwitch.setAttribute('aria-checked', String(isQuiet()));
  quietSwitch.addEventListener('click', () => void quiet(!isQuiet(), true));

  // Time to read: it stays while the pointer or focus is on it.
  for (const e of ['pointerenter', 'focusin']) bubble.addEventListener(e, () => clearTimeout(fadeT));
  for (const e of ['pointerleave', 'focusout']) bubble.addEventListener(e, () => setTimeout(() => { if (!held()) fade(); }));

  let mouse = false;
  el.addEventListener('pointerdown', (e) => { mouse = e.pointerType === 'mouse'; });
  el.addEventListener('click', (e) => {
    const byMouse = mouse && e.detail > 0; // a key press has no detail
    mouse = false;
    void getBank().then((bank) => {
      if (W.mode !== 'out') return;
      if (byMouse && !typing && !motionless() && !visit.once.includes('dodge')) dodge(bank); else caught(bank);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !e.defaultPrevented && isOut()) { e.preventDefault(); dive(); }
  });
  // Paused: whatever it was doing, it's back in the dock and still.
  document.addEventListener('oq:pause', () => {
    if (!isPaused()) { body.kick(); return; }
    hush();
    scene++;
    body.toDock({ draw: false });
  });
  document.addEventListener('oq:ask-open', () => { if (isOut()) dive(); });
  // The Ask shortcut goes to the bubble first, if it has something to press.
  document.addEventListener('oq:ask-shortcut', (e) => {
    const first = acts.querySelector<HTMLElement>('input, button');
    if (!bubble.classList.contains('on') || !first || bubble.contains(document.activeElement)) return;
    e.preventDefault();
    returnTo = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    first.focus({ preventScroll: true });
  });

  // Scroll away and it snaps shut, mid-sentence if need be.
  addEventListener('scroll', () => {
    if (W.mode !== 'out' || moving || typing) { from = scrollY; return; }
    if (W.sit) {
      const top = W.sit.getBoundingClientRect().top;
      if (top < ceiling() + 12 || top > innerHeight) snap(); else putBubble();
    } else if (Math.abs(scrollY - from) > 220) snap();
  }, { passive: true });
  // Another project was picked: it isn't talking about that one.
  document.addEventListener('oq:explore', (e) => {
    const id = (e as CustomEvent<{ id?: string }>).detail?.id ?? '';
    if (slug && id.startsWith('project:') && id.slice(8) !== slug && W.mode === 'out' && !moving) snap();
  });
  addEventListener('resize', () => {
    body.kick();
    if (isTalking() && W.mode === 'out') { const s = settle(); if (!W.sit) { W.tx = s.x; W.ty = s.y; } }
  }, { passive: true });
  addEventListener('pointermove', (e) => {
    body.pointer.x = e.clientX; body.pointer.y = e.clientY; body.pointer.at = performance.now();
  }, { passive: true });
}
