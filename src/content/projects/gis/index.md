---
title: Georgia Data Explorer
order: 1
bearing: "060"
group: work
kicker: MAPS + AI SEARCH
status: Independent prototype
summary: 1,518 indicators on one map. $0/month.
why: "To show my region's public data can be explored on one fast map, with no server behind it."
result:
  value: "1,518"
  label: "indicators · 23 levels · $0/month"
preview:
  kind: map
  label: Real county data · 159 counties
poster:
  value: "1,518"
  label: indicators on one map
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 7
    label: pytest
  - count: 18
    label: Vitest
facts:
  - value: "1,518"
    label: indicators
  - value: "23"
    label: geography levels
  - value: $0/mo
    label: to host
  - value: "0"
    label: axe violations on 18 screens
hardPart:
  text: "The first version didn't have enough demographics or options to explore. I found more public data, then stored it as static files the map fetches only when it needs them."
  value: "1,518 indicators, $0/month"
link:
  href: https://demo.offquest-dev.app
  label: Explore ↗
  note: Code on request.
---

A regional data atlas: 1,518 indicators across 23 geography levels, with a linked map, table, scatterplot and histograms drawn as custom SVG charts. It's an independent prototype.

The data is served from Cloudflare Pages as PMTiles and Parquet files, loaded on demand, so there's no database or map server to pay for. AI search runs on Workers AI (Llama 3.3 70B, with a 3.1 8B fallback), and every tool call the model makes is checked against the catalog before the page acts on it.

Built to WCAG 2.1 AA: axe reports 0 violations on 18 screens. 7 pytest and 18 Vitest tests.
