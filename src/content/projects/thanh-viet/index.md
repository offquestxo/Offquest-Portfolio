---
title: Thanh Việt
order: 1
bearing: "000"
group: work
lead: true
kicker: SPEECH AI
status: Live · sign-up required
summary: A Vietnamese tone trainer. A live pitch needle shows your voice and scores it against native speakers.
why: "I'm learning Vietnamese, and no app could grade my tones, so I built one."
result:
  value: "33% → 94%"
  label: "native pass rate on held-out speakers"
preview:
  kind: pitch
  label: Illustration
poster:
  value: 33% → 94%
  label: native pass rate
# Automated test counts; the Workshop total is their sum (checked against workshop.json).
tests:
  - count: 63
    label: tone-engine tests in the public repo
facts:
  - value: 33% → 94%
    label: native pass rate on held-out speakers
  - value: ~0.9 s
    label: to score a recording, warm
  - value: ~$24/mo
    label: to run for 20 users
  - value: "63"
    label: tone-engine tests in the public repo
  - value: 2–3 months
    label: to build
hardPart:
  text: The first scoring rule failed native speakers on two-thirds of words. I rebuilt it around PhoWhisper plus native pitch contours.
  value: 33% → 94%
link:
  href: https://thanhviet1.vercel.app
  label: Open the full app ↗
  note: Sign-up required.
---

Your browser reads the microphone about 40 times a second and draws the pitch live, so the needle never waits on the network.

Scoring runs in a FastAPI service on Modal GPUs, because Praat-Parselmouth and the speech models live in Python. It compares your recording with native pitch contours and checks it with the PhoWhisper speech model. The page wakes the GPU early to hide a ~40-second cold start.

Lesson audio is synthesized for now, as placeholders. The code is public: [github.com/offquestxo/ThanhViet](https://github.com/offquestxo/ThanhViet).
