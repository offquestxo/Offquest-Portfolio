---
title: InterpHQ
order: 4
group: work
kicker: OFFLINE-FIRST STUDY
status: Used daily · guest demo coming
summary: A flashcard and drill app for a court-interpreter oral exam, used daily by one real learner.
poster:
  value: "215"
  label: unit tests
facts:
  - value: "215"
    label: unit tests
  - value: "33"
    label: database tests
  - value: "51"
    label: end-to-end tests
  - value: FSRS
    label: spaced repetition
linkNote: "Guest demo coming. [TODO: guest URL]"
---

Offline-first, with its own sync engine: cards and progress live in the browser (Dexie/IndexedDB) and sync to Supabase when there's a connection. Reviews are scheduled with FSRS spaced repetition.

Built with Next.js 16 and Supabase (Postgres, Auth, Storage and one Edge Function).

The guest demo will use an original sample deck of about 25 terms, the browser's own voice, and progress kept in your browser.
