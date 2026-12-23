# M5: mini demos + extras. Plan (draft, waiting for Jason)

One branch and one PR, tag `m5`. Nothing here is built yet.

## Found while planning

- **Room setup is confirmed.** GoodCompany&Ette's `workers/party/wrangler.jsonc` has one SQLite-backed Durable Object (`Room`) per room code. The demo doesn't need it: it runs in one browser with no server.
- **The Wyrd replay isn't blocked.** The public repo records a real Circuit City run (run #10, 2026-10-06) in `docs/decisions.md`, plus the finished dossier.
- **41/41 is not run #10's own result.** Run #10 ended with 31 excerpts passing and 1 moved to Open Questions. 41/41 belongs to dossier v2, built from v1 with Jason's fixes. The replay must show both steps.
- **Welcome back and the leaving line already shipped in M4.** M5 only re-tests them.
- **GoodCompany&Ette's trivia questions are all marked `draft`.** That repo's rule is that only approved items ship, so the demo's questions need Jason's OK.

## What gets built

### 1. Thanh Việt: pitch needle
- Pick one of the six tones of "ma", press the mic button, speak, and the needle moves live.
- Uses the app's own pitch code (`src/lib/pitch.ts`, public repo), copied at a pinned commit.
- "Hear the shape" plays a hum made in the browser from the app's own tone targets, and moves the needle. This is what still works when the mic is denied, missing or unsupported. Labeled "Synthesized hum, not a native speaker."
- Labels: "Pitch only; full scoring in the app." and "Your voice stays in this browser. Nothing is recorded or sent."
- The needle is a hint: no score, no pass or fail. Text says the same thing as the needle ("Rise more", "About right", "Too much").
- The mic opens only on a press, and stops on Stop, after 5 seconds, when the project closes or when the tab is hidden.

### 2. Wyrd Engine: replay
- Steps: chat message → plan card (visitor presses Approve) → agent's tool calls → excerpt check → second opinion → v1 result (31 passed, 1 moved) → Jason's fixes → v2, 41/41.
- Pause, Restart and Skip to the end. Under reduced motion, steps advance by button.
- Label: "Replay of a real run, retold from the public decision log. Sped up." It links to the log and the dossier.
- No invented log lines or timestamps. Only steps and numbers in the public record appear.
- Data lives in one JSON file, so a fresh run with saved events can replace it later.

### 3. GoodCompany&Ette: one trivia round
- TV board and phone controller side by side (stacked on phones). The visitor votes a category, then answers three questions.
- Runs the game's own trivia engine file, copied at a pinned commit, with a small driver in place of the room. If that needs more than a small driver, I'll port only the scoring rules and won't call it the real engine.
- Real rules: 30 seconds a question, 500 points plus up to 500 for speed, and a streak bonus. A "No timer" switch is included for accessibility.
- INSERT COIN in the Arcade starts it. The clip stays as the attract mode. Label: "One round, one player. The full game launches spring 2027."
- No sound, no Bible questions, no link to the game's repo.

### 4. In a hurry?
- Header button. Swaps the page for the 30-second version: headline, six lines, Email Jason, "Show me everything". Address `#hurry`; the back button leaves it.

### 5. X-Ray this site
- Header button opens a blueprint panel under the header, at `#xray-site`.
- Measured in the visitor's browser: KB transferred, requests, page elements, and milliseconds until the page was interactive (the browser's `domInteractive`). Files from cache are counted as cached, not as 0 KB. A value the browser won't give shows "—".
- Then "$0/month hosting" and the path: static pages on Cloudflare → the Wayfinder's matcher in the browser → `/api/health`. No claim of scheduled checks, because none exist.
- "How the Wayfinder is governed" moves here from the Workshop, as SPEC 8.5 says. The eval score stays in the Workshop too.

### 6. Wayfinder hookup
- `launch_demo`, `toggle_hurry` and `open_site_xray` do the real thing. "Give me the short version" opens In a hurry?
- Any answer whose wording changes comes to Jason first. Evals re-run.

### Shared
- Each demo's code loads only when its button is pressed. After that it makes no network requests.
- If a demo fails to load, the preview stays and a short message offers the link or a retry.
- No visitor data is stored or sent.

## Copy to approve

**In a hurry?** Headline: "Jason Souvinette builds AI products end to end."

| Project | Line |
|---|---|
| Georgia Data Explorer | 1,518 indicators on one map, with AI search. $0/month. |
| Thanh Việt | A Vietnamese tone trainer. Native pass rate 33% → 94%. |
| Wyrd Engine | Research agents that ask before they act. 41/41 claims verified. |
| InterpHQ | Flashcards and drills for a court-interpreter exam. Works offline, used daily. |
| touch grass | A live one-button game with server-checked scores. |
| GoodCompany&Ette | A party game for one TV and everyone's phones. Launches spring 2027. |

**Trivia questions** (from the game's draft bank, word for word)

| Category | Question | Answer | Wrong answers |
|---|---|---|---|
| Nature | What is the fastest land animal? | Cheetah | Lion, Horse, Greyhound |
| Nature | What is the largest mammal? | Blue whale | Elephant, Giraffe, Great white shark |
| Nature | Which planet is known as the Red Planet? | Mars | Venus, Jupiter, Mercury |
| World | What is the capital of France? | Paris | London, Rome, Madrid |
| World | Which country is home to the kangaroo? | Australia | Brazil, South Africa, India |
| World | True or false: the Great Wall of China is in Japan. | False | True |
| Fun | Who painted the Mona Lisa? | Leonardo da Vinci | Pablo Picasso, Vincent van Gogh, Michelangelo |
| Fun | How many players does a soccer team have on the field? | 11 | 9, 10, 12 |
| Fun | What is 12 × 12? | 144 | 124, 132, 154 |

**Facts to add to `project-facts.md`** (all from the public repos): run #10's steps and counts, the v1 and v2 results, the trivia rules above, and the room setup.

**Wording fix:** Wyrd's fact "41/41 claims verified in a full dossier run" becomes "41/41 claims verified in the Circuit City dossier".

## Acceptance checks

1. Each demo works with the network cut after it loads.
2. Mic denied, missing and unsupported: a clear message, and the hum still plays and moves the needle.
3. Generated tones at known pitches read correctly, and each of the six tone shapes lands near the centre.
4. No audio is recorded or sent; the mic is off after Stop, 5 seconds, closing or hiding the tab.
5. Every number in the replay appears in the facts file, and the label is always visible.
6. Trivia scores match the game's rules; "No timer" works; the round is playable by keyboard alone.
7. In a hurry?: focus moves to its heading and back, and `#hurry` and the back button work.
8. X-Ray this site shows measured values only; blocked values show "—".
9. No demo code before its button is pressed. Initial JS stays under 60 KB gzip; Lighthouse and CLS stay within SPEC 10.
10. The Wayfinder's actions open the right thing. Evals at least 95% overall and 100% on guardrails.
11. Welcome back and the leaving line still fire, within the bubble caps.
12. Standing checks: axe zero in both themes, reduced motion, 360 px, no-JS page intact, CI green, protected sites unchanged.

Automated tests can't prove a real voice on a real iPhone. Jason tries the pitch needle on a phone, on the preview link, before merging.

## Not in M5

- Guesstimate and PartyKart demos (SPEC: after M5).
- The InterpHQ guest link: still waiting on the learner, and its address didn't respond on 2026-12-22.
- The `thanhviet.` address (M6).
- Coffee Break section. SPEC says to raise it now; I suggest deciding at M6.
