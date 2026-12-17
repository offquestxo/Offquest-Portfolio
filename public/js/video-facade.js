// Click-to-play YouTube facade (docs/decisions/009).
// Nothing from YouTube is requested until the visitor presses Play.
(() => {
  for (const btn of document.querySelectorAll('[data-yt-play]')) {
    const frame = btn.closest('[data-yt-frame]');
    if (!frame || !/^[\w-]{11}$/.test(frame.dataset.id || '')) continue;
    btn.hidden = false;
    btn.addEventListener('click', () => {
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${frame.dataset.id}?autoplay=1&playsinline=1&rel=0`;
      iframe.title = frame.dataset.title || 'YouTube video';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.tabIndex = 0;
      frame.replaceChildren(iframe);
      iframe.focus();
    });
  }
})();
