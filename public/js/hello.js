// A note for engineers who open the console. The words come from site.json.
(() => {
  const text = document.currentScript && document.currentScript.dataset.hello;
  if (text) console.log(text);
})();
