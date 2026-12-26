// The Ask panel: typed questions, answers and their actions, suggestion chips, tours.
import type { SiteBank } from '../../lib/wayfinder/types.ts';
import { h, must } from './dom.ts';
import { reply } from './replies.ts';
import { draftHref, perform } from './site-actions.ts';
import { getBank } from './store.ts';

const dock = must<HTMLElement>(document, '[data-wf-dock]');
const panel = must<HTMLElement>(dock, '[data-wf-panel]');
const result = must<HTMLElement>(dock, '[data-wf-result]');
const form = must<HTMLFormElement>(dock, '[data-wf-form]');
const input = must<HTMLInputElement>(form, 'input');
const opener = must<HTMLButtonElement>(dock, '[data-wf-open]');
const mark = must<SVGElement>(dock, '.wayfinder');

let returnTo: HTMLElement | null = null;
let asked = 0; // the newest question wins if answers overlap

const mood = (state: string): void => window.oqWayfinder?.set(mark, state);
export const isOpen = (): boolean => !panel.hidden;

export function open(focus: 'input' | 'panel' | 'none' = 'input'): void {
  if (panel.hidden) {
    returnTo = document.activeElement instanceof HTMLElement && !document.activeElement.contains(panel) && document.activeElement.id !== 'main' ? document.activeElement : opener;
    panel.hidden = false;
    opener.setAttribute('aria-expanded', 'true');
    document.dispatchEvent(new CustomEvent('oq:ask-open'));
    if (!result.childElementCount) void suggest();
  }
  if (focus === 'input') input.focus({ preventScroll: true });
  if (focus === 'panel') panel.focus({ preventScroll: true });
}

export function close(): void {
  if (panel.hidden) return;
  // Safari doesn't focus a clicked button; it focuses whatever is around the panel instead.
  const at = document.activeElement ?? document.body;
  const inside = panel.contains(at) || at.contains(panel);
  panel.hidden = true;
  opener.setAttribute('aria-expanded', 'false');
  asked++; // drop an answer that's still on its way
  mood('idle');
  if (dock.classList.contains('touring')) { dock.classList.remove('touring'); result.replaceChildren(); }
  if (inside) (returnTo?.isConnected ? returnTo : opener).focus({ preventScroll: true });
}

// ---- showing things ----
function chips(heading: string, ids: string[], bank: SiteBank): Node[] {
  const list = ids.flatMap((id) => {
    const a = bank.answers.find((x) => x.id === id);
    if (!a) return [];
    const b = h('button', { type: 'button', className: 'chip' }, a.question);
    b.addEventListener('click', () => { asked++; answer(a.id, bank); panel.focus({ preventScroll: true }); });
    return [h('li', {}, b)];
  });
  return list.length ? [h('p', { className: 'wf-small' }, heading), h('ul', { className: 'wf-chips' }, ...list)] : [];
}

async function suggest(): Promise<void> {
  const bank = await getBank();
  if (!result.childElementCount) result.replaceChildren(...chips(bank.ui.suggestHeading, bank.ui.suggestions, bank));
}

export function draftLink(bank: SiteBank): HTMLElement {
  return h('p', { className: 'wf-buttons' }, h('a', { className: 'btn btn-dark', href: draftHref(bank) }, bank.ui.draft));
}

function show(question: string | null, bank: SiteBank, ...body: Node[]): void {
  dock.classList.remove('touring');
  const q = question ? [h('p', { className: 'wf-small' }, `${bank.ui.youAsked} ${question}`)] : [];
  result.replaceChildren(...q, ...body);
  result.scrollTop = 0;
}

/** One prepared answer, then its action. A chip shows its own question; a typed one says what it was matched to. */
export function answer(id: string, bank: SiteBank, question: string | null = null, near: string[] = [], matched: string | null = null): void {
  const a = bank.answers.find((x) => x.id === id);
  if (!a) return;
  mood('excited');
  const over = question === null ? a.question : matched && `${bank.ui.matched} ${matched}`;
  show(
    question, bank,
    ...(over ? [h('p', { className: 'wf-small' }, over)] : []),
    h('p', { className: 'wf-answer' }, a.answer),
    ...(a.action === 'draft_intro' ? [draftLink(bank)] : []),
    ...chips(bank.ui.nearHeading, near, bank),
  );
  if (a.action) perform(a.action, (role) => startTour(role, bank));
}

export async function ask(question: string): Promise<void> {
  const n = ++asked;
  try {
    const bank = await getBank();
    if (n !== asked) return;
    const r = await reply(question, bank, {
      current: () => n === asked,
      thinking: () => { mood('thinking'); show(question, bank, h('p', { className: 'wf-thinking' }, `${bank.ui.thinking}…`)); },
      slow: (line) => result.append(h('p', {}, line)),
    });
    if (!r) return;
    mood(r.failed ? 'surprised' : 'idle');
    if (r.kind === 'answer') { answer(r.id, bank, question, r.near, r.matched); return; }
    show(
      question, bank,
      ...(r.lead ? [h('p', {}, r.lead)] : []),
      h('p', { className: 'wf-answer' }, r.text),
      ...(r.action === 'draft_intro' ? [draftLink(bank)] : []),
      ...(r.id === 'crisis' ? [] : r.near.length ? chips(bank.ui.nearHeading, r.near, bank) : chips(bank.ui.suggestHeading, bank.ui.suggestions, bank)),
    );
  } catch {
    // The bank itself didn't load, so there are no prepared words: offer the plain email link instead.
    mood('surprised');
    result.replaceChildren(h('p', {}, dock.dataset['offline'] ?? ''));
  }
}

// ---- tours ----
export function startTour(role: string, bank: SiteBank): void {
  const t = bank.tours;
  const tour = t.tours.find((x) => x.id === role);
  if (!tour) {
    const buttons = t.tours.map((x) => {
      const b = h('button', { type: 'button', className: 'btn btn-ghost' }, x.label);
      b.addEventListener('click', () => startTour(x.id, bank));
      return b;
    });
    result.append(h('p', { className: 'wf-small' }, t.choose), h('p', { className: 'wf-buttons' }, ...buttons));
    return;
  }
  let i = 0;
  // An answer that starts a tour ("Say no more.") stays above the first stop.
  const lead = result.querySelector('.wf-answer')?.cloneNode(true);
  const title = h('p', { className: 'wf-small' });
  const line = h('p', { className: 'wf-answer' });
  const extra = h('div');
  const back = h('button', { type: 'button', className: 'btn btn-ghost' }, t.back);
  const next = h('button', { type: 'button', className: 'btn btn-dark' }, t.next);
  const end = h('button', { type: 'button', className: 'btn btn-ghost' }, t.end);
  const stop = (): void => {
    const s = tour.stops[i];
    if (!s) return;
    if (i > 0) (lead as Element | undefined)?.remove();
    title.textContent = `${tour.name} · ${i + 1} / ${tour.stops.length}`;
    line.textContent = s.line;
    extra.replaceChildren(...(s.offer === 'draft_intro' ? [draftLink(bank)] : []));
    if (document.activeElement === back && i === 0) next.focus();
    // Read before hiding: browsers disagree on when a hidden button stops being the focused one.
    const onNext = document.activeElement === next || document.activeElement === document.body;
    back.hidden = i === 0;
    next.hidden = i === tour.stops.length - 1;
    if (next.hidden && onNext) end.focus();
    perform(s.action, () => {});
  };
  back.addEventListener('click', () => { i--; stop(); });
  next.addEventListener('click', () => { i++; stop(); });
  end.addEventListener('click', () => {
    show(null, bank, h('p', { className: 'wf-answer' }, t.done), ...chips(bank.ui.suggestHeading, bank.ui.suggestions, bank));
    panel.focus({ preventScroll: true });
  });
  result.replaceChildren(...(lead ? [lead] : []), title, line, extra, h('p', { className: 'wf-buttons' }, next, back, end));
  dock.classList.add('touring');
  stop();
  next.focus({ preventScroll: true });
}

// ---- wiring ----
export function setup(): void {
  const submit = (field: HTMLInputElement, focus: 'panel' | 'none'): void => {
    const q = field.value.trim();
    if (!q) { field.focus(); return; }
    field.value = '';
    open(focus);
    // On a touch screen, put the keyboard away so the answer has room.
    if (matchMedia('(pointer: coarse)').matches) panel.focus({ preventScroll: true });
    void ask(q);
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); submit(input, 'none'); });
  const hero = document.querySelector<HTMLFormElement>('[data-wf-hero-ask]');
  hero?.addEventListener('submit', (e) => { e.preventDefault(); submit(must<HTMLInputElement>(hero, 'input'), 'panel'); });

  opener.addEventListener('click', () => (isOpen() ? close() : open()));
  must(dock, '[data-wf-close]').addEventListener('click', close);
  panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });

  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'k' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
    e.preventDefault();
    // The companion's bubble takes it first if it's waiting for an answer (visits.ts).
    if (panel.hidden && !document.dispatchEvent(new CustomEvent('oq:ask-shortcut', { cancelable: true }))) return;
    if (dock.classList.contains('touring')) void getBank().then((bank) => { show(null, bank, ...chips(bank.ui.suggestHeading, bank.ui.suggestions, bank)); open(); });
    else open();
  });
  if (!/Mac|iPhone|iPad/.test(navigator.platform)) {
    document.querySelectorAll<HTMLElement>('[data-wf-shortcut]').forEach((k) => { k.textContent = k.dataset['other'] ?? ''; });
  }

  // Hero chips that are site actions ("Take the tour", "Open an X-Ray").
  document.querySelectorAll<HTMLElement>('[data-wf-action]').forEach((b) => b.addEventListener('click', () => {
    const action = b.dataset['wfAction'] ?? '';
    if (!action.startsWith('start_tour')) { perform(action, () => {}); return; }
    void getBank().then((bank) => {
      open('panel');
      show(null, bank);
      perform(action, (role) => startTour(role, bank));
    });
  }));
}
