// Work dial (M1.5, decision 011). Progressive enhancement of the server-rendered list + panels.
// Wide screens: WAI-ARIA tabs (arrow keys, Home/End, roving tabindex), needle swings to the bearing.
// Phones (< 760px): swipe deck with scroll-snap, Previous/Next buttons, "n / 6" and the needle as
// page indicator. Reduced motion: no swing, no smooth scroll (CSS handles the transitions).
(() => {
  const root = document.querySelector('[data-work-dial]');
  if (!root) return;
  const tabs = [...root.querySelectorAll('[data-dial-tab]')];
  const panels = [...root.querySelectorAll('[data-dial-panel]')];
  const list = root.querySelector('[data-dial-list]');
  const track = root.querySelector('[data-dial-panels]');
  const controls = root.querySelector('[data-deck-controls]');
  const count = root.querySelector('[data-deck-count]');
  const prev = root.querySelector('[data-deck-prev]');
  const next = root.querySelector('[data-deck-next]');
  if (!tabs.length || tabs.length !== panels.length || !list || !track || !controls) return;

  const phone = matchMedia('(max-width: 759px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const n = tabs.length;
  let current = 0; // set to the default project below, once indexOf exists
  let rot = null; // cumulative needle rotation, so it always takes the short way round
  let mode = null;
  let goal = null; // deck: the panel we're scrolling to ourselves; the ones it passes don't count as chosen

  const slugAt = (i) => tabs[i].dataset.dialTab;
  const indexOf = (slug) => tabs.findIndex((t) => t.dataset.dialTab === slug);
  const hashSlug = () => {
    // #work/<slug>, plus the X-Ray's #work/<slug>/xray[/<part>] (M3, public/js/xray.js)
    const m = /^#work\/([\w-]+)(?:\/xray(?:\/[\w-]+)?)?$/.exec(decodeURIComponent(location.hash));
    return m ? m[1] : null;
  };
  // Start on the default project (site.json); #work, or #work/<unknown>, falls back to it too.
  const home = Math.max(0, indexOf(root.dataset.default || ''));
  current = home;

  function aim(i) {
    const target = Number(tabs[i].dataset.bearing) - 135; // screen angle (bearing − 90) − 45° rest
    if (rot === null) rot = target;
    else rot += ((((target - rot) % 360) + 540) % 360) - 180;
    root.style.setProperty('--needle-rot', `${rot}deg`);
  }

  function setHash(i) {
    // Already on this project (perhaps with its X-Ray open): leave the address alone.
    if (hashSlug() === slugAt(i)) return;
    history.replaceState(null, '', `#work/${slugAt(i)}`);
  }

  function select(i, { focus = false, updateHash = true, scroll = true, animate = true } = {}) {
    const prevIndex = current;
    current = (i + n) % n;
    // Leaving a project closes its X-Ray (public/js/xray.js listens), so the next starts at the same height.
    if (prevIndex !== current) panels[prevIndex].dispatchEvent(new CustomEvent('oq:panel-leave'));
    aim(current);
    if (mode === 'tabs') {
      tabs.forEach((t, k) => {
        const on = k === current;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        // Every panel stays in one grid cell (steady height); unselected ones are invisible.
        panels[k].classList.toggle('panel-off', !on);
      });
      // Fade only on a visitor's swap, never on first paint, never under reduced motion.
      if (animate && !reduced.matches && panels[current].animate) {
        panels[current].animate(
          [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
          { duration: 250, easing: 'cubic-bezier(.2, .7, .2, 1)' },
        );
      }
      if (focus) tabs[current].focus();
    } else {
      if (count) count.textContent = `${current + 1} / ${n}`;
      if (scroll) {
        goal = current;
        track.scrollTo({ left: panels[current].offsetLeft, behavior: reduced.matches ? 'auto' : 'smooth' });
      }
    }
    if (updateHash) setHash(current);
    // A visitor moved to another project: the Arcade's Bonus round counts it as exploring.
    if (prevIndex !== current) {
      document.dispatchEvent(new CustomEvent('oq:explore', { detail: { id: `project:${slugAt(current)}` } }));
    }
  }

  // ---- lean: on hover or focus the needle leans a little toward a label; a click commits ----
  const MAX_LEAN = 10; // degrees
  function shortest(from, to) {
    return ((((to - from) % 360) + 540) % 360) - 180;
  }
  function lean(e) {
    if (mode !== 'tabs' || reduced.matches || rot === null) return;
    const target = Number(e.currentTarget.dataset.bearing) - 135;
    const d = shortest(rot, target);
    const l = Math.max(-MAX_LEAN, Math.min(MAX_LEAN, d * 0.15));
    root.style.setProperty('--needle-lean', `${l.toFixed(1)}deg`);
  }
  function unlean() {
    root.style.setProperty('--needle-lean', '0deg');
  }

  // ---- tabs mode ----
  function onTabClick(e) {
    e.preventDefault();
    unlean();
    select(tabs.indexOf(e.currentTarget), { focus: true });
  }
  function onTabKey(e) {
    const i = tabs.indexOf(e.currentTarget);
    const keys = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    unlean();
    select(keys[e.key], { focus: true });
  }

  // ---- deck mode ----
  let io = null;
  for (const type of ['pointerdown', 'touchstart', 'wheel', 'keydown']) track.addEventListener(type, () => { goal = null; }, { passive: true });
  function startDeck() {
    io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (en.isIntersecting && en.intersectionRatio >= 0.6) {
            const i = panels.indexOf(en.target);
            if (goal !== null && i !== goal) continue;
            goal = null;
            if (i !== current) select(i, { scroll: false });
          }
        }
      },
      { root: track, threshold: [0.6] },
    );
    panels.forEach((p) => io.observe(p));
  }

  function enter(newMode) {
    if (mode === newMode) return;
    mode = newMode;
    root.classList.toggle('is-tabs', mode === 'tabs');
    root.classList.toggle('is-deck', mode === 'deck');
    if (io) { io.disconnect(); io = null; }

    if (mode === 'tabs') {
      controls.hidden = true;
      track.removeAttribute('role');
      track.removeAttribute('aria-roledescription');
      track.removeAttribute('aria-label');
      list.setAttribute('role', 'tablist');
      list.setAttribute('aria-label', 'Projects');
      tabs.forEach((t, k) => {
        t.parentElement.setAttribute('role', 'presentation');
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-controls', panels[k].id);
        t.addEventListener('click', onTabClick);
        t.addEventListener('keydown', onTabKey);
        t.addEventListener('pointerenter', lean);
        t.addEventListener('pointerleave', unlean);
        t.addEventListener('focus', lean);
        t.addEventListener('blur', unlean);
      });
      panels.forEach((p, k) => {
        p.setAttribute('role', 'tabpanel');
        p.setAttribute('aria-labelledby', tabs[k].id);
        p.removeAttribute('aria-roledescription');
        p.removeAttribute('aria-label');
        // A panel with nothing focusable inside joins the tab order itself (APG tabs pattern).
        if (!p.querySelector('a[href], button')) p.tabIndex = 0;
      });
    } else {
      list.removeAttribute('role');
      list.removeAttribute('aria-label');
      tabs.forEach((t) => {
        t.parentElement.removeAttribute('role');
        ['role', 'aria-selected', 'aria-controls', 'tabindex'].forEach((a) => t.removeAttribute(a));
        t.removeEventListener('click', onTabClick);
        t.removeEventListener('keydown', onTabKey);
        t.removeEventListener('pointerenter', lean);
        t.removeEventListener('pointerleave', unlean);
        t.removeEventListener('focus', lean);
        t.removeEventListener('blur', unlean);
      });
      unlean();
      controls.hidden = false;
      track.setAttribute('role', 'region');
      track.setAttribute('aria-roledescription', 'carousel');
      track.setAttribute('aria-label', 'Projects');
      panels.forEach((p, k) => {
        p.classList.remove('panel-off');
        p.removeAttribute('role');
        p.removeAttribute('tabindex');
        p.setAttribute('aria-roledescription', 'slide');
        p.setAttribute('aria-label', `${k + 1} of ${n}`);
      });
    }
    select(current, { updateHash: false, scroll: false, animate: false });
    if (mode === 'deck') land();
  }

  // Safari can run this before the stylesheet is in, when every position is still wrong. Nothing paints
  // until it is, so the next frame is soon enough.
  function whenStyled(fn) {
    if (getComputedStyle(track).display === 'block') requestAnimationFrame(() => whenStyled(fn));
    else fn();
  }

  // Jump straight to the current slide (CSS smooth scrolling would animate even this),
  // then start tracking swipes, so the tracker never reports the slide we're leaving.
  function land() {
    whenStyled(() => {
      if (mode !== 'deck' || io) return;
      track.scrollTo({ left: panels[current].offsetLeft, behavior: 'instant' });
      requestAnimationFrame(() => requestAnimationFrame(() => { if (mode === 'deck' && !io) startDeck(); }));
    });
  }

  prev && prev.addEventListener('click', () => select(current - 1));
  next && next.addEventListener('click', () => select(current + 1));

  const fromHash = hashSlug();
  if (fromHash && indexOf(fromHash) >= 0) current = indexOf(fromHash);
  enter(phone.matches ? 'deck' : 'tabs');
  if (fromHash && indexOf(fromHash) >= 0) {
    whenStyled(() => {
      // If the wait was long enough for the linked X-Ray to open first, it has already scrolled to itself.
      if (!root.querySelector('[data-xray-slot]:not([hidden]) [data-xray]')) panels[current].scrollIntoView({ block: 'start', inline: 'nearest' });
    });
  }

  phone.addEventListener('change', (e) => enter(e.matches ? 'deck' : 'tabs'));
  addEventListener('hashchange', () => {
    const slug = hashSlug();
    const i = slug ? indexOf(slug) : -1;
    if (i >= 0 && i !== current) select(i, { updateHash: false });
  });
})();
