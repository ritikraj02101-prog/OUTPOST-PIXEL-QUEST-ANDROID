/* OUTPOST: PIXEL QUEST - bootstrap, responsive stage, main loop */
(function (OP) {
  'use strict';
  OP.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0 || (window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const stage = document.getElementById('stage');

  function resize() {
    const iw = window.innerWidth, ih = window.innerHeight;
    const aspect = Math.max(1.5, Math.min(2.2, iw / ih));
    const H = 270, W = Math.round(H * aspect), sw = W * 5 / 3, sh = 450;
    const s = Math.min(iw / sw, ih / sh);
    stage.style.width = sw + 'px'; stage.style.height = sh + 'px';
    stage.style.transform = 'scale(' + s + ')';
    stage.style.left = Math.round((iw - sw * s) / 2) + 'px'; stage.style.top = Math.round((ih - sh * s) / 2) + 'px';
    if (OP.Game.W !== W) OP.Game.resize(W, H);
    if (iw < ih && OP.Game.running && !OP.Game.paused) OP.Game.pause();
  }

  function boot() {
    OP.Save.load();
    OP.Art.init();
    OP.Game.init(document.getElementById('game'));
    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 200));
    OP.UI.init();
    OP.Menu.start();
    requestAnimationFrame(OP.loop);
    document.addEventListener('visibilitychange', () => { if (document.hidden && OP.Game.running) OP.Game.pause(); });
    document.addEventListener('contextmenu', e => e.preventDefault());
    document.addEventListener('keydown', e => {
      if (e.code === 'KeyF' && e.shiftKey) OP.UI.toggleFullscreen();
      if ((e.code === 'Escape' || e.code === 'KeyP') && OP.Game.running && OP.Game.paused) { const r = document.getElementById('pR'); if (r) r.click(); }
    });
    if ('serviceWorker' in navigator && location.protocol.startsWith('http') && location.hostname !== 'appassets.androidplatform.net') navigator.serviceWorker.register('sw.js').catch(() => { }); // not inside the Android WebView (assets are bundled)
    document.getElementById('boot').remove();
  }
  window.addEventListener('DOMContentLoaded', boot);
})(window.OP = window.OP || {});
