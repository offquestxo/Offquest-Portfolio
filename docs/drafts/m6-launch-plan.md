# M6: launch. Plan (approved by Jason, 2026-12-26)

One branch (`m6-launch`), one PR, tag `m6`. Audited on the live site, 2026-12-25.

## What the audit found

**Healthy:** homepage and both views score 100 in every Lighthouse category (LCP 1.1 s, CLS 0); no console errors; every link answers except LinkedIn, which blocks automated checks; no secrets, personal emails or phone numbers found in the repo; no known vulnerabilities in what ships.

**Needs work**

| # | Finding | Who |
|---|---|---|
| 2 | Visible TODOs: InterpHQ guest link, touch grass store line (3 places), 5 hard parts, 9 X-Ray "why" lines | Jason's words, or hide |
| 3 | The Wayfinder says there is a "clip" of GoodCompany&Ette; out of date (there is a playable round). "Paused" for the store is right under either line in the facts file | Me |
| 4 | Safari, Firefox and real phones have never been tested | Both |
| 5 | Production deploys before CI finishes. SPEC section 4 says main deploys only when green | Both |
| 6 | CI takes 12 to 14 minutes and is stopped at 15 | Me |
| 7 | No Lighthouse check in CI, though SPEC and CLAUDE.md call for one | Me |
| 8 | `/work/wyrd/` scores 76: layout shift 0.90 (budget 0.05) as it forwards to the homepage. The other project links use the same forward | Me |
| 9 | `thanhviet.offquest-dev.app` doesn't exist yet; the site links to `thanhviet1.vercel.app` | Jason, then me |
| 10 | Sitemap and canonical addresses redirect (`/work/gis` to `/work/gis/`) | Me |
| 11 | No console greeting, no iPhone home-screen icon, no README | Me |
| 12 | One test's cleanup bug can stop another test from running; live tests count as visits in analytics | Me |
| 13 | 5 advisories in build tools (2 high). Not shipped to visitors | Me |
| 14 | "Hi," sits indented from the headline because space is kept for longer greetings; header links are unevenly spaced | Me |

## What gets built

1. **Words and placeholders.** Fill in what Jason supplies. Anything still missing on launch day: the line or box is left out of the page and the `[TODO]` stays in the content file (approved). Fix the out-of-date Wayfinder answer and re-run the evals.
2. **Copy pass.** Read every visible word against `project-facts.md`. List proposed changes for approval; change no facts.
3. **Project links.** Remove the jump when `/work/<slug>` forwards to the homepage. Use one address form in links, sitemap and canonicals.
4. **Browsers.** Add Firefox and WebKit (Safari's engine) to Playwright and fix what they find. WebKit is close to Safari but not the same, so Safari on this Mac and a real iPhone still get a manual pass.
5. **CI.** Split the tests into parallel jobs, add Lighthouse budgets, fix the cleanup bug, block analytics in tests, update build tools.
6. **Small launch pieces.** Console greeting for engineers, home-screen icon, short README, the two spacing fixes.
7. **Thanh Việt address.** Once it answers, change the link in one content file.

## Order

1. Items 3, 5 and 6 (no input needed) → 2. browser testing and fixes → 3. words, copy pass and Thanh Việt address → 4. preview for Jason's phone test → 5. merge, production checks, sign-off, tag `m6`.

## Acceptance checks

- [ ] Homepage, both views and all six `/work/<slug>` links meet SPEC section 10 in production
- [ ] Full suite green in Chromium, Firefox and WebKit, desktop and phone sizes; axe zero
- [ ] Manual pass: Safari on Mac, Safari on an iPhone (including the pitch needle with a real voice), Chrome on Android
- [ ] Every link opened, LinkedIn by hand; a test email to jason@offquest-dev.app arrives
- [ ] No `[TODO]` visible to visitors, or Jason has approved each one that stays
- [ ] Evals at least 95%, guardrails 100%
- [ ] `demo.offquest-dev.app` and `offquest.dev` untouched
- [ ] Jason signs off

## Not in M6 (proposed)

- Coffee Break section: SPEC says to decide now. I suggest after launch.
- More GoodCompany&Ette modes, a fresh Wyrd run, major upgrades (TypeScript 7), the Wayfinder's live-AI backup.

## Thanh Việt address: steps for Jason

1. Vercel: add `thanhviet.offquest-dev.app` to the Thanh Việt project; it shows the record to create.
2. Cloudflare DNS: add that one CNAME, set to "DNS only". Leave every other record alone, especially `demo`.
3. Supabase: add the new address to the allowed sign-in redirect addresses, or sign-in may send people to the old one.
4. Sign up and sign in once at the new address.
