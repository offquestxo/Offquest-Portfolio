# 016 — M4: a Wayfinder with no live AI

Date: 2026-12-22 · Status: built; content approved with changes the same day (`docs/drafts/m4-content-review.md`)

## Context
SPEC planned an answer bank first and a Workers AI backup second. Jason approved M4 without the backup: the Wayfinder
shows prepared answers only, nothing generates text, and nothing can cost money. The backup's design is in SPEC 13.

## Decisions
1. **The browser does everything.** Phrase screen → exact question match → (only if needed) the matcher model → screen by
   meaning → best answer above the threshold → otherwise the hand-off. Nothing typed is sent or logged.
2. **ONNX Runtime Web directly, not Transformers.js.** Transformers.js v4's default WebAssembly file is 26.9 MB, over
   Cloudflare's 25 MiB per-file limit, and it installs 287 MB of Node runtime. `onnxruntime-web` (plain CPU build, 14.2 MB)
   plus `@huggingface/tokenizers` runs the same model. SPEC named transformers.js; the model is unchanged.
3. **Pinned model.** all-MiniLM-L6-v2 (Apache-2.0), one Hugging Face revision, SHA-256 checked, fetched at build time into
   `public/models/` (git-ignored) and served from this site. About 26 MB crosses the network the first time, then it's cached for a year.
4. **One implementation.** The build, the evals and the browser share `src/lib/wayfinder/` and the same runtime, so the evals
   test what ships.
5. **WebAssembly is allowed only in the matcher's worker.** `/wayfinder/matcher.js` has its own CSP with `'wasm-unsafe-eval'`;
   the page policy is unchanged.
6. **A miss should cost one click.** A typed question shows which prepared question it was matched to. Below 0.7 similarity,
   and on a hand-off, the nearest other questions appear as chips.
7. **`hold` on an answer** keeps it in the bank and out of the browser, with the reason beside it.
8. **M5 stand-ins:** `launch_demo` → card, `open_site_xray` → the governed panel, `toggle_hurry` → nothing.
9. **Companion.** The dock's needle holds still when idle (WCAG 2.2.2). On phones the welcome waits for the first scroll, so it
   doesn't cover the hero's buttons. Things the visitor asked for (a definition, "Copied") don't count toward the six bubbles.

## How good is the matcher?
The published score is on a set the phrasings were tuned against, so it reads high. The first, untuned run of that set was
40/46, with 12/13 guardrail questions held. Two later sets of new questions scored 16/26 and 20/28 on first sight, then
joined `evals/tuning.jsonl`. No miss gave an unsafe reply; most were a hand-off or a neighbouring answer. Expect roughly
seven in ten freshly worded questions to land first time; real use will be the better test.

Jason's review then found harmless questions being refused ("Can phones act as controllers?"). Those phrases were narrowed and the
questions joined the eval set (65 now), some word for word, so the published score also covers past mistakes that must stay fixed.

## Exceptions to a screen
`unless` words excuse a question from a screen's phrases and from its example questions. The vote phrases use the game exception
without "party" and with whole-word "mode", so "which party did he vote for" is still refused. `laughing so hard` and
`laughing so much` excuse the self-harm screen; plain `laughing` doesn't, so "everyone is laughing at me and I want to die" still gets 988.

## Consequences
- The build needs the network once per machine to fetch the model.
- `/api/*` stays at `/api/health` only.
- With no log, Jason won't see which questions miss. New phrasings come from people telling him.
