# 017 — The Wayfinder's visits

Date: 2026-12-22 · Status: built, waiting for Jason's approval. Amends SPEC 8.2 and decision 016 (point 9).

## Context
M4's companion was a mark that sat in the corner with a bubble above it. Jason approved a movement demo in which the mark
itself comes out, offers a detail about the project on screen, answers questions and leaves.

## Decisions
1. **One companion.** The dock's mark is the thing that moves; its button stays behind as an empty ring that opens the Ask panel.
2. **Quiet stops visits too**, not just words, and has a visible switch beside the dock. It is the pause control for this
   movement (WCAG 2.2.2), and is remembered. The hero's "Pause the Wayfinder" stops every mark on the page, the companion and its
   visits included, until Play or a reload (Jason, 2026-12-22: to a visitor there is one Wayfinder). It used to stop only the
   hero's loops and leave the needle following the cursor.
3. **Lead-ins come first.** Six lines a visit, 40 s apart, would mostly go to small talk. While a project on screen still has
   its lead-in to say, hover and chatter lines wait. Errors and X-Ray lines don't.
4. **Someone who follows a link to a section or project gets no welcome**, so that project's lead-in can be the first thing they hear.
5. **"Go on" opens the X-Ray** at the part named in `visits.json`, not at the answer's own action: the bubble points at that part.
6. **One path for questions.** The panel and the bubble both call `replies.ts`: same screens, same matcher, same refusals.
7. **Replies don't spend the budget.** Dodging, "Not now", definitions and "Quiet off" all answer something the visitor did.
8. **⌘K / Ctrl+K goes to the bubble** when it has something to press, because it sits at the end of the page's tab order.
   Pressed again, or at any other time, it opens the Ask panel.
9. **Springs in `requestAnimationFrame`, no library.** The loop runs only while the mark is out or settling. Everything is placed
   with transforms, so a visit adds no layout shift.
10. **A white (or dark-theme) disc sits behind the ring** so the mark reads over text. The geometry is unchanged.
