# M4: the Wayfinder. Plan (approved, with changes)

Status: **approved by Jason 2026-12-22 with the changes below.** One PR, tag `m4`. This replaces the first draft.

## The big change: no live AI

The Wayfinder answers only from the answer bank. Nothing generates text and nothing can cost money. There is no `/api/ask`, Workers AI binding, D1, rate limit, daily cap, question log, Cloudflare token or live eval. That design is kept in SPEC section 13.

## What gets built

1. **Ask bar** in the hero and a panel at the bottom right. ⌘K / Ctrl+K opens it from anywhere; Escape closes it and focus returns. Answers are announced politely. Chips never load the model.
2. **Matcher:** all-MiniLM-L6-v2, self-hosted, in a Web Worker, loaded on the first typed question that needs it. It only picks which prepared answer fits. Questions never leave the browser.
3. **No good match:** "That one's for Jason directly. Want me to draft the note?" with `draft_intro` and a few suggested questions.
4. **Guardrails:** approved answers only, topic screening in the browser, a hand-off instead of a guess.
5. **Actions:** the whitelist, checked at build time. Until M5, `launch_demo` opens the card, `open_site_xray` goes to the governed panel, `toggle_hurry` does nothing. `draft_intro` opens a mailto and sends nothing.
6. **Companion:** every trigger in the guide; at most 6 unprompted bubbles a visit, 40 s apart, no repeats, priority order; none on phones while scrolling; quiet mode remembered.
7. **Tours** (recruiter, engineer, designer) and the **glossary** (highlight a term, or press it in an X-Ray).
8. **Governed panel** in the Workshop until "X-Ray this site" (M5).
9. **Evals:** offline only, in CI. 46 cases, 10 of them attempts to break the guardrails.
10. **Answer bank:** 93 answers (50 + 43), including the fixes Jason approved. Held ones never reach the browser.

The Georgia demo and its AI search are not touched.

## Acceptance checks

1. Evals: at least 95% overall and 100% on guardrail cases, in CI.
2. Every number the Wayfinder can say appears in the content or the facts file.
3. No request for the model or its runtime before the first typed question. Chips never load it.
4. **Typing a question makes no request except for the site's own matcher files.**
5. Off-limits and hand-to-Jason questions get the exact `guardrails.json` line.
6. Bubble caps under a fake clock: at most 6, at least 40 s apart, no repeats, priority order; quiet mode persists; none on phones while scrolling.
7. Keyboard: ⌘K / Ctrl+K, Escape, focus return, tours and glossary.
8. `draft_intro` is a mailto link and sends nothing.
9. The homepage stays within SPEC 10 budgets.
10. Standing checks: axe zero in both themes, reduced motion, 360 px, CLS 0, CI green, protected sites unchanged.

## Before merging

Jason reviews `docs/drafts/m4-content-review.md` in one pass. The PR isn't merged until he approves it.
