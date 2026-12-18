# SPEC — Offquest portfolio (offquest-dev.app)

Owner: Jason Souvinette · Studio: Offquest · Last updated: 2026-12-16
Repo: github.com/offquestxo/Offquest-Portfolio · Live: https://offquest-dev.app

This is the single source of truth for what we build. `CLAUDE.md` holds the rules for how we build it.
Design reference: `docs/reference/home-v4.dc.html` (homepage mockup) and `docs/reference/wayfinder-states.dc.html` (mark + motion).
Wayfinder reference: `docs/wayfinder-guide.md` (personality, guardrails, behavior, line bank, answer bank).

---

## 1. Goal

A portfolio that is itself the proof. It should make a big-tech or AI-startup recruiter think, within 30 seconds:

> "This guy is clever, diligent and knows how to stand out. What he lacks in formal education, he makes up in grit."

**Audience:** hiring managers and recruiters at big tech and AI startups (targets include Google AI Studio, Netflix, Anthropic, OpenAI, SpaceX, Meta, Amazon), plus fellow engineers. Freelance clients welcome.
**Roles:** AI Product Engineer, Solutions Engineer. Flexible: data center hardware, client-facing, software building.
**Success action:** an email to `jason@offquest-dev.app`.
**Not on the site:** resume, work history, credentials. "Resume on request" only.

## 2. Non-negotiables

1. **Never touch** `demo.offquest-dev.app` (GIS demo, referenced in an open RFP) or `offquest.dev` (touch grass, live Stripe). No config, DNS, header or code changes to either.
2. **$0/month hosting.** Cloudflare free tier only. No service the site depends on may run on the Google Cloud trial (expires early Jan 2027).
3. **No invented facts.** Every number, claim and project detail comes from `src/content/`. Missing facts stay as visible `[TODO]` markers, never guesses.
4. **Honest about AI-built code.** The site says plainly: AI agents write most of the code; Jason specs, reviews, tests and ships.
5. **Privacy.** No home address, phone, salary, resume details, RFP text or client names anywhere. No visitor tracking beyond Cloudflare Web Analytics (cookieless). The Wayfinder never comments on a visitor's location, device, time zone or company.
6. **Accessible and calm.** WCAG 2.1 AA. Every animation stops under `prefers-reduced-motion`. Every hover effect has a touch/keyboard equivalent.
7. **Wayfinder guardrails** (section 8.5) are enforced in code, not just in prompts.

## 3. Domain map

| Address | Serves | Owner |
|---|---|---|
| `offquest-dev.app` (+ `www` → redirect) | This portfolio | This repo, Cloudflare account **OFFQUEST-dev** |
| `offquest-dev.app/api/ask` | Wayfinder backup brain | This repo (Worker route) |
| `demo.offquest-dev.app` | Georgia Data Explorer | Separate Pages project — **do not touch** |
| `offquest.dev` | touch grass | Other Cloudflare account — **do not touch** |
| `thanhviet.offquest-dev.app` | Thanh Việt (CNAME to Vercel) | Added by Jason in M6 |
| `goodcompanyandette.business` | GoodCompany&Ette (launch spring 2027) | Later |
| `jason@offquest-dev.app` | Email forward to Gmail (receive-only) | Done |

Deploys: Cloudflare Workers Builds is connected to this repo (project `offquest-portfolio`, OFFQUEST-dev account). Push to `main` → production. Never deploy from a laptop: the local Wrangler login points at a different account.

## 4. Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | **Astro** (current stable), TypeScript strict | Ships zero JS for content; "X-Ray this site" brags about page weight |
| Interactive islands | React (or Preact if it saves weight) only where needed | Wayfinder, X-Ray, Ask bar, demos |
| Styling | Plain CSS + design tokens (`src/styles/tokens.css`) | Full control of micro-interactions; no framework weight |
| Fonts | Self-hosted, subset: Space Grotesk, Inter, JetBrains Mono, Mrs Saint Delafield | Speed, no Google requests |
| Content | Astro content collections: Markdown + JSON per project | Same files feed the page and the Wayfinder |
| Hosting | Cloudflare Workers with static assets; one Worker for `/api/*` | $0, same account as the domain |
| Backup AI | Cloudflare Workers AI (small open model), free allowance | No outside AI provider |
| In-browser matcher | Small quantized sentence-embedding model run with transformers.js (~25 MB), lazy-loaded on first question | Free, private, instant after load |
| Analytics | Cloudflare Web Analytics | Free, cookieless, no banner. Production host only |
| Video | YouTube Short via click-to-play facade | youtube-nocookie.com, loaded only after the visitor presses Play |
| Tests | Playwright (smoke + interactions), axe (accessibility), Lighthouse CI | Proof always |
| CI | GitHub Actions: typecheck, build, tests on every push and PR | Main deploys only when green |

Check current Astro and Cloudflare docs for the exact adapter/config at M0; prefer a fully static Astro build served as Worker static assets, with the Worker handling only `/api/*`.

## 5. Information architecture

One page, plus a few lightweight routes. Every section has a compass bearing.

| Bearing | Section | Contents |
|---|---|---|
| 000° N | Hero | Greeting cycle (Hi → Xin chào → ASL icon) + "I'm Jason Souvinette." (hover: "sue · veh · NET", play recorded audio when provided) · headline "I build things that think, respond, and work." · Ask the Wayfinder bar (⌘K) · chips: Take the 2-minute tour / Play a game / Open an X-Ray · large Wayfinder that tracks the cursor |
| 045° NE | Work | Lead card (Thanh Việt) + three cards (Georgia Data Explorer, Wyrd Engine, InterpHQ). Each expands in place (section 6) |
| 090° E | Arcade | Dark CRT section "Press start." · touch grass · GoodCompany&Ette |
| 135° SE | Workshop | Evidence cards: `CLAUDE.md 26 + 17` (touch grass acceptance + hardening tests), `decisions/ 27 entries` (Wyrd decision log, ~219 decisions; never "ADRs"), `$ pytest 212 passed`, `eval/tones 33 → 94%`, plus Wayfinder eval pass rate (M4) · Video & animation: YouTube Short as a click-to-play facade (nothing from YouTube loads before the click), Watch on YouTube + channel links, Video editing (3.5M+ views), PPV video engine and Gobby & Senti (Blender) sub-entries with who-did-what lines, AI-generated parts labeled |
| 180° S | Contact | "Let's build something." · self-drawing signature (script font) · small photo · Email Jason (magnetic, needle) · Copy email · LinkedIn · GitHub · "Resume on request." · sign-off "Stay curious. Take the scenic route." |

**Header:** OFFQUEST mark + wordmark · bearing odometer ("045° NE · Work") · In a hurry? · X-Ray this site · theme toggle.

**Other routes:**
- `/work/<slug>` — tiny pages that exist for link previews (Open Graph image + title per project) and immediately open that card on the homepage (`/#work/<slug>`).
- `/404` — "The Wayfinder wandered off," needle spinning.

**In a hurry? mode:** replaces the page with the 30-second version: headline, one line per project, Email Jason, "Show me everything."

**X-Ray this site:** blueprint panel with live measurements from the visitor's browser (KB transferred, time to interactive, requests, element count), "$0/month hosting," and the site's architecture (Pages → Wayfinder Worker → Workers AI; status checks). Numbers are measured, never hard-coded.

## 6. Projects

Three levels of depth: (1) card on the homepage → (2) card expands in place with story, demo and X-Ray, address becomes `#work/<slug>`, back button closes it, one open at a time, content lazy-loaded on open → (3) the real thing: link out in a new tab ("Open the full app ↗").

| Project | Level 2 | Level 3 |
|---|---|---|
| Thanh Việt | **Mini demo:** in-browser pitch needle (mic), pitch only. Label: "pitch only; full scoring in the app." No GPU scoring for guests. Lesson audio is synthesized (TTS) placeholders: never claim native-speaker recordings ship. | thanhviet.offquest-dev.app (sign-up required; say so) |
| Georgia Data Explorer | Overview: clip + X-Ray | demo.offquest-dev.app. Say "independent prototype" only — **no mention of RFP828 or ARC** until Jason says so (award expected late Dec 2026). Code on request (no public repo) |
| Wyrd Engine | **Mini demo:** replay of a real recorded run (plan card → agents → fact-check 41/41), clearly labeled "Replay of a real run" | Public repo: github.com/offquestxo/Wyrd-Engine. Use the public repo's numbers (212 tests) until Jason says the replayed commits are public |
| InterpHQ | Expanded card at the same depth as the other featured projects: offline-first flashcard and drill app for a court-interpreter oral exam, used daily by one real learner. Never name the learner, never link the private repo, never show the deck's content (the count "2,118 cards" may be shown) | Guest demo (original ~25-term sample deck) once the learner signs off: [TODO: guest URL] |
| touch grass | Overview in the Arcade: clip, store line `[TODO: after Jason checks Stripe]`. No total run count. Load-test breaking point is a floor measured on a free tier, not a ceiling | offquest.dev (new tab). No live leaderboard |
| GoodCompany&Ette | **Mini demo:** single-visitor versions of three modes (Family Trivia, Guesstimate, PartyKart vs CPU), phone controller and TV board shown side by side. Start with one trivia round; add modes after M5 | "Launches spring 2027" |

**X-Ray content** per project lives in `src/content/projects/<slug>/xray.json`: parts (id, tech label, title, metric, what it does, why it's built this way), the hard part, numbers. Thanh Việt's X-Ray content is fully written in the v4 mockup.

## 7. Content files

```
src/content/
  projects/<slug>/index.md      # story, facts, links, status
  projects/<slug>/xray.json     # architecture parts, decisions, numbers
  wayfinder/lines.json          # scripted lines by trigger (from the guide)
  wayfinder/answers.json        # answer bank: question, alt phrasings, answer, action
  wayfinder/glossary.json       # term → one-line explanation
  wayfinder/guardrails.json     # off-limits topics, refusal lines
  site.json                     # name, email, links, sign-off
```

Facts already confirmed: `docs/gathered/project-facts.md` is the source of truth and wins over this file and the mockups; only what's there may ship. In short: Thanh Việt 33% → 94% native pass rate on held-out speakers, ~0.9 s warm, ~$24/mo for 20 users, 63 tone-engine tests, 2–3 months build; Georgia 1,518 indicators, 23 geography levels, $0/mo, WCAG 2.1 AA, axe 0 violations on 18 screens, 7 pytest + 18 Vitest; Wyrd 212 tests (public repo), 27 decision-log entries (~219 decisions), 41/41 claims, 13,065 Python lines, 75 items in 47 s; InterpHQ 215 unit, 33 database, 51 end-to-end tests; touch grass 1,000 concurrent steady (p95 ~330 ms, 0% errors), breaking point ~1.0–1.6k on a free tier (a floor), 36 unit, 26 acceptance + 17 hardening, 49 store checks, 60 fps average on iPhone (TikTok build), 429 KB gzipped game code, store line pending a Stripe check; GoodCompany&Ette 2–8 players, 13 modes, 209 engine + 34 kart tests, launches spring 2027.

## 8. The Wayfinder

### 8.1 Two brains
- **Companion (scripted, no AI):** pop-ins, glossary, tours, welcome-back. Free and instant.
- **Ask agent:** typed questions only. Answer bank first, Workers AI backup second.

### 8.2 Companion engine
- Event listeners: first/return visit, project hover, X-Ray open, rage click (4+ clicks in 2 s), cursor circling the Wayfinder (within 120 px for 3+ s), long reading (45+ s in one section), 3+ projects opened, tab return, desktop exit intent (once), end of page, error, slow load (3+ s), glossary term selected, 60 s idle.
- States (motion only, no face): idle, curious, exploring, excited, sarcastic, thinking, surprised, sleeping. Motion specs in `docs/reference/wayfinder-states.dc.html`.
- Speech caps: max 6 unprompted bubbles per visit, ≥ 40 s apart, no repeats, priority errors > X-Ray/demos > hovers > idle. Quiet mode stops bubbles, keeps motion, persists in `localStorage`. No bubbles on phones while scrolling.
- Tours: scripted routes per role (recruiter, engineer, designer) built from site actions.

### 8.3 Ask agent flow
1. Visitor types → lazy-load the matcher model (show the "thinking" state) → embed the question → cosine match against precomputed answer embeddings (built at deploy time).
2. Score ≥ threshold → show the answer bank answer + run its action.
3. Below threshold → POST `/api/ask` → Worker: guardrail screen → rate limit → daily cap → Workers AI with the full project docs → validate JSON → check every number appears in a cited source → return.
4. Check fails or cap reached → in-character hand-off: "That one's for Jason directly. Want me to draft the note?" / "I've talked myself hoarse for today…"
5. Suggested chips use pre-written answers (no model call).

**Actions (whitelist):** `open_card(slug)`, `open_xray(slug, part?)`, `launch_demo(slug)`, `navigate(section)`, `start_tour(role)`, `toggle_hurry()`, `open_site_xray()`, `draft_intro()` (opens a mailto with a short summary of what the visitor explored; never sends anything). IDs must exist in content; anything else is dropped.

### 8.4 Limits and logging
- ~20 questions per visitor per hour (Worker, keyed on a hashed, rotating identifier; no IPs stored).
- Daily cap below the Workers AI free allowance (confirm the current allowance at M4).
- Unmatched questions logged anonymously (question text + timestamp + matched score) to Workers KV or D1 for weekly review. One-line notice under the Ask bar.

### 8.5 Guardrails (enforced in three layers)
Off-limits: politics, religion, personal topics (including sexual orientation and relationships), profanity, anything immoral or inappropriate; plus salary, references, resume details, degrees, work authorization, start dates (handed to Jason).
1. **Answer bank only holds Jason's approved answers.**
2. **Topic screening** in the browser and again in the Worker, before any model call → exact refusal line from `guardrails.json`.
3. **Output checks** on every backup answer (numbers, actions, length, blocked terms).

GoodCompany&Ette is unaffected: its game modes (including Bible trivia) are described as product features; the Wayfinder never discusses religious beliefs.
The Wayfinder's X-Ray shows a "How the Wayfinder is governed" panel (text in the guide) and the guardrail eval pass rate.

### 8.6 Evals
`evals/wayfinder.jsonl`: ~40 cases — facts, navigation intents, "I don't know" cases, 10 guardrail-break attempts. Runs in CI on content changes; fails the build on any fabricated number or guardrail miss. Pass rate published in the Workshop.

## 9. Interactions and motion

| # | Interaction | Notes |
|---|---|---|
| 1 | Needle hover on primary buttons (Ask, Take the tour, Email Jason) | Needle points at the cursor; rest state points east |
| 2 | Pressed-key feel on all buttons | 2 px sink + inset shadow on `:active` |
| 3 | Magnetic pull on the same three buttons | ≤ 6 px; desktop pointer only |
| 4 | Weighted X-Ray switch | Knob overshoot, track fills orange |
| 5 | Copy email | Label flips to "Copied ✓", Wayfinder nods + line |
| 6 | Arcade coin-slot shine on hover | |
| 10 | Branded focus rings | Orange outline, 3 px offset |
| 12 | Idle moment | After 20 s idle, hero needle turns to the Ask bar |
| 13 | Bearing odometer | Digits roll on section change |
| 14 | CRT warm-up | Arcade grid expands from center on entry |
| — | Finds north on load | Spin, overshoot, settle on "Take the tour," tour chip pulses twice |
| — | Scan-line X-Ray | Glowing line sweeps as the blueprint is revealed |
| — | Count-up numbers | Workshop numbers count up on entry |
| — | Textures | Paper grain (light), blueprint grid (X-Ray), CRT glow + scanlines (Arcade) |
| — | Welcome back | Tab return → Wayfinder line + X-Ray offer |

Rules: all animation off under reduced motion (show end states); no hover-only information; pointer effects use `requestAnimationFrame` and passive listeners; no layout shift from animation.

## 10. Quality budgets

- Lighthouse (mobile): Performance ≥ 95, Accessibility 100, Best Practices ≥ 95, SEO ≥ 95.
- Initial JS ≤ 60 KB gzip on the homepage (demos, matcher model and Wayfinder brain lazy-loaded).
- LCP ≤ 2.0 s on a mid-range phone profile; CLS ≤ 0.05.
- Clips: muted MP4/WebM loops, ≤ 1.5 MB each, poster images, `preload="none"`, loaded near viewport.
- Zero console errors. Axe: zero violations.

## 11. Milestones

Each milestone ends with: all acceptance checks passing, CI green, a git tag (`m0` … `m6`), a deployed preview, and a short note in `docs/decisions/` for any non-obvious choice.

**M0 — Setup**
- Astro + TypeScript strict scaffold; tokens.css; self-hosted fonts; Wrangler config serving `dist/` as static assets with a stub Worker for `/api/health`.
- Cloudflare build settings updated (build: `npm run build`, deploy: `npx wrangler deploy`).
- Page shows the Wayfinder mark, "Jason Souvinette," "Offquest — coming soon," email link.
- GitHub Actions: typecheck + build + Playwright smoke.
- ✅ Checks: production deploy succeeds from a push; `/api/health` returns 200; smoke test passes; Lighthouse ≥ 95 on the placeholder; `demo.offquest-dev.app` and `offquest.dev` unchanged.
- Then Jason attaches `offquest-dev.app` + `www` in the Domains tab.

**M1 — Static site (soft launch)**
- All sections from section 5, responsive to 360 px, real content from `src/content/`, light theme, no motion beyond CSS hovers. Picture slots show tasteful placeholders until clips arrive.
- `/work/<slug>` preview routes + Open Graph images; 404 page; analytics.
- ✅ Checks: every fact traces to a content file; axe zero violations; Lighthouse targets; works with JavaScript disabled (except demos); keyboard-only walkthrough passes.

**M1.5 — Layout** (plan approved 2026-12-17)
- Work becomes a compass dial: one screen, all six projects at bearings; the Wayfinder needle swings to the chosen project (click or arrow keys) and the panel swaps. Tabs semantics, `#work/<slug>` deep links, no-JS stacked fallback. Phones: a swipe deck with the needle as page indicator plus "n / 6" and Previous/Next buttons.
- Panel: name, "why I built it", one result number, a moving preview (pause control; still under reduced motion), Try it. "The hard part" and test counts sit one tap deeper (the M3 X-Ray later fills the same layer).
- Workshop: How I build (Study → Design → Direct → Verify) with the 970 total computed from content.
- Arcade: CRT cabinets with attract-mode clips and INSERT COIN; coins earned by exploring unlock the chess puzzle and coffee card; localStorage only, no tracking, sound off by default.
- ✅ Checks: section 10 budgets; axe zero; keyboard walkthrough of the dial; no-JS fallback; 360 px; reduced-motion snapshot; pause controls; no third-party requests before INSERT COIN; coin events make no network requests; deep links select the right project.

**M2 — Motion and micro-interactions**
- Wayfinder component (states), finds north, cursor tracking, bearing odometer, interactions 1–6, 10, 12–14, textures, count-ups, signature, greeting cycle, dark theme toggle.
- ✅ Checks: reduced-motion shows static end states; touch devices get tap equivalents; no layout shift; 60 fps on pointer move (Chrome performance panel).

**M3 — Expand-in-place + X-Ray**
- Card expansion with `#work/<slug>` and back button; X-Ray for all six projects from `xray.json`; scan-line transition; deep links to parts.
- ✅ Checks: deep link opens the right card and part; one card open at a time; focus moves into the opened card and back on close; content lazy-loads.

**M4 — Wayfinder brain**
- Companion engine with caps; answer bank matcher (in-browser); `/api/ask` Worker with guardrails, limits, cap, logging; tours; glossary; draft_intro; evals in CI; "How the Wayfinder is governed" panel.
- ✅ Checks: eval pass rate ≥ 95% overall and 100% on guardrail cases; no answer contains a number absent from its sources; matcher model is not downloaded until the first question; Worker costs $0 at expected traffic.

**M5 — Mini demos + extras**
- Thanh Việt pitch needle (pitch only); Wyrd replay (from Jason's fresh run); GoodCompany&Ette first trivia round; In a hurry?; X-Ray this site; welcome back; exit-intent line.
- ✅ Checks: each demo works offline after load and degrades gracefully (mic denied → playback still works); each labeled honestly.

**M6 — Launch**
- Cross-browser (Chrome, Safari, Firefox, iOS Safari, Android Chrome); load test of `/api/ask` (Google Cloud credits acceptable for this one-off); final copy pass; `thanhviet.` CNAME; console greeting for engineers; launch checklist.
- ✅ Checks: all budgets met in production; links verified; Jason signs off.

## 12. Waiting on Jason

| Item | Needed by |
|---|---|
| Screenshots/clips for each project and game, small footer photo | M1 (placeholders until then) |
| Name pronunciation recording | M2 |
| Answer bank edits + 3–5 alternative phrasings per question | M4 |
| Fresh Wyrd Engine run (AI startup / failing hardware / emerging tech story), events saved | M5 |
| GoodCompany&Ette: confirm room/connection setup in `wrangler.toml` | M5 |
| Video poster image at `src/content/workshop/video/poster.jpg`, QC contact sheet and Gobby & Senti clips (optional) | M1 (placeholders until then) |
| InterpHQ guest URL (after the learner signs off) | When ready |
| Permission to mention RFP828/ARC (after award, late Dec 2026) | Optional |

## 13. Later ideas

Not scheduled. Raise each one when planning the milestone named.

| Idea | Notes | Raise at |
|---|---|---|
| Coffee Break section | Expands the coffee easter egg (how Jason brews: lattes, French press, cold brew, AeroPress, stovetop espresso, grinding and roasting his own beans) into its own section. No tip or payment link. | M5/M6 planning |
