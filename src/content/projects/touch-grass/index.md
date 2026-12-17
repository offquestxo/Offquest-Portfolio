---
title: touch grass (almost)
order: 5
group: arcade
kicker: ONE BUTTON · LIVE
status: Live
summary: A one-button browser game with a Stripe store with real sales (paused).
underTheHood: The server replays every run to check the score.
poster:
  value: "1,000"
  label: concurrent players, steady
facts:
  - value: "1,000"
    label: concurrent, steady · p95 ~330 ms, 0% errors
  - value: "36"
    label: unit tests
  - value: 26 + 17
    label: acceptance and hardening tests
  - value: "49"
    label: store checks
link:
  href: https://offquest.dev
  label: Play now ↗
---

The simulation is deterministic, so the server re-runs each run's inputs with the same code to check the score instead of trusting the browser. Leaderboards come from one cached CDN snapshot, so players' browsers never read the database.

It was load-tested with k6 from cloud machines: 1,000 concurrent players held steady at p95 ~330 ms with 0% errors. It broke at about 1.0–1.6k on a free-tier database with nano compute, so that's a floor, not a ceiling.

60 fps on iPhone, 429 KB gzipped, with builds for TikTok, iOS and itch. The Stripe store has made real sales and is paused for now.
