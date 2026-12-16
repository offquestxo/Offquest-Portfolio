# First session — how to start

## 1. Put these files in your repo (Terminal)

```bash
cd ~/Code
git clone https://github.com/offquestxo/Offquest-Portfolio.git offquest-portfolio
cd offquest-portfolio
```

Copy the downloaded files into that folder so it looks like this:

```
offquest-portfolio/
  SPEC.md
  CLAUDE.md
  FIRST-SESSION-PROMPT.md
  docs/
    wayfinder-guide.md
    reference/
      home-v4.dc.html
      wayfinder-states.dc.html
```

Then commit them:

```bash
git add .
git commit -m "Add spec, build rules and design references"
git push
```

(Cloudflare will try to build this push and fail, because there's no site yet. That's expected.)

## 2. Start Claude Code in the folder

```bash
claude
```

## 3. Paste this prompt

---

Read `CLAUDE.md`, then `SPEC.md`, then skim `docs/reference/home-v4.dc.html` and `docs/wayfinder-guide.md`.

We're doing **milestone M0 only** (SPEC section 11). Before writing code, give me a short plan: the files you'll create, the Astro + Cloudflare setup you'll use (check the current Astro and Cloudflare Workers static-assets docs, and tell me which versions you picked and why), and how you'll prove each M0 acceptance check. Wait for my OK.

After I approve:
1. Scaffold Astro with TypeScript strict and the folder structure from CLAUDE.md.
2. Add `src/styles/tokens.css` with the design tokens from CLAUDE.md, and self-host the four fonts (subset woff2 in `public/fonts/`).
3. Add a Wrangler config that serves `dist/` as static assets, with a small Worker in `worker/` answering `GET /api/health` with `{"ok":true}`.
4. Build the placeholder page: the Wayfinder mark (exact geometry from CLAUDE.md, with the "finds north" animation and a reduced-motion fallback), "Jason Souvinette", "Offquest — coming soon", and a link to jason@offquest-dev.app. Ivory background, Space Grotesk heading.
5. Add `npm` scripts `dev`, `build`, `preview`, `check`, `test`, and a Playwright smoke test (page loads, no console errors, `/api/health` returns 200, axe has zero violations).
6. Add a GitHub Actions workflow running check + build + test on every push and pull request.
7. Tell me exactly what to change in the Cloudflare dashboard build settings (build command, deploy command) for the `offquest-portfolio` project. I'll make the change myself.
8. Commit in small steps and push. Don't run `wrangler deploy` from this machine: my local Wrangler is logged in to a different Cloudflare account.

Finish by running every M0 acceptance check and reporting pass/fail with evidence (test output, the deployed preview URL, the Lighthouse score). Don't start M1.

---

## 4. After M0 passes

In Cloudflare (OFFQUEST-dev account) → Workers & Pages → `offquest-portfolio` → **Domains**: add `offquest-dev.app` and `www.offquest-dev.app`. Leave `demo.offquest-dev.app` alone.
