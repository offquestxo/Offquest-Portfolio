---
title: Wyrd Engine
order: 3
bearing: "120"
group: work
kicker: MULTI-AGENT
status: Public repo
summary: Research agents that ask before they act. 41/41 claims verified.
why: "I needed an agent that finds overlooked stories and pulls in the right sources to read."
result:
  value: "41/41"
  label: "claims verified"
preview:
  kind: ticker
  label: Illustration of the flow · result from a real run
  lines:
    - chat message → plan card
    - owner approves the plan
    - job runner → model router + source tools
    - dossier → excerpt check per claim
    - second opinion
  done: 41/41 verified
poster:
  value: 41/41
  label: claims verified
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 212
    label: tests in the public repo
facts:
  - value: 41/41
    label: claims verified in the Circuit City dossier
  - value: "212"
    label: tests in the public repo
  - value: "27"
    label: decision-log entries (~219 decisions)
  - value: 75 in 47 s
    label: items scored in parallel
hardPart:
  text: "Every quote was real, but some claims said more than their quote did. I added a second check that compares each claim with its quote."
  value: "41/41 claims verified"
link:
  href: https://github.com/offquestxo/Wyrd-Engine
  label: View the code ↗
---

A multi-agent research system. A chat message becomes a plan card, and nothing runs until the owner approves it. A job runner then executes each step through a model router and source tools, and the results land as dossiers with fact-checks.

Every claim is checked against its quoted source, with a second opinion. Mismatched numbers and opinions stated as fact get flagged. The router handles retries, fallback, schema checks and quota-aware routing, and every model answer is validated as typed JSON. Web content it fetches is treated as data, never instructions, and the research agent gets a restricted set of tools.

Python (FastAPI, SQLModel, SQLite) and a Next.js front end with live updates. 13,065 lines of Python, 212 tests, and a decision log of 27 entries covering about 219 decisions.
