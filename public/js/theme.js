// Theme (M2, decision 014). Loaded in <head> without defer so the theme is set before first
// paint (no flash, and no inline script, so the CSP is unchanged). It follows the system
// setting until the visitor uses the switch; then their choice is kept in this browser only.
(() => {
  const KEY = 'offquest:theme';
  const root = document.documentElement;
  // Before first paint: lets CSS lay out JS-only controls (theme switch, Wayfinder Pause) from
  // the start, so revealing them later can't shift the page.
  root.classList.add('js');
  // An X-Ray deep link (#work/<slug>/xray…, M3): its blueprint arrives after first paint, so keep what's
  // below the Work section invisible until /js/xray.js has put it in (no visible shift, CLS 0).
  if (/^#work\/[\w-]+\/xray/.test(location.hash)) root.classList.add('xr-pending');
  // A link to a project with a clip: its picture is the first big thing on screen, so fetch it first.
  const posters = JSON.parse(document.currentScript.dataset.posters || '{}');
  const poster = posters[/^#work\/([\w-]+)/.exec(location.hash)?.[1]];
  if (poster) document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'image', href: poster, fetchPriority: 'high' }));
  // #hurry and #xray-site (M5, views.js): show them from the first paint too.
  const view = /^#(hurry|xray-site)$/.exec(location.hash);
  if (view && location.pathname === '/') root.dataset.view = view[1];
  const system = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { const t = localStorage.getItem(KEY); return t === 'light' || t === 'dark' ? t : null; } catch { return null; } };
  const apply = (t) => {
    root.dataset.theme = t;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#171513' : '#F5F1E8');
  };
  apply(saved() || (system.matches ? 'dark' : 'light'));
  system.addEventListener('change', () => { if (!saved()) apply(system.matches ? 'dark' : 'light'); });

  // 4. The weighted switch in the header (hidden without JS, where it couldn't work).
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme || 'light'); // the meta tag exists now
    for (const sw of document.querySelectorAll('[data-theme-toggle]')) {
      const sync = () => sw.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));
      sync();
      sw.addEventListener('click', () => {
        const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
        try { localStorage.setItem(KEY, t); } catch { /* private mode: this visit only */ }
        apply(t);
        sync();
      });
    }
  });
})();
