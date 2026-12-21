/* OUTPOST: PIXEL QUEST - keyboard, gamepad & multi-touch input */
(function (OP) {
  'use strict';
  const I = OP.Input = {
    left: false, right: false, down: false, jumpHeld: false, atkHeld: false,
    jumpPressed: false, atkPressed: false, pausePressed: false,
    _k: {}, _t: {}, _pad: {}
  };
  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowDown: 'down', KeyS: 'down',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump', KeyK: 'jump',
    KeyJ: 'atk', KeyX: 'atk', KeyF: 'atk', ControlLeft: 'atk', Enter: 'atk'
  };
  function recompute() {
    const k = I._k, t = I._t, p = I._pad;
    I.left = !!(k.left || t.left || p.left);
    I.right = !!(k.right || t.right || p.right);
    I.down = !!(k.down || t.down || p.down);
    const j = !!(k.jump || t.jump || p.jump), a = !!(k.atk || t.atk || p.atk);
    if (j && !I.jumpHeld) I.jumpPressed = true;
    if (a && !I.atkHeld) I.atkPressed = true;
    I.jumpHeld = j; I.atkHeld = a;
  }
  window.addEventListener('keydown', e => {
    if (e.code === 'KeyP' || e.code === 'Escape') { if (!e.repeat) I.pausePressed = true; return; }
    const m = KEYMAP[e.code];
    if (m) { if (OP.Game && OP.Game.running) e.preventDefault(); if (!I._k[m]) { I._k[m] = true; recompute(); } }
  });
  window.addEventListener('keyup', e => { const m = KEYMAP[e.code]; if (m) { I._k[m] = false; recompute(); } });
  window.addEventListener('blur', () => { I._k = {}; I._t = {}; recompute(); });

  /* touch buttons: elements with data-act */
  I.bindTouch = function (root) {
    root.querySelectorAll('[data-act]').forEach(el => {
      const act = el.dataset.act, ids = new Set();
      const down = e => { e.preventDefault(); ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch (x) { } I._t[act] = true; el.classList.add('hot'); recompute(); };
      const up = e => { ids.delete(e.pointerId); if (!ids.size) { I._t[act] = false; el.classList.remove('hot'); recompute(); } };
      el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', e => e.preventDefault());
    });
  };
  /* slide between left/right on the d-pad area */
  I.bindPad = function (pad) {
    const L = pad.querySelector('[data-act=left]'), Rr = pad.querySelector('[data-act=right]');
    pad.addEventListener('pointermove', e => {
      if (!(e.buttons || e.pointerType === 'touch')) return;
      const r1 = L.getBoundingClientRect(), r2 = Rr.getBoundingClientRect();
      const inL = e.clientX >= r1.left && e.clientX <= r1.right && e.clientY >= r1.top && e.clientY <= r1.bottom;
      const inR = e.clientX >= r2.left && e.clientX <= r2.right && e.clientY >= r2.top && e.clientY <= r2.bottom;
      if (inL !== !!I._t.left || inR !== !!I._t.right) { if (inL || inR) { I._t.left = inL; I._t.right = inR; L.classList.toggle('hot', inL); Rr.classList.toggle('hot', inR); recompute(); } }
    });
  };
  I.pollPad = function () {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const gp = pads && (pads[0] || pads[1] || pads[2] || pads[3]);
    const p = I._pad;
    if (!gp) { if (p.left || p.right || p.jump || p.atk || p.down) { I._pad = {}; recompute(); } return; }
    const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, b = i => gp.buttons[i] && gp.buttons[i].pressed;
    const n = { left: ax < -.4 || b(14), right: ax > .4 || b(15), down: ay > .6 || b(13), jump: b(0) || b(12), atk: b(2) || b(1) || b(7) };
    if (b(9) && !p.start) I.pausePressed = true;
    n.start = b(9);
    if (n.left !== p.left || n.right !== p.right || n.jump !== p.jump || n.atk !== p.atk || n.down !== p.down) { I._pad = n; recompute(); } else I._pad.start = n.start;
  };
  I.endFrame = function () { I.jumpPressed = false; I.atkPressed = false; I.pausePressed = false; };
  I.reset = function () { I._k = {}; I._t = {}; I._pad = {}; I.left = I.right = I.down = I.jumpHeld = I.atkHeld = I.jumpPressed = I.atkPressed = false; document.querySelectorAll('[data-act].hot').forEach(e => e.classList.remove('hot')); };
})(window.OP = window.OP || {});
