// Where to float: the emptiest spot near the subject that fits the mark and its bubble.
import { seat, size, W } from './body.ts';

interface Box { l: number; t: number; r: number; b: number }
export interface Spot { x: number; y: number; bx: number; by: number; origin: string }

const DOCK = '[data-wf-open], [data-wf-quiet]';
const CONTROLS = 'a, button, input, summary, video, iframe';
const TEXT = 'h1, h2, h3, h4, p, li, dt, dd, figcaption, label';
const PICTURES = 'svg, img, canvas';

const box = (r: DOMRect): Box => ({ l: r.left, t: r.top, r: r.right, b: r.bottom });
const overlap = (a: Box, b: Box): number =>
  Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));

/** What's on screen and how much covering it costs: the dock and the subject most, then controls, text, pictures. */
function obstacles(subject: Element, vw: number, vh: number): [Box, number][] {
  const found: [Box, number][] = [[box(subject.getBoundingClientRect()), 4]];
  for (const e of document.querySelectorAll(`:is(main, footer, .wf-dock) :is(${CONTROLS}, ${TEXT}, ${PICTURES})`)) {
    if (e === subject || e.closest('[data-wf-bubble], [data-wf-panel], [data-wf-companion]')) continue;
    const r = e.getBoundingClientRect();
    if (!r.width || r.bottom <= 0 || r.top >= vh || r.right <= 0 || r.left >= vw) continue;
    if (!e.checkVisibility({ visibilityProperty: true })) continue;
    found.push([box(r), e.matches(DOCK) ? 12 : e.matches(CONTROLS) ? 3 : e.matches(TEXT) ? 1 : 0.4]);
  }
  return found;
}

/** The first free line under a sticky header. */
export function ceiling(): number {
  const h = document.querySelector('.site-header');
  return (h && getComputedStyle(h).position === 'sticky' ? Math.max(0, h.getBoundingClientRect().bottom) : 0) + 8;
}

/** `fixed`: the mark stays there, and only the bubble looks for room. */
export function findSpot(subject: Element, bw: number, bh: number, fixed: { x: number; y: number } | null = W.sit && seat(W.sit)): Spot {
  const h = size() * 0.62;
  const top = ceiling();
  const vw = document.documentElement.clientWidth;
  const vh = innerHeight;
  const solid = obstacles(subject, vw, vh);
  const target = solid[0]![0];
  const clampX = (v: number): number => Math.max(10, Math.min(vw - bw - 10, v));
  const clampY = (v: number): number => Math.max(top, Math.min(vh - bh - 10, v));

  const xs: number[] = [];
  const ys: number[] = [];
  if (fixed) { xs.push(fixed.x); ys.push(fixed.y); }
  else {
    for (let x = h + 6; x <= vw - h - 6; x += 24) xs.push(x);
    for (let y = top + h; y <= vh - h - 14; y += 24) ys.push(y);
  }

  let best: (Spot & { cost: number }) | null = null;
  for (const x of xs) for (const y of ys) {
    const me: Box = { l: x - h, r: x + h, t: y - h, b: y + h };
    let base = Math.hypot(Math.max(target.l - x, 0, x - target.r), Math.max(target.t - y, 0, y - target.b)) * 34;
    for (const [r, w] of solid) base += overlap(me, r) * w * 1.6;
    if (best && base >= best.cost) continue;
    const sides: [number, number, string][] = [
      [x + h - 14, clampY(y - bh * 0.6), '0% 60%'],
      [x - h + 14 - bw, clampY(y - bh * 0.6), '100% 60%'],
      [clampX(x - bw / 2), y - h + 4 - bh, '50% 100%'],
      [clampX(x - bw / 2), y + h + 10, '50% 0%'],
    ];
    for (const [bx, by, origin] of sides) {
      if (bx < 8 || bx + bw > vw - 8 || by < top || by + bh > vh - 8) continue;
      const b: Box = { l: bx, t: by, r: bx + bw, b: by + bh };
      let cost = base;
      for (const [r, w] of solid) cost += overlap(b, r) * w;
      if (!best || cost < best.cost) best = { x, y, bx, by, origin, cost };
    }
  }
  // Nothing fits both (a very short window): the mark goes above the dock, the bubble where it can.
  return best ?? { x: vw - h - 10, y: Math.max(top + h, vh - h - 90), bx: clampX(10), by: clampY(vh - bh - 90), origin: '100% 100%' };
}
