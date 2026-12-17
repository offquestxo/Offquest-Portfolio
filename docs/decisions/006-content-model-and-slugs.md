# 006 — Content model and project slugs

Date: 2026-12-16 · Milestone: M1 · Status: accepted

## Decision
- **Collections (zod, `src/content.config.ts`):** `projects` (`projects/<slug>/index.md`), `xray` (`projects/<slug>/xray.json`), and the Wayfinder's `answers`, `lines`, `glossary`. Single-object files (`site.json`, `workshop.json`, `wayfinder/guardrails.json`) are parsed with zod in `src/lib/content.ts`. A missing field fails the build.
- **`workshop.json`** is new (not listed in SPEC 7): the Workshop's evidence cards, the AI-honesty line and "More work" needed a home that isn't a project.
- **Slugs** are the ones the guide's answer bank already uses: `thanh-viet`, `gis`, `wyrd`, `interphq`, `touch-grass`, `goodcompany` (`interphq` replaced `knowledge-assistant` in content round 2, when that project was deleted). M4's action whitelist then needs no mapping. Cost: `/work/gis` is a terse URL.
- **Build-time checks** (`src/lib/projects.ts`): every answer-bank action is parsed against the whitelist (`src/lib/actions.ts`) and must name a real project, section, tour or X-Ray part; exactly one lead project; every project has a link or a "why not" note.
- **Wayfinder files** were transcribed from `docs/wayfinder-guide.md` by script (50 answers, 21 line groups, 8 glossary terms). `alternatives` stay empty for Jason (M4). Nothing reads them in M1.
- **Facts:** a Playwright test extracts every number from every page's text and fails if it isn't in `src/content/`. `[TODO: …]` markers render visibly in orange mono.
- Card ids are `work/<slug>`, so `/#work/<slug>` scrolls to the card natively today and is ready for M3's expand-in-place.
