# M3 — Expand-in-place + X-Ray: plan and content drafts

Status: **approved by Jason, 2026-12-18** ("Approved, build M3"). Built as described in decision 015, with one change: the X-Ray opens full width under the dial and its panel, not inside the panel.

## Scope (SPEC 11, M3)

Card expansion with `#work/<slug>` and back button; X-Ray for all six projects from `xray.json`; scan-line transition; deep links to parts.

Since M1.5 the Work dial already selects a project and sets `#work/<slug>`. In M3 the **X-Ray is the expansion**: the panel's
"The hard part & numbers" disclosure becomes an **X-Ray** switch (the weighted switch from the M2 theme toggle, knob overshoot,
track fills orange). Turning it on runs the scan line and reveals the blueprint from the v4 mockup inside the same panel:
heading, flow, clickable parts (tech · title · metric), the selected part's "what it does" and "why it's built this way",
and the hard part with its number. The story and Numbers that sit in the disclosure today move below the blueprint.

## Proposed behaviour

| Item | Proposal |
|---|---|
| Address | `#work/<slug>/xray` opens the X-Ray on its default part; `#work/<slug>/xray/<part>` opens a part. Picking a part updates the address. |
| Back button | Opening the X-Ray **pushes** a history entry (today the dial replaces, so selecting projects doesn't flood history). Back closes the X-Ray and returns focus to the switch. Part changes replace, so one Back always closes. |
| One open at a time | Opening another project's X-Ray closes the current one; switching projects closes it too (as the disclosure does now). |
| Focus | On open, focus moves to the blueprint's heading (`tabindex="-1"`); on close, back to the switch. Parts are real buttons with `aria-pressed`. |
| Lazy load | The blueprint for each project is a static HTML fragment (`/xray/<slug>.html`, built by Astro) fetched on first open, then cached. The home page HTML doesn't grow by six blueprints. |
| No JavaScript | The switch is a link to `/work/<slug>#xray`, where the full X-Ray renders statically (all parts listed, no scan). |
| Reduced motion | No scan line or packet animation; the blueprint appears in its end state. |
| Phones | Same blueprint, parts stacked in one column; works in the swipe deck. |
| Wayfinder hook | `open_xray(slug, part?)` (SPEC 8.3) is just a navigation to the address above, ready for M4. |
| Coins | Opening an X-Ray earns the same "deeper" coin it earns today. |

## Acceptance checks

1. A deep link (`#work/<slug>/xray/<part>`) opens the right project, the X-Ray and the right part, for all six projects and every part, on desktop and phone.
2. Only one X-Ray is open at a time.
3. Focus moves into the opened X-Ray and back to the switch on close (Escape, the switch, or Back).
4. The Back button closes the X-Ray; Forward reopens it.
5. Blueprint content is not in the home page HTML and is fetched only on first open (network check).
6. No-JS: the switch link reaches the static X-Ray on `/work/<slug>`.
7. Reduced motion: no scan or packet animation; end state shown.
8. Plus the standing checks: axe zero (both themes, X-Ray open), keyboard walkthrough, 360 px, CLS 0 on open and on deep-link load, section 10 budgets, CI passing.

## Decisions needed from Jason

1. Approve the behaviour above (especially the switch replacing "The hard part & numbers").
2. Approve or edit the five content drafts below. Lines marked **⚠ inferred** add a reason or link that the facts file
   doesn't state word for word; lines marked `[TODO]` have no fact to draw on and will show as visible TODOs until you fill them.
3. The five **hard parts** (still waiting on you from M1.5). Until then each X-Ray shows `[TODO: the hard part, from Jason]`, as the site does today.

---

## Content drafts (from `docs/gathered/project-facts.md` only)

Thanh Việt is already written (`src/content/projects/thanh-viet/xray.json`, from the v4 mockup) and stays as is.

### Georgia Data Explorer: default part **AI search**
Heading: `QUERY PATH · QUESTION → MAP · CLICK A PART` · Flow: `search → catalog check → map`

| Part | Tech | Metric | What it does | Why it's built this way |
|---|---|---|---|---|
| Map & charts | BROWSER · CUSTOM SVG | 1,518 indicators · 23 levels | Linked map, table, scatterplot and histograms, drawn with custom SVG charts. | `[TODO]` |
| Data files | CLOUDFLARE PAGES · PMTILES + PARQUET | $0/month | Data is served as PMTiles and Parquet files, loaded on demand. | No server behind it: static files on Cloudflare Pages. |
| AI search | WORKERS AI · LLAMA 3.3 70B | 3.1 8B fallback | Plain-language search on Workers AI, Llama 3.3 70B with a Llama 3.1 8B fallback. | Model tool calls are validated against the catalog before the UI runs them, **⚠ inferred:** so a made-up indicator never reaches the map. |
| Checks | PYTEST · VITEST · AXE | 0 axe violations on 18 screens | 7 pytest and 18 Vitest tests on main; axe on 18 screens. | `[TODO]` |

### Wyrd Engine: default part **Dossiers & fact-checks**
Heading: `JOB PATH · CHAT → DOSSIER · CLICK A PART` · Flow: `chat → plan card → approval → dossier`

| Part | Tech | Metric | What it does | Why it's built this way |
|---|---|---|---|---|
| Chat & plan cards | NEXT.JS · TYPESCRIPT · SSE | live updates | A chat message becomes a plan card; the owner approves it before anything runs. | **⚠ inferred:** The agent asks before it acts (mockup line "Research agents that ask before they act"). |
| Job runner | PYTHON · FASTAPI | 75 items scored in 47 s | Runs each approved step through a model router and source tools. | `[TODO]` |
| Dossiers & fact-checks | PYDANTIC · EXCERPT CHECKS | 41/41 claims verified | Results land as dossiers, with an excerpt check per claim and a second opinion. | Every model reply is parsed as JSON with Pydantic, **⚠ inferred:** so a malformed answer fails instead of slipping through. |
| Storage & search | SQLITE · WAL + FTS5 | 212 tests (public repo) | Jobs, sources and dossiers in SQLite with full-text search. **⚠ inferred:** what's stored. | `[TODO]` |

### GoodCompany&Ette: default part **Game engine**
Heading: `ROOM PATH · PHONES → TV · CLICK A PART` · Flow: `phones → room → TV`

| Part | Tech | Metric | What it does | Why it's built this way |
|---|---|---|---|---|
| TV & phone screens | REACT 19 · VANILLA JS · VITE | 2–8 players | One TV shows the game; phones join as controllers with a 4-letter code or QR. | `[TODO]` |
| Rooms | CLOUDFLARE WORKERS · DURABLE OBJECTS | one Durable Object per room | Each room is one Durable Object. When it closes it deletes itself and all its storage. | Privacy by design. |
| Game engine | TYPESCRIPT · PURE reduce() | 209 engine tests | Every game runs through one pure, deterministic `reduce()`. | So every game is unit-testable and replayable without a server. |
| PartyKart | THREE.JS | 34 kart tests | PartyKart, one of 13 game modes, built with Three.js. | `[TODO]` |

### InterpHQ: default part **Spaced repetition**
Heading: `STUDY PATH · CARD → MEMORY · CLICK A PART` · Flow: `review → schedule → sync`

| Part | Tech | Metric | What it does | Why it's built this way |
|---|---|---|---|---|
| Flashcards & drills | NEXT.JS 16 | 2,118 cards · used daily | Flashcards and drills for a court-interpreter oral exam. | `[TODO]` |
| Spaced repetition | FSRS | 215 unit tests | FSRS schedules each card's next review. | No free flashcard app used proven memory science; FSRS is. **⚠ inferred:** wording, from "Why I built it". |
| Offline store | DEXIE · INDEXEDDB | offline-first | Reviews are kept in the browser and synced by a sync engine. | `[TODO]` |
| Sync & accounts | SUPABASE · POSTGRES | 33 database tests · 51 end-to-end | Postgres, Auth, Storage and one Edge Function behind the sync. | `[TODO]` |

### touch grass: default part **Score validation**
Heading: `RUN PATH · TAP → LEADERBOARD · CLICK A PART` · Flow: `inputs → server replay → board`

| Part | Tech | Metric | What it does | Why it's built this way |
|---|---|---|---|---|
| The game | DETERMINISTIC SIM | 60 fps avg on iPhone · 429 KB gzipped | One game that builds for TikTok, iOS and itch. | Same inputs, same run: **⚠ inferred:** that's what makes server replay possible. |
| Score validation | SERVER REPLAY | 1,000 concurrent · p95 ~330 ms | The server re-simulates each run's inputs with the same code to validate the score. | A score only counts if the server can reproduce it. **⚠ inferred:** wording. |
| Leaderboards | CDN · CACHED SNAPSHOT | no client database reads | Boards come from one cached CDN snapshot. | **⚠ inferred:** Clients never read the database, which keeps it on a free tier with nano compute. |

The store part waits on the Stripe line (`[TODO]` in the facts file) and is left out until then.
