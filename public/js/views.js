// "In a hurry?" (#hurry) and "X-Ray this site" (#xray-site), M5, decision 018. Both are ordinary links, so the
// address and the Back button work by themselves; without JavaScript :target shows them (Views.astro).
// theme.js has already set <html data-view> on a direct link, before first paint.
(() => {
  const root = document.documentElement;
  const NAMES = ['hurry', 'xray-site'];
  const panel = (v) => document.getElementById(v);
  if (!NAMES.every(panel)) return;
  const links = [...document.querySelectorAll('[data-view-link]')];
  const inHash = () => { const v = location.hash.slice(1); return NAMES.includes(v) ? v : ''; };
  let current = '';
  let from = null; // the link that opened it
  let pushed = false; // our own history entry, so closing can step back over it
  let scroll = 0;
  let followed = 0; // when a link on the page was last followed

  // ---- measured here, for this visit; nothing is sent ----
  function measure() {
    const box = panel('xray-site');
    const nav = performance.getEntriesByType('navigation')[0];
    const files = [...(nav ? [nav] : []), ...performance.getEntriesByType('resource')];
    let bytes = 0, cached = 0, hidden = 0;
    for (const f of files) {
      bytes += f.transferSize;
      // 0: straight from the cache. Smaller than its own body: checked with the server, then taken from the cache.
      if (f.decodedBodySize > 0 && f.transferSize < f.encodedBodySize) cached++;
      else if (f.transferSize > 0) continue;
      else hidden++; // the browser won't say (another site's file, or one that failed)
    }
    const known = files.length > hidden;
    const values = {
      kb: known ? Math.round(bytes / 1024) : null,
      requests: files.length || null,
      elements: document.querySelectorAll('*').length,
      interactive: nav && nav.domInteractive > 0 ? Math.round(nav.domInteractive) : null,
    };
    for (const el of box.querySelectorAll('[data-measure]')) {
      const v = values[el.dataset.measure];
      el.textContent = v === null ? box.dataset.none : v.toLocaleString('en-US');
    }
    const say = (key, n) => { const el = box.querySelector(`[data-note="${key}"]`); el.hidden = !n; el.textContent = el.dataset.text.replace('{n}', n); };
    say('cached', cached);
    say('hidden', hidden);
    box.querySelector('[data-note-blocked]').hidden = Object.values(values).every((v) => v !== null);
  }

  function sync() {
    const v = inHash();
    if (v === current && root.dataset.view === (v || undefined)) return;
    const was = current;
    // Safari doesn't focus a clicked button; it focuses whatever is around the panel instead (<main>, or <body>).
    const at = document.activeElement ?? document.body;
    const focusInside = !was || !panel(was) || panel(was).contains(at) || at.contains(panel(was));
    if (v && !was) scroll = window.scrollY;
    current = v;
    if (v) root.dataset.view = v; else delete root.dataset.view;
    links.forEach((l) => l.setAttribute('aria-expanded', String(l.dataset.viewLink === v)));
    if (v === 'xray-site') measure();
    if (v) {
      if (from) panel(v).querySelector('[data-view-title]').focus({ preventScroll: true });
      panel(v).scrollIntoView({ behavior: 'instant', block: v === 'hurry' ? 'end' : 'start' });
      if (v === 'hurry') scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    if (!was) return;
    if (focusInside) (from ?? links.find((l) => l.dataset.viewLink === was))?.focus({ preventScroll: true });
    from = null;
    pushed = false;
    // A link went somewhere on the page: go there now that it's back. Back or Close: where the visitor was.
    const target = performance.now() - followed < 1000 && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView({ behavior: 'instant' });
    else scrollTo({ top: scroll, behavior: 'instant' });
  }
  function close() {
    if (pushed) history.back();
    else { followed = 0; scroll = 0; location.hash = 'top'; }
  }

  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element && e.target.closest('a[href*="#"]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const v = a.dataset.viewLink;
    if (!v) { followed = performance.now(); return; }
    if (v === current) { e.preventDefault(); close(); return; } // the link is also the way out
    from = a;
    pushed = !current;
  });
  for (const v of NAMES) {
    panel(v).addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
    panel(v).querySelector('[data-view-close]')?.addEventListener('click', close);
  }
  addEventListener('hashchange', sync);
  if (inHash()) sync();
})();
