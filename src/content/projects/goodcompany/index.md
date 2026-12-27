---
title: GoodCompany&Ette
order: 6
bearing: "300"
group: arcade
kicker: TV + PHONES · 2–8 PLAYERS
status: Launches spring 2027
summary: A Bible and family party game. The TV is the game board and everyone's phone is the controller.
why: "A real game my family can play together, and a fun way to learn along the way."
result:
  value: "13"
  label: "game modes"
preview:
  kind: clip
  label: "[TODO: clip]"
underTheHood: The TV opens a room with a 4-letter code and QR; phones join it. Every game runs on one deterministic engine, so it can be tested and replayed without a server.
poster:
  value: 2–8
  label: players
clip:
  mp4: /clips/goodcompany-ette.mp4
  poster: /clips/goodcompany-ette-poster.webp
  alt: "The TV lobby shows a join code and QR next to the game picker, then a Family Trivia round with answers on screen, then four karts launching under the PartyKart arch."
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 209
    label: engine
  - count: 34
    label: kart
facts:
  - value: 2–8
    label: players
  - value: "13"
    label: game modes
  - value: 209 + 34
    label: engine and kart tests
hardPart:
  text: "A room can go to sleep mid-game and forget everything. I save it after every change, so the game picks up where it left off."
  value: "13 game modes"
linkNote: Launches spring 2027.
---

Ette, a warm capybara host in a bow tie, runs trivia, bluffing and drawing games. A dropped phone rejoins its own seat.

Each room runs in its own Cloudflare Durable Object and deletes itself and all its storage when it closes.
