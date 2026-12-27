# Project facts (public-safe), 2026-12-16

Source: each project's own Claude Code report, read-only, 2026-12-16, plus Jason's decisions.
Only what's here may ship. `[TODO]` means unconfirmed; it doesn't ship until filled in.
Private details (local paths, learner info, env names, RFP context) are deliberately left out.

## Layout
Keep the approved layout (Work, Arcade, Workshop). The only change: InterpHQ takes the Knowledge Assistant's Work slot.
M1.5 (Jason, 2026-12-17): Work becomes a compass dial with all six projects; touch grass and GoodCompany&Ette also get Arcade cabinets.

## Facts Jason confirmed earlier (from the 50 answers; still valid)
- Thanh Việt: native pass rate 33% → 94% on held-out speakers, ~0.9 s warm, ~$24/mo for 20 users, built in 2–3 months.
- Wyrd: 41/41 claims verified (Circuit City v2 run), parallel scoring of 75 items in 47 s.
- Georgia Data Explorer: 23 geography levels, $0/month.
- GoodCompany&Ette: 2–8 players, launches spring 2027.
- Superseded, do not use: touch grass 39/39 e2e and 28/28 acceptance (use the counts below), Thanh Việt 58 tests (now 63), Wyrd "27 ADRs" and ~12.6k Python lines.

---

## Wyrd Engine
- Why I built it: "I needed an agent that finds overlooked stories and pulls in the right sources to read."
- Repo: https://github.com/offquestxo/Wyrd-Engine (public)
- Stack: Python 3.11+, FastAPI, SQLModel, SQLite (WAL + FTS5), pytest · Next.js App Router, TypeScript strict, Tailwind, shadcn/ui · SSE live updates · Claude Code CLI + FastMCP server · Pydantic for all LLM JSON.
- Tests: 212 in the public repo. (Local has 251 offline + 20 live; use only after Jason says the replayed commits are public.)
- Decision log: 27 entries (~219 decisions). Never call them ADRs.
- Python app: 13,065 lines.
- How it works: a chat message becomes a plan card; the owner approves; a job runner executes each step through a model router and source tools; results land as dossiers with fact-checks (excerpt check per claim, second opinion).
- Replay demo: retells run #10 from the public decision log (see "M5 additions"). A fresh run can replace it later.

## Thanh Việt
- Why I built it: "I'm learning Vietnamese, and no app could grade my tones, so I built one."
- Repo: https://github.com/offquestxo/ThanhViet (public)
- Stack: Next.js, Supabase (Postgres, Auth, RLS) on Vercel · tone engine in Python on Modal: Parselmouth/Praat pitch, PhoWhisper (T4 GPU), NVIDIA Parakeet (hosted).
- Both speech models are in use: PhoWhisper and Parakeet each hear every recording. The code is public at github.com/offquestxo/ThanhViet (`tone-analysis/modal_app.py`, `engine.py`; Jason, 2026-12-22).
- Tests: 63 (Python, tone engine) in the public repo.
- Lesson audio is synthesized (TTS) placeholders. Don't claim native-speaker recordings ship.
- Guest demo: pitch needle only, running in the browser. No GPU scoring for guests. `[TODO: guest URL]`

## GoodCompany&Ette
- Why I built it: "A real game my family can play together, and a fun way to learn along the way."
- Party game for one TV plus phones as controllers. 13 modes.
- Stack: TypeScript monorepo, Cloudflare Workers + one Durable Object per room, Vite, React 19 shells with vanilla JS game screens, Three.js for PartyKart, Vitest, Playwright.
- Tests: 209 engine + 34 kart.
- Rooms: 4-letter code + QR. A room deletes itself and all its storage when it closes (privacy by design).
- Engine: a pure, deterministic `reduce()`, so every game is unit-testable and replayable without a server.
- Demo modes on the portfolio: Family Trivia, Guesstimate, PartyKart vs CPU. `[TODO: demo bundle]`
- Bible trivia is described only as a product feature, never discussed.
- Status: launches spring 2027. The running game stays untouched by this repo. `[TODO: repo visibility, from Jason]`

## InterpHQ
- Why I built it: "Someone close to me is preparing for an interpreter certification exam. No free flashcard app used proven memory science, so I built one."
- Flashcard and drill app for a court-interpreter oral exam, used daily by one real learner.
- Stack: Next.js 16, Supabase (Postgres, Auth, Storage, one Edge Function), Dexie/IndexedDB.
- Offline-first, with a sync engine. FSRS spaced repetition.
- Full deck: 2,118 cards. The card count may be shown ("2,118 cards · used daily", Jason, 2026-12-17); the deck's content never is. The term count stays private.
- Tests: 215 unit, 33 database, 51 end-to-end.
- Guest demo: original 20-term sample deck (corrected from ~25, Jason, 2026-12-18), browser voice only, progress kept in the browser. `[TODO: https://flashcards.offquest-dev.app/?guest=1 — link returns in M5 with the demos; host not live yet]`
- Flip-card sample term (from that deck, signed off): front "felony"; back "delito grave — not felonía (treachery)".
- Sync test: 10 reviews done offline, then a reload and 3 forced syncs, reached the server exactly once each (`docs/STATUS.md`, T5, in the private repo; Jason, 2026-12-27).
- Before the guest demo is ever linked: check that the learner's name and nicknames don't appear in any code or data it serves. Until then the site says "Guest demo coming" (Jason, 2026-12-27).
- Never name the learner. Never link the private repo.

## touch grass
- Why I built it: "It started as a college course project to learn game mechanics, UI and UX. Then I shipped it for real."
- Live: https://offquest.dev (never touched by this repo)
- Deterministic sim with server replay: the server re-simulates each run's inputs with the same code to validate scores. Boards come from one cached CDN snapshot, so clients make no database reads.
- Tests: 36 unit, 26 acceptance + 17 hardening, 49 store checks.
- Load (both on a free-tier database with nano compute): 1,000 concurrent steady, p95 ~330 ms, 0% errors. Breaking point ~1.0–1.6k on a free-tier database with nano compute (a floor, not a ceiling).
- 60 fps average on iPhone (TikTok build). 429 KB gzipped game code. Builds for TikTok, iOS, itch.
- Score saves, staging load test on the free tier (Jason, 2026-12-27): before the database change, score submits were p95 ~8 s at 60 players, with about 10 database calls each. After it, one call each: p95 ~0.33 s at 60 players, and ~330 ms at a steady 1,000.
- Don't claim more than 1,000 concurrent players. Nothing larger held up in a test (Jason, 2026-12-27).
- Store: paused. No store line on the project card or page, for good; it doesn't wait on a sale (Jason, 2026-12-27). The two Wayfinder answers that say the store is paused ("What is touch grass?", "How do payments work?") stay.
- No total run count claimed.

## Georgia Data Explorer
- Why I built it: "To show my region's public data can be explored on one fast map, with no server behind it."
- Live: https://demo.offquest-dev.app (never touched by this repo). Wording: "independent prototype" only.
- 1,518 indicators. Linked map, table, scatterplot and histograms. Custom SVG charts.
- Data served from Cloudflare Pages as PMTiles + Parquet loaded on demand.
- AI search: Workers AI, Llama 3.3 70B with a 3.1 8B fallback. Model tool calls are validated against the catalog before the UI runs them.
- Tests: 7 pytest + 18 Vitest on main. axe: 0 violations on 18 screens.
- Code on request (no public repo).

---

## Video & animation (Workshop)
- YouTube Short: https://youtube.com/shorts/aXhorlrjgUw (embed id `aXhorlrjgUw`, click-to-play via youtube-nocookie.com)
  - Title: "day 1: develop a game". AI-generated parts: some parts, the animated parts (Jason, Dec 17).
- Channel: https://www.youtube.com/@offquestxo
- Video editing: 3.5M+ views.
- PPV video engine (local repo, no public link): a Claude Code pipeline that plans 20–30 s vertical AI video ads so every shot looks like the same film: brief → look bible → shot list → sound plan → prompts → Jason generates the clips by hand → ingest → QC → conform + timeline → grade and mix in DaVinci Resolve → delivery check. Python standard library + ffmpeg. Selftest 24/24.
  - Smart decision: objective colour-match QC measures each shot's brightness, saturation and warmth against the others and flags jumps (it caught a shot at +67.8 warmth in the dry run).
  - Smart decision: source footage is read-only; conform refuses to write to it and the selftest checksums it before and after.
  - Honest framing: "pipeline demo, no generated footage". The only export uses placeholder clips. Show the QC contact sheet, not a video.
- Gobby & Senti (Blender cartoon shorts, tie-in to touch grass; private repo, no link): Blender runs headless from code. Procedural voxel sets with a fixed seed, flat "card" characters with pose, blink and mouth swaps, camera moves stored as data, Rhubarb lip sync, EEVEE review renders and Cycles finals.
  - Who did what: character and background art made with image AI (ChatGPT / Nano Banana) plus Jason's touch-up; scripts by Jason with Claude; Blender code, sets, camera, lip sync and renders written and run by Claude Code, directed by Jason; voices recorded by Jason; no AI video service.
  - Showable: ep02 scene 1 animatic (6.5 s, 1.0 MB, approved); ep01 test shot (10 s, 1080×1920, 3.8 MB, re-encode under 1.5 MB). Do not use the 44.6 s ep01 "flat" clip (origin unknown).

---

## M1.5 additions (Jason, 2026-12-17)
- Card results: Thanh Việt 33% → 94%; touch grass 1,000 players, p95 ~330 ms (free tier); Wyrd 41/41 claims verified; Georgia 1,518 indicators · 23 levels · $0/month; GoodCompany&Ette 13 game modes; InterpHQ 2,118 cards · used daily; Video & animation 3.5M+ views.
- Automated tests, combined: 970 across six projects = Thanh Việt 63 + Georgia 25 (7 pytest + 18 Vitest) + Wyrd 212 (public repo) + InterpHQ 299 (215 + 33 + 51) + touch grass 128 (36 + 26 + 17 + 49 store checks) + GoodCompany&Ette 243 (209 + 34). Computed from the per-project counts at build time.
- How I build: Study → Design → Direct → Verify.
  - Study: "College and technical coding courses since 2020, still ongoing." Certificates: NVIDIA DLI (RAG) and AWS Cloud Practitioner Essentials. No course names.
  - Line: "I learned the fundamentals, studied how good systems are built, and now I design them and direct AI agents, which write most of the code. The specs, decisions and tests are mine."
  - Step copy (drafted 2026-12-17 from the approved Wayfinder answers on how he uses AI; awaiting Jason's OK):
    - Design: "Spec first: a product doc and a CLAUDE.md with acceptance checks. The architecture calls are mine."
    - Direct: "AI coding agents write most of the code, in tagged milestones. I review each one against its checks."
    - Verify: "Tests, evals and load tests." plus the 970 total and the per-project split.
  - The total is the sum of each project's `tests` counts in src/content/projects; workshop.json holds the approved 970 and the build fails if they differ.
- Previews: Thanh Việt pitch curve is illustrative, labelled "Illustration". Georgia mini map uses real county values from the U.S. Census Bureau (details below). InterpHQ flip card shows "felony" from the signed-off sample deck.
  - Georgia preview data (built 2026-12-17): 159 counties; median household income $28,380–$143,784; households with broadband 63.2%–97.7%; U.S. Census Bureau ACS 2020–2024 5-year estimates (tables B19013 and B28002, pulled from the Census Bureau's 2024 summary files, 2026-12-17; identical to the explorer repo's values); county outlines from Census TIGERweb Generalized_ACS2024 (500K). Built by scripts/build-georgia-preview.py. File: src/content/previews/georgia-counties.json.
  - Wyrd ticker lines describe the flow (chat → plan card → owner approves → job runner → dossier with an excerpt check per claim → second opinion) and end on the real "41/41 verified".
- Arcade: INSERT COIN on GoodCompany&Ette plays its clip with "Launches spring 2027" until the M5 demo.
- Coffee easter egg: how Jason brews (lattes, French press, cold brew, AeroPress, stovetop espresso, grinding and roasting his own beans). No tip or payment link.
  - Built 2026-12-17 (decision 013): coins come from exploring the page (9 at most), kept in localStorage only. The chess puzzle unlocks at 3 coins, the coffee card at 6. The chess puzzle is a generic mate in one, not a fact about Jason.

---

## M3 additions (Jason, 2026-12-18)
- X-Ray content for Georgia, Wyrd, GoodCompany&Ette, InterpHQ and touch grass: approved as drafted in `docs/drafts/m3-xray-plan.md`, including the lines marked "inferred" there. It lives in each project's `xray.json`.
- The "why" lines and hard parts missing then are filled in: see "M6 additions".
- touch grass gets no store part (Jason, 2026-12-26).

---

## M5 additions (from the public repos; plan approved by Jason, 2026-12-23)
- Wyrd Engine, Circuit City, run #10 (October 6, 2026; `docs/decisions.md` in the public repo):
  - Started from Chat with `@researcher Circuit City, standard depth`. The plan card showed depth, sources and a 40-turn budget, and was made with no Claude call.
  - The researcher used 34 of 40 turns in 393 s. Tool calls: 13 extractions, 9 EDGAR, 3 news, 2 Wikipedia, and 1 each of CourtListener, Internet Archive, Wayback, Yahoo, second opinion and save.
  - Second opinion: 7 flags, 0 high; 4 softened, 1 removed, 1 rewritten, 1 fixed.
  - Excerpt check on save: 31 passed, 1 moved to Open Questions (the Blockbuster bid row).
  - Dossier v1: 17 timeline items, 8 key numbers, 5 key people, 5 sources, 4 of them primary.
  - Dossier v2, built from v1 with Jason's fixes, each sourced: 41/41 claims pass the excerpt check; the support check made 0 trims and 0 moves. 41/41 is v2's result, not run #10's own.
- GoodCompany&Ette, Family Trivia rules (the game's engine): 30 seconds a question; 500 points for a right answer plus up to 500 for speed; +100 for each answer in a row after the first, at most +300. The demo plays one round of 3 questions.
- GoodCompany&Ette rooms: one SQLite-backed Durable Object per room code. The demo has no server; it runs in the browser.
- Thanh Việt pitch needle: the demo uses the app's own `src/lib/pitch.ts`. "Hear the shape" is a synthesized hum, not a native speaker.

---

## M6 additions (Jason, 2026-12-27)
Hard parts, in Jason's words, each with its short result. They live in each project's `index.md` (`hardPart`).
- Georgia: "The first version didn't have enough demographics or options to explore. I found more public data, then stored it as static files the map fetches only when it needs them." → 1,518 indicators, $0/month
- Wyrd: "Every quote was real, but some claims said more than their quote did. I added a second check that compares each claim with its quote." → 41/41 claims verified
- InterpHQ: "Syncing didn't fit the learning method, where every answer decides when a card comes back. Now each review saves on the device first, and a sync can't overwrite it before it's sent." → 10/10 offline reviews synced, no duplicates
- touch grass: "With just 60 test players, saving a score could take about 8 seconds, because each one made about 10 trips to the database. I cut that to one." → 1,000 players, p95 ~330 ms
- GoodCompany&Ette: "A room can go to sleep mid-game and forget everything. I save it after every change, so the game picks up where it left off." → 13 game modes

"Why it's built this way" lines, all nine approved by Jason. They live in each project's `xray.json`.
- Wyrd job runner: a failed step fails the plan and skips the rest; only failed scoring batches go back in the queue for another provider (`docs/decisions.md` in the public repo). Never say each step runs on its own.

Also approved: the console note (`site.json`) and the Wayfinder's answer to "When does it launch?".
