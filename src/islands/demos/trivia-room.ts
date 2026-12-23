// A room for one, around the game's own trivia engine (vendor/goodcompany). The real room is a Durable Object
// that keeps the clock, the seeded shuffles and the players; this is the part of that job one round needs.
// It decides nothing about questions or points.
import t from '../../content/demos/trivia.json';
import { makeTrivia, PER_ROUND } from './vendor/goodcompany/games/trivia.ts';
import { nextRandom, shuffle } from './vendor/goodcompany/util.ts';

export const TOTAL: number = PER_ROUND;
const YOU = 'you';

/** The parts of the engine's phone view the demo shows. */
export interface View {
  phase: 'intro' | 'vote' | 'question' | 'reveal' | 'confidence';
  qn: number;
  endsAt: number;
  duration: number;
  cat: { id: string; label: string; emoji: string };
  choices?: { id: string; label: string; emoji: string }[];
  q?: string;
  options?: string[];
  chosen?: number | null;
  streak?: number;
  answer?: number;
  gained?: number;
  correct?: boolean;
}

export interface Room {
  view(): View;
  score(): number;
  /** Milliseconds left on the question. */
  left(): number;
  vote(id: string): void;
  answer(choice: number): void;
  next(): void;
  /** Stop or restart the clock ("No timer"). */
  freeze(on: boolean): void;
  /** Fires the question's deadline if it has passed. True if it did. */
  tick(): boolean;
}

export function openRoom(clock: () => number = () => Date.now(), seed = Math.floor(Math.random() * 2 ** 32)): Room {
  let behind = 0;
  let frozenAt: number | null = null;
  const now = (): number => (frozenAt ?? clock()) - behind;
  let state = seed;
  const rng = (): number => { const [value, nextState] = nextRandom(state) as [number, number]; state = nextState; return value; };
  let deadline: { at: number; key: string } | null = null;
  // A teen, so the engine deals from its "medium" bank, where all nine questions come from.
  const you = { id: YOU, name: YOU, avatar: 0, emoji: '', color: '', age: 'teen', score: 0, connected: true, conn: YOU, team: null, lobbyQ: null, answers: [] };
  const api = {
    get now() { return now(); },
    speed: 1,
    T: (ms: number) => ms,
    rng,
    players: () => [you],
    connectedPlayers: () => [you],
    player: (id: string) => (id === YOU ? you : undefined),
    leaderboard: () => [you],
    timer: (ms: number, key: string) => { deadline = { at: now() + ms, key }; },
    clearTimers: () => { deadline = null; },
    draw: <P>(items: { payload: P }[], n: number): P[] => (shuffle(items, rng) as { payload: P }[]).slice(0, n).map((x) => x.payload),
    settings: {},
    stat: () => {},
    end: () => {},
  };
  const content = { easy: [], medium: t.questions.map((q, i) => ({ id: `q${i}`, pack: '', ageTier: 'medium', payload: q })), hard: [] };
  const game = makeTrivia({ name: 'Family Trivia', emoji: '', blurb: '', cats: t.categories, content } as never);
  const play = game.bind(game.init(api as never), api as never);
  play.start();
  play.skip?.(); // past the intro card, straight to the vote

  return {
    view: () => play.playerView(YOU) as View,
    score: () => you.score,
    left: () => Math.max(0, (play.playerView(YOU) as View).endsAt - now()),
    vote: (cat) => { play.onAction(YOU, { t: 'vote', cat }); },
    answer: (choice) => { play.onAction(YOU, { t: 'answer', choice }); },
    next: () => play.skip?.(),
    freeze(on) {
      if (on && frozenAt === null) frozenAt = clock();
      else if (!on && frozenAt !== null) { behind += clock() - frozenAt; frozenAt = null; }
    },
    tick() {
      // Voting and the reveal wait for the visitor; only a question runs out.
      if (deadline?.key !== 'reveal' || now() < deadline.at) return false;
      play.onTimer('reveal');
      return true;
    },
  };
}
