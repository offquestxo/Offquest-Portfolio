# 008 — Picture placeholders, analytics, and /work pages

Date: 2026-12-16 · Milestone: M1 · Status: accepted

## Placeholders
Until clips arrive, each picture slot (`src/components/Media.astro`) is a typographic poster: the project's headline number on a faint blueprint grid, at the same aspect ratio the clip will use, `aria-hidden` because the number is already in the card text. No "coming soon" text. Adding `clip: { mp4, webm, poster, alt }` to a project's frontmatter swaps in a muted `<video preload="none">` with zero layout shift. Autoplay rules (reduced motion, near-viewport loading) come with the clips in M2/M3. The contact photo is an ivory disc with the Wayfinder mark.

## Analytics
Cloudflare Web Analytics, token in `site.json` (public by design, not a secret). A small same-origin script (`public/js/analytics.js`, token and host passed as `data-` attributes) injects the beacon only when `location.hostname` is `offquest-dev.app`, so preview builds (`*.workers.dev`), `wrangler dev` and CI never send page views and tests stay offline. One build serves both production and previews, so the check has to happen in the browser, not at build time. A test asserts the beacon is never requested off the production host. (Content round 2 moved this out of an inline script for the CSP, decision 010.) The third-party request test allows `static.cloudflareinsights.com` and `cloudflareinsights.com` (where the beacon reports).

## /work/<slug>
Static pages with their own title, description, canonical URL and OG image. A tiny same-origin script (`public/js/to-home.js`, target in `data-home`) `location.replace`s to `/#work/<slug>` (replace, so Back doesn't loop). Without JS the page shows the project in full. Tests audit these pages with axe by stubbing that script out.

## Controls that arrive later (decision A)
The Ask bar, ⌘K, tour and X-Ray chips, In a hurry?, X-Ray this site and the theme toggle are not rendered in M1, so there are no dead buttons. The hero keeps "Play a game" (→ `#arcade`). The "finds north" spin also waits for M2 (SPEC: no motion beyond CSS hovers in M1).

## Update (M1.5): SPA tracking off
The Work dial rewrites `#work/<slug>` with `history.replaceState`, and the Cloudflare beacon's default SPA mode reported each of those as a page view. That inflated page views and sent requests while a visitor explored, which breaks the Arcade promise that coin events make no network requests (decision 013). The beacon now loads with `spa: false`, so only real page loads count. A test serves the build under the production hostname, with the beacon stubbed, and checks the setting.
