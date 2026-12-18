# 009 — YouTube Short as a click-to-play facade

Date: 2026-12-17 · Milestone: M1 (content round 2) · Status: accepted

## Context
The Workshop's Video & animation card shows Jason's YouTube Short. A normal YouTube embed loads YouTube's player, scripts and tracking on page load, which breaks the "no third-party requests on load" rule, costs ~1 MB, and adds a privacy notice we don't want.

## Decision
- `src/components/VideoFacade.astro` renders a 9:16 frame with a self-hosted poster and a real `<button>` ("Play the YouTube Short"), described by a visible note: "Loads YouTube when you press play."
- `public/js/video-facade.js` reveals the button, and on click replaces the frame's contents with an iframe from `https://www.youtube-nocookie.com/embed/<id>?autoplay=1&playsinline=1&rel=0`, with a `title` and `allow` list, then moves focus into it. Nothing from YouTube is requested before the click.
- Without JS the button stays hidden (no dead controls, decision A in 008) and the plain "Watch on YouTube" link does the job.
- Poster: put `src/content/workshop/video/poster.{jpg,png,webp}` in place and `import.meta.glob` picks it up at build time and runs it through `astro:assets` (resized, self-hosted). Until then a neutral placeholder shows `[TODO: poster image]`.
- Poster added 2026-12-18: `poster.png`, a 259×389 crop of the Short's thumbnail (the 9:16 frame trims the sides slightly; the full 1080×1920 replaces it later). Its alt text lives in `workshop.json` (`posterAlt`) because the thumbnail carries words ("$0 GAME", the platform comparison). The requested widths are clamped to the source width so nothing is upscaled.
- The embed id is validated (11 chars, `[\w-]`) by the zod schema and again in the script.

## Tests
`tests/csp-video.spec.ts`: the page-load test sees only the site's own host; after clicking, the only new host is `www.youtube-nocookie.com` (the embed is stubbed with `page.route` so the test is offline-safe and deterministic); the iframe has a title and receives focus; Enter works; axe passes on the Workshop; without JS the button is absent and the link points at the Short. The page-load third-party test in `smoke.spec.ts` is unchanged.

## Trade-offs
After the click, YouTube's player loads its own resources inside the iframe (thumbnails, video streams). That's YouTube's privacy-enhanced mode and happens only on the visitor's request. The CSP allows only `www.youtube-nocookie.com` as a frame source (decision 010).
