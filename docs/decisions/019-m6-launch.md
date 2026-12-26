# 019 — M6: launch

Date: 2026-12-26 · Status: built to the approved plan (`docs/drafts/m6-launch-plan.md`), waiting for Jason's review.

## Decisions
1. **Unfinished text is left out, not shown.** Until now a missing fact appeared as `[TODO: …]` so it couldn't pass as copy. For
   launch the line or box is dropped and the `[TODO]` stays in the content file. In `xray.json` a "why" that starts with `[TODO`
   renders nothing; in `index.md` it is a YAML comment. A test fails if any page contains `[TODO`.
2. **Phones lay out the Work deck before the first paint.** The panels used to load stacked and `work-dial.js` turned them into the
   deck, which moved everything for anyone following a project link (CLS 0.90). The deck's CSS now applies from `html.js`, set in
   `<head>`. Without JavaScript the panels are still stacked.
3. **Project addresses end in a slash** (`/work/gis/`) in links, canonicals and the sitemap, because that is the form Cloudflare
   serves. The form without it still redirects, so links already shared keep working.
4. **Firefox and Safari's engine run in Playwright.** WebKit gets its own HTTPS server (`npm run test:webkit`): it applies the CSP's
   `upgrade-insecure-requests` to 127.0.0.1, so over HTTP it loads no files. Playwright's WebKit is close to Safari, not the same.
5. **CI is split into parallel jobs**, one per browser, plus Lighthouse, and one "CI passed" job to require before merging. It runs
   on pull requests and on `main`; it used to run twice for every push to a pull request.
6. **Lighthouse is a short script, not Lighthouse CI.** It needs one package and no server or stored history. A page that misses a
   budget is measured up to three times, because shared machines are noisy.
7. **Automated browsers never load the analytics beacon** (`navigator.webdriver`), so checking the live site doesn't add visits.
8. **The greeting takes only the room "Hi," needs.** The longer greetings slide the name over with a transform, so nothing reflows.

9. **Focus returns after closing a panel in Safari.** Safari doesn't focus a clicked button; it focuses whatever is around it. The
   demos, "X-Ray this site" and the Ask panel now count that as focus having been inside.

## Not solved here
- **Cloudflare deploys `main` without waiting for GitHub's tests.** SPEC section 4 says main deploys only when green. What makes that
  true in practice is merging only after "CI passed" is green on the pull request. GitHub can enforce it with a branch rule, which
  is Jason's setting.
- **Five advisories in build tools** (`svgo` and what it uses, through Astro). The offered fix is a downgrade to Astro 5. They
  concern hostile SVG or HTML input at build time; the site builds only its own files, and none of it ships to visitors.
