// The Wayfinder's motion states (docs/wayfinder-guide.md, "Behavior system"). Motion only:
// words are the companion's job (src/islands/wayfinder/companion.ts). Every live mark (.wf-live) has a
// data-state the CSS in WayfinderMark.astro animates; this file decides which state and
// where the needle points. Under prefers-reduced-motion the CSS plays nothing, and the
// moods that only exist as motion (sleeping, sarcastic, circling) are skipped here too.
(() => {
  const marks = [...document.querySelectorAll('.wf-live')];
  if (!marks.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  // States that play once and fall back to the mark's resting state.
  const ONCE = { excited: 900, sarcastic: 1800, surprised: 700 };
  const timers = new WeakMap();
  const rest = new WeakMap(); // the state a one-off returns to
  const turned = new WeakMap(); // cumulative needle rotation, so it takes the short way round

  // Paused means still: no new state, no turning, until Play.
  const paused = (el) => el.classList.contains('wf-paused');

  function set(el, state) {
    if (paused(el)) return;
    clearTimeout(timers.get(el));
    if (ONCE[state]) {
      el.dataset.state = state;
      timers.set(el, setTimeout(() => { el.dataset.state = rest.get(el) || 'idle'; }, ONCE[state]));
    } else {
      rest.set(el, state);
      el.dataset.state = state;
    }
  }

  /** Point the needle at a screen bearing (degrees; 0 = east, 90 = south). */
  function aim(el, deg) {
    if (paused(el)) return;
    const prev = turned.get(el) ?? 0;
    const target = deg - 45;
    const next = prev + ((((target - prev) % 360) + 540) % 360) - 180;
    turned.set(el, next);
    el.style.setProperty('--wf-aim', `${next.toFixed(1)}deg`);
  }

  /** The hub sits at 92/200 of the mark. */
  function hub(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width * 0.46, y: r.top + r.height * 0.46, r: r.width / 2 };
  }
  function bearingTo(el, x, y) {
    const c = hub(el);
    return (Math.atan2(y - c.y, x - c.x) * 180) / Math.PI;
  }
  function lookAt(el, target) {
    const b = target.getBoundingClientRect();
    aim(el, bearingTo(el, b.left + b.width / 2, b.top + b.height / 2));
  }

  function nod(el) {
    if (paused(el)) return;
    el.dataset.nod = el.dataset.nod === 'a' ? 'b' : 'a';
    clearTimeout(el._nodT);
    el._nodT = setTimeout(() => delete el.dataset.nod, 850);
  }

  // ---- which marks are on screen (page-wide moods go only to those) ----
  const onScreen = new Set();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) en.isIntersecting ? onScreen.add(en.target) : onScreen.delete(en.target);
    });
    marks.forEach((m) => io.observe(m));
  } else marks.forEach((m) => onScreen.add(m));
  const visible = () => [...onScreen];

  // Other scripts ask for a mood: document.dispatchEvent(new CustomEvent('oq:wayfinder',
  // { detail: { state: 'excited' } })) or { nod: true }. Only marks on screen react.
  document.addEventListener('oq:wayfinder', (e) => {
    const d = e.detail || {};
    for (const m of visible()) {
      if (d.nod) nod(m);
      if (d.state) set(m, d.state);
    }
  });

  // ---- surprised: an error on the page ----
  window.addEventListener('error', () => visible().forEach((m) => set(m, 'surprised')));

  // ---- thinking: a slow load (3 s+) until the page has finished loading ----
  if (document.readyState !== 'complete') {
    const slow = setTimeout(() => marks.forEach((m) => set(m, 'thinking')), 3000);
    window.addEventListener('load', () => {
      clearTimeout(slow);
      marks.forEach((m) => { if (m.dataset.state === 'thinking') set(m, 'idle'); });
    }, { once: true });
  }

  // ---- sleeping: no activity for 60 s; any activity wakes it ----
  const SLEEP_MS = 60000;
  let sleepT = 0;
  let asleep = false;
  const beforeSleep = new WeakMap();
  function wake() {
    if (asleep) {
      asleep = false;
      marks.forEach((m) => {
        if (paused(m)) return;
        const b = beforeSleep.get(m);
        if (b) { m.style.setProperty('--wf-aim', b.aim); turned.set(m, b.turned); }
        set(m, b ? b.state : 'idle');
      });
    }
    clearTimeout(sleepT);
    sleepT = setTimeout(sleep, SLEEP_MS);
  }
  function sleep() {
    if (reduced.matches) return;
    asleep = true;
    marks.forEach((m) => {
      beforeSleep.set(m, { aim: m.style.getPropertyValue('--wf-aim'), turned: turned.get(m) ?? 0, state: rest.get(m) || 'idle' });
      set(m, 'sleeping');
      aim(m, 100); // the needle droops
    });
  }
  ['pointermove', 'pointerdown', 'keydown', 'scroll', 'touchstart'].forEach((t) =>
    window.addEventListener(t, wake, { passive: true }),
  );
  wake();

  // ---- sarcastic: 4+ clicks on a mark in 2 s, or the cursor circling it for 3 s+ ----
  for (const m of marks) {
    let clicks = [];
    m.addEventListener('pointerdown', () => {
      const now = performance.now();
      clicks = clicks.filter((t) => now - t < 2000).concat(now);
      if (clicks.length >= 4 && !reduced.matches) { clicks = []; set(m, 'sarcastic'); }
    });
  }
  let circle = null; // { el, last angle, swept degrees, since }
  let px = 0, py = 0, pending = false;
  function checkCircling() {
    pending = false;
    if (reduced.matches) return;
    for (const m of visible()) {
      const c = hub(m);
      const d = Math.hypot(px - c.x, py - c.y);
      if (d > c.r + 120 || d < c.r * 0.3) { if (circle && circle.el === m) circle = null; continue; }
      const a = Math.atan2(py - c.y, px - c.x);
      const now = performance.now();
      if (!circle || circle.el !== m) { circle = { el: m, a, swept: 0, since: now }; continue; }
      let da = a - circle.a;
      if (da > Math.PI) da -= 2 * Math.PI;
      if (da < -Math.PI) da += 2 * Math.PI;
      circle.swept += da;
      circle.a = a;
      if (Math.abs(circle.swept) >= 2 * Math.PI && now - circle.since >= 3000) {
        set(m, 'sarcastic');
        document.dispatchEvent(new CustomEvent('oq:circling')); // the companion may have a line for this
        circle = null;
      }
    }
  }
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!pending) { pending = true; requestAnimationFrame(checkCircling); }
  }, { passive: true });

  // ---- Pause (WCAG 2.2.2): one button stops every Wayfinder on the page, the companion included ----
  // The companion's own movement and visits stop in src/islands/wayfinder/ (it reads data-wf-paused).
  function freeze(m, on) {
    const needle = m.querySelector('.needle');
    const own = !m.closest('[data-wf-companion]'); // the companion's needle is turned elsewhere
    if (on) {
      // Stop where it is: finish any one-off first, then hold the needle even if it's mid-turn.
      clearTimeout(timers.get(m));
      m.dataset.state = rest.get(m) || 'idle';
      if (own) {
        for (const a of m.getAnimations({ subtree: true })) {
          if (a.effect.getComputedTiming().iterations !== Infinity && !(a instanceof CSSTransition)) a.finish();
        }
      }
    }
    if (own) {
      needle.style.transform = on ? getComputedStyle(needle).transform : '';
      needle.style.transition = on ? 'none' : '';
    }
    m.classList.toggle('wf-paused', on);
  }
  const pauses = [...document.querySelectorAll('[data-wf-pause]')];
  for (const btn of pauses) {
    const sync = () => { btn.hidden = reduced.matches; };
    sync();
    reduced.addEventListener('change', sync);
    btn.addEventListener('click', () => {
      const on = document.documentElement.toggleAttribute('data-wf-paused');
      marks.forEach((m) => freeze(m, on));
      for (const b of pauses) {
        b.setAttribute('aria-pressed', String(on));
        b.textContent = on ? b.dataset.labelPlay : b.dataset.labelPause;
      }
      document.dispatchEvent(new CustomEvent('oq:pause'));
    });
  }

  // ---- exploring: hovering or focusing [data-wf-point="<mark id>"] points that mark at it ----
  for (const t of document.querySelectorAll('[data-wf-point]')) {
    const m = document.getElementById(t.dataset.wfPoint || '');
    if (!m || !m.classList.contains('wf-live')) continue;
    const restAim = parseFloat(m.style.getPropertyValue('--wf-aim') || '0') + 45;
    const on = () => { set(m, 'exploring'); lookAt(m, t); };
    const off = () => { set(m, 'idle'); aim(m, restAim); };
    t.addEventListener('pointerenter', on, { passive: true });
    t.addEventListener('pointerleave', off, { passive: true });
    t.addEventListener('focus', on);
    t.addEventListener('blur', off);
  }

  window.oqWayfinder = { set, aim, lookAt, nod, bearingTo, visible };
})();
