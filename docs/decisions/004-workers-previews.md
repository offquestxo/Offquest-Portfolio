# 004 — Preview builds use Workers Previews (`wrangler preview`)

Date: 2026-12-16 · Milestone: M0 · Status: accepted

## Context
Workers Builds runs non-production branches (for example `m0-setup`) using the **Previews Base** build settings, which are separate from **Production**. The default Preview command is `npx wrangler preview`. That command fails unless `wrangler.jsonc` has a `previews` block:

> Your Wrangler configuration is missing a `previews` block to run this command.

## Decision
- Add `"previews": {}` to `wrangler.jsonc`. Previews don't inherit top-level bindings or vars, but an empty block is enough while the Worker has none. `assets` and `compatibility_date` stay at the top level and apply to both. Production `wrangler deploy` only reads top-level settings.
- In the dashboard, Previews Base needs the same build command and Node version as Production (`npm run build`, `NODE_VERSION=26`), and Preview URLs must be enabled. Otherwise preview builds upload without `dist/` and create no URL.
- Previews are available on the Workers Free plan (100 Previews per Worker).

## Later
When the Worker gains bindings (KV/D1 for logging, Workers AI in M4), add the preview versions of those bindings inside `previews`, or preview builds will run without them.
