# 005 — Build `dist/` from `wrangler.jsonc` so preview branches deploy

Date: 2026-12-16 · Milestone: M0 follow-up (before M1) · Status: accepted

## Context
Workers Builds preview branches (the **Previews Base** settings) ignore the dashboard build command. The dashboard showed `npm run build` and `NODE_VERSION=26` saved. Even so, three preview builds of `m0-setup` (`24b6e44`, `4db7603`, `a2f74c6`) recorded "Build command: None" and "Build variables: None", went straight from `npm clean-install` to `npx wrangler preview`, and failed with:

> The directory specified by the "assets.directory" field in your configuration file does not exist: /opt/buildhome/repo/dist

The production branch is unaffected; its build command runs. Wrangler itself labels `wrangler preview` an open beta command, so this looks like a bug in the beta Previews feature.

## Decision
Add a custom build to `wrangler.jsonc`:

```jsonc
"build": { "command": "npm run build", "watch_dir": "src" }
```

Wrangler runs it before `wrangler deploy`, `wrangler preview` and `wrangler dev`, so `dist/` exists no matter what the dashboard does.

Because Wrangler now builds the site itself, the Playwright `webServer` and `npm run preview` call `wrangler dev` directly; there's no `npm run build &&` in front any more.

## Evidence
- Branch `previews-build-step` (`741f0ae`): the Workers Builds preview **succeeded**.
- Preview URL `https://previews-build-step-offquest-portfolio.jasonsouvinetteoq.workers.dev`: Playwright smoke 12/12 passed. Lighthouse mobile scored Performance 100 · Accessibility 100 · Best Practices 100 · SEO 63. SEO is low only because Cloudflare serves previews with `x-robots-tag: noindex`, which is expected. Production has no such header.
- Locally, with `dist/` deleted, `wrangler dev` rebuilt it from the build step and the tests passed.

## Trade-offs
- In production the site builds twice: once by the dashboard build command, once by `wrangler deploy`. That costs a few seconds, and the Astro build takes about 1 s. We keep the dashboard build command so production doesn't depend on this workaround.
- With `watch_dir`, `wrangler dev` rebuilds on every change under `src/`. That's fine for an Astro static site. Use `npm run dev` (Astro) for fast UI work.
- Preview lighthouse runs score SEO low by design; budgets in SPEC 10 apply to production only.

## Revisit
When Cloudflare fixes Previews Base build commands, we can remove the `build` block. If we keep it, note that the dashboard and Wrangler both build.
