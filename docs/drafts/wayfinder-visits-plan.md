# The Wayfinder's visits: plan

Status: built, 2026-12-22 (decision 017). Branch `wayfinder-visits`, one PR. Reference: Jason's movement demo (`index.html`, not in the repo).

## What gets built

| File | Job |
|---|---|
| `src/islands/wayfinder/body.ts` | The one companion: springs, float, tilt, needle, drawing in and out. Its loop stops when it's docked and still. |
| `place.ts` | Finds the emptiest spot near the subject that fits the mark and its bubble. Avoids controls first, then text. |
| `visits.ts` | Arrivals, exits, surprises, the bubble, and the talk about a project. |
| `budget.ts` | 6 unprompted lines a visit, 40 s apart, no repeats. |
| `companion.ts` | What it notices, and whether there's room to say so. |
| `replies.ts` | One question in, one approved reply out: screens, exact match, matcher. The panel and the bubble share it. |
| `src/content/wayfinder/visits.json` | Lead-ins by project, and button labels. Checked at build: every answer is live and every part exists. |

Also fixed here: "Pause the Wayfinder" stopped the loops but left the needle following the cursor. Paused now means still.

## Where the demo conflicts with SPEC or our budgets

None is a blocker.

1. **Lead-ins compete with M4's project lines.** Six lines, 40 s apart, would mostly go to "Ooh. This one's interesting." So a project's hover and "opened" lines wait until its lead-in has been said.
2. **The welcome uses the first slot,** so the first lead-in can't come sooner than 40 s after it. A visitor who arrives on a deep link gets no welcome, so the lead-in can come first.
3. **The real page has no list of parts on show.** "Go on" opens the project's X-Ray at the matching part.
4. **The demo moves its bubble with `left` and `top`,** which counts as layout shift. Ours moves with transforms.
5. **The demo's fonts come from Google.** Ours are self-hosted (CSP).
6. **The demo's bubble is at the end of the page for a keyboard.** ⌘K / Ctrl+K goes to it while it's open, and to the Ask panel otherwise.
7. **SPEC 8.2 and the guide say Quiet keeps the movement.** Both change.
8. **Blueprint glitch colors and the disc behind the ring** use tokens. The disc is only a backing, so the mark reads over text; the geometry doesn't change.
9. **Tours stay in the Ask panel.** An answer that starts a tour hands over to it.
