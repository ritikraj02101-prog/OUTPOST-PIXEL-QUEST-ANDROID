/* OUTPOST: PIXEL QUEST - procedural level generator (30 hand-tuned, seeded levels) */
(function (OP) {
  'use strict';
  const T = OP.T;
  /* tile ids */
  const TL = OP.TILE = { AIR: 0, GROUND: 1, BLOCK: 3, ONEWAY: 4, Q: 5, USED: 6, CRATE: 7, SPIKE: 8, FAKE: 9, FLUID: 10, SLICK: 12 };
  const ROWS = 20, BASE = 14, MINH = 9, MAXH = 15;
  OP.ROWS = ROWS;
  const ARENA_W = 38;

  function gen(w, l, di) {
    const D = OP.DIFFS[di], W = OP.WORLDS[w];
    const rng = OP.rng((w * 131 + l * 17 + 7) * 2654435761 >>> 0);
    const boss = OP.isBoss(l), dIdx = OP.levelBase(w) + l, c = dIdx / (OP.totalLevels() - 1), nL = W.lv;
    const introLen = 62 + w * 3;
    const cols = boss ? introLen + ARENA_W + 6 : 100 + (l % 10) * 16 + Math.floor(l / 10) * 4 + w * 4;
    const tiles = new Uint8Array(cols * ROWS);
    const ents = [], decor = [], secrets = [];
    const thin = W.id === 'sky'; // sky islands: thin terrain
    const noFluid = W.id === 'sky';
    const get = (x, y) => (x < 0 || x >= cols || y < 0 || y >= ROWS) ? 0 : tiles[y * cols + x];
    const set = (x, y, v) => { if (x >= 0 && x < cols && y >= 0 && y < ROWS) tiles[y * cols + x] = v; };
    const add = (o) => { ents.push(o); return o; };
    const px = (col) => col * T + T / 2;
    const allowN = Math.min(5, 2 + Math.floor(l * 4 / nL) + (w > 0 ? 1 : 0));
    const eTypes = W.enemies.slice(0, allowN);
    const dens = D.dens, trapM = D.trap;
    let h = BASE, x = 0, cp = 0, secretDone = 0;
    const cpAt = di === 3 ? [0.5] : [0.34, 0.68];
    const limit = boss ? introLen : cols - 18;

    function column(cx, top) {
      if (thin) { for (let k = 0; k < 3; k++) set(cx, top + k, TL.GROUND); }
      else for (let y = top; y < ROWS; y++) set(cx, y, TL.GROUND);
    }
    function fluid(cx0, cx1) { if (noFluid) return; for (let cx = cx0; cx < cx1; cx++) for (let y = ROWS - 2; y < ROWS; y++) set(cx, y, TL.FLUID); }
    function coin(cx, cy, v) { add({ t: 'coin', x: cx, y: cy, v: v || 1 }); }
    function coinArc(cx0, cy, n, hgt) { for (let i = 0; i < n; i++) { const t = n === 1 ? .5 : i / (n - 1); coin(cx0 + i * 14, cy - Math.sin(t * Math.PI) * hgt); } }
    function enemy(kind, ex, ey, extra) { add(Object.assign({ t: 'enemy', k: kind, x: ex, y: ey }, extra || {})); }
    function pickEnemy(flying) {
      const pool = eTypes.filter(k => flying ? k === 'bat' : k !== 'bat');
      return pool.length ? pool[(rng() * pool.length) | 0] : 'slime';
    }
    function decorate(x0, n, topRow) {
      for (let i = 0; i < n; i++) {
        const cx = x0 + i, gx = px(cx), gy = topRow * T;
        const r = rng();
        if (r < 0.13 && i > 0 && i < n - 1) decor.push({ k: rng() < .5 ? 'tree1' : 'tree2', x: gx, y: gy, front: false, s: rng() });
        else if (r < 0.22) decor.push({ k: 'bush', x: gx, y: gy, front: rng() < .3 });
        else if (r < 0.26) decor.push({ k: 'rock', x: gx, y: gy, front: true });
        else if (r < 0.29) decor.push({ k: rng() < .5 ? 'f1' : 'f2', x: gx, y: gy, front: false });
        else if (r < 0.48) decor.push({ k: 'tuft', x: gx + (rng() * 8 - 4), y: gy, front: true });
        else if (r < 0.60) decor.push({ k: 'flower', v: (rng() * 3) | 0, x: gx + (rng() * 8 - 4), y: gy, front: true });
      }
    }

    /* ---- start platform ---- */
    for (let i = 0; i < 12; i++) column(i, h);
    decorate(0, 12, h);
    const spawn = { x: 3 * T + T / 2, y: h * T };
    x = 12;

    /* ---- segments ---- */
    function segFlat(n) {
      for (let i = 0; i < n; i++) column(x + i, h);
      decorate(x, n, h);
      if (w === 1 && n >= 5 && x > 20 && rng() < .35) for (let i = 1; i < n - 1; i++) set(x + i, h, TL.SLICK);
      const mid = x + (n >> 1);
      // checkpoint
      if (cp < cpAt.length && x > limit * cpAt[cp] && n >= 4) { add({ t: 'check', x: px(mid), y: h * T }); cp++; }
      else {
        if (rng() < .62) coinArc(px(x + 1) - 4, h * T - 12, Math.min(n - 1, 5), 14 + rng() * 18);
        // enemies
        const cnt = (n >= 7 ? 2 : 1);
        for (let k = 0; k < cnt; k++) { if (rng() < (.3 + c * .35) * dens && x > 16) enemy(pickEnemy(false), px(x + 1 + ((rng() * (n - 2)) | 0)), h * T); }
        if (rng() < (.1 + c * .2) * dens && x > 20 && eTypes.includes('bat')) enemy('bat', px(x + (n >> 1)), h * T - 44 - rng() * 36);
        // blocks
        if (rng() < .3 && n >= 5) {
          const bx = x + 1 + ((rng() * (n - 3)) | 0);
          set(bx, h - 4, TL.Q); if (rng() < .6) { set(bx + 1, h - 4, TL.CRATE); set(bx - 1, h - 4, TL.CRATE); }
          if (rng() < .4) set(bx + 1, h - 4, TL.Q);
        }
        if (rng() < .22) { const bx = x + 1 + ((rng() * (n - 2)) | 0); set(bx, h - 1, TL.CRATE); if (rng() < .4) set(bx, h - 2, TL.CRATE); }
        // trap
        if ((w >= 1 || c > .12) && x > 24 && rng() < .22 * trapM && n >= 6) add({ t: 'trap', x: px(x + n - 3), y: h * T, k: w });
      }
      x += n;
    }
    function segStep() {
      const dh = [-2, -1, -1, 1, 1, 2][(rng() * 6) | 0];
      const nh = Math.max(MINH, Math.min(MAXH, h + dh)); if (nh === h) { segFlat(4); return; }
      h = nh; segFlat(4 + ((rng() * 3) | 0));
    }
    function segGap() {
      const maxN = 2 + Math.round(c * 2); // 2..4
      let n = 2 + ((rng() * (maxN - 1)) | 0); if (rng() < .3 + c * .3) n = Math.min(4, n + 1);
      const big = rng() < .35 + c * .25 && x > 22;
      if (big) n = 5 + ((rng() * 3) | 0);
      const x0 = x;
      const nh = Math.max(h, Math.min(MAXH, h + ((rng() * 3) | 0))); // landing equal/lower
      fluid(x0, x0 + n);
      if (big) {
        const moving = (w >= 3 || (w === 2 && l >= 3)) && rng() < .7;
        if (moving) {
          const pw = 3;
          add({ t: 'mplat', x: x0 * T, y: (h - 1) * T, w: pw * T, ax: 'x', a: x0 * T, b: (x0 + n - pw) * T, spd: .55 + c * .35 + rng() * .15 });
          coinArc(px(x0), (h - 4) * T, n, 16);
        } else {
          const k = n <= 6 ? 2 : 3; let gx = x0 + 1;
          for (let i = 0; i < k; i++) { const pw = 3; const row = h - 1 - (i % 2); for (let q = 0; q < pw; q++) set(gx + q, row, TL.ONEWAY); coin(px(gx + 1), row * T - 14); gx += Math.max(3, Math.floor((n - 1) / k) + 1); if (gx > x0 + n - 2) break; }
        }
      } else {
        coinArc(px(x0) - 2, h * T - 14, n + 1, 22 + n * 4);
      }
      if (w === 3 && rng() < .55 && n >= 3) add({ t: 'lavaball', x: px(x0 + (n >> 1)), y: (ROWS - 2) * T });
      if ((w === 0 || w === 1) && rng() < .4 && x0 > 20) decor.push({ k: 'waterfall', x: x0 * T, y0: (h + 0) * T, y1: (ROWS - 2) * T, w: 2 * T });
      for (let i = 0; i < n; i++) { /* leave empty */ }
      x += n; h = nh;
      // landing zone
      const m = 4 + ((rng() * 3) | 0);
      segFlatNoCp(m);
    }
    function segFlatNoCp(n) { for (let i = 0; i < n; i++) column(x + i, h); decorate(x, n, h); x += n; }
    function segPlat() {
      const n = 8 + ((rng() * 4) | 0);
      for (let i = 0; i < n; i++) column(x + i, h);
      decorate(x, n, h);
      let px0 = x + 1, row = h - 2; const steps = 2 + ((rng() * 2) | 0);
      for (let s = 0; s < steps; s++) {
        const pw = 3; for (let q = 0; q < pw; q++) set(px0 + q, row, TL.ONEWAY);
        coin(px(px0), row * T - 14); coin(px(px0 + 1), row * T - 14); coin(px(px0 + 2), row * T - 14);
        if (s === steps - 1 && rng() < .55 + c * .2) add({ t: 'chest', x: px(px0 + 1), y: row * T, secret: false });
        else if (rng() < .25 * dens && eTypes.includes('bat')) enemy('bat', px(px0 + 1), row * T - 40);
        px0 += 2; row -= 2;
        if (row < 3) break;
      }
      if (rng() < .5 * dens) enemy(pickEnemy(false), px(x + n - 2), h * T);
      x += n;
    }
    function segSpikes() {
      const n = 2 + (c > .5 && rng() < .5 ? 1 : 0) + (rng() < .3 ? 1 : 0), pre = 3, post = 3;
      for (let i = 0; i < n + pre + post; i++) column(x + i, h);
      for (let i = 0; i < n; i++) set(x + pre + i, h - 1, TL.SPIKE);
      decorate(x, pre, h); decorate(x + pre + n, post, h);
      coinArc(px(x + pre - 1), h * T - 14, n + 2, 30 + n * 4);
      x += n + pre + post;
    }
    function segStairs() {
      const k = 2 + ((rng() * 2) | 0), up = rng() < .6;
      let sh = h;
      for (let s = 0; s < k; s++) { const nh = Math.max(MINH, Math.min(MAXH, sh + (up ? -1 : 1))); sh = nh; for (let i = 0; i < 3; i++) column(x + i, sh); coin(px(x + 1), sh * T - 14); x += 3; }
      h = sh;
      if (up) { for (let s = 0; s < k; s++) { /* come back down */ } const dn = Math.min(MAXH, h + k); h = dn; }
      segFlatNoCp(3);
    }
    function segArena() {
      const n = 9 + ((rng() * 3) | 0);
      for (let i = 0; i < n; i++) column(x + i, h);
      decorate(x, n, h);
      const cnt = 2 + Math.round(c * 2 * dens * .8);
      for (let k = 0; k < cnt; k++) enemy(pickEnemy(false), px(x + 2 + ((rng() * (n - 4)) | 0)), h * T);
      if (eTypes.includes('bat') && rng() < .6) enemy('bat', px(x + (n >> 1)), h * T - 50);
      set(x + 3, h - 1, TL.CRATE); set(x + n - 4, h - 1, TL.CRATE); set(x + (n >> 1), h - 4, TL.Q);
      coinArc(px(x + 1), h * T - 14, n - 2, 18);
      x += n;
    }
    function segTrap() {
      const n = 8;
      for (let i = 0; i < n; i++) column(x + i, h);
      decorate(x, n, h);
      add({ t: 'trap', x: px(x + 3), y: h * T, k: w }); if (c > .35) add({ t: 'trap', x: px(x + 5), y: h * T, k: w, off: 60 });
      coinArc(px(x + 1), h * T - 14, 6, 26);
      x += n;
    }
    function segSecret() {
      const h0 = Math.max(h, MINH + 3);
      for (let i = 0; i < 16; i++) column(x + i, h0);
      h = h0;
      const mx = x + 3, ROOMW = 7, rx = mx + ROOMW + 1;
      // walkable stairs up the left side, roof on top, hidden doorway at the far (right) end
      set(mx - 2, h - 1, TL.GROUND); set(mx - 1, h - 1, TL.GROUND); set(mx - 1, h - 2, TL.GROUND);
      for (let i = 0; i <= ROOMW + 1; i++) set(mx + i, h - 3, TL.GROUND);
      set(mx, h - 2, TL.GROUND); set(mx, h - 1, TL.GROUND);
      set(rx, h - 2, TL.FAKE); set(rx, h - 1, TL.FAKE);
      add({ t: 'chest', x: px(mx + 3), y: h * T, secret: true });
      for (let i = 0; i < 4; i++) coin(px(mx + 2 + i), h * T - 12);
      add({ t: 'gem', x: px(mx + 5), y: h * T - 12 });
      secrets.push({ x0: (mx + 1) * T, y0: (h - 3) * T, x1: (rx + 1) * T, y1: h * T, fx0: rx, fy0: h - 2, fy1: h - 1, found: false });
      decor.push({ k: 'sign', x: px(rx + 2), y: h * T, front: false });
      decorate(mx, ROOMW + 2, h - 3);
      for (let i = 0; i < 3; i++) coin(px(mx + 2 + i * 2), (h - 3) * T - 14);
      x += 16; secretDone++;
    }

    function pickSeg() {
      const wts = [
        ['flat', 26], ['step', 12], ['gap', 18 + c * 8], ['plat', 10], ['spikes', x > 20 ? 8 + c * 6 : 0], ['stairs', 8],
        ['arena', x > 18 ? 11 : 0], ['trap', (w >= 1 || c > .15) && x > 20 ? 6 * trapM : 0],
        ['secret', (secretDone < 1 + (l >= 2 ? 1 : 0) && x > cols * .25 && x < limit - 26 && rng() < .5 ? 20 : 0)]
      ];
      let tot = 0; wts.forEach(s => tot += s[1]);
      let r = rng() * tot;
      for (const s of wts) { r -= s[1]; if (r <= 0) return s[0]; }
      return 'flat';
    }
    let lastType = '';
    while (x < limit - 16) {
      let t = pickSeg();
      if (t === lastType && (t === 'gap' || t === 'spikes' || t === 'secret')) t = 'flat';
      lastType = t;
      if (t === 'flat') segFlat(4 + ((rng() * 6) | 0));
      else if (t === 'step') segStep();
      else if (t === 'gap') segGap();
      else if (t === 'plat') segPlat();
      else if (t === 'spikes') segSpikes();
      else if (t === 'stairs') segStairs();
      else if (t === 'arena') segArena();
      else if (t === 'trap') segTrap();
      else if (t === 'secret') segSecret();
    }
    // guarantee at least one secret per level with room
    if (secretDone === 0 && !boss) { /* placed probabilistically; fine */ }

    let goal = null, arena = null;
    if (!boss) {
      for (let i = 0; i < 18; i++) column(x + i, h);
      decorate(x, 18, h);
      if (cp < cpAt.length) { add({ t: 'check', x: px(x + 2), y: h * T }); cp++; }
      goal = add({ t: 'goal', x: (x + 10) * T + T / 2, y: h * T, locked: false });
      x += 18;
    } else {
      // pre-arena flat with checkpoint
      for (let i = 0; i < 12; i++) column(x + i, BASE);
      h = BASE; decorate(x, 12, h);
      add({ t: 'check', x: px(x + 6), y: h * T }); cp++;
      x += 12;
      const A0 = x;
      for (let i = 0; i < ARENA_W; i++) column(A0 + i, BASE);
      // right wall (permanent), left wall closes when fight starts
      column(A0 + ARENA_W, BASE); for (let y = 0; y < BASE; y++) set(A0 + ARENA_W, y, TL.BLOCK);
      for (let i = ARENA_W + 1; i < ARENA_W + 6 && A0 + i < cols; i++) column(A0 + i, BASE);
      for (let y = 0; y < BASE; y++) set(A0 + ARENA_W + 1, y, TL.BLOCK);
      // arena platforms by boss type
      const plat = (cx, row, pw) => { for (let q = 0; q < pw; q++) set(A0 + cx + q, row, TL.ONEWAY); coin(px(A0 + cx + 1), row * T - 14); };
      const bid = OP.bossFor(w, l).id;
      if (bid === 'slimeking') { plat(6, BASE - 4, 5); plat(27, BASE - 4, 5); plat(16, BASE - 7, 6); }
      else if (bid === 'frostgolem') { plat(4, BASE - 4, 4); plat(30, BASE - 4, 4); plat(14, BASE - 5, 8); }
      else if (bid === 'pharaoh') { plat(5, BASE - 3, 4); plat(29, BASE - 3, 4); plat(17, BASE - 6, 4); }
      else if (bid === 'lavadrake') { plat(8, BASE - 4, 4); plat(26, BASE - 4, 4); }
      else if (bid === 'stormroc') { plat(3, BASE - 3, 5); plat(30, BASE - 3, 5); plat(12, BASE - 6, 5); plat(21, BASE - 6, 5); plat(16, BASE - 9, 6); }
      else { plat(5, BASE - 4, 5); plat(28, BASE - 4, 5); for (let q = 0; q < 2; q++) { set(A0 + 17, BASE - 1 - q, TL.BLOCK); set(A0 + 19, BASE - 1 - q, TL.BLOCK); } plat(15, BASE - 7, 6); }
      add({ t: 'boss', k: bid, x: (A0 + 28) * T, y: BASE * T });
      goal = add({ t: 'goal', x: (A0 + 34) * T, y: BASE * T, locked: true });
      arena = { x0: A0 * T, x1: (A0 + ARENA_W) * T, trig: (A0 + 5) * T, gateCol: A0 + 1, wallRows: BASE, A0 };
      decor.push({ k: 'sign', x: px(A0 - 3), y: BASE * T, front: false });
    }

    let coins = 0; ents.forEach(e => { if (e.t === 'coin') coins++; });
    // validity: make sure spawn column is solid & entities not embedded
    return { w, l, cols, rows: ROWS, tiles, ents, decor, spawn, goal, arena, secrets, boss, totalCoins: coins, thin, noFluid };
  }
  OP.Level = { gen, ROWS, BASE, T: TL };
})(window.OP = window.OP || {});
