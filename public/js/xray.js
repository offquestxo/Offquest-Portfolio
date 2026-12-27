// X-Ray (M3, decision 015). Each Work panel has an X-Ray switch. Turning it on fetches that project's
// blueprint once (/xray/<slug>/, a static fragment built by Astro), runs the scan line and shows it
// full width right under the dial and its panel.
//   Address:  #work/<slug>/xray opens the default part; #work/<slug>/xray/<part> opens a part.
//   History:  opening pushes one entry, so Back closes it; picking a part replaces, so one Back is enough.
//   One open at a time; leaving a project (the dial's "oq:panel-leave") closes its X-Ray.
//   Focus:    moves to the blueprint's heading on open, back to the switch on close (switch, Escape, Back).
// Without JS the switch is hidden and a link goes to the static X-Ray on /work/<slug>.
(() => {
  const root = document.querySelector('[data-work-dial]');
  if (!root) return;
  const switches = [...root.querySelectorAll('[data-xray-switch]')];
  if (!switches.length) return;

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const cache = new Map(); // slug -> Promise<string>
  let open = null; // { slug, part }
  let token = 0; // the newest open wins if fetches overlap
  let focusSwitchOnClose = null; // slug whose switch takes focus once Back has closed it
  // Was the visitor last focused inside the open X-Ray? Read at focusin time: Chrome moves focus to
  // <body> during a Back navigation, before hashchange runs.
  let focusInXray = false;

  const sw = (slug) => root.querySelector(`[data-xray-switch="${slug}"]`);
  const slot = (slug) => root.querySelector(`[data-xray-slot="${slug}"]`);
  const addr = (slug, part) => `#work/${slug}/xray${part ? `/${part}` : ''}`;
  const parse = () => {
    const m = /^#work\/([\w-]+)\/xray(?:\/([\w-]+))?$/.exec(decodeURIComponent(location.hash));
    return m && sw(m[1]) ? { slug: m[1], part: m[2] || null } : null;
  };

  function load(slug) {
    if (!cache.has(slug)) {
      const p = fetch(`/xray/${slug}/`, { credentials: 'same-origin' }).then((r) => {
        if (!r.ok) throw new Error(`X-Ray ${slug}: HTTP ${r.status}`);
        return r.text();
      });
      p.catch(() => cache.delete(slug)); // let a later open try again
      cache.set(slug, p);
    }
    return cache.get(slug);
  }

  function setPart(slug, part, { updateAddr = true } = {}) {
    const el = slot(slug).querySelector('[data-xray]');
    if (!el || !open) return;
    const buttons = [...el.querySelectorAll('[data-part]')];
    const id = buttons.some((b) => b.dataset.part === part) ? part : el.dataset.defaultPart;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.part === id)));
    el.querySelectorAll('[data-part-detail]').forEach((d) => {
      d.hidden = d.dataset.partDetail !== id;
    });
    open.part = id;
    // Keep the address exact (and the pushed entry's state) without adding history.
    if (updateAddr && location.hash !== addr(slug, id)) history.replaceState(history.state, '', addr(slug, id));
  }

  function scan(el) {
    if (reduced.matches) return;
    el.classList.remove('is-scanning');
    void el.offsetWidth; // restart the animation
    el.classList.add('is-scanning');
    setTimeout(() => el.classList.remove('is-scanning'), 900);
  }

  async function openXray(slug, part, { push = false, focus = false, reveal = false } = {}) {
    if (open && open.slug === slug) {
      setPart(slug, part);
      return;
    }
    if (open) closeUI();
    const s = slot(slug);
    const b = sw(slug);
    const mine = ++token;
    open = { slug, part: null };
    b.setAttribute('aria-checked', 'true');
    if (push) history.pushState({ xray: slug }, '', addr(slug, part));

    if (!s.querySelector('[data-xray]')) {
      s.hidden = false;
      s.setAttribute('aria-busy', 'true');
      // While it loads, what's below Work stays put but invisible, so a slow fetch can't visibly shift
      // the page (CLS). A cached or fast fetch goes in before the next paint, so nothing flickers.
      const html_ = document.documentElement;
      html_.classList.add('xr-pending');
      let html;
      try {
        html = await load(slug);
      } catch {
        html_.classList.remove('xr-pending');
        if (mine !== token) return;
        s.removeAttribute('aria-busy');
        s.innerHTML = '';
        const p = document.createElement('p');
        p.className = 'note';
        p.append("The X-Ray didn't load. ");
        const a = document.createElement('a');
        a.href = `/work/${slug}/#xray`;
        a.textContent = 'Open it on its own page';
        p.append(a, '.');
        s.append(p);
        document.dispatchEvent(new CustomEvent('oq:error'));
        return;
      }
      html_.classList.remove('xr-pending');
      if (mine !== token) return; // closed or replaced while loading
      s.innerHTML = html; // our own static fragment, same origin
      s.removeAttribute('aria-busy');
      s.querySelectorAll('[data-part]').forEach((btn) => {
        btn.addEventListener('click', () => {
          focusInXray = true; // Safari doesn't focus a clicked button: focus went to <main> on the way down
          setPart(slug, btn.dataset.part);
        });
      });
    }
    s.hidden = false;
    const el = s.querySelector('[data-xray]');
    setPart(slug, part);
    scan(el);
    if (focus) el.querySelector('[data-xray-heading]').focus();
    else if (reveal) el.scrollIntoView({ block: 'nearest' });
    document.dispatchEvent(new CustomEvent('oq:explore', { detail: { id: 'deeper' } }));
  }

  // Close the open X-Ray on screen only (the address is the caller's business).
  function closeUI() {
    if (!open) return;
    const { slug } = open;
    open = null;
    focusInXray = false;
    token++;
    sw(slug).setAttribute('aria-checked', 'false');
    const s = slot(slug);
    s.hidden = true;
    s.removeAttribute('aria-busy');
    if (!s.querySelector('[data-xray]')) s.innerHTML = ''; // drop a failed-load note
    return slug;
  }

  // A visitor closes it (switch or Escape): step back over our own history entry if it's the current one.
  function closeByVisitor() {
    if (!open) return;
    const { slug } = open;
    if (history.state && history.state.xray === slug && parse()?.slug === slug) {
      focusSwitchOnClose = slug;
      history.back(); // hashchange below closes it
    } else {
      closeUI();
      history.replaceState(null, '', `#work/${slug}`);
      sw(slug).focus();
    }
  }

  switches.forEach((b) => {
    b.addEventListener('click', () => {
      const slug = b.dataset.xraySwitch;
      if (open && open.slug === slug) closeByVisitor();
      else openXray(slug, null, { push: true, focus: true });
    });
    // Warm the cache when a visitor heads for the switch, so the blueprint is usually there on click.
    const warm = () => load(b.dataset.xraySwitch).catch(() => {});
    b.addEventListener('pointerenter', warm, { once: true });
    b.addEventListener('focus', warm, { once: true });
  });

  root.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !open) return;
    if (!slot(open.slug).contains(e.target) && e.target !== sw(open.slug)) return;
    e.preventDefault();
    closeByVisitor();
  });

  document.addEventListener('focusin', (e) => {
    focusInXray = !!open && slot(open.slug).contains(e.target);
  });

  root.querySelectorAll('[data-dial-panel]').forEach((panel) => {
    panel.addEventListener('oq:panel-leave', () => {
      if (open && open.slug === panel.dataset.dialPanel) closeUI();
    });
  });

  // Back, Forward, or an edited address. Registered after the dial's own listener (script order),
  // so the dial has already selected the project.
  addEventListener('hashchange', () => {
    const t = parse();
    if (t) {
      openXray(t.slug, t.part);
      return;
    }
    const want = focusSwitchOnClose;
    focusSwitchOnClose = null;
    if (!open) {
      if (want) sw(want).focus();
      return;
    }
    const inside = focusInXray || slot(open.slug).contains(document.activeElement);
    const slug = closeUI();
    if (inside || want === slug) sw(slug).focus();
  });

  // A deep link: theme.js hid what's below Work until the blueprint is in (CLS 0). Show it again
  // once it is, whatever happens, and never later than 3 s.
  const done = () => document.documentElement.classList.remove('xr-pending');
  const first = parse();
  if (first) openXray(first.slug, first.part, { reveal: true }).finally(done);
  else done();
  setTimeout(done, 3000);
})();
