# 013 — Arcade cabinets, coins and easter eggs

Date: 2026-12-17 · Milestone: M1.5

## Decision
- **Cabinets.** Each Arcade game sits in a CRT cabinet: a marquee, a screen with scanlines and glass glow, and a control deck with a coin slot.
- **Attract mode.** A blinking "INSERT COIN" (0.5 Hz, well under any flash threshold) and a slow scan sweep. They are pure CSS animations, so one **Pause attract mode** button pauses both. Under reduced motion nothing moves and the button is hidden.
- **INSERT COIN**
  - touch grass: the existing link to offquest.dev (new tab). That is the only way the Arcade leaves the site.
  - GoodCompany&Ette: a toggle button that plays its clip (`goodcompany-ette.mp4`, added 2026-12-18; before that it showed "Launches spring 2027" on the screen). Pressing it again pauses the clip. If the browser can't play the video, the screen shows "Launches spring 2027" instead. That stays the game's status text everywhere, and without JavaScript the status pill shows it.
- **No sound.** Nothing in the Arcade plays audio, which keeps "sound off by default" trivially true. The clips are muted `<video>` loops with controls and no audio track.

## Coins (Bonus round)
- Coins are earned by exploring, once each:
  - moving to each Work project on the dial (6);
  - opening a "hard part & numbers" layer;
  - flipping the InterpHQ card;
  - switching the Georgia map to broadband.
- That is 9 coins at most. The thresholds live in `src/content/arcade.json`: the chess puzzle at 3, the coffee card at 6.
- The dial announces a visitor's swap with a DOM event (`oq:explore`). The first paint never counts.
- State is a list of source ids in `localStorage["offquest:arcade-coins"]`. There are no cookies, no network calls and no analytics events. **Forget my coins** clears it. If storage is blocked, coins last for the visit only.
- The Bonus round needs JavaScript, so it ships hidden and the script reveals it.
- Locked eggs are real buttons with `aria-disabled`. They stay focusable and say how many more coins are needed.

## Easter eggs
- **Chess puzzle:** a mate in one (White Kg1 Re1 Bb2, pawns f2 g2 h2; Black Kg8 Ra7, pawns f7 g7 h7). Re8# is the only mating move; the schema requires exactly one. The board is an SVG with a full text description, and the answer is picked from four move buttons. It makes no claim about Jason.
- **Coffee card:** how Jason brews, from project-facts. No tip or payment link (a test checks there are no links).

## Tests
`tests/arcade.spec.ts` checks:
- no requests to other hosts before INSERT COIN, and no requests at all during coin events;
- persistence and Forget;
- locks;
- the puzzle;
- INSERT COIN;
- Pause and reduced motion;
- no-JS;
- axe with everything open.
