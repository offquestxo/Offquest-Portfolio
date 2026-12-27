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
   The project X-Rays do too, after a click on a part (2026-12-27). Only WebKit on a Mac shows this: on GitHub's Linux machines it
   does focus clicked buttons, so run `npm run test:webkit` on the Mac after touching focus code.
10. **Safari can run scripts before the stylesheet is in.** Anything that measures the page then gets wrong numbers: project and X-Ray
    links landed on the wrong card, and count-ups locked in too wide. `work-dial.js` and `motion.js` now wait for the styles first.
    New code that measures at load must do the same.
11. **Speed is measured over HTTP/2**, like production, through a small front door in `scripts/lighthouse.mjs`. Links to the two
    projects with clips have a looser LCP limit there (2.6 s): the local model reads about 0.45 s high. On a Cloudflare preview
    (2026-12-26, 4 runs each) they took 1.92-2.05 s and 1.98 s against SPEC's 2.0 s, so there is no room to spare. Check them on the
    live site after each deploy: `LIGHTHOUSE_BASE_URL=https://offquest-dev.app npm run lighthouse`.
    Live, 2026-12-27, after PR 19: touch grass 1.90-1.97 s (5 runs, passes). GoodCompany&Ette 1.82-2.05 s, on the line: over in 1 of
    4 single runs, and in all three tries of the script (2.05 s). Every other page is 1.07-1.23 s.
12. **Tests don't expect sound where the test browser has none.** Playwright's WebKit, and Firefox on GitHub's machines, never move the
    audio clock; there the tests check the site's silent version. Real Safari sound is checked by hand on an iPhone.

## Not solved here
- **Cloudflare deploys `main` without waiting for GitHub's tests.** SPEC section 4 says main deploys only when green. What makes that
  true in practice is merging only after "CI passed" is green on the pull request. GitHub can enforce it with a branch rule, which
  is Jason's setting.
- **Five advisories in build tools** (`svgo` and what it uses, through Astro). The offered fix is a downgrade to Astro 5. They
  concern hostile SVG or HTML input at build time; the site builds only its own files, and none of it ships to visitors.
