# 001 — Static Astro served as Cloudflare Workers static assets

Date: 2026-12-16 · Milestone: M0 · Status: accepted

## Decision
- Astro 7.5.2, `output: 'static'`, no Cloudflare adapter. `astro build` writes plain files to `dist/`.
- One Worker (`worker/index.ts`), configured in `wrangler.jsonc`:
  - `assets.directory: "./dist/"`, binding `ASSETS`
  - `run_worker_first: ["/api/*"]`: only API requests invoke the Worker; every page, font and image is served by the assets layer without running code
  - `not_found_handling: "404-page"`: serves `dist/404.html` when it exists (the page arrives in M1)
- Workers Builds runs `npm run build` then `npx wrangler deploy` on push to `main`. Nothing deploys from a laptop.

## Why
- SPEC section 4 asks for a fully static build with the Worker handling only `/api/*`. Without an adapter there is no SSR runtime to ship or keep updated, and the X-Ray brag about page weight stays honest.
- With `run_worker_first` limited to `/api/*`, static requests don't count as Worker invocations, which keeps the free tier comfortable.

## Other choices
- TypeScript 6, not 7: `@astrojs/check` 0.9.12 declares `typescript: ^5 || ^6`. See 002.
- npm 11 `allowScripts`: only `esbuild` and `workerd` may run install scripts, because they fetch their platform binaries. Any new package with install scripts has to be approved explicitly.
- Node 26 (current LTS line), pinned in `.nvmrc` for CI and set as `NODE_VERSION` in Workers Builds. If Workers Builds can't provide 26, fall back to 22 and record it in a new note.
