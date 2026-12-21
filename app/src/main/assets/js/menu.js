/* OUTPOST: PIXEL QUEST - animated menu backdrop (parallax world, running hero, slashed enemies) */
(function (OP) {
  'use strict';
  const A = OP.Art, T = OP.T;
  const M = OP.Menu = { active: false, world: 0, x: 0, t: 0, foes: [], parts: [], atk: 0, last: 0 };
  let decorList = [], decorWorld = -1;

  M.setWorld = function (w) { M.world = w; decorWorld = -1; };
  M.start = function () { M.active = true; M.last = performance.now(); M.foes = []; M.parts = []; M.t = 0; };
  M.stop = function () { M.active = false; };

  function buildDecor(w) {
    decorWorld = w; decorList = [];
    const rng = OP.rng(77 + w), d = A.decor(w), names = ['tree1', 'tree2', 'bush', 'rock', 'f1', 'f2', 'bush', 'tree2'];
    for (let x = 20; x < 1024; x += 36 + rng() * 60) decorList.push({ x, spr: d[names[(rng() * names.length) | 0]], front: false });
    for (let x = 10; x < 1024; x += 16 + rng() * 30) decorList.push({ x, spr: rng() < .5 ? d.tuft : d.flowers[(rng() * 3) | 0], front: true });
  }
  M.frame = function (now) {
    const G = OP.Game, c = G.ctx, W = G.W, H = G.H;
    let dt = now - M.last; M.last = now; if (dt > 100) dt = 100;
    M.acc = (M.acc || 0) + dt; let n = 0; while (M.acc >= 16.67 && n < 3) { M.step(); M.acc -= 16.67; n++; } if (n === 3) M.acc = 0;
    M.draw(c, W, H);
  };
  M.step = function () {
    const G = OP.Game; M.t++; M.x += 1.3;
    const D = OP.D(); const heroX = Math.round(G.W * .27);
    if (M.t % 190 === 100 || M.foes.length === 0 && M.t % 60 === 0) {
      const wl = OP.WORLDS[M.world], k = wl.enemies[(Math.random() * 3) | 0];
      M.foes.push({ k, x: G.W + 30, y: 0, anim: 0, dead: 0, hp: 1 });
    }
    M.foes.forEach(f => {
      f.anim++; if (!f.dead) f.x -= (f.k === 'bat' ? 1.6 : .5) + 1.3 - 1.3 + 0.3;
      if (!f.dead && f.x - heroX < 34 && M.atk <= 0) { M.atk = 18; }
      if (!f.dead && f.x - heroX < 26 && M.atk > 6) { f.dead = 1; for (let i = 0; i < 14; i++) M.parts.push({ x: f.x, y: f.k === 'bat' ? M.gy - 50 : M.gy - 8, vx: (Math.random() - .3) * 3, vy: -Math.random() * 3, life: 30, col: ['#fff', '#ffd23f', '#ff8a1c'][i % 3] }); for (let i = 0; i < 3; i++) M.parts.push({ x: f.x, y: M.gy - 10, vx: (Math.random() - .3) * 2, vy: -3 - Math.random(), life: 50, col: '#ffd23f', coin: 1 }); }
    });
    M.foes = M.foes.filter(f => f.x > -40 && !f.dead);
    if (M.atk > 0) M.atk--;
    M.parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .15; p.life--; }); M.parts = M.parts.filter(p => p.life > 0);
  };
  M.draw = function (c, W, H) {
    const w = M.world; if (decorWorld !== w) buildDecor(w);
    const layers = A.background(w), TS = A.tiles(w), D = OP.D();
    M.gy = H - 54;
    layers.forEach((l, i) => {
      if (i === 0) { c.drawImage(l.c, 0, 0, A.BW, A.BH, 0, -22, A.BW, A.BH); if (W > A.BW) c.drawImage(l.c, 0, 0, A.BW, A.BH, A.BW, -22, A.BW, A.BH); return; }
      const off = -((M.x * l.f) % A.BW); for (let x = off; x < W; x += A.BW) c.drawImage(l.c, Math.round(x), l.fixed ? -22 : -22 + 0);
    });
    // decor (back)
    const gy = M.gy, per = 1024;
    const dr = (front) => decorList.forEach(d => { if (d.front !== front) return; for (let k = 0; k < 3; k++) { const x = Math.round(d.x + k * per - (M.x % per)) - 0; if (x < -50 || x > W + 50) continue; c.drawImage(d.spr, Math.round(x - d.spr.width / 2), gy - d.spr.height + 1); } });
    dr(false);
    // ground
    const off = -(M.x % T), tx0 = Math.floor(M.x / T);
    for (let i = 0; i < W / T + 2; i++) { const tx = tx0 + i, x = Math.round(off + i * T), vr = (tx * 7) % 3; c.drawImage(TS.top[vr], x, gy); for (let r = 1; r < 5; r++) c.drawImage(TS.fill[(tx + r) % 3], x, gy + r * T); c.fillStyle = 'rgba(0,0,0,.18)'; if (i % 6 === 0) c.fillRect(x, gy + 16, 1, 60); }
    // hero
    const heroX = Math.round(W * .27), H0 = A.hero(D.equip.char, D.equip.skin, D.equip.sword);
    let img; if (M.atk > 0) img = H0.attack.f[Math.min(4, Math.floor((1 - M.atk / 18) * 5))]; else img = H0.run.f[Math.floor(M.t / 4) % 6];
    c.drawImage(img, heroX - 25, gy - 32);
    // foes
    M.foes.forEach(f => { const s = A.enemy(f.k, w), im = s.f[Math.floor(f.anim / (60 / s.fps)) % s.f.length]; const by = f.k === 'bat' ? gy - 44 + Math.sin(f.anim / 8) * 8 : gy; c.save(); c.translate(Math.round(f.x), 0); c.scale(-1, 1); c.drawImage(im, -Math.round(im.width / 2), Math.round(by - (im.height - 1))); c.restore(); });
    dr(true);
    M.parts.forEach(p => { c.fillStyle = p.col; c.fillRect(Math.round(p.x), Math.round(p.y), p.coin ? 3 : 2, p.coin ? 3 : 2); });
    // weather
    const wl = OP.WORLDS[w].weather; c.fillStyle = wl === 'snow' ? '#fff' : wl === 'embers' ? '#ff9a2f' : wl === 'leaves' ? '#7ae870' : 'rgba(255,255,255,.5)';
    for (let i = 0; i < 18; i++) { const sx = (i * 97 + M.t * (wl === 'embers' ? .3 : .7) * (1 + i % 3 * .3)) % W, sy = wl === 'embers' ? H - ((i * 53 + M.t * .6) % H) : (i * 61 + M.t * (.8 + i % 3 * .3)) % H; c.fillRect(Math.round(wl === 'embers' ? W - sx : sx), Math.round(sy), 2, 2); }
  };
})(window.OP = window.OP || {});
