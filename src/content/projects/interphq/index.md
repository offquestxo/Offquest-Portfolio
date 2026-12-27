---
title: InterpHQ
order: 4
bearing: "180"
group: work
kicker: OFFLINE-FIRST STUDY
status: Used daily · guest demo coming
summary: A flashcard and drill app for a court-interpreter oral exam, used daily by one real learner.
why: "Someone close to me is preparing for an interpreter certification exam. No free flashcard app used proven memory science, so I built one."
result:
  value: "2,118"
  label: "cards · used daily"
preview:
  kind: flipcard
  label: Sample card
  # From the 20-term sample deck, signed off by the learner.
  front: felony
  answer:
    text: "delito grave — not felonía (treachery)"
    es: [delito grave, felonía]
  back: FSRS spaced repetition decides when this card comes back.
poster:
  value: "215"
  label: unit tests
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 215
    label: unit
  - count: 33
    label: database
  - count: 51
    label: end-to-end
facts:
  - value: "215"
    label: unit tests
  - value: "33"
    label: database tests
  - value: "51"
    label: end-to-end tests
  - value: FSRS
    label: spaced repetition
hardPart:
  text: "Syncing didn't fit the learning method, where every answer decides when a card comes back. Now each review saves on the device first, and a sync can't overwrite it before it's sent."
  value: "10/10 offline reviews synced, no duplicates"
# [TODO: guest URL] flashcards.offquest-dev.app/?guest=1 becomes the link once the guest demo is live.
linkNote: Guest demo coming.
---

Offline-first, with its own sync engine: cards and progress live in the browser (Dexie/IndexedDB) and sync to Supabase when there's a connection. Reviews are scheduled with FSRS spaced repetition.

Built with Next.js 16 and Supabase (Postgres, Auth, Storage and one Edge Function).

The guest demo will use an original sample deck of 20 terms, the browser's own voice, and progress kept in your browser.
