# 011 — M1.5 layout: compass dial, How I build, Arcade cabinets

Date: 2026-12-17 · Status: accepted (Jason approved the plan and its seven answers)

## Context
M1 shipped the approved section layout. Jason asked for a redesign milestone between M1 and M2: Work as a compass dial, result-first project panels, a "How I build" block in the Workshop, and Arcade cabinets with coins and easter eggs.

## Decisions
- **New milestone M1.5**, added to SPEC 11. It brings forward the needle rotation (from M2), a details layer that M3's X-Ray later fills, and lightweight previews that come before the M5 demos.
- **Dial semantics are tabs.** Project names are real buttons with `role="tab"`, roving tabindex, arrow keys and Home/End; the needle is decorative (`aria-hidden`). Choosing a project updates `#work/<slug>`. Without JavaScript the panels stay stacked. On phones, swiping is never the only way: Previous/Next buttons and a visible "n / 6".
- **Results first.** Each project has a required `why` line and one `result` (zod; a missing one fails the build). Per-project test counts move one tap deeper. The combined total (970) is computed from content, not typed in.
- **InterpHQ deck count.** Jason approved showing "2,118 cards · used daily". The deck's content and the term count stay private. SPEC 6 and the facts file are updated.
- **Study line and certificates** (hard rule 5 bans resume details): Jason chose to publish exactly "College and technical coding courses since 2020, still ongoing" and the two certificate names, no course names. Nothing else from his education ships.
- **AI honesty.** The How I build line says AI agents write most of the code, matching the approved wording in `docs/wayfinder-guide.md`.
- **Previews.** Thanh Việt's pitch curve is labelled "Illustration". Georgia's mini map uses a few real county values copied (read-only) from the georgia-data-explorer repo into a static file here; nothing loads from demo.offquest-dev.app.
- **Coins** live only in localStorage, with no network requests and no analytics events; sound is off by default.

## Consequences
- The dial is a plain external script (`public/js/work-dial.js`, ~2.3 KB gzipped) that upgrades server-rendered HTML, not an Astro island, so the CSP keeps `script-src 'self'` with no hashes. Decision 010's island question stays open until a real island (framework runtime) is needed.
- Breakpoints: below 760 px the swipe deck; 760–1023 px the dial sits above the panel; from 1024 px dial and panel side by side.
- Arcade cards now use `id="arcade/<slug>"`; `work/<slug>` belongs to the dial panels, so `/work/<slug>` and `#work/<slug>` land on the dial.
- Until the details layer lands, the homepage panels don't show summary, facts or the hard part; `/work/<slug>` pages still do.
- The facade test now allows the two Cloudflare Web Analytics hosts, which load on production by design (decision 008); any other third-party host still fails it.

## Default project (2026-12-18)
The dial opens on Georgia Data Explorer, not Thanh Việt. `site.json` → Work section → `defaultProject: "gis"`, checked against real project ids at build time (a wrong id fails the build). It sets the server-rendered needle and the dial's starting selection, and it's the fallback for `#work` and for an unknown `#work/<slug>`. Georgia is also first in `order` (Jason's call, 2026-12-18), so it is 1 / 6 on the phone deck and first in the Tab and arrow-key order, followed by Thanh Việt. Bearings are unchanged (Thanh Việt keeps 000°), so arrow keys start at 060° and no longer follow the compass strictly clockwise: 060 → 000 → 120 → 180 → 240 → 300. Without JavaScript nothing is selected, as before (every panel is listed).
