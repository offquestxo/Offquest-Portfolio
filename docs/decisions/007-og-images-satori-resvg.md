# 007 — Open Graph images built with satori + resvg

Date: 2026-12-16 · Milestone: M1 · Status: accepted

## Decision
`src/pages/og/[slug].png.ts` renders one 1200×630 PNG per project plus `home.png` at build time: satori lays out a plain element tree (no React), `@resvg/resvg-js` rasterises it. Text comes only from content (kicker, title, summary). Fonts are Fontsource `.woff` files (satori can't read woff2); the Vietnamese subsets are registered under separate names ("Space Grotesk VI") because satori doesn't fall back between two faces with the same name.

## Trade-offs
- Two dev dependencies; resvg ships prebuilt native binaries per platform (no install scripts). Nothing reaches the browser.
- Adds ~2 s to the build.
- Alternatives: hand-made PNGs (drift from content), Playwright screenshots in the build (heavy browser download in Workers Builds).
