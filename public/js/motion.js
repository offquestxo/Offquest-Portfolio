// Page-wide motion (SPEC 9, decision 014). Everything here only writes classes or CSS custom
// properties; the CSS decides whether anything moves, so prefers-reduced-motion shows end states.
(() => {
  // ---- 13. Bearing odometer: the digits roll to the section in view ----
  const odo = document.querySelector('[data-odo]');
  if (odo) {
    const stops = JSON.parse(odo.dataset.odo || '[]')
      .map((s) => ({ ...s, el: document.getElementById(s.id) }))
      .filter((s) => s.el);
    const cols = [...odo.querySelectorAll('.col')];
    const text = odo.querySelector('[data-odo-text]');
    const label = odo.querySelector('[data-odo-label]');
    let cur = -1, pending = false;
    const update = () => {
      pending = false;
      const h = innerHeight;
      let idx = 0;
      stops.forEach((s, i) => { if (s.el.getBoundingClientRect().top < h * 0.45) idx = i; });
      // The last section is short: at the bottom of the page it counts as in view.
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) idx = stops.length - 1;
      if (idx === cur) return;
      cur = idx;
      const s = stops[idx];
      s.bearing.split('').forEach((d, i) => cols[i] && cols[i].style.setProperty('--d', d));
      label.textContent = `° ${s.compass} · ${s.name}`;
      text.textContent = `${s.bearing}° ${s.compass} · ${s.name}`;
    };
    if (stops.length > 1) {
      addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(update); } }, { passive: true });
      update();
    }
  }

  // ---- 1 + 3. Needle hover and magnetic pull on [data-magnet] (fine pointers only) ----
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const magnets = [...document.querySelectorAll('[data-magnet]')];
  if (magnets.length) {
    const PAD = 18; // the pull starts this far outside the button
    const clamp = (v, m) => Math.max(-m, Math.min(m, v));
    const near = new Set();
    let x = 0, y = 0, pending = false;
    const reset = (m) => { m.style.removeProperty('--mx'); m.style.removeProperty('--my'); m.style.removeProperty('--na'); };
    const frame = () => {
      pending = false;
      for (const m of magnets) {
        const r = m.getBoundingClientRect();
        const inside = x > r.left - PAD && x < r.right + PAD && y > r.top - PAD && y < r.bottom + PAD;
        if (!inside) { if (near.delete(m)) reset(m); continue; }
        near.add(m);
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        m.style.setProperty('--mx', `${clamp((x - cx) * 0.12, 6).toFixed(1)}px`);
        m.style.setProperty('--my', `${clamp((y - cy) * 0.18, 4).toFixed(1)}px`);
        const n = m.querySelector('.mini-needle');
        if (n) {
          const nr = n.getBoundingClientRect();
          const a = (Math.atan2(y - (nr.top + nr.height / 2), x - (nr.left + nr.width / 2)) * 180) / Math.PI;
          m.style.setProperty('--na', `${a.toFixed(1)}deg`);
        }
      }
    };
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !fine.matches || reduced.matches) return;
      x = e.clientX; y = e.clientY;
      if (!pending) { pending = true; requestAnimationFrame(frame); }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { near.forEach(reset); near.clear(); }, { passive: true });
  }

  // ---- entrance effects: 14. CRT warm-up, count-ups, the signature ----
  if ('IntersectionObserver' in window && !reduced.matches) {
    const onEnter = new Map();
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        io.unobserve(en.target);
        const fn = onEnter.get(en.target);
        if (fn) requestAnimationFrame(fn);
      }
    }, { threshold: 0.2 });
    const when = (el, fn) => { onEnter.set(el, fn); io.observe(el); };

    const arcade = document.querySelector('[data-arcade]');
    if (arcade) { arcade.classList.add('crt-off'); when(arcade, () => arcade.classList.remove('crt-off')); }

    const sig = document.querySelector('[data-signature]');
    if (sig) { sig.classList.add('sig-off'); when(sig, () => sig.classList.remove('sig-off')); }

    // Count-ups: every whole number in [data-count] runs up from 0. The final text stays for
    // screen readers; the running figure is aria-hidden and keeps the final width (no shift).
    const NUM = /\d[\d,]*/g;
    const counters = [...document.querySelectorAll('[data-count]')];
    const setUp = () => {
      // Safari can get here before the stylesheet does, when widths are still wrong; nothing paints until then.
      if (getComputedStyle(document.body).marginTop !== '0px') { requestAnimationFrame(setUp); return; }
      for (const el of counters) {
        const final = el.textContent || '';
        const targets = [...final.matchAll(NUM)].map((m) => Number(m[0].replace(/,/g, '')));
        if (!targets.length) continue;
        const width = el.getBoundingClientRect().width;
        const fmt = (n) => n.toLocaleString('en-US');
        const shown = document.createElement('span');
        shown.setAttribute('aria-hidden', 'true');
        shown.className = 'count-run';
        shown.style.minWidth = `${width}px`;
        const said = document.createElement('span');
        said.className = 'visually-hidden';
        said.textContent = final;
        const frameText = (t) => { let i = 0; return final.replace(NUM, () => fmt(Math.round(targets[i++] * t))); };
        shown.textContent = frameText(0);
        el.replaceChildren(shown, said);
        when(el, () => {
          const t0 = performance.now(), dur = 1200;
          const tick = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            shown.textContent = frameText(1 - Math.pow(1 - p, 3));
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      }
    };
    setUp();
  }

  // ---- 404: the needle spins, then points at the way home ----
  const lost = document.querySelector('[data-wf-lost]');
  const homeLink = document.querySelector('[data-wf-home]');
  const wf = window.oqWayfinder;
  if (lost && homeLink && wf) {
    const anim = lost.querySelector('.wf-anim');
    const point = () => { wf.set(lost, 'idle'); wf.lookAt(lost, homeLink); };
    if (reduced.matches || !anim) point();
    else {
      wf.set(lost, 'exploring'); // a state without the idle drift, so the spin can play
      anim.classList.add('lost-spin');
      anim.addEventListener('animationend', () => { anim.classList.remove('lost-spin'); point(); }, { once: true });
    }
  }
})();
