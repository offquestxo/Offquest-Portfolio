// /work/<slug> pages: with JS on, send visitors to the card on the homepage.
// Without JS the static page stays (decision 008).
(() => {
  const home = document.currentScript && document.currentScript.dataset.home;
  // /work/<slug>#xray (the no-JS X-Ray link) lands on the open X-Ray.
  if (home) location.replace(home + (location.hash === '#xray' ? '/xray' : ''));
})();
