# 002 — TypeScript 6.x, not 7.0

Date: 2026-12-16 · Milestone: M0 · Status: accepted

TypeScript 7.0 (the native compiler) is the latest release, but `@astrojs/check` 0.9.12, which powers `npm run check`, only supports TypeScript 5 and 6 (peer dependency). We pin `typescript@^6` and use Astro's `strictest` tsconfig preset.

Revisit when `@astrojs/check` supports 7.
