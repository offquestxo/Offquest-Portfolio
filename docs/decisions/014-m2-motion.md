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
