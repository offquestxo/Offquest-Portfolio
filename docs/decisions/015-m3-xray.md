# 015 — M3: the X-Ray is the expansion

Date: 2026-12-18 · Status: built (plan approved by Jason the same day; the plan and content drafts are in `docs/drafts/m3-xray-plan.md`)

## Context
SPEC M3 asks for card expansion with `#work/<slug>` and Back, an X-Ray for all six projects from `xray.json`,
a scan-line transition and deep links to parts. Since M1.5 the Work dial already selects a project and owns
`#work/<slug>`, and each panel had a "The hard part & numbers" disclosure, which SPEC said the M3 X-Ray would fill.

## Decisions
1. **The X-Ray replaces the disclosure.** Each panel gets an X-Ray switch (the M2 weighted switch, now shared as
   `.oq-switch` in global.css). Turning it on runs the scan line and reveals the v4 mockup's blueprint: heading, flow,
   clickable parts (tech · title · metric), the chosen part's "what it does" and "why it's built this way", the hard part.
   The story and Numbers that the disclosure held sit below the blueprint.
2. **It opens full width, right under the dial and its panel**, not inside the panel. From 1280 px up the panel is
   a 448 px column beside the dial; a blueprint there was a 2,500 px strip and pushed the centred dial down.
   It also keeps phone deck slides short. The switch's `aria-controls` points at the region; focus moves into it.
3. **Addresses and history.** `#work/<slug>/xray` (default part) and `#work/<slug>/xray/<part>`. Opening pushes one
   history entry; picking a part replaces it, so one Back always closes. Switching projects closes the X-Ray
   (the dial fires `oq:panel-leave`). The dial accepts the longer addresses and leaves them alone.
4. **Focus.** On open, to the blueprint heading (`tabindex="-1"`); on close (switch, Escape, Back) back to the switch.
   Chrome moves focus to `<body>` during a Back navigation before `hashchange`, so "was focus inside" is tracked on `focusin`.
5. **Lazy loading.** Each blueprint is a static fragment, `/xray/<slug>/` (Astro page, no layout, no styles: the CSS is
   global in `src/styles/xray.css`), fetched on first open and cached; hovering or focusing a switch warms it.
   The home page HTML carries no blueprint. Fragments are `X-Robots-Tag: noindex` and not in the sitemap.
6. **No JS.** The switch is hidden and a link goes to `/work/<slug>#xray`, which renders the X-Ray statically
   (every part with its detail, heading without "CLICK A PART"). With JS, that address forwards to `/#work/<slug>/xray`.
7. **CLS 0.**
   - Scan line and packet move by `transform` (animating `top`/`left` counted as layout shift: 0.35).
   - A blueprint arriving after first paint (deep link) or > 500 ms after a click (slow network) would move what's
     below Work. While it loads, `html.xr-pending` keeps that content in place but invisible (theme.js sets it before
     first paint for a deep link; xray.js during a fetch; removed when the blueprint is in, or after 3 s). A cached or
     fast fetch goes in before the next paint, so nothing flickers.
8. **Motion.** Scan once on open; the packet runs two 2 s trips (4 s, under WCAG 2.2.2's 5 s, so no pause control).
   Reduced motion: neither runs; the blueprint appears in its end state.
9. **Content.** One source for the hard part: the project's `hardPart` (removed from `xray.json`). Build fails if a
   project has no `xray.json`, a default part isn't a part, or part ids repeat. Missing "why" lines and hard parts show
   as visible `[TODO: …]`, like the rest of the site. Opening an X-Ray earns the Arcade's "deeper" coin, now labelled "an X-Ray".

## Acceptance (local, 2026-12-18)
- Deep links: every part of all six projects opens the right project, X-Ray and part, desktop and phone.
- One open at a time; switching projects closes it. Focus in on open, back to the switch on close (switch, Escape, Back); Forward reopens.
- Lazy: no blueprint in `/`; one request to `/xray/<slug>/` on first open, none on reopen.
- No-JS link to the static X-Ray; `/work/<slug>#xray` with JS lands on the open X-Ray.
- Reduced motion: no scan, no packet. axe zero with every X-Ray open, light and dark. 360 px: no overflow.
- CLS 0 on deep-link loads (3 viewports × 3 links × 4 fresh loads) and on click-open with a 900 ms fetch.
- Lighthouse mobile 100 / 100 / 100 / 100, LCP 1.2 s, TBT 0. Homepage JS 19.8 KB gzipped (xray.js 3.0 KB).
- Playwright 246 passed.
