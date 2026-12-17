# 010 — Content-Security-Policy and security headers

Date: 2026-12-17 · Milestone: M1 (content round 2) · Status: accepted

## Decision
`public/_headers` (Workers static assets honor it, and so does `wrangler dev`, so tests see the same headers as production) sets on every static path:

```
default-src 'self';
script-src 'self' https://static.cloudflareinsights.com;
connect-src 'self' https://cloudflareinsights.com;
img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self';
frame-src https://www.youtube-nocookie.com;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
upgrade-insecure-requests
```
plus `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`.

- **No inline scripts.** The four small scripts (analytics loader, `/work` redirect, copy email, video facade) moved to `public/js/*.js` and read their values from `data-` attributes, so `script-src` needs no `'unsafe-inline'` and no per-page hashes. A test fails if any built page has an inline `<script>`.
- **Styles allow `'unsafe-inline'`.** Astro inlines small component styles and we use a few `style=` attributes (aspect ratios, needle angle). Hashing those is brittle and the risk of injected CSS on a static site with no user content is low.
- **Third parties match the third-party test:** Cloudflare Web Analytics (script + report endpoint; production host only, decision 008) and the YouTube embed (frames only, after a click, decision 009).
- `/api/*` responses come from the Worker and are not covered; they're JSON.

## Revisit at M2
Astro islands emit an inline bootstrap `<script>` for hydration. When the first island lands, either add its hash to `script-src` or switch to Astro's built-in `security.csp` (meta tag with generated hashes). The inline-script test will flag it.

## Tests
`tests/csp-video.spec.ts`: headers on `/`, a `/work` page and the 404; no inline scripts in `dist/`; no CSP violations logged on the homepage; beacon absent off the production host.
