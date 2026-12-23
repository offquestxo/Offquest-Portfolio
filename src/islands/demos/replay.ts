// Wyrd Engine: a real run, retold step by step from the public decision log. Every word and number is in
// content/demos/wyrd-replay.json; nothing here adds a log line, a time or a result.
import t from '../../content/demos/wyrd-replay.json';
import { fill, h, reducedMotion } from './dom.ts';
import type { Mount } from './types.ts';

const STEP_MS = 3800;
type Step = (typeof t.steps)[number];

export const mount: Mount = (body) => {
  const total = t.steps.length;
  const gateAt = t.steps.findIndex((s) => 'gate' in s && s.gate);
  let at = 0;
  let approved = false;
  let paused = false;
  let timer = 0;

  const list = h('ol', { className: 'rp-steps' });
  const where = h('p', { className: 'dm-label' });
  const live = h('p', { className: 'visually-hidden' });
  live.setAttribute('role', 'status');
  const button = (label: string, go: () => void, kind = 'btn-ghost'): HTMLButtonElement => {
    const b = h('button', { type: 'button', className: `btn ${kind}` }, label);
    b.addEventListener('click', go);
    return b;
  };
  const next = button(t.next, () => step(at + 1), 'btn-primary');
  const pause = button(t.pause, () => { paused = !paused; sync(); });
  const skip = button(t.skip, () => { approved = true; step(total - 1); });
  const restart = button(t.restart, () => { approved = false; paused = false; list.replaceChildren(); at = 0; show(0); });
  const approve = button(t.approve, () => { approved = true; step(gateAt + 1); }, 'btn-primary');
  const gate = h('div', { className: 'rp-gate' }, h('p', {}, t.waiting), approve);

  body.append(h('div', { className: 'rp-head' }, where, h('p', { className: 'dm-label' }, t.date)), list, live, h('div', { className: 'dm-buttons' }, next, pause, skip, restart));

  function card(s: Step): HTMLLIElement {
    const li = h('li', {}, h('h4', {}, s.title));
    if ('code' in s && s.code) li.append(h('p', { className: 'rp-code' }, s.code));
    if ('counts' in s && s.counts) {
      li.append(h('ul', { className: 'rp-counts' }, ...s.counts.map(([name, n]) => h('li', {}, String(name), ' ', h('strong', {}, `×${n}`)))));
    }
    for (const l of s.lines) li.append(h('p', {}, l));
    if ('result' in s && s.result) li.append(h('p', { className: 'rp-result' }, h('strong', {}, s.result.value), ' ', s.result.label));
    return li;
  }

  /** Show step n, filling in any it passes. */
  function step(n: number): void {
    if (n >= total || (n > gateAt && !approved)) return;
    const had = document.activeElement;
    while (at < n) show(++at);
    // The pressed button may have gone; keep the keyboard where the controls are.
    if (had && body.contains(had) === false) (next.hidden ? restart : next).focus({ preventScroll: true });
    else if (had instanceof HTMLElement && had.hidden) restart.focus({ preventScroll: true });
  }
  function show(n: number): void {
    const s = t.steps[n]!;
    const li = card(s);
    gate.remove();
    if (n === gateAt && !approved) li.append(gate);
    if (n === gateAt + 1 && approved) list.lastElementChild?.append(h('p', { className: 'rp-ok' }, t.approved));
    list.append(li);
    live.textContent = `${s.title}. ${s.lines.join(' ')}${'result' in s && s.result ? ` ${s.result.value} ${s.result.label}` : ''}`;
    if (!reducedMotion()) li.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
    sync();
  }
  function sync(): void {
    clearTimeout(timer);
    const end = at === total - 1;
    const waiting = at === gateAt && !approved;
    where.textContent = fill(t.stepOf, { n: at + 1, total });
    next.hidden = end || waiting;
    skip.hidden = end;
    pause.hidden = end || waiting || reducedMotion(); // nothing advances by itself under reduced motion
    pause.textContent = paused ? t.play : t.pause;
    if (!end && !waiting && !paused && !reducedMotion()) timer = window.setTimeout(() => step(at + 1), STEP_MS);
  }

  show(0);
  return () => clearTimeout(timer);
};
