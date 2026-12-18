// Arcade (M1.5, decision 013): attract-mode pause, INSERT COIN, and the Bonus round.
// Coins are earned by exploring the page and kept in localStorage only: no network, no sound.
(() => {
  const root = document.querySelector('[data-arcade]');
  if (!root) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // ---- attract mode: one Pause control for all the motion (blink + scan sweep) ----
  const pause = root.querySelector('[data-arcade-pause]');
  function syncPause() {
    if (!pause) return;
    pause.hidden = reduced.matches; // nothing moves under reduced motion
  }
  if (pause) {
    syncPause();
    reduced.addEventListener('change', syncPause);
    pause.addEventListener('click', () => {
      const on = pause.getAttribute('aria-pressed') !== 'true';
      pause.setAttribute('aria-pressed', String(on));
      pause.textContent = on ? pause.dataset.labelPlay : pause.dataset.labelPause;
      root.classList.toggle('paused', on);
    });
  }

  // ---- INSERT COIN on cabinets without a live game: play its clip; with no clip (or a browser
  // that can't play it), show what's coming instead ----
  root.querySelectorAll('[data-no-js]').forEach((el) => (el.hidden = true));
  root.querySelectorAll('[data-insert-coin]').forEach((btn) => {
    const cab = btn.closest('[data-cabinet]');
    const screen = cab && cab.querySelector('[data-now-playing]');
    const video = cab && cab.querySelector('video');
    const text = btn.querySelector('[data-coin-text]');
    btn.hidden = false;
    btn.addEventListener('click', () => {
      const on = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(on));
      if (text) text.textContent = on ? btn.dataset.labelOn : btn.dataset.labelOff;
      cab.classList.toggle('playing', on);
      if (video) {
        if (on) video.play().catch(() => { if (screen) screen.hidden = false; });
        else { video.pause(); if (screen) screen.hidden = true; }
      } else if (screen) {
        screen.hidden = !on;
      }
    });
  });

  // ---- Bonus round ----
  const bonus = root.querySelector('[data-bonus]');
  if (!bonus) return;
  const KEY = 'offquest:arcade-coins';
  const sources = JSON.parse(bonus.dataset.sources || '[]');
  const labelOf = new Map(sources.map((s) => [s.id, s.label]));
  const countEl = bonus.querySelector('[data-coin-count]');
  const statusEl = bonus.querySelector('[data-coin-status]');
  const pips = [...bonus.querySelectorAll('[data-pip]')];
  const eggs = [...bonus.querySelectorAll('[data-egg]')];

  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '[]');
      return new Set(Array.isArray(v) ? v.filter((id) => labelOf.has(id)) : []);
    } catch {
      return new Set();
    }
  }
  let coins = load();
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify([...coins]));
    } catch {
      /* storage blocked: coins last for this visit only */
    }
  }

  function setOpen(egg, open) {
    const btn = egg.querySelector('[data-egg-btn]');
    const body = egg.querySelector('.egg-body');
    btn.setAttribute('aria-expanded', String(open));
    body.hidden = !open;
  }

  function render() {
    const n = coins.size;
    countEl.textContent = String(n);
    pips.forEach((p) => p.classList.toggle('got', coins.has(p.dataset.pip)));
    for (const egg of eggs) {
      const cost = Number(egg.dataset.cost);
      const btn = egg.querySelector('[data-egg-btn]');
      const lock = egg.querySelector('[data-egg-lock]');
      const open = n >= cost;
      if (open) {
        btn.removeAttribute('aria-disabled');
        lock.textContent = 'Unlocked';
      } else {
        btn.setAttribute('aria-disabled', 'true');
        lock.textContent = `Locked · ${cost} coins`;
        setOpen(egg, false);
      }
    }
  }

  function earn(id) {
    if (!labelOf.has(id) || coins.has(id)) return;
    const before = coins.size;
    coins.add(id);
    save();
    render();
    const unlocked = eggs
      .filter((e) => before < Number(e.dataset.cost) && coins.size >= Number(e.dataset.cost))
      .map((e) => e.querySelector('[data-egg-btn]').dataset.title);
    statusEl.textContent =
      `+1 coin: ${labelOf.get(id)}.` + (unlocked.length ? ` Unlocked: ${unlocked.join(', ')}.` : '');
  }

  bonus.hidden = false;
  render();

  // What counts as exploring. The Work dial announces visitor swaps with an "oq:explore" event.
  document.addEventListener('oq:explore', (e) => earn(e.detail && e.detail.id));
  document.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches && e.target.matches('[data-dial-details]') && e.target.open) earn('deeper');
    },
    true,
  );
  document.addEventListener('click', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.closest('[data-flip-btn]')) earn('flip');
    if (t.closest('[data-map-show="broadband"]')) earn('map');
  });
  // Another tab of this site changed the coins.
  addEventListener('storage', (e) => {
    if (e.key === KEY) {
      coins = load();
      render();
    }
  });

  bonus.querySelector('[data-coin-forget]').addEventListener('click', () => {
    coins = new Set();
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing stored */
    }
    render();
    statusEl.textContent = 'Coins forgotten.';
  });

  for (const egg of eggs) {
    const btn = egg.querySelector('[data-egg-btn]');
    btn.addEventListener('click', () => {
      if (btn.getAttribute('aria-disabled') === 'true') {
        const need = Number(egg.dataset.cost) - coins.size;
        statusEl.textContent = `${btn.dataset.title} is locked. Earn ${need} more coin${need === 1 ? '' : 's'} by exploring.`;
        return;
      }
      setOpen(egg, btn.getAttribute('aria-expanded') !== 'true');
    });
  }

  // Chess: pick a move; only the mating one is right.
  const verdict = bonus.querySelector('[data-verdict]');
  const moves = [...bonus.querySelectorAll('[data-move]')];
  moves.forEach((m) =>
    m.addEventListener('click', () => {
      moves.forEach((x) => x.setAttribute('aria-pressed', String(x === m)));
      const right = m.dataset.mate === 'true';
      verdict.textContent = right ? verdict.dataset.right : verdict.dataset.wrong;
      verdict.classList.toggle('right', right);
    }),
  );
})();
