// /work/<slug> pages: with JS on, send visitors to the card on the homepage.
// Without JS the static page stays (decision 008).
(() => {
  const home = document.currentScript && document.currentScript.dataset.home;
  if (home) location.replace(home);
})();
