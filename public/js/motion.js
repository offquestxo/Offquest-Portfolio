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
})();
