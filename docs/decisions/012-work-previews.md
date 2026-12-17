# 012 — Work panel previews

Date: 2026-12-17 · Milestone: M1.5

## Decision
Each Work panel gets a small preview, chosen by a `preview` field (a zod union on `kind`) in the project's front matter. All previews are server-rendered in their end state, so they read without JavaScript. One external script, `public/js/previews.js` (no inline scripts; the CSP is unchanged), adds the motion.

| Project | Kind | What it shows |
|---|---|---|
| Thanh Việt | `pitch` | A needle riding a tone curve. **Illustrative, not data**; labelled "Illustration". Loops, so it has a Pause button. |
| Georgia | `map` | Real county data: a choropleth of 159 counties, with Income / Broadband toggle buttons (hovering one previews it, a press commits it). |
| Wyrd | `ticker` | The flow, one line at a time (under 3 s), ending on the real result "41/41 verified". Labelled as an illustration of the flow. |
| InterpHQ | `flipcard` | A real button flips the card. The front is `[TODO: sample term]` until the learner signs off; deck content is never shown. |
| touch grass, GoodCompany | `clip` | The existing Media slot (poster now, clip later) with `[TODO: clip]`. |

## Motion rules
- Motion runs only while the preview is on screen (IntersectionObserver) and its panel is selected (the dial's `panel-off` class).
- Under `prefers-reduced-motion`: no pitch loop and no Pause button; the ticker shows every line at once; the card flips without the 3D turn.
- Ticker lines that haven't "run" yet are dimmed with `--night-muted`, never invisible, so they pass AA at every moment.

## Georgia data and attribution
- Values: median household income (`acs_2024_econ_income.mMedHHInc_e24`) and households with broadband (`acs_2024_social_computerinternet.pWithBroadband_e24`), county level.
- They were read once from the local georgia-data-explorer repo (read-only; that repo was not modified) and copied into `src/content/previews/georgia-counties.json`. Boundaries come from its `County.geojson`, projected and simplified (Douglas–Peucker, 1.1 px at 300 px wide). The file is 28.8 KB raw and 9.3 KB gzipped, inlined into the page as SVG.
- Nothing loads from demo.offquest-dev.app or any other host.
- The figures are U.S. Census Bureau ACS 2020–2024 5-year estimates, and the source is cited as the Census Bureau. The explorer's copy is republished under CC BY 4.0 by a regional body that the site must not name (hard rules). **[TODO: Jason to confirm that citing the Census Bureau as the source, without naming the republisher, is acceptable.]**
