// GoodCompany&Ette: one round of Family Trivia, the TV and a phone side by side. Questions, order, clock and
// points come from the game's own engine through trivia-room.ts; this file only draws them.
import t from '../../content/demos/trivia.json';
import { fill, h } from './dom.ts';
import { openRoom, type Room, TOTAL } from './trivia-room.ts';
import type { Mount } from './types.ts';

const LETTERS = 'ABCD';

export const mount: Mount = (body) => {
  let room: Room = openRoom();
  let right = 0;
  let over = false;
  let ticker = 0;

  const tv = h('div', { className: 'tr-tv' });
  const phone = h('div', { className: 'tr-phone' });
  const live = h('p', { className: 'visually-hidden' });
  live.setAttribute('role', 'status');
  const timerSwitch = h('button', { type: 'button', className: 'tr-switch oq-switch' }, h('span', { className: 'track' }, h('span', { className: 'knob' })), t.noTimer);
  timerSwitch.setAttribute('role', 'switch');
  timerSwitch.setAttribute('aria-checked', 'false');
  const untimed = (): boolean => timerSwitch.getAttribute('aria-checked') === 'true';
  timerSwitch.addEventListener('click', () => {
    timerSwitch.setAttribute('aria-checked', String(!untimed()));
    room.freeze(untimed());
    clock();
  });

  const region = (label: string, inside: HTMLElement): HTMLElement => {
    const s = h('section', {}, h('p', { className: 'dm-label' }, label), inside);
    s.setAttribute('aria-label', label);
    return s;
  };
  body.append(
    h('div', { className: 'tr-table' }, region(t.tv, tv), region(t.phone, phone)), live,
    h('div', { className: 'tr-foot' }, timerSwitch, h('p', { className: 'dm-small' }, `${t.noTimerNote} ${t.rules}`)),
  );

  const bar = h('span', { className: 'tr-bar' });
  const seconds = h('span', { className: 'tr-secs' });
  function clock(): void {
    const v = room.view();
    if (v.phase !== 'question') return;
    bar.style.transform = `scaleX(${untimed() ? 1 : room.left() / v.duration})`;
    seconds.textContent = untimed() ? t.noTimerTv : fill(t.seconds, { n: Math.ceil(room.left() / 1000) });
  }
  const press = (label: string, go: () => void, className: string): HTMLButtonElement => {
    const b = h('button', { type: 'button', className }, label);
    b.addEventListener('click', go);
    return b;
  };
  const score = (): HTMLElement => h('p', { className: 'tr-score' }, `${t.score} `, h('strong', {}, room.score().toLocaleString('en-US')));

  /** Draw where the engine is now. `focus` moves the keyboard to the new screen's heading (after a press). */
  function draw(focus = true): void {
    const v = room.view();
    tv.classList.toggle('tr-asking', !over && v.phase === 'question');
    let head: HTMLElement;
    if (over) {
      head = h('h4', {}, t.done);
      tv.replaceChildren(head, h('p', { className: 'tr-big' }, room.score().toLocaleString('en-US')), h('p', {}, fill(t.doneLine, { right, total: TOTAL })));
      phone.replaceChildren(press(t.again, restart, 'btn btn-primary'));
    } else if (v.phase === 'vote') {
      head = h('h4', {}, t.vote);
      tv.replaceChildren(head, h('p', {}, t.voteTv));
      phone.replaceChildren(...(v.choices ?? []).map((c) => {
        const b = press(c.label, () => { room.vote(c.id); draw(); }, 'tr-option');
        const mark = h('span', {}, c.emoji);
        mark.setAttribute('aria-hidden', 'true');
        b.prepend(mark);
        return b;
      }));
    } else {
      const reveal = v.phase === 'reveal';
      const options = v.options ?? [];
      head = h('h4', {}, v.q ?? '');
      const list = h('ul', { className: 'tr-answers' }, ...options.map((o, i) =>
        h('li', { className: reveal ? (i === v.answer ? 'right' : i === v.chosen ? 'wrong' : 'dim') : '' }, h('span', {}, LETTERS[i] ?? ''), o)));
      const parts: HTMLElement[] = [h('p', { className: 'tr-meta' }, `${fill(t.question, { n: v.qn, total: TOTAL })} · ${v.cat.label}`), head, list];
      if (reveal) {
        const said = v.correct ? fill(t.correct, { n: v.gained ?? 0 }) : v.chosen === null ? t.late : t.wrong;
        const answer = fill(t.answerWas, { answer: options[v.answer ?? 0] ?? '' });
        const line = [said, ...(v.correct ? ((v.streak ?? 0) > 1 ? [fill(t.streak, { n: v.streak ?? 0 })] : []) : [answer])].join(' · ');
        parts.push(h('p', { className: 'tr-said' }, line), score());
        live.textContent = line;
        const last = v.qn >= TOTAL;
        phone.replaceChildren(press(last ? t.finish : t.next, () => { if (last) over = true; else room.next(); draw(); }, 'btn btn-primary'));
        if (focus) phone.querySelector('button')?.focus({ preventScroll: true });
        tv.replaceChildren(...parts);
        return;
      }
      parts.push(h('p', { className: 'tr-clock' }, bar, seconds));
      tv.replaceChildren(...parts);
      phone.replaceChildren(...options.map((o, i) => {
        const b = press(o, () => { room.answer(i); settle(); }, 'tr-option');
        const mark = h('span', {}, LETTERS[i] ?? '');
        mark.setAttribute('aria-hidden', 'true');
        b.prepend(mark);
        return b;
      }));
      clock();
    }
    head.tabIndex = -1;
    if (focus) head.focus({ preventScroll: true });
  }
  function settle(): void {
    if (room.view().correct) right++;
    draw();
  }
  function restart(): void {
    room = openRoom();
    room.freeze(untimed());
    right = 0;
    over = false;
    draw();
  }

  draw(false);
  ticker = window.setInterval(() => {
    if (over) return;
    if (room.tick()) draw(phone.contains(document.activeElement) || tv.contains(document.activeElement));
    else clock();
  }, 200);
  return () => clearInterval(ticker);
};
