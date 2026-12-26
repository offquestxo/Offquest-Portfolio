// Mini demos (M5, decision 018). Nothing of a demo is fetched until its button is pressed; after that it needs
// no network. One demo open at a time. Closing (button, Escape, or moving to another project) stops it, which
// also lets go of the microphone. The Wayfinder opens one with an "oq:demo" event.
(() => {
  const slots = new Map([...document.querySelectorAll('[data-demo-slot]')].map((s) => [s.dataset.demoSlot, s]));
  if (!slots.size) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const buttons = [...document.querySelectorAll('[data-demo-open]')];
  let open = null; // { slug, slot, stop, from }
  let css = null;
  let tries = 0;

  const styles = () => (css ??= new Promise((ok, no) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/demos/demos.css';
    l.onload = ok;
    l.onerror = () => { l.remove(); css = null; no(new Error('demos.css')); };
    document.head.append(l);
  }));
  const sync = () => buttons.forEach((b) => {
    const on = open?.slug === b.dataset.demoOpen;
    b.setAttribute('aria-expanded', String(on));
    const text = b.querySelector('[data-demo-label]');
    if (text && b.dataset.labelOn) text.textContent = on ? b.dataset.labelOn : b.dataset.labelOff;
    b.closest('[data-cabinet]')?.classList.toggle('playing', on);
  });

  function close({ focus = true } = {}) {
    if (!open) return;
    const { slot, stop, from } = open;
    // Safari doesn't focus a clicked button; it focuses whatever is around the slot instead (<main>, or <body>).
    const at = document.activeElement ?? document.body;
    const inside = slot.contains(at) || at.contains(slot);
    open = null;
    stop?.();
    slot.hidden = true;
    slot.removeAttribute('aria-busy');
    slot.querySelector('[data-demo-body]').replaceChildren();
    sync();
    if (focus && inside) (from ?? buttons.find((b) => b.dataset.demoOpen === slot.dataset.demoSlot))?.focus();
  }

  async function start(slug, { from = null, focus = false } = {}) {
    const slot = slots.get(slug);
    if (!slot) return;
    if (open?.slug !== slug) {
      close({ focus: false });
      const mine = (open = { slug, slot, stop: null, from });
      const body = slot.querySelector('[data-demo-body]');
      const note = document.createElement('p');
      note.setAttribute('role', 'status');
      note.textContent = slot.dataset.loading;
      body.replaceChildren(note);
      slot.setAttribute('aria-busy', 'true');
      slot.hidden = false;
      sync();
      document.querySelector(`[data-cabinet="${slug}"] video`)?.pause();
      try {
        // A browser may remember a failed import, so a retry asks for a new address.
        const [demo] = await Promise.all([import(`/demos/${slot.dataset.demoFile}.js${tries ? `?try=${tries}` : ''}`), styles()]);
        if (open !== mine) return;
        body.replaceChildren();
        mine.stop = demo.mount(body);
      } catch {
        if (open !== mine) return;
        tries++;
        const again = document.createElement('button');
        again.type = 'button';
        again.className = 'btn btn-ghost';
        again.textContent = slot.dataset.retry;
        again.addEventListener('click', () => { open = null; void start(slug, { from, focus: true }); });
        note.textContent = `${slot.dataset.failed} `;
        body.replaceChildren(note, again);
        document.dispatchEvent(new CustomEvent('oq:error'));
      }
      slot.removeAttribute('aria-busy');
    }
    if (focus) slot.querySelector('[data-demo-title]').focus({ preventScroll: true });
    slot.scrollIntoView({ behavior: reduced.matches ? 'auto' : 'smooth', block: 'start' });
  }

  buttons.forEach((b) => b.addEventListener('click', () => {
    if (open?.slug === b.dataset.demoOpen) close();
    else void start(b.dataset.demoOpen, { from: b, focus: true });
  }));
  for (const [, slot] of slots) {
    slot.querySelector('[data-demo-close]').addEventListener('click', () => close());
    slot.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } });
  }
  document.addEventListener('oq:demo', (e) => void start(e.detail.slug));
  // Moving to another project closes a demo that belongs to the Work dial.
  document.querySelectorAll('[data-dial-panel]').forEach((p) => p.addEventListener('oq:panel-leave', () => {
    if (open?.slug === p.dataset.dialPanel && p.closest('#work').contains(open.slot)) close({ focus: false });
  }));
  sync();
})();
