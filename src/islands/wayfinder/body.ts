// The companion's body: one mark, moved by springs. This file only knows how to move; when and why
// is visits.ts. The loop runs while it's out, and stops when it's docked and still.
import { must } from './dom.ts';
import { reduced } from './store.ts';

export type Mode = 'home' | 'out' | 'away';

const dock = must<HTMLElement>(document, '[data-wf-dock]');
export const el = must<HTMLButtonElement>(dock, '[data-wf-companion]');
export const home = must<HTMLButtonElement>(dock, '[data-wf-open]');
const shadow = must<HTMLElement>(el, '[data-wf-shadow]');
const tiltBox = must<HTMLElement>(el, '[data-wf-tilt]');
export const mark = must<SVGSVGElement>(el, '.wayfinder');
const needle = must<SVGGElement>(mark, '.needle');
const drawn = {
  disc: must<SVGElement>(mark, '.wf-disc'),
  ring: must<SVGElement>(mark, '.ring'),
  needle: must<SVGElement>(mark, '.wf-point'),
  hub: must<SVGElement>(mark, '.hub'),
};
drawn.ring.setAttribute('pathLength', '100'); // so the ring can draw itself from 0 to 100

/** The mark in the dock, as a share of its size when it's out. */
export const HOME_SCALE = 0.44;
const small = matchMedia('(max-width: 759px)');
export const size = (): number => (small.matches ? 84 : 112);

/** Position (px), velocity, target; scale; needle angle (45 = south-east); tilt. */
export const W = {
  x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0,
  s: 1, vs: 0, ts: 1,
  a: 45, va: 0, rest: 45,
  tilt: 0, lean: 0, talk: 0,
  /** Spring stiffness and damping; 0 = the usual glide. */
  k: 0, c: 0,
  mode: 'away' as Mode,
  /** What the needle points at. */
  look: null as Element | 'pointer' | null,
  /** A heading it's sitting on; it moves with the page. */
  sit: null as Element | null,
};
export const pointer = { x: innerWidth / 2, y: innerHeight / 2, at: -Infinity };

let raf = 0;
let last = 0;
export function kick(): void {
  if (raf) return;
  last = performance.now();
  raf = requestAnimationFrame(tick);
}

export function setMode(mode: Mode): void {
  W.mode = mode;
  el.dataset['mode'] = mode;
  // In the dock the Ask button is the control; the mark is only a picture on top of it.
  if (mode !== 'out' && document.activeElement === el) home.focus({ preventScroll: true });
  el.inert = mode !== 'out';
  home.classList.toggle('in', mode === 'home');
  kick();
}

const middle = (r: DOMRect): { x: number; y: number } => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const homeAt = (): { x: number; y: number } => middle(home.getBoundingClientRect());
/** Where it sits on a heading. */
export const seat = (heading: Element): { x: number; y: number } => {
  const r = heading.getBoundingClientRect();
  return { x: r.left + Math.min(r.width - 30, r.width * 0.72), y: r.top - size() * 0.3 };
};

function aim(): number {
  let t: { x: number; y: number } | null = null;
  if (W.look === 'pointer') { if (performance.now() - pointer.at < 4000) t = pointer; }
  else if (W.look?.isConnected) t = middle(W.look.getBoundingClientRect());
  return t ? (Math.atan2(t.y - W.y, t.x - W.x) * 180) / Math.PI : W.rest;
}

function tick(now: number): void {
  raf = 0;
  const dt = Math.min(0.032, (now - last) / 1000) || 0.016;
  last = now;
  const calm = reduced.matches;

  if (W.mode === 'home') {
    const h = homeAt();
    W.tx = h.x + 1.5; W.ty = h.y + 1.5; // the needle's long end makes it look off-centre otherwise
  } else if (W.sit?.isConnected) {
    const s = seat(W.sit);
    W.tx = W.x = s.x; W.ty = W.y = s.y; W.vx = W.vy = 0;
  }
  const want = W.a + ((((aim() - W.a) % 360) + 540) % 360) - 180; // the short way round

  if (calm) {
    W.x = W.tx; W.y = W.ty; W.s = W.ts; W.a = want;
    W.vx = W.vy = W.vs = W.va = 0;
  } else {
    const docked = W.mode === 'home';
    const k = docked ? 70 : W.k || 42;
    const c = docked ? 13 : W.c || 8.6;
    W.vx += (k * (W.tx - W.x) - c * W.vx) * dt; W.x += W.vx * dt;
    W.vy += (k * (W.ty - W.y) - c * W.vy) * dt; W.y += W.vy * dt;
    W.vs += (120 * (W.ts - W.s) - 15 * W.vs) * dt; W.s += W.vs * dt;
    W.va += (110 * (want - W.a) - 11 * W.va) * dt; W.a += W.va * dt;
  }

  // The bob, a tilt into the direction it moves, and a stretch with speed.
  const floating = W.mode === 'out' && !W.sit && !calm;
  const t = now / 1000;
  const bobY = floating ? Math.sin(t * 2.1) * 7 : 0;
  const bobX = floating ? Math.sin(t * 1.15) * 5 : 0;
  W.talk *= Math.exp(-dt * 9);
  const tilt = calm ? 0 : Math.max(-24, Math.min(24, W.vx * 0.035)) + (floating ? Math.sin(t * 1.15 + 0.6) * 3 : 0) + W.lean;
  W.tilt += (tilt - W.tilt) * Math.min(1, dt * 10);
  const stretch = calm ? 0 : Math.min(0.16, Math.hypot(W.vx, W.vy) / 5200);
  const m = size();
  el.style.transform = `translate(${W.x + bobX - m * 0.46}px, ${W.y + bobY - m * 0.46}px) scale(${W.s})`;
  tiltBox.style.transform = `rotate(${W.tilt}deg) scale(${1 - stretch + W.talk * 0.05}, ${1 + stretch - W.talk * 0.05})`;
  needle.style.transform = `rotate(${W.a - 45}deg)`;
  shadow.style.opacity = W.mode === 'home' || W.sit ? '0' : String(0.85 - bobY * 0.03);
  shadow.style.transform = `scale(${1 + bobY * 0.012})`;

  const still = Math.abs(W.vx) + Math.abs(W.vy) + Math.abs(W.va) < 0.4 && Math.abs(want - W.a) < 0.5
    && Math.abs(W.vs) < 0.01 && Math.abs(W.tilt) < 0.05 && Math.abs(W.tx - W.x) + Math.abs(W.ty - W.y) < 0.5;
  if (W.mode === 'out' || (W.mode === 'home' && !still)) raf = requestAnimationFrame(tick);
}

// ---- drawing itself: a dot, the ring, the needle ----
const play = (part: SVGElement, frames: Keyframe[], options: KeyframeAnimationOptions): void => {
  part.animate(frames, { fill: 'backwards', ...options });
};
/** Undo a drawOut, so it can be seen again. */
export function clean(): void {
  for (const p of [...Object.values(drawn), el]) p.getAnimations().forEach((a) => { if (!(a instanceof CSSAnimation)) a.cancel(); });
}
const SCALE_IN = [{ transform: 'scale(0)' }, { transform: 'scale(1)' }];
export function drawIn(): void {
  clean();
  if (reduced.matches) { el.animate([{ opacity: 0 }, { opacity: 1 }], 300); return; }
  play(drawn.disc, SCALE_IN, { duration: 420, delay: 130, easing: 'cubic-bezier(.2,.7,.2,1)' });
  play(drawn.ring, [{ strokeDasharray: '0 100' }, { strokeDasharray: '100 0' }], { duration: 480, delay: 130, easing: 'cubic-bezier(.5,0,.2,1)' });
  play(drawn.needle, SCALE_IN, { duration: 420, delay: 330, easing: 'cubic-bezier(.3,1.8,.5,1)' });
  play(drawn.hub, [{ transform: 'scale(0)' }, { transform: 'scale(2.4)', offset: 0.6 }, { transform: 'scale(1)' }], { duration: 330 });
  W.a -= 720; W.va = 1500; // the needle spins, overshoots and settles
}
/** Close to a dot. Resolves on its own time: see OUT_MS. */
export const OUT_MS = 440;
export function drawOut(): void {
  if (reduced.matches) { el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'both' }); return; }
  play(drawn.needle, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.3 }, { transform: 'scale(0)' }], { duration: 210, fill: 'both' });
  play(drawn.ring, [{ strokeDasharray: '100 0' }, { strokeDasharray: '0 100' }], { duration: 240, delay: 90, fill: 'both' });
  play(drawn.disc, [{ transform: 'scale(1)' }, { transform: 'scale(0)' }], { duration: 230, delay: 110, fill: 'both' });
  play(drawn.hub, [{ transform: 'scale(1)' }, { transform: 'scale(2.2)', offset: 0.7 }, { transform: 'scale(0)' }], { duration: 430, fill: 'both' });
}

/** Be somewhere at once, at rest. */
export function place(x: number, y: number, scale = 1): void {
  W.x = W.tx = x; W.y = W.ty = y;
  W.vx = W.vy = W.vs = 0;
  W.s = W.ts = scale;
  W.k = W.c = 0;
}
/** Appear in the dock. */
export function toDock({ draw = true } = {}): void {
  const h = homeAt();
  W.sit = null; W.look = null; W.lean = W.tilt = 0;
  place(h.x + 1.5, h.y + 1.5, HOME_SCALE);
  setMode('home');
  clean();
  if (draw && !reduced.matches) drawIn();
}
/** Head for the dock; the caller docks it when it gets there. */
export function towardsDock(): void {
  const h = homeAt();
  W.k = 60; W.c = 11;
  W.tx = h.x; W.ty = h.y; W.ts = HOME_SCALE;
}
export function dockSquash(): void {
  if (reduced.matches) return;
  home.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16, .86)' }, { transform: 'scale(.95, 1.06)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
}
