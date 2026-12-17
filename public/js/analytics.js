// Cloudflare Web Analytics, production host only (decision 008).
// Previews, local runs and CI never load the beacon.
(() => {
  const me = document.currentScript;
  if (!me || location.hostname !== me.dataset.host) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: me.dataset.token }));
  document.head.appendChild(s);
})();
