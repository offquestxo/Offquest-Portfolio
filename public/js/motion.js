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
})();
