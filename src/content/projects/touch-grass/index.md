---
title: touch grass (almost)
order: 5
group: arcade
kicker: ONE BUTTON · LIVE
status: Live
summary: A one-button browser game, over 2,000 runs so far, and a live Stripe store with real sales.
underTheHood: The server replays every run to catch cheaters.
poster:
  value: 2,000+
  label: runs
facts:
  - value: 2,000+
    label: runs
  - value: 39/39
    label: end-to-end tests on the store
  - value: 28/28
    label: acceptance checks on staging
link:
  href: https://offquest.dev
  label: Play now ↗
---

The physics is deterministic, so the server replays every run to check the score instead of trusting the browser.

It was load-tested with k6 from cloud machines. A failure near 1,600 players traced to free-tier limits, not code; he hardened it with signed session tickets, cached leaderboards and CDN rules.

Payments run on Stripe, with signed webhooks, fulfillment that can't double-charge, and protection against overselling. For younger players: no login wall, playable muted and offline, no free text, and minimal personal data.
