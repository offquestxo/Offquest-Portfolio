// Cloudflare Web Analytics, production host only (decision 008).
// Previews, local runs and CI never load the beacon, and neither do automated browsers
// (our own checks of the live site), so tests don't count as visits.
(() => {
  const me = document.currentScript;
  if (!me || location.hostname !== me.dataset.host || navigator.webdriver) return;
  const s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  // spa: false — count real page loads only. Without it the beacon reports every hash change
  // (each Work dial move rewrites #work/<slug>) as a page view, which both inflates the numbers
  // and breaks the Arcade promise that exploring makes no network requests (decision 013).
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: me.dataset.token, spa: false }));
  document.head.appendChild(s);
})();
