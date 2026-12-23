// The six tone shapes for "Hear the shape". Each one moves by exactly what the app's needle treats as the
// centre (the targets inside toneDeflection, vendor/thanhviet/pitch.ts), so the hum shows what "about right" is.
import { hasMidBreak, toneDeflection } from './vendor/thanhviet/pitch.ts';

export type Tone = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang';
export interface Point { tMs: number; hz: number | null }
interface Shape {
  ms: number;
  /** [share of the time, semitones from the start] */
  points: [number, number][];
  /** A silent gap, as shares of the time (the break in ngã). */
  gap?: [number, number];
}

const START_HZ = 180;

// The needle compares the middle of the first and last fifths, so each line travels a little past its target.
export const SHAPES: Record<Tone, Shape> = {
  ngang: { ms: 900, points: [[0, 0], [1, 0]] },
  huyen: { ms: 900, points: [[0, 0], [1, -3.1]] },
  sac: { ms: 900, points: [[0, 0], [0.3, 0], [1, 7.6]] },
  hoi: { ms: 1000, points: [[0, 0], [0.15, 0], [0.55, -3], [1, -0.5]] },
  nga: { ms: 1000, points: [[0, 0], [0.4, 1], [0.6, 3.5], [1, 6.8]], gap: [0.42, 0.58] },
  nang: { ms: 260, points: [[0, 0], [1, -0.7]] },
};

export function hzAt(tone: Tone, share: number): number | null {
  const { points, gap } = SHAPES[tone];
  if (gap && share > gap[0] && share < gap[1]) return null;
  let st = points.at(-1)?.[1] ?? 0;
  for (let i = 1; i < points.length; i++) {
    const [t0, s0] = points[i - 1]!;
    const [t1, s1] = points[i]!;
    if (share <= t1) { st = s0 + ((share - t0) / (t1 - t0)) * (s1 - s0); break; }
  }
  return START_HZ * 2 ** (st / 12);
}

/** The whole shape as a pitch trace, one point every 25 ms. */
export function traceOf(tone: Tone): Point[] {
  const { ms } = SHAPES[tone];
  return Array.from({ length: Math.floor(ms / 25) + 1 }, (_, i) => ({ tMs: i * 25, hz: hzAt(tone, (i * 25) / ms) }));
}

export const needleFor = (tone: Tone, trace: Point[]): number | null =>
  toneDeflection(tone, trace, hasMidBreak(trace)) as number | null;

export type Side = 'left' | 'centre' | 'right';
/** The app's own green zone (tuner-practice.tsx): within 0.17 of the centre. */
export const sideOf = (needle: number): Side => (needle < -0.17 ? 'left' : needle > 0.17 ? 'right' : 'centre');
