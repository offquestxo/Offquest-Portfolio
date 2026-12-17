# 003 — Self-hosted fonts copied from Fontsource

Date: 2026-12-16 · Milestone: M0 · Status: accepted

## Decision
The four families (Space Grotesk, Inter, JetBrains Mono, Mrs Saint Delafield) come from the `@fontsource/*` npm packages. Those packages already ship per-subset woff2 files, so we copy the ones we need into `public/fonts/` with `scripts/copy-fonts.mjs` (`npm run fonts`) and commit them. We need no local subsetting tool, and the site makes no runtime requests to Google.

Weights shipped, matching the CLAUDE.md type spec: Space Grotesk 500/600/700, Inter 400/500/600, JetBrains Mono 400/500, Mrs Saint Delafield 400. That is about 174 KB on disk in total, but a page downloads only the faces it uses (the M0 placeholder uses three).

All four families are under the SIL Open Font License 1.1, which allows self-hosting.

## Vietnamese
M0 ships the `latin` subset only. "Thanh Việt" and "Xin chào" appear from **M1** (Work section, greeting cycle), so the `vietnamese` (and, where needed, `latin-ext`) subsets of Space Grotesk and Inter are added in M1, with `unicode-range` on each `@font-face` so latin-only pages never download them.

## Update — M1
Done. `scripts/copy-fonts.mjs` now copies the `vietnamese` subset of Space Grotesk 500/600/700, Inter 400/500/600 and JetBrains Mono 400/500 (8 files, ~35 KB on disk) and generates `src/styles/fonts.css`, giving every face Fontsource's `unicode-range`. A browser fetches a Vietnamese face only when a character like "ệ" is on the page: the homepage fetches Space Grotesk 600 (≈4 KB) for "Thanh Việt". `latin-ext` isn't needed: à and á are in `latin`. A Playwright test checks the Vietnamese face loads and covers "ệ".
Note: Fontsource's `latin` range doesn't include → (U+2192) or ↗ (U+2197); those arrows render from the system font. Acceptable; revisit if it looks off.
