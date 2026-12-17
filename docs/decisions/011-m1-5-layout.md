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
- The first island arrives in M1.5, so decision 010's "revisit at M2" CSP question is settled in this milestone.
- The facade test now allows the two Cloudflare Web Analytics hosts, which load on production by design (decision 008); any other third-party host still fails it.
