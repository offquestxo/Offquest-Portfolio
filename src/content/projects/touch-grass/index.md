---
title: touch grass (almost)
order: 5
bearing: "240"
group: arcade
kicker: ONE BUTTON · LIVE
status: Live
summary: A one-button browser game with server-checked scores.
why: "It started as a college course project to learn game mechanics, UI and UX. Then I shipped it for real."
result:
  value: "1,000"
  label: "players, p95 ~330 ms (free tier)"
preview:
  kind: clip
  label: "[TODO: clip]"
underTheHood: The server replays every run to check the score.
poster:
  value: "1,000"
  label: concurrent players, steady
clip:
  mp4: /clips/touch-grass-almost.mp4
  poster: /clips/touch-grass-almost-poster.webp
  alt: "A blue goblin jumps between grassy pillars, falls short with a giant \"MISSED BY 3px\" while its phone roasts it, then respawns and sticks a landing \"SAVED BY 1px\"."
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 36
    label: unit
  - count: 26
    label: acceptance
  - count: 17
    label: hardening
  - count: 49
    label: store checks
facts:
  - value: "1,000"
    label: concurrent, steady · p95 ~330 ms, 0% errors (free tier)
  - value: "36"
    label: unit tests
  - value: 26 + 17
    label: acceptance and hardening tests
  - value: "49"
    label: store checks
hardPart:
  text: "With just 60 test players, saving a score could take about 8 seconds, because each one made about 10 trips to the database. I cut that to one."
  value: "1,000 players, p95 ~330 ms"
link:
  href: https://offquest.dev
  label: Play now ↗
---

The simulation is deterministic, so the server re-runs each run's inputs with the same code to check the score instead of trusting the browser. Leaderboards come from one cached CDN snapshot, so players' browsers never read the database.

It was load-tested with k6 from cloud machines, against a free-tier database with nano compute: 1,000 concurrent players held steady at p95 ~330 ms with 0% errors, and it broke at about 1.0–1.6k. That breaking point is a floor, not a ceiling.

60 fps average on iPhone (TikTok build), 429 KB of gzipped game code, with builds for TikTok, iOS and itch.
