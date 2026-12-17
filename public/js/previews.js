// Work panel previews (M1.5, decision 012). The server renders every preview in its end state;
// this script adds the motion. Motion runs only while its panel is selected and on screen,
// loops get a Pause control, and prefers-reduced-motion keeps the end state.
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const previews = [...document.querySelectorAll('[data-preview]')];
  if (!previews.length) return;

  // A preview is "live" when it is on screen and its panel isn't hidden by the dial.
  const panelOf = (el) => el.closest('.panel');
  const onScreen = new Set();
  const isLive = (el) => onScreen.has(el) && !panelOf(el)?.classList.contains('panel-off');
  const handlers = new Map(); // el -> { start(), stop() }

  function refresh(el) {
    const h = handlers.get(el);
    if (!h) return;
    if (isLive(el)) h.start();
    else h.stop();
  }

  // ---- pitch: the needle rides an illustrative contour, looping (Pause control) ----
  function pitch(el) {
    const path = el.querySelector('[data-pitch-path]');
    const rider = el.querySelector('[data-pitch-rider]');
    const pause = el.querySelector('[data-pv-pause]');
    if (!path || !rider || !pause) return null;
    const len = path.getTotalLength();
    const RIDE = 3600, REST = 900;
    let raf = 0, t0 = 0, userPaused = false;
    const place = (u) => {
      const p = path.getPointAtLength(u * len);
      const q = path.getPointAtLength(Math.min(len, u * len + 1));
      const a = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI;
      rider.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${a.toFixed(1)})`);
    };
    const frame = (now) => {
      const t = (now - t0) % (RIDE + REST);
      place(Math.min(1, t / RIDE));
      raf = requestAnimationFrame(frame);
    };
    pause.hidden = reduced.matches;
    pause.addEventListener('click', () => {
      userPaused = !userPaused;
      pause.textContent = userPaused ? 'Play' : 'Pause';
      refresh(el);
    });
    return {
      start() {
        if (raf || userPaused || reduced.matches) return;
        t0 = performance.now();
        raf = requestAnimationFrame(frame);
      },
      stop() {
        cancelAnimationFrame(raf);
        raf = 0;
        place(1); // end state
      },
    };
  }

  // ---- ticker: lines appear one by one (under 5 s), ending on the real result ----
  function ticker(el) {
    const box = el.querySelector('[data-ticker]');
    const lines = [...el.querySelectorAll('[data-tick]')];
    if (!box || !lines.length) return null;
    box.classList.add('js-ticker');
    // Lines start dim and brighten only by playing (or all at once under reduced motion).
    let timers = [], played = false, playing = false;
    const showAll = () => lines.forEach((l) => l.classList.add('on'));
    return {
      start() {
        if (played) return;
        played = true;
        if (reduced.matches) return showAll();
        playing = true;
        lines.forEach((l, i) =>
          timers.push(setTimeout(() => {
            l.classList.add('on');
            if (i === lines.length - 1) playing = false;
          }, 250 + i * 480)),
        );
      },
      stop() {
        timers.forEach(clearTimeout);
        timers = [];
        if (playing) showAll(); // cut short: show the end state
        playing = false;
        // Hidden by the dial: reset, so it plays again next time the panel is shown.
        if (panelOf(el)?.classList.contains('panel-off')) {
          played = false;
          lines.forEach((l) => l.classList.remove('on'));
        }
      },
    };
  }

  // ---- map: two real indicators; hovering or focusing a button previews it, a press commits ----
  function map(el) {
    const m = el.querySelector('[data-map]');
    const buttons = [...el.querySelectorAll('[data-map-show]')];
    const legends = [...el.querySelectorAll('[data-legend]')];
    if (!m || !buttons.length) return null;
    let chosen = 'income';
    const show = (k) => {
      m.dataset.indicator = k;
      legends.forEach((l) => (l.hidden = l.dataset.legend !== k));
    };
    buttons.forEach((b) => {
      b.addEventListener('click', () => {
        chosen = b.dataset.mapShow;
        buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        show(chosen);
      });
      b.addEventListener('pointerenter', () => show(b.dataset.mapShow));
      b.addEventListener('pointerleave', () => show(chosen));
    });
    return null; // nothing animates on its own
  }

  // ---- flip card ----
  function flip(el) {
    const box = el.querySelector('[data-flip]');
    const btn = el.querySelector('[data-flip-btn]');
    const front = el.querySelector('[data-face="front"]');
    const back = el.querySelector('[data-face="back"]');
    if (!box || !btn || !front || !back) return null;
    box.classList.add('js-flip');
    btn.hidden = false;
    const set = (on) => {
      box.classList.toggle('flipped', on);
      btn.setAttribute('aria-pressed', String(on));
      front.setAttribute('aria-hidden', String(on));
      back.setAttribute('aria-hidden', String(!on));
    };
    set(false);
    btn.addEventListener('click', () => set(btn.getAttribute('aria-pressed') !== 'true'));
    return null;
  }

  const make = { pitch, ticker, map, flipcard: flip };
  for (const el of previews) {
    const h = make[el.dataset.preview]?.(el);
    if (h) handlers.set(el, h);
  }
  if (!handlers.size) return;

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) onScreen.add(e.target);
        else onScreen.delete(e.target);
        refresh(e.target);
      }
    },
    { threshold: 0.4 },
  );
  // The dial toggles .panel-off on panels; follow it.
  const mo = new MutationObserver((records) => {
    for (const r of records) {
      for (const el of handlers.keys()) if (panelOf(el) === r.target) refresh(el);
    }
  });
  for (const el of handlers.keys()) {
    io.observe(el);
    const p = panelOf(el);
    if (p) mo.observe(p, { attributes: true, attributeFilter: ['class'] });
  }
  reduced.addEventListener('change', () => handlers.forEach((h, el) => (h.stop(), refresh(el))));
})();
