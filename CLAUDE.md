# CLAUDE.md — Offquest portfolio

You are building Jason Souvinette's portfolio at offquest-dev.app. Read `SPEC.md` first; it is the source of truth for *what* to build. This file is *how*.

## Working agreement
- Work one milestone at a time (SPEC section 11). Start each session by stating the milestone and its acceptance checks; end by running every check and reporting pass/fail with evidence.
- Small commits with clear messages. Tag each finished milestone (`m0`…`m6`). Never push to `main` with failing CI.
- Write a short decision note in `docs/decisions/NNN-title.md` for any non-obvious choice (library, trade-off, deviation from SPEC).
- When something in SPEC is unclear or a fact is missing, stop and ask Jason. Leave a visible `[TODO: …]` rather than guessing.
- Jason reviews every milestone. Prefer clear, boring code over clever code.

## Hard rules
1. **Never touch** `demo.offquest-dev.app` (GIS, open RFP) or `offquest.dev` (touch grass, live Stripe): no DNS, config, header or code changes.
2. **Never deploy from the laptop.** Local Wrangler is logged in to a different Cloudflare account. Deploys happen only through Cloudflare Workers Builds on push to `main`. `wrangler dev` locally is fine.
3. **$0 hosting.** Cloudflare free tier only. Nothing the site depends on may run on Google Cloud.
4. **No invented facts.** All copy, numbers and project details come from `src/content/`. If it isn't there, it doesn't ship.
5. **No secrets in the repo.** Use Wrangler secrets / environment variables. No private data: no home address, phone, salary, resume details, client names, RFP text.
6. **Honesty about AI.** Never imply Jason hand-wrote all the code. The approved wording is in `docs/wayfinder-guide.md`.
7. **Wayfinder guardrails are code, not just prompts.** It shows only approved answers, screens topics in the browser before any answer appears, and hands off to Jason instead of guessing. Nothing generates text (SPEC 8.1, 8.5).
8. **Accessibility is a requirement.** WCAG 2.1 AA, real buttons and links, labels, visible focus, `prefers-reduced-motion` respected everywhere.

## Commands
```bash
npm install
npm run dev          # Astro dev server
npm run build        # static build to dist/
npm run preview      # preview the build
npm run check        # astro check + tsc
npm run test         # Playwright (smoke, interactions, axe)
npm run eval         # Wayfinder evals, offline (add -- --write to update the published score)
npx wrangler dev     # run the Worker + assets locally
```
Keep these script names working; CI calls them.

## Structure
```
src/
  pages/              # index.astro, work/[slug].astro, 404.astro
  components/         # Astro components (static)
  islands/            # interactive components (Wayfinder, XRay, AskBar, demos)
  content/            # projects/, wayfinder/, site.json  (see SPEC 7)
  styles/tokens.css   # design tokens (below) — the only place raw colors live
  styles/global.css
  lib/                # shared TS: actions, matcher, guardrails, motion helpers
worker/               # Cloudflare Worker: /api/health
public/fonts/         # self-hosted, subset woff2
evals/                # wayfinder.jsonl (scored), tuning.jsonl (practice) + runner
scripts/              # build-wayfinder.mjs: matcher index, model download, browser bundle
tests/                # Playwright specs
docs/reference/       # v4 mockup + Wayfinder states (read-only references)
docs/decisions/       # decision notes
```

## Design tokens (from the v4 mockup)
```css
:root {
  /* light */
  --ivory: #F5F1E8;        /* page */
  --ivory-2: #EDE7DA;      /* tiles, demo panels */
  --card: #FFFFFF;
  --ink: #1E1C1A;          /* text, dark surfaces */
  --ink-2: #4A433B;        /* body secondary */
  --muted: #6B5E4F;        /* mono labels */
  --line: #E2DACB;         /* rules, card borders */
  --line-2: #D6CDBC;       /* input/button borders */
  --orange: #C2541B;       /* accent fills, needle */
  --orange-deep: #8E3A10;  /* needle dark facet, pressed shadow */
  --orange-text: #A9441A;  /* orange text on ivory (AA) */
  --orange-hover: #7E3212;
  /* dark surfaces (X-Ray, Arcade) */
  --night: #171513;        /* X-Ray blueprint */
  --night-2: #2A2623;      /* arcade cards */
  --night-line: #3D3732;
  --night-line-2: #4A443D;
  --night-text: #E4DCCD;
  --night-muted: #C9BFAE;
  --orange-night: #E0743A; /* accents on dark */
  --orange-night-text: #F0A77E;
  --pass-green: #8FD19E;   /* "212 passed" */

  --font-display: 'Space Grotesk', system-ui, sans-serif;  /* 500/600/700 */
  --font-body: 'Inter', system-ui, sans-serif;             /* 400/500/600 */
  --font-mono: 'JetBrains Mono', ui-monospace, monospace;  /* 400/500 */
  --font-signature: 'Mrs Saint Delafield', cursive;

  --radius-sm: 8px; --radius: 12px; --radius-lg: 20px; --radius-xl: 24px;
  --ease-spring: cubic-bezier(.3, 1.4, .5, 1);
  --ease-snap: cubic-bezier(.3, 1.8, .5, 1);
  --ease-out: cubic-bezier(.2, .7, .2, 1);
  --dur-press: 120ms; --dur-ui: 250ms; --dur-needle: 450ms; --dur-scan: 800ms;
}
```
Type scale: hero `clamp(44px, 6.6vw, 88px)` / line-height 0.98 / tracking −0.045em; section titles 36–40px; card titles 22–30px; body 16px / 1.55; mono labels 11–13px uppercase, tracking 0.06–0.08em.
Layout: max-width 1240px, side padding `clamp(20px, 4vw, 40px)`, sections 72–96px vertical rhythm. Touch targets ≥ 44px.
Contrast: check every text/background pair against AA; use `--orange-text` (not `--orange`) for orange text on ivory.

## The Wayfinder mark (exact geometry)
SVG `viewBox="0 0 200 200"`, rotation origin `92px 92px` (`transform-box: view-box`):
- Ring (the Q): `<path d="M 121 142.2 A 58 58 0 1 1 142.2 121" stroke-width="14" fill="none"/>` in `--ink` (or ivory on dark)
- Needle outline/cut: `<polygon points="74,74 123,97 184,184 101,119"/>` filled `--orange`, stroked in the background color (8px) to cut the ring
- Needle dark facet: `<polygon points="74,74 123,97 184,184"/>` filled `--orange-deep`
- Hub: `<circle cx="92" cy="92" r="7"/>` in `--ink`, stroked background color
- At rest the needle points south-east (45°). To aim at an angle θ (degrees, screen coords), rotate the needle group by `θ − 45`.
Motion states and timings: `docs/reference/wayfinder-states.dc.html` and `home-v4.dc.html` (keyframes `wf-north`, `wf-tumble`, `wf-float`, `wf-scan`, `wf-nodA/B`).

## Reading the reference mockups
`docs/reference/*.dc.html` are design-tool files: inline-styled HTML inside `<x-dc>` with `{{holes}}`, `<sc-if>`/`<sc-for>`, and a `class Component extends DCLogic` script. Use them for layout, copy, styles and behavior logic. Do **not** copy their runtime syntax; rebuild as Astro components + islands.
Their copy is a draft. Where it conflicts with `docs/gathered/project-facts.md`, `SPEC.md` or `src/content/`, those win (the facts file first). Known conflict: `[YOUR EMAIL]` is now `jason@offquest-dev.app`.

## Code conventions
- TypeScript strict. No `any` without a comment explaining why.
- Islands hydrate as late as possible (`client:visible` / `client:idle`; `client:load` only for the hero Wayfinder if needed).
- Pointer effects: one `requestAnimationFrame` loop per island, passive listeners, no React state updates per mousemove when a CSS variable will do.
- All motion behind a `prefersReducedMotion()` check; provide the end state.
- Content access through typed collection schemas (zod) so a missing field fails the build.
- Wayfinder actions validated against a whitelist of real IDs from content at build time.

## Testing
- Playwright: smoke (page loads, no console errors), keyboard walkthrough, card expand/deep links, In a hurry?, X-Ray toggles, reduced-motion snapshot.
- axe on every route; zero violations.
- Lighthouse CI budgets from SPEC 10, mobile profile.
- `npm run eval` gates any change to `src/content/wayfinder/` or `src/lib/wayfinder/`.
