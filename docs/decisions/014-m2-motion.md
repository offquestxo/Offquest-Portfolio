# 014 — M2 motion: scope and choices

Approved by Jason on 2026-12-17 ("Approved, start M2").

## Scope
SPEC 11 M2: Wayfinder states, finds north, cursor tracking, bearing odometer, interactions 1–6, 10, 12–14, textures, count-ups, signature, greeting cycle, dark theme toggle. Speech bubbles, tours, the Ask bar and welcome back stay in M4–M5; the X-Ray panel and its scan line in M3.

## Choices
1. **Targets that arrive later.** Finds north settles on the "Play a game" chip (the only hero chip today), which pulses twice. Needle hover (#1) and magnetic pull (#3) go on Email Jason and the hero chips. The idle moment (#12) waits for the Ask bar in M4. When the tour chip lands in M4, finds north retargets to it.
2. **ASL in the greeting.** The open-hand icon from the v4 mockup, labelled "Hello in ASL" (it was already in Jason's design, so it is used instead of drawing a new one).
3. **Dark theme.** Built from the existing night tokens; orange text uses `--orange-night-text`. It follows the system setting until the visitor uses the toggle, then the choice is kept in `localStorage`. A tiny external script in `<head>` sets the theme before first paint (no inline script, so the CSP is unchanged).
4. **Weighted switch (#4).** Built now as the theme toggle; M3 reuses it for the X-Ray.
5. **Signature.** A left-to-right reveal (`clip-path`, the mockup's timing), not path drawing: the script font stays live text and no build-time font tool is added.
6. **Pronunciation.** The text pronunciation stays visible next to the name (not hover-only: SPEC 9 rules out hover-only information); a Play button appears only when `public/audio/name.mp3` exists (build-time check).

## Motion rules kept everywhere
- Under `prefers-reduced-motion: reduce` every animation is off and the end state shows; the needle stops tracking the cursor.
- Continuous motion (hero float, rings) has a Pause control, like the pitch illustration and the Arcade attract mode (WCAG 2.2.2). Short one-off motions (under 5 s) need none.
- Pointer effects use one `requestAnimationFrame` loop and passive listeners, and only write CSS custom properties.
- No layout shift: everything animates `transform`, `opacity` or `clip-path`.

## Dark theme tokens (built)
Page tokens (`--ivory`, `--ink`, `--line`, `--orange-text`…) flip under `[data-theme='dark']`. Surfaces that are dark in both themes (the Arcade, the Verify and evidence cards, dark buttons, the video Play button, the skip link) now use semantic tokens, `--surface-dark` / `--surface-line` / `--on-dark`, so they don't turn light. Orange fills behind white text use `--orange-fill-hover` / `--orange-fill-press`, which stay dark enough for AA in both themes. Without JavaScript the page is light and the switch is hidden. axe runs on every route in both themes.

## Also in M2 (2026-12-18)
- **Video & animation moves up**, between Work and Arcade, as its own `h2` section (`#video`), so visitors see Jason on camera early (Jason's call). It isn't a compass stop: the header nav and the odometer keep their five sections. The Short's poster (from the content PR) comes along.
- **CLS 0 on every load.** About 1 load in 4 on desktop shifted ~0.05 (on production too): when the browser painted before the deferred scripts ran, the Work dial jumped up as `work-dial.js` stacked the panels into one cell, and again as `previews.js` stacked the flip card's faces. Both layouts now apply from first paint under `html.js`, which `theme.js` sets in `<head>`. Without JS, every panel and both faces are listed, as before.

## Acceptance (local build, 2026-12-18)
- 209 Playwright tests passed: motion, reduced-motion end states, touch tap equivalents, keyboard walkthrough, no-JS, axe in both themes on every route.
- Pointer tracking: p95 frame 16.7 ms, no long tasks.
- CLS exactly 0: 72 fresh loads (4 pages × desktop, phone, dark × 6).
- Lighthouse mobile: Performance 99–100, Accessibility, Best Practices and SEO 100; LCP 1.1 s; TBT 0–100 ms.
- Homepage JS: 16.1 KB gzip (budget 60 KB).
- 360 px: no horizontal overflow, no console errors, on all 8 routes in both themes.
