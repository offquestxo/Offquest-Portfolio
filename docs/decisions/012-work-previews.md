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
- **Values come straight from the U.S. Census Bureau:** ACS 2020–2024 5-year estimates, county level, from the Bureau's 2024 table-based summary files on www2.census.gov (`acsdt5y2024-b19013.dat`, `acsdt5y2024-b28002.dat`), filtered to Georgia's 159 counties (`GEO_ID` `0500000US13…`).
  - Median household income = `B19013_E001`.
  - Households with broadband = `B28002_E004` ÷ `B28002_E001`, as a percentage rounded to 0.1.
  - The Census API (api.census.gov) now needs a key, so the keyless summary files were used instead. Same publisher, same estimates.
- **Cross-check:** the values first copied from the local georgia-data-explorer repo matched the Census figures exactly for all 159 counties on both indicators. So the swap changed no number on the page, and citing "U.S. Census Bureau, ACS 2020–2024 5-year estimates" alone is accurate. No republisher is named or needed.
- **County outlines** are also the Census Bureau's: TIGERweb `Generalized_ACS2024/State_County` layer 11 (Counties 500K), queried with `STATE='13'`, `outSR=4326`, `f=geojson`. They replaced the explorer repo's outlines on 2026-12-17; the 159 counties, names and values are unchanged.
- The map is projected equirectangular, scaled at mid-latitude, and simplified (Douglas–Peucker, 1.1 px at 300 px wide). The file is 29.5 KB raw and 9.8 KB gzipped, inlined into the page as SVG. Nothing loads from demo.offquest-dev.app or any other host at runtime, and nothing in the file comes from the explorer repo any more.

To rebuild:
1. Stream the two `.dat` files above, keeping the header plus rows whose `GEO_ID` starts with `0500000US13`, into `ga-b19013.dat` and `ga-b28002.dat`.
2. Save the TIGERweb query result as `ga-counties.geojson`.
3. Run `python3 -I scripts/build-georgia-preview.py <that folder> src/content/previews/georgia-counties.json` (standard library only).
