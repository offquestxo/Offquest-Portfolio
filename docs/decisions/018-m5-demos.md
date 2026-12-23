# 018 — M5: mini demos, In a hurry?, X-Ray this site

Date: 2026-12-23 · Status: built to the approved plan (`docs/drafts/m5-demos-plan.md`), waiting for Jason's review.

## Decisions
1. **The demos run the projects' own code.** The pitch detection and needle rules (Thanh Việt) and the trivia engine
   (GoodCompany&Ette) are copied unchanged into `src/islands/demos/vendor/`, with their source commits named. A test checks
   their hashes, so an edit there fails. Only small one-player drivers around them are new.
2. **Nothing loads before a press.** `scripts/build-demos.mjs` makes one file per demo with its content inside. An open demo
   needs no network. One is open at a time; closing it stops everything, the microphone included.
3. **The microphone** opens only on a press, for at most 5 seconds. Frames are read and thrown away: no recorder, no request.
   "Hear the shape" is a synthesized hum built from the needle's own targets, and is labeled as not a native speaker.
4. **The Wyrd replay retells run #10** from the public decision log, always labeled. It follows the log's order (second opinion,
   then the excerpt check on save); the plan listed them the other way round. 41/41 is shown as dossier v2's result.
5. **Trivia is one round of three questions** from the nine approved ones. "No timer" keeps speed points full.
6. **In a hurry? and X-Ray this site are links** (`#hurry`, `#xray-site`), so Back and sharing work, and `:target` shows them
   without JavaScript. X-Ray this site is a panel at the top; In a hurry? replaces the page.
7. **X-Ray this site shows only measured values.** What the browser won't share is a dash, and cached files are named as cached.
8. **The governed panel moved** from the Workshop into X-Ray this site.
9. **The deck ignores projects it passes** while it scrolls itself. They used to count as chosen for a moment, which would close
   a demo the Wayfinder had just opened on a phone.
10. **Tests use Chromium's silent audio output**, because a stalled sound device on one machine stopped the audio clock. If a
    visitor's sound is stuck the same way, the needle shows the shape silently and says so.

## Not covered
A real voice on a real iPhone, and Safari in general: Jason tries the pitch needle on the preview before merging.
