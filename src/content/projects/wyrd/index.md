---
title: Wyrd Engine
order: 3
group: work
kicker: MULTI-AGENT
status: Private repo · code on request
summary: Research agents that ask before they act. 41/41 claims verified.
poster:
  value: 41/41
  label: claims verified
facts:
  - value: 41/41
    label: claims verified in the first full dossier
  - value: "212"
    label: tests
  - value: "27"
    label: architecture decision records
  - value: 75 in 47 s
    label: items scored in parallel
linkNote: Code on request.
---

A multi-agent research system. An orchestrator hands work to three agents, and nothing runs until a human approves the plan.

Every claim is checked against its quoted source. Mismatched numbers and opinions stated as fact get flagged. A router across four providers handles retries, fallback, schema checks and quota-aware routing. Web content it fetches is treated as data, never instructions, and the research agent gets a restricted set of tools.

About 12,600 lines of Python and 9,200 of TypeScript, 212 tests, and 27 written architecture decisions.
