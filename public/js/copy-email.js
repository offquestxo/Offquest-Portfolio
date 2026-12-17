// Copy email (progressive enhancement: the button stays hidden without JS or clipboard).
(() => {
  const btn = document.querySelector('.contact .copy');
  const status = document.querySelector('[data-copy-status]');
  if (!btn || !status || !navigator.clipboard) return;
  btn.hidden = false;
  const label = btn.textContent;
  btn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(btn.dataset.email);
      btn.textContent = btn.dataset.copied;
      status.textContent = btn.dataset.copied;
      setTimeout(() => { btn.textContent = label; status.textContent = ''; }, 2400);
    } catch {
      /* clipboard refused: the address is visible next to the button */
    }
  });
})();
