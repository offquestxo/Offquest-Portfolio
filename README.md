# Offquest portfolio

Jason Souvinette's portfolio: [offquest-dev.app](https://offquest-dev.app).

A static [Astro](https://astro.build) site served by Cloudflare Workers, with a small Worker for `/api/health`. The Wayfinder, the compass that answers questions, runs in the visitor's browser: it picks from approved answers and never generates text.

## Run it

```bash
npm install
npm run dev              # dev server
npm run build            # static build to dist/
npm run preview          # the build and the Worker, together

npm run check            # types
npm run eval             # Wayfinder evals, offline
npm test                 # Playwright: Chromium and Firefox
npm run test:webkit      # Playwright: Safari's engine
npm run lighthouse       # Lighthouse budgets (start `npm run preview` first)
```

First time only: `npx playwright install chromium firefox webkit`.

## Where things are

- `src/content/`: every word, number and project detail on the site
- `docs/decisions/`: why it's built this way
- `evals/`: the questions the Wayfinder is scored on

Pushes to `main` are deployed by Cloudflare Workers Builds.
