// Hero motion (SPEC 9, decision 014): finds north and settles on the first chip (which pulses
// twice), the big Wayfinder tracks the cursor over the hero, points at a chip on hover or
// focus, and on touch screens a tap shows where the needle would look. The greeting plays
// Hi → Xin chào → ASL once (under 5 s) and stays on "Hi,". Reduced motion: no spin, no
// tracking, no cycle; the needle rests on the first chip.
(() => {
  const hero = document.querySelector('[data-hero]');
  const mark = document.getElementById('hero-wayfinder');
  const wf = window.oqWayfinder;
  if (!hero || !mark || !wf) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const north = hero.querySelector('[data-north]');

  const home = () => {
    wf.set(mark, 'idle');
    if (north) wf.lookAt(mark, north);
  };

  // ---- finds north ----
  const spin = mark.querySelector('.find-north');
  if (north) wf.lookAt(mark, north);
  if (!spin || reduced.matches) spin?.classList.remove('find-north');
  else {
    spin.addEventListener('animationend', () => {
      spin.classList.remove('find-north');
      if (!north) return;
      if (!inside && !pointing) wf.lookAt(mark, north); // the chip may have moved while the page was loading
      north.classList.add('ping');
      north.addEventListener('animationend', () => north.classList.remove('ping'), { once: true });
    }, { once: true });
  }

  // ---- cursor tracking (mouse), one rAF per frame at most ----
  let px = 0, py = 0, raf = 0, inside = false, backT = 0, pointing = null;
  const frame = () => { raf = 0; if (!pointing) wf.aim(mark, wf.bearingTo(mark, px, py)); };
  hero.addEventListener('pointermove', (e) => {
    if (reduced.matches || e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    clearTimeout(backT);
    if (!inside) { inside = true; if (!pointing) wf.set(mark, 'curious'); }
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  hero.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'mouse') return;
    inside = false;
    backT = setTimeout(home, 1200);
  }, { passive: true });

  // ---- exploring: hover or focus on a chip points at it ----
  for (const t of hero.querySelectorAll('[data-wf-target]')) {
    const on = () => { pointing = t; clearTimeout(backT); wf.set(mark, 'exploring'); wf.lookAt(mark, t); };
    const off = () => { pointing = null; if (inside) wf.set(mark, 'curious'); else home(); };
    t.addEventListener('pointerenter', on, { passive: true });
    t.addEventListener('pointerleave', off, { passive: true });
    t.addEventListener('focus', on);
    t.addEventListener('blur', off);
  }

  // ---- 12. idle moment: after 20 s without a sound, the needle turns to the Ask bar ----
  const ask = hero.querySelector('[data-wf-hero-ask]');
  if (ask) {
    let idleT = 0;
    const rest = () => {
      clearTimeout(idleT);
      idleT = setTimeout(() => { if (!reduced.matches && !pointing) wf.lookAt(mark, ask); }, 20000);
    };
    ['pointermove', 'pointerdown', 'keydown', 'scroll'].forEach((t) => addEventListener(t, rest, { passive: true }));
    rest();
  }

  // ---- touch: a tap in the hero (not on a control) is where the needle looks ----
  hero.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || reduced.matches) return;
    if (e.target instanceof Element && e.target.closest('a, button')) return;
    clearTimeout(backT);
    wf.set(mark, 'curious');
    wf.aim(mark, wf.bearingTo(mark, e.clientX, e.clientY));
    backT = setTimeout(home, 2500);
  }, { passive: true });

  // ---- greeting: Hi → Xin chào → ASL → Hi, once ----
  const greet = hero.querySelector('[data-greet]');
  if (greet && !reduced.matches) {
    const parts = greet.querySelectorAll('.g');
    // Make room for a longer greeting by sliding what's beside it on the same line (no reflow).
    const makeRoom = (k) => {
      const by = parts[k].offsetWidth - parts[0].offsetWidth;
      const line = greet.offsetTop + greet.offsetHeight / 2;
      for (const el of greet.parentElement.children) {
        if (el === greet) continue;
        const beside = el.offsetTop <= line && el.offsetTop + el.offsetHeight >= line;
        el.style.transform = by && beside ? `translateX(${by}px)` : '';
      }
    };
    let i = 0;
    const step = () => {
      i += 1;
      const k = i % parts.length;
      greet.dataset.greet = String(k);
      makeRoom(k);
      parts[k].animate(
        [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 350, easing: 'ease-out' },
      );
      if (i < parts.length) setTimeout(step, 1600);
    };
    setTimeout(step, 1600);
  }

  // ---- pronunciation audio (only rendered once the recording exists) ----
  const hear = hero.querySelector('[data-hear]');
  if (hear) hear.addEventListener('click', () => { new Audio(hear.dataset.hear).play().catch(() => {}); });
})();
