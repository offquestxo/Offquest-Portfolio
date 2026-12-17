# Project facts (public-safe), 2026-12-16

Source: each project's own Claude Code report, read-only, 2026-12-16, plus Jason's decisions.
Only what's here may ship. `[TODO]` means unconfirmed; it doesn't ship until filled in.
Private details (local paths, learner info, env names, RFP context) are deliberately left out.

## Layout
Keep the approved layout (Work, Arcade, Workshop). The only change: InterpHQ takes the Knowledge Assistant's Work slot.

## Facts Jason confirmed earlier (from the 50 answers; still valid)
- Thanh Việt: native pass rate 33% → 94% on held-out speakers, ~0.9 s warm, ~$24/mo for 20 users, built in 2–3 months.
- Wyrd: 41/41 claims verified (Circuit City v2 run), parallel scoring of 75 items in 47 s.
- Georgia Data Explorer: 23 geography levels, $0/month.
- GoodCompany&Ette: 2–8 players, launches spring 2027.
- Superseded, do not use: touch grass 39/39 e2e and 28/28 acceptance (use the counts below), Thanh Việt 58 tests (now 63), Wyrd "27 ADRs" and ~12.6k Python lines.

---

## Wyrd Engine
- Repo: https://github.com/offquestxo/Wyrd-Engine (public)
- Stack: Python 3.11+, FastAPI, SQLModel, SQLite (WAL + FTS5), pytest · Next.js App Router, TypeScript strict, Tailwind, shadcn/ui · SSE live updates · Claude Code CLI + FastMCP server · Pydantic for all LLM JSON.
- Tests: 212 in the public repo. (Local has 251 offline + 20 live; use only after Jason says the replayed commits are public.)
- Decision log: 27 entries (~219 decisions). Never call them ADRs.
- Python app: 13,065 lines.
- How it works: a chat message becomes a plan card; the owner approves; a job runner executes each step through a model router and source tools; results land as dossiers with fact-checks (excerpt check per claim, second opinion).
- Replay demo: `[TODO: fresh AI-story run, export pending]`

## Thanh Việt
- Repo: https://github.com/offquestxo/ThanhViet (public)
- Stack: Next.js, Supabase (Postgres, Auth, RLS) on Vercel · tone engine in Python on Modal: Parselmouth/Praat pitch, PhoWhisper (T4 GPU), NVIDIA Parakeet (hosted).
- Tests: 63 (Python, tone engine) in the public repo.
- Lesson audio is synthesized (TTS) placeholders. Don't claim native-speaker recordings ship.
- Guest demo: pitch needle only, running in the browser. No GPU scoring for guests. `[TODO: guest URL]`

## GoodCompany&Ette
- Party game for one TV plus phones as controllers. 13 modes.
- Stack: TypeScript monorepo, Cloudflare Workers + one Durable Object per room, Vite, React 19 shells with vanilla JS game screens, Three.js for PartyKart, Vitest, Playwright.
- Tests: 209 engine + 34 kart.
- Rooms: 4-letter code + QR. A room deletes itself and all its storage when it closes (privacy by design).
- Engine: a pure, deterministic `reduce()`, so every game is unit-testable and replayable without a server.
- Demo modes on the portfolio: Family Trivia, Guesstimate, PartyKart vs CPU. `[TODO: demo bundle]`
- Bible trivia is described only as a product feature, never discussed.
- Status: launches spring 2027. The running game stays untouched by this repo. `[TODO: repo visibility, from Jason]`

## InterpHQ
- Flashcard and drill app for a court-interpreter oral exam, used daily by one real learner.
- Stack: Next.js 16, Supabase (Postgres, Auth, Storage, one Edge Function), Dexie/IndexedDB.
- Offline-first, with a sync engine. FSRS spaced repetition.
- Full deck: 706 terms / 2,118 cards (private; never shown).
- Tests: 215 unit, 33 database, 51 end-to-end.
- Guest demo: original ~25-term sample deck, browser voice only, progress kept in the browser. `[TODO: https://flashcards.offquest-dev.app/?guest=1 once the learner signs off]`
- Never name the learner. Never link the private repo.

## touch grass
- Live: https://offquest.dev (never touched by this repo)
- Deterministic sim with server replay: the server re-simulates each run's inputs with the same code to validate scores. Boards come from one cached CDN snapshot, so clients make no database reads.
- Tests: 36 unit, 26 acceptance + 17 hardening, 49 store checks.
- Load (both on a free-tier database with nano compute): 1,000 concurrent steady, p95 ~330 ms, 0% errors. Breaking point ~1.0–1.6k on a free-tier database with nano compute (a floor, not a ceiling).
- 60 fps average on iPhone (TikTok build). 429 KB gzipped game code. Builds for TikTok, iOS, itch.
- Store: `[TODO: Jason checks Stripe. If there is at least one live, unrefunded payment: "Stripe store with real sales (paused)". Otherwise: "Live Stripe store, launched Oct 2026, currently paused".]`
- No total run count claimed.

## Georgia Data Explorer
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
