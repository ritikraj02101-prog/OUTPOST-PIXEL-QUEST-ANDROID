/* OUTPOST: PIXEL QUEST - procedural pixel-art sprites (hero, enemies, bosses, items)
 * Every sprite is generated at runtime from code - no external image files. */
(function (OP) {
  'use strict';
  const A = OP.Art = {};
  const OUT = '#1b1030';

  /* ---------- drawing helpers ---------- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
  const R = (x, c, X, Y, W, H) => { x.fillStyle = c; x.fillRect(Math.round(X), Math.round(Y), W, H); };
  const E = (x, c, cx, cy, rx, ry) => { // filled pixel ellipse
    x.fillStyle = c;
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++) {
      const t = 1 - (y * y) / (ry * ry + 0.001); if (t < 0) continue;
      const hw = Math.round(rx * Math.sqrt(t));
      x.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
    }
  };
  const L = (x, c, x0, y0, x1, y1, th) => { // bresenham line
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1); th = th || 1;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy; x.fillStyle = c;
    for (let i = 0; i < 400; i++) {
      x.fillRect(x0, y0, th, th);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };
  const TRI = (x, c, pts) => { // filled triangle by scanline
    x.fillStyle = c;
    const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
    for (let y = y0; y <= y1; y++) {
      const xs = [];
      for (let i = 0; i < 3; i++) {
        const a = pts[i], b = pts[(i + 1) % 3];
        if ((a[1] <= y + .5 && b[1] > y + .5) || (b[1] <= y + .5 && a[1] > y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
      if (xs.length >= 2) { const l = Math.round(Math.min(...xs)), r = Math.round(Math.max(...xs)); x.fillRect(l, y, Math.max(1, r - l), 1); }
    }
  };
  A.mk = mk; A.R = R; A.E = E; A.L = L; A.TRI = TRI;
  function outline(src, col) {
    col = col || OUT;
    const [c, x] = mk(src.width + 2, src.height + 2);
    const [t, tx] = mk(src.width, src.height);
    tx.drawImage(src, 0, 0); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, src.width, src.height);
    [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(o => x.drawImage(t, o[0], o[1]));
    x.drawImage(src, 1, 1);
    return c;
  }
  A.outline = outline;
  function rotated(src, deg, px, py) {
    const [c, x] = mk(src.width, src.height);
    x.translate(px, py); x.rotate(deg * Math.PI / 180); x.drawImage(src, -px, -py);
    return c;
  }
  function flipH(src) { const [c, x] = mk(src.width, src.height); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; }
  A.flipH = flipH;
  function tinted(src, col, alpha) { // solid colour silhouette (for hit flash)
    const [c, x] = mk(src.width, src.height); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = alpha === undefined ? 1 : alpha; x.fillStyle = col; x.fillRect(0, 0, src.width, src.height); return c;
  }
  A.tinted = tinted;

  /* =========================================================
   * HERO  (cell 48x32, outlined -> 50x34, feet edge at y=32)
   * ========================================================= */
  const SKIN = '#f6c79a', SKIN_D = '#d9a070';
  function pose(name, i) {
    const P = { dy: 0, lf: [0, 0], rf: [0, 0], ang: -55, lean: 0, sc: 0, eyes: 1, arcs: null };
    if (name === 'idle') { P.dy = i < 2 ? 0 : 1; P.ang = -58 + (i % 2) * 4; P.sc = i; }
    else if (name === 'walk' || name === 'run') {
      const p = i / 6 * Math.PI * 2, st = name === 'run' ? 4 : 3;
      P.lf = [Math.round(Math.sin(p) * st), -Math.max(0, Math.cos(p)) * 2 | 0];
      P.rf = [-Math.round(Math.sin(p) * st), -Math.max(0, -Math.cos(p)) * 2 | 0];
      P.dy = (Math.abs(Math.sin(p * 2)) > .7) ? 0 : 1; if (name === 'run') { P.lean = 1; P.ang = -28; } else P.ang = -45;
      P.sc = name === 'run' ? 9 + i : i;
    } else if (name === 'jump') { P.lf = [-3, -3]; P.rf = [3, -5]; P.ang = -80; P.sc = 5; P.dy = -1; }
    else if (name === 'fall') { P.lf = [-4, -1]; P.rf = [4, -2]; P.ang = -20; P.sc = 6; P.dy = 0; }
    else if (name === 'attack') {
      const ang = [-125, -75, -20, 30, 55][i];
      P.ang = ang; P.lean = [-1, -1, 1, 2, 2][i]; P.lf = [-2, 0]; P.rf = [3, 0]; P.dy = [0, 0, 1, 1, 0][i]; P.sc = 8;
      if (i === 2) P.arcs = [-105, -15]; if (i === 3) P.arcs = [-35, 65]; if (i === 4) P.arcs = [20, 70];
    } else if (name === 'hurt') { P.lean = -2; P.ang = 40; P.lf = [-2, 0]; P.rf = [2, 0]; P.dy = -1; P.eyes = 0; P.sc = 7; }
    return P;
  }
  function drawHero(x, P, ch, sk, sw) {
    const cx = 24, by = 31, dy = P.dy, ln = P.lean;
    const ar = sk.armor, hairC = ch.hairCol, big = ch.hair === 'helm' ? 1 : 0;
    // scarf tail (behind everything)
    const sw0 = P.sc, wave = (k) => Math.round(Math.sin(sw0 * 1.3 + k * .9) * 1.5);
    const flat = (P.lean > 0 && P.ang > -35);
    for (let k = 0; k < 6; k++) {
      const tx = cx - 6 + ln - k * 2, ty = 17 + dy + (flat ? Math.min(k, 1) : k * .6 | 0) + wave(k) - (P.sc === 5 ? k : 0) + (P.sc === 6 ? -k * .5 | 0 : 0);
      R(x, k % 2 ? sk.scarf[1] : sk.scarf[0], tx, ty, 3, 3);
    }
    // pony / ninja tail behind
    if (ch.hair === 'pony') for (let k = 0; k < 6; k++) R(x, k < 5 ? hairC[1] : hairC[0], cx - 7 + ln - k * 1.4, 8 + dy + k * 1 + wave(k), 3, 3);
    if (ch.hair === 'ninja') for (let k = 0; k < 5; k++) R(x, '#d8262f', cx - 7 + ln - k * 2, 10 + dy + wave(k + 2), 3, 2);
    // back leg
    const legTop = 24 + dy;
    const leg = (ox, oy, ex, col, boot) => {
      const lx = cx + ox + ex, bottom = by + oy, h = bottom - legTop;
      R(x, col, lx, legTop, 3, h - 2); R(x, boot, lx, bottom - 2, 4, 2);
    };
    leg(-4, P.lf[1], P.lf[0], '#3a3f66', '#5a3418');
    // torso
    R(x, ar[1], cx - 5 - big, 16 + dy, 10 + big * 2, 9);
    R(x, ar[0], cx - 5 - big + 1, 16 + dy, 8 + big * 2, 7);
    R(x, ar[2], cx - 4 - big, 17 + dy, 3, 2);
    R(x, '#5a3418', cx - 5 - big, 23 + dy, 10 + big * 2, 2); R(x, sk.trim, cx - 1, 23 + dy, 3, 2);
    R(x, sk.trim, cx - 1 + ln * 0, 19 + dy, 2, 2);
    // front leg
    leg(0, P.rf[1], P.rf[0], '#4a5088', '#6b4020');
    // head
    const hx = cx - 5 + ln, hy = 5 + dy;
    R(x, SKIN, hx + 1, hy + 3, 10, 8); R(x, SKIN, hx, hy + 4, 11, 6); R(x, SKIN_D, hx + 1, hy + 10, 9, 1);
    R(x, SKIN_D, hx, hy + 8, 1, 2);
    // eyes
    if (P.eyes) { R(x, '#fff', hx + 5, hy + 6, 3, 3); R(x, OUT, hx + 6, hy + 6, 2, 3); R(x, '#fff', hx + 6, hy + 6, 1, 1);
      R(x, '#fff', hx + 9, hy + 6, 2, 3); R(x, OUT, hx + 9, hy + 6, 2, 3); R(x, '#fff', hx + 9, hy + 6, 1, 1); }
    else { L(x, OUT, hx + 5, hy + 6, hx + 8, hy + 8); L(x, OUT, hx + 8, hy + 6, hx + 5, hy + 8); L(x, OUT, hx + 9, hy + 6, hx + 11, hy + 8); }
    R(x, '#e07a6a', hx + 8, hy + 10, 2, 1); // mouth
    R(x, '#ff9a8a', hx + 3, hy + 8, 2, 1); // blush
    // hair / helm
    const h0 = hairC[0], h1 = hairC[1], h2 = hairC[2];
    if (ch.hair === 'spiky') {
      R(x, h1, hx, hy + 1, 12, 3); R(x, h0, hx, hy + 3, 12, 1); R(x, h2, hx + 2, hy + 1, 4, 1);
      R(x, h1, hx - 1, hy + 2, 3, 8); R(x, h0, hx - 1, hy + 7, 2, 3);
      [[1, -2], [4, -3], [7, -2], [9, 0]].forEach(s => R(x, h1, hx + s[0], hy + s[1], 3, 3));
      R(x, h2, hx + 4, hy - 3, 1, 2); R(x, h1, hx + 8, hy + 4, 3, 2); R(x, h0, hx + 9, hy + 5, 2, 1);
    } else if (ch.hair === 'pony') {
      R(x, h1, hx, hy + 1, 12, 3); R(x, h0, hx, hy + 3, 12, 1); R(x, h2, hx + 2, hy + 1, 5, 1);
      R(x, h1, hx - 1, hy + 2, 3, 7); R(x, h1, hx + 8, hy + 4, 3, 3); R(x, '#ffd23f', hx - 2, hy + 3, 2, 2);
      R(x, h1, hx + 2, hy - 1, 8, 2);
    } else if (ch.hair === 'helm') {
      R(x, h1, hx - 1, hy, 14, 5); R(x, h0, hx - 1, hy + 3, 14, 2); R(x, h2, hx + 1, hy + 1, 6, 1);
      R(x, h1, hx + 7, hy + 4, 2, 5); R(x, h0, hx + 8, hy + 5, 1, 4);
      R(x, '#fff', hx - 2, hy - 2, 3, 4); R(x, '#fff', hx + 11, hy - 2, 3, 4); R(x, '#d9d2c0', hx - 3, hy - 3, 2, 2); R(x, '#d9d2c0', hx + 13, hy - 3, 2, 2);
      R(x, '#8a5a2a', hx + 1, hy + 10, 10, 3); R(x, '#a8743a', hx + 2, hy + 10, 6, 1); // beard
    } else { // ninja
      R(x, h1, hx, hy + 1, 12, 3); R(x, h2, hx + 2, hy + 1, 5, 1);
      [[0, -2], [3, -3], [6, -3], [9, -1]].forEach(s => R(x, h1, hx + s[0], hy + s[1], 3, 4)); R(x, h2, hx + 4, hy - 3, 1, 2);
      R(x, '#d8262f', hx - 1, hy + 3, 13, 2); R(x, '#8f1420', hx - 1, hy + 4, 13, 1); R(x, '#ffd23f', hx + 5, hy + 3, 3, 2);
    }
    // scarf (neck wrap)
    R(x, sk.scarf[1], cx - 6 + ln, 15 + dy, 12, 3); R(x, sk.scarf[0], cx - 6 + ln, 15 + dy, 12, 2); R(x, sk.scarf[0], cx + 1 + ln, 17 + dy, 3, 3);
    // arm + sword
    const hxp = cx + 6 + ln, hyp = 20 + dy;
    R(x, ar[1], cx + 3 + ln, 17 + dy, 4, 3); R(x, ar[2], cx + 3 + ln, 17 + dy, 4, 1);
    const a = P.ang * Math.PI / 180, dx = Math.cos(a), dyy = Math.sin(a);
    // slash arc (behind blade)
    if (P.arcs) {
      const a0 = P.arcs[0], a1 = P.arcs[1], rc = 17;
      for (let t = 0; t <= 1; t += 0.02) {
        const an = (a0 + (a1 - a0) * t) * Math.PI / 180, th = Math.sin(t * Math.PI) * 4;
        for (let r = rc - th; r <= rc + 1; r += 1) {
          const px = cx + 3 + ln + Math.cos(an) * r, py = 19 + dy + Math.sin(an) * r * 0.95;
          x.fillStyle = r > rc - 1 ? '#ffffff' : (r > rc - th * .55 ? sw.col[1] : sw.col[2]); x.fillRect(Math.round(px), Math.round(py), 1, 1);
        }
      }
    }
    // grip + guard
    L(x, '#6b3a19', hxp - dx * 3, hyp - dyy * 3, hxp, hyp, 2);
    const gx = hxp + dx * 1.5, gy = hyp + dyy * 1.5;
    L(x, '#ffd23f', gx - dyy * 3, gy + dx * 3, gx + dyy * 3, gy - dx * 3, 2);
    // blade
    const bx0 = hxp + dx * 3, by0 = hyp + dyy * 3, bx1 = hxp + dx * 16, by1 = hyp + dyy * 16;
    L(x, sw.col[2], bx0 - .5, by0 - .5, bx1 - .5, by1 - .5, 3);
    L(x, sw.col[1], bx0, by0, bx1, by1, 2);
    L(x, sw.col[0], bx0 + .5, by0 + .5, bx1, by1, 1);
    R(x, sw.col[0], bx1 + (dx > 0 ? 1 : 0), by1, 1, 1);
    R(x, SKIN, hxp - 1, hyp - 1, 3, 3); R(x, ar[2], hxp - 1, hyp - 2, 3, 1); // hand
  }
  const heroCache = {};
  A.hero = function (charId, skinId, swordId) {
    const key = charId + '/' + skinId + '/' + swordId;
    if (heroCache[key]) return heroCache[key];
    const ch = OP.CHARS.find(c => c.id === charId) || OP.CHARS[0];
    const sk = OP.SKINS.find(c => c.id === skinId) || OP.SKINS[0];
    const sw = OP.SWORDS.find(c => c.id === swordId) || OP.SWORDS[0];
    const mkFrame = (name, i, post) => {
      const [c, x] = mk(48, 32); drawHero(x, pose(name, i), ch, sk, sw);
      return outline(post ? post(c) : c);
    };
    const set = {
      idle: { f: [0, 1, 2, 3].map(i => mkFrame('idle', i)), fps: 4, loop: true },
      walk: { f: [0, 1, 2, 3, 4, 5].map(i => mkFrame('walk', i)), fps: 10, loop: true },
      run: { f: [0, 1, 2, 3, 4, 5].map(i => mkFrame('run', i)), fps: 14, loop: true },
      jump: { f: [mkFrame('jump', 0)], fps: 1, loop: true },
      fall: { f: [mkFrame('fall', 0)], fps: 1, loop: true },
      flip: { f: [0, 90, 180, 270].map(d => mkFrame('jump', 0, c => rotated(c, d, 24, 21))), fps: 16, loop: true },
      attack: { f: [0, 1, 2, 3, 4].map(i => mkFrame('attack', i)), fps: 20, loop: false },
      hurt: { f: [mkFrame('hurt', 0)], fps: 1, loop: true },
      death: { f: [mkFrame('hurt', 0), mkFrame('hurt', 0, c => rotated(c, -45, 24, 26)), mkFrame('hurt', 0, c => rotated(c, -80, 24, 28)), mkFrame('hurt', 0, c => { const r = rotated(c, -90, 24, 29); return r; })], fps: 7, loop: false }
    };
    heroCache[key] = set;
    return set;
  };
  /* head crop for portraits */
  A.heroHead = function (charId, skinId) {
    const f = A.hero(charId, skinId, 'blue').idle.f[0];
    const [c, x] = mk(20, 20); x.drawImage(f, 0, 0, 20, 20, 0, 0, 20, 20); // placeholder, replaced below
    const [c2, x2] = mk(18, 18); x2.drawImage(f, 14, 2, 18, 18, 0, 0, 18, 18); return c2;
  };

  /* =========================================================
   * ENEMIES  (palette per world)
   * ========================================================= */
  const EP = [
    { m: '#5ed84a', d: '#2f9a3a', l: '#b6f59a', a: '#ff4a4a', cap: '#e0322f', capd: '#a31f26' },
    { m: '#7fd8ff', d: '#3f8fd0', l: '#d6f6ff', a: '#2b5fd8', cap: '#8ec0ff', capd: '#4f80d0' },
    { m: '#f2c84a', d: '#c0902a', l: '#fff0a0', a: '#d8262f', cap: '#e8a03a', capd: '#a86a1c' },
    { m: '#ff6a2a', d: '#c02a1a', l: '#ffc04a', a: '#ffee66', cap: '#ff5a1a', capd: '#a82a10' },
    { m: '#e6f0ff', d: '#a9bce0', l: '#ffffff', a: '#4a6fe0', cap: '#ff9ac8', capd: '#c0568a' },
    { m: '#a64be8', d: '#5a2a9a', l: '#e0b0ff', a: '#7affc8', cap: '#8a3fd0', capd: '#4a1f8a' }
  ];
  const BONE = ['#f2eedc', '#c9c2a8', '#8a8470'];
  function slimeFrame(x, p, i) {
    const h = [9, 11, 12, 10][i], w = [15, 13, 12, 14][i];
    const cy = 14 - h / 2;
    E(x, p.m, 8, cy, w / 2, h / 2); R(x, p.m, 8 - w / 2, 14 - 3, w + 1, 3);
    E(x, p.d, 8, cy + h / 4, w / 2 - 1, h / 4);
    R(x, p.m, 8 - w / 2 + 1, 14 - 4, w - 1, 3);
    E(x, p.l, 5, cy - h / 3, 2, 1); R(x, p.l, 4, cy - h / 3 + 1, 1, 1);
    const ey = cy - 1;
    R(x, '#fff', 4, ey, 3, 4); R(x, '#fff', 9, ey, 3, 4); R(x, OUT, 5, ey + 1, 2, 3); R(x, OUT, 10, ey + 1, 2, 3);
    R(x, OUT, 7, ey + 5, 3, 1);
  }
  function shroomFrame(x, p, i) {
    const step = i % 2, up = (i === 1 || i === 3) ? 1 : 0;
    // legs
    R(x, '#7a4a2a', 4 + (step ? 1 : 0), 14, 3, 2); R(x, '#7a4a2a', 9 - (step ? 1 : 0), 14, 3, 2);
    // stem/body
    R(x, '#f2e0b8', 4, 8 - up, 8, 7); R(x, '#d6bf8e', 4, 13 - up, 8, 2); R(x, '#f2e0b8', 3, 9 - up, 10, 4);
    // face
    R(x, '#fff', 4, 10 - up, 3, 3); R(x, '#fff', 9, 10 - up, 3, 3); R(x, OUT, 5, 11 - up, 2, 2); R(x, OUT, 9, 11 - up, 2, 2);
    L(x, OUT, 3, 9 - up, 7, 10 - up); L(x, OUT, 13, 9 - up, 9, 10 - up); R(x, '#a83a2a', 6, 14 - up, 4, 1);
    // cap
    for (let yy = 0; yy < 9; yy++) { const hw = Math.round(8 * Math.sqrt(1 - Math.pow((8 - yy) / 8.3, 2))); R(x, p.cap, 8 - hw, yy - up, hw * 2, 1); }
    R(x, p.capd, 0, 7 - up, 16, 2); R(x, p.capd, 1, 6 - up, 14, 1);
    R(x, '#fff', 3, 3 - up, 3, 3); R(x, '#fff', 9, 2 - up, 3, 3); R(x, '#fff', 7, 5 - up, 2, 2); R(x, '#fff', 12, 5 - up, 2, 2);
    R(x, 'rgba(255,255,255,.35)', 2, 2 - up, 2, 1);
  }
  function skelFrame(x, p, i, throwing) {
    const st = i % 4, lo = [0, 1, 0, -1][st];
    // legs
    R(x, BONE[1], 5 + lo, 17, 2, 6); R(x, BONE[0], 9 - lo, 17, 2, 6); R(x, BONE[2], 4 + lo, 22, 4, 2); R(x, BONE[2], 9 - lo, 22, 4, 2);
    // pelvis + spine + ribs
    R(x, BONE[1], 5, 15, 6, 3); R(x, BONE[2], 7, 9, 2, 7);
    for (let r = 0; r < 3; r++) { R(x, BONE[0], 4, 9 + r * 2, 8, 1); R(x, BONE[2], 4, 10 + r * 2, 8, 1); }
    // skull
    R(x, BONE[0], 4, 1, 8, 7); R(x, BONE[0], 5, 0, 6, 1); R(x, BONE[1], 5, 7, 6, 3); R(x, BONE[2], 11, 3, 1, 4);
    R(x, OUT, 5, 3, 3, 3); R(x, OUT, 9, 3, 2, 3); R(x, p.a, 6, 4, 1, 2); R(x, p.a, 10, 4, 1, 2);
    R(x, OUT, 7, 6, 1, 1); R(x, OUT, 6, 8, 1, 2); R(x, OUT, 8, 8, 1, 2); R(x, OUT, 10, 8, 1, 2);
    // arm + weapon
    const ay = throwing ? 5 : 11;
    R(x, BONE[0], 11, ay, 2, 5); R(x, BONE[1], 3, 10, 2, 5);
    if (!throwing) { R(x, '#8a6a4a', 12, 6, 2, 7); R(x, '#cfd4e0', 12, 1, 2, 6); R(x, '#fff', 12, 1, 1, 5); R(x, '#ffd23f', 11, 12, 4, 1); }
    else { R(x, BONE[0], 12, 2, 3, 3); R(x, BONE[0], 12, 1, 1, 1); R(x, BONE[0], 14, 5, 1, 1); }
  }
  function batFrame(x, p, i) {
    const wy = [-1, 3, 7, 3][i];
    // wings
    [[-1, 1], [1, -1]].forEach(([s]) => {});
    const wing = (side) => {
      const bx = 11 + side * 2, tipx = 11 + side * 10, tipy = 7 + wy;
      TRI(x, p.d, [[bx, 6], [tipx, tipy], [bx, 11]]);
      TRI(x, p.m, [[bx, 6], [tipx - side * 3, tipy - 1], [bx, 9]]);
      R(x, p.d, tipx - (side > 0 ? 1 : 0), tipy, 1, 2);
      R(x, p.d, 11 + side * 6 - 1, 9 + (wy > 3 ? 1 : 2), 2, 1);
    };
    wing(-1); wing(1);
    E(x, '#4a2f6a', 11, 8, 3, 4); E(x, '#6a4a8a', 11, 8, 2, 3);
    R(x, '#4a2f6a', 8, 3, 2, 3); R(x, '#4a2f6a', 12, 3, 2, 3); // ears
    R(x, '#fff', 9, 6, 2, 2); R(x, '#fff', 12, 6, 2, 2); R(x, p.a, 10, 6, 1, 2); R(x, p.a, 13, 6, 1, 2);
    R(x, '#fff', 10, 10, 1, 2); R(x, '#fff', 13, 10, 1, 2);
  }
  function armoredFrame(x, p, i) {
    const st = i % 4, lo = [0, 1, 0, -1][st];
    const steel = ['#aeb6c8', '#7c869e', '#e6ebf5'];
    R(x, '#3a3f56', 6 + lo, 17, 3, 6); R(x, '#3a3f56', 11 - lo, 17, 3, 6); R(x, '#222638', 5 + lo, 22, 5, 2); R(x, '#222638', 10 - lo, 22, 5, 2);
    // body
    R(x, steel[1], 5, 9, 11, 9); R(x, steel[0], 6, 9, 9, 7); R(x, steel[2], 7, 10, 3, 2); R(x, p.m, 9, 14, 3, 2); R(x, '#5a3418', 5, 16, 11, 2);
    // head
    R(x, steel[1], 6, 1, 9, 9); R(x, steel[0], 7, 0, 7, 3); R(x, steel[0], 6, 3, 9, 4); R(x, steel[2], 8, 1, 3, 1);
    R(x, OUT, 8, 5, 7, 2); R(x, p.a, 11, 5, 2, 2); R(x, p.a, 8, 5, 1, 1);
    R(x, p.m, 9, -1, 3, 2); R(x, p.d, 9, 0, 3, 1);
    // sword
    R(x, '#8a6a4a', 2, 11, 2, 4); R(x, '#cfd4e0', 2, 3, 2, 8); R(x, '#fff', 2, 3, 1, 7); R(x, '#ffd23f', 1, 11, 4, 1);
    // shield (front, right)
    R(x, p.d, 14, 8, 6, 11); R(x, p.m, 15, 8, 4, 9); R(x, p.l, 15, 9, 2, 3); R(x, steel[1], 16, 18, 2, 1); R(x, '#ffd23f', 16, 11, 2, 4); R(x, '#ffd23f', 15, 12, 4, 2);
    R(x, steel[0], 14, 8, 6, 1);
  }
  const enemyCache = {};
  const ENEMY_DEF = {
    slime: { w: 16, h: 14, n: 4, fps: 5, draw: slimeFrame },
    mushroom: { w: 16, h: 16, n: 4, fps: 8, draw: shroomFrame },
    skeleton: { w: 16, h: 24, n: 4, fps: 7, draw: skelFrame },
    bat: { w: 22, h: 14, n: 4, fps: 12, draw: batFrame },
    armored: { w: 20, h: 24, n: 4, fps: 6, draw: armoredFrame }
  };
  A.enemy = function (type, world) {
    const key = type + world;
    if (enemyCache[key]) return enemyCache[key];
    const WD = OP.WORLDS[world]; if (WD && WD.base !== undefined) { const b = A.enemy(type, WD.base), h = WD.enemyHue || 0; const o = { f: b.f.map(c => A.hue(c, h, 1, 0)), fps: b.fps, w: b.w, h: b.h }; if (b.throw) o.throw = A.hue(b.throw, h, 1, 0); return enemyCache[key] = o; }
    const d = ENEMY_DEF[type], p = EP[world];
    const frames = [];
    for (let i = 0; i < d.n; i++) { const [c, x] = mk(d.w, d.h); d.draw(x, p, i); frames.push(outline(c)); }
    const o = { f: frames, fps: d.fps, w: d.w + 2, h: d.h + 2 };
    if (type === 'skeleton') { const [c, x] = mk(d.w, d.h); skelFrame(x, p, 0, true); o.throw = outline(c); }
    enemyCache[key] = o; return o;
  };

  /* =========================================================
   * BOSSES (64x64 cells, facing right, feet edge at y=62)
   * ========================================================= */
  function bossSlime(x, i, atk) {
    const rx = [27, 25, 23, 26][i], ry = [19, 21, 23, 20][i], cy = 62 - ry;
    E(x, '#5ed84a', 32, cy, rx, ry); R(x, '#5ed84a', 32 - rx, 58, rx * 2 + 1, 5);
    E(x, '#2f9a3a', 32, cy + ry / 2.2, rx - 2, ry / 2); R(x, '#2f9a3a', 32 - rx + 2, 59, rx * 2 - 3, 3);
    E(x, '#b6f59a', 20, cy - ry / 2, 6, 3); R(x, '#fff', 17, cy - ry / 2 - 1, 3, 1);
    // bubbles
    E(x, '#8af070', 42, cy + 4, 3, 3); E(x, '#8af070', 24, cy + 8, 2, 2);
    // eyes
    R(x, '#fff', 24, cy - 3, 8, 9); R(x, '#fff', 36, cy - 3, 8, 9); R(x, OUT, 28, cy - 1, 4, 7); R(x, OUT, 40, cy - 1, 4, 7);
    L(x, OUT, 22, cy - 6, 32, cy - 2, 2); L(x, OUT, 46, cy - 6, 36, cy - 2, 2);
    // mouth
    R(x, OUT, 26, cy + 10, 18, atk ? 8 : 4);
    for (let t = 0; t < 4; t++) R(x, '#fff', 27 + t * 4, cy + 10, 2, 2);
    if (atk) R(x, '#e0506a', 30, cy + 15, 10, 2);
    // crown
    const cyc = cy - ry + 2;
    R(x, '#c88a14', 20, cyc - 2, 24, 5); R(x, '#ffd23f', 20, cyc - 3, 24, 3);
    [22, 30, 38].forEach(px => TRI(x, '#ffd23f', [[px, cyc - 3], [px + 3, cyc - 11], [px + 6, cyc - 3]]));
    R(x, '#e0322f', 31, cyc - 2, 3, 3); R(x, '#3f8fff', 23, cyc - 1, 2, 2); R(x, '#3f8fff', 40, cyc - 1, 2, 2);
    E(x, '#fff', 32, cyc - 10, 1, 1);
  }
  function bossGolem(x, i, atk) {
    const bob = [0, 1, 0, -1][i], arm = atk ? -14 : [0, 2, 0, -2][i];
    const ice = ['#8fd0f0', '#5aa0d8', '#2f6aa8', '#e8fbff'];
    // legs
    R(x, ice[2], 18, 44, 11, 18); R(x, ice[1], 18, 44, 9, 16); R(x, ice[2], 36, 44, 11, 18); R(x, ice[1], 36, 44, 9, 16);
    R(x, ice[3], 18, 44, 11, 2); R(x, ice[3], 36, 44, 11, 2);
    // arms
    R(x, ice[2], 2, 22 + bob + arm, 12, 22); R(x, ice[1], 3, 22 + bob + arm, 10, 20); R(x, ice[0], 3, 40 + bob + arm, 12, 10); R(x, ice[3], 4, 41 + bob + arm, 4, 2);
    R(x, ice[2], 50, 22 + bob + arm, 12, 22); R(x, ice[1], 51, 22 + bob + arm, 10, 20); R(x, ice[0], 49, 40 + bob + arm, 12, 10); R(x, ice[3], 50, 41 + bob + arm, 4, 2);
    // torso
    R(x, ice[2], 12, 16 + bob, 40, 32); R(x, ice[1], 13, 16 + bob, 38, 29); R(x, ice[0], 16, 18 + bob, 30, 8);
    TRI(x, ice[3], [[16, 18 + bob], [30, 18 + bob], [20, 34 + bob]]); TRI(x, ice[2], [[40, 30 + bob], [50, 24 + bob], [50, 44 + bob]]);
    // rock core
    R(x, '#4a5a78', 26, 30 + bob, 12, 10); R(x, '#7ffcff', 29, 33 + bob, 6, 4); R(x, '#fff', 30, 34 + bob, 2, 1);
    // head
    R(x, ice[2], 22, 4 + bob, 20, 15); R(x, ice[1], 23, 4 + bob, 18, 13); R(x, ice[0], 24, 5 + bob, 14, 3);
    R(x, '#7ffcff', 26, 10 + bob, 4, 3); R(x, '#7ffcff', 34, 10 + bob, 4, 3); R(x, '#fff', 27, 10 + bob, 1, 1); R(x, '#fff', 35, 10 + bob, 1, 1);
    R(x, OUT, 28, 15 + bob, 8, 2);
    // icicles
    [[14, 16], [20, 12], [44, 12], [50, 16]].forEach(([px, py]) => TRI(x, ice[3], [[px, py + bob + 2], [px + 3, py + bob - 10], [px + 6, py + bob + 2]]));
    TRI(x, ice[3], [[28, 6 + bob], [32, -2 + bob], [36, 6 + bob]]);
  }
  function bossPharaoh(x, i, atk) {
    const sw = [0, 2, 0, -2][i], gold = ['#ffd23f', '#c88a14', '#fff09a'], wrap = ['#eadfb4', '#c9b888', '#a89868'];
    // sand tail swirl
    for (let k = 0; k < 6; k++) { const yy = 38 + k * 4, ww = 16 - k * 2.2, ox = Math.sin(k * 0.9 + i * 1.6) * 4; E(x, k % 2 ? '#d9a24d' : '#f2cf7a', 32 + ox + sw, yy, ww, 3); }
    // body
    E(x, wrap[0], 32, 30, 14, 12); E(x, wrap[1], 32, 34, 12, 7); for (let r = 0; r < 5; r++) R(x, wrap[2], 20 + r, 24 + r * 3, 24 - r * 2, 1);
    R(x, gold[0], 22, 22, 20, 3); R(x, gold[1], 22, 24, 20, 1);
    E(x, '#3f8fd8', 32, 27, 3, 3); E(x, gold[0], 32, 27, 1, 1);
    // arms crossed: crook and flail
    const ay = atk ? 10 : 26; L(x, gold[1], 12, ay + 14, 12, ay - 4, 3); R(x, gold[0], 10, ay - 6, 7, 3); R(x, gold[0], 10, ay - 4, 3, 5);
    L(x, gold[1], 52, ay + 14, 52, ay - 4, 2); E(x, '#3f8fd8', 52, ay - 6, 3, 3); E(x, gold[0], 52, ay - 6, 1, 1);
    R(x, wrap[0], 16, 28, 8, 5); R(x, wrap[0], 40, 28, 8, 5);
    // head: nemes
    TRI(x, '#2b5fd8', [[16, 24], [24, 2], [24, 24]]); TRI(x, '#2b5fd8', [[48, 24], [40, 2], [40, 24]]);
    for (let s = 0; s < 4; s++) { R(x, gold[0], 18 + s, 8 + s * 4, 3, 2); R(x, gold[0], 43 - s, 8 + s * 4, 3, 2); }
    R(x, gold[0], 23, 2, 18, 5); R(x, gold[2], 24, 2, 8, 1); R(x, '#2b5fd8', 23, 5, 18, 2);
    R(x, '#7a4a2a', 24, 7, 16, 14); R(x, '#a8743a', 25, 7, 14, 4);
    R(x, gold[0], 23, 7, 2, 14); R(x, gold[0], 39, 7, 2, 14);
    R(x, OUT, 26, 11, 5, 3); R(x, OUT, 33, 11, 5, 3); R(x, '#5ffcf0', 28, 11, 2, 2); R(x, '#5ffcf0', 35, 11, 2, 2);
    R(x, gold[0], 30, 15, 4, 2); R(x, OUT, 28, 18, 8, 2); // mouth
    // cobra
    R(x, '#2fb05a', 31, -1, 3, 4); R(x, '#ff4a4a', 32, 0, 1, 1);
    R(x, gold[0], 24, 21, 16, 2); R(x, '#2b5fd8', 26, 23, 12, 2); // collar
  }
  function bossDrake(x, i, atk) {
    const fl = [0, 3, 0, -3][i];
    const red = ['#d83a1c', '#8a1a14', '#ff7a2a'], belly = '#ffc04a';
    // tail
    for (let k = 0; k < 7; k++) E(x, k % 2 ? red[1] : red[0], 12 - k * 1.4, 46 - k * 1.2 + Math.sin(k + i) * 1.5, 5 - k * .5, 5 - k * .5);
    TRI(x, '#ffc04a', [[2, 38], [-2, 32], [4, 34]]);
    // far legs
    R(x, red[1], 20, 52, 6, 10); R(x, red[1], 38, 52, 6, 10); R(x, '#222', 18, 60, 8, 3); R(x, '#222', 36, 60, 8, 3);
    // wing
    TRI(x, red[1], [[26, 24], [22 + fl, -2], [48, 22]]); TRI(x, '#a82a1a', [[28, 24], [26 + fl, 4], [44, 22]]);
    L(x, red[0], 26, 24, 22 + fl, -2, 2); L(x, red[0], 30, 22, 36 + fl, 2, 1);
    // body
    E(x, red[0], 30, 42, 20, 14); E(x, belly, 32, 48, 15, 8); for (let r = 0; r < 5; r++) R(x, '#d88a2a', 20 + r, 44 + r * 2, 24 - r * 2, 1);
    E(x, red[2], 24, 34, 5, 3);
    for (let k = 0; k < 6; k++) TRI(x, '#ff9a2a', [[14 + k * 5, 30 + Math.abs(k - 3) * 2], [17 + k * 5, 24 + Math.abs(k - 3) * 2], [20 + k * 5, 30 + Math.abs(k - 3) * 2]]);
    // front legs
    R(x, red[0], 22, 52, 7, 10); R(x, red[0], 40, 52, 7, 10); R(x, '#222', 20, 60, 9, 3); R(x, '#222', 38, 60, 9, 3);
    R(x, '#fff', 27, 61, 1, 1); R(x, '#fff', 45, 61, 1, 1);
    // neck + head
    L(x, red[0], 44, 36, 52, 22, 8); E(x, red[0], 54, 20, 9, 7);
    R(x, red[0], 54, 20, 9, 6 + (atk ? 0 : 3)); R(x, red[1], 54, atk ? 28 : 26, 9, 3); // jaw
    if (atk) { R(x, '#ffee66', 62, 20, 2, 7); R(x, '#fff', 58, 20, 1, 3); R(x, '#fff', 58, 27, 1, 2); }
    R(x, '#fff', 58, 19, 2, 2); R(x, '#fff', 61, 19, 2, 2);
    R(x, '#ffee66', 52, 16, 4, 3); R(x, OUT, 54, 17, 2, 1);
    TRI(x, '#f2e0b8', [[46, 16], [42, 6], [50, 14]]); TRI(x, '#f2e0b8', [[52, 14], [50, 4], [56, 13]]);
    R(x, '#ff7a2a', 60, 23, 1, 2);
  }
  function bossRoc(x, i, atk) {
    const wy = [-12, -2, 10, -2][i];
    const blue = ['#cfe0ff', '#7a9ae0', '#3a58b0'], gold = '#ffb02a';
    // far wing
    TRI(x, blue[2], [[26, 26], [6, 26 + wy], [34, 30]]);
    // tail
    TRI(x, blue[1], [[14, 30], [-2, 40], [18, 38]]); TRI(x, blue[2], [[14, 34], [2, 46], [20, 38]]);
    // legs
    R(x, gold, 30, 44, 2, 8); R(x, gold, 38, 44, 2, 8); R(x, gold, 28, 51, 6, 2); R(x, gold, 36, 51, 6, 2); TRI(x, '#fff', [[28, 53], [26, 56], [30, 53]]);
    // body
    E(x, blue[0], 32, 34, 16, 12); E(x, '#fff', 34, 38, 11, 6); E(x, blue[1], 24, 32, 8, 5);
    // near wing
    TRI(x, blue[1], [[24, 28], [2, 22 + wy * 1.2], [40, 36]]); TRI(x, blue[0], [[26, 28], [10, 25 + wy], [36, 33]]);
    for (let k = 0; k < 4; k++) R(x, '#ffee66', 6 + k * 5, 24 + wy * (1.2 - k * .1), 2, 3);
    // neck+head
    E(x, blue[0], 46, 24, 7, 8); E(x, blue[0], 50, 18, 7, 6);
    TRI(x, blue[2], [[44, 12], [40, 4], [50, 12]]); TRI(x, '#ffee66', [[48, 11], [46, 0], [54, 12]]);
    R(x, '#fff', 52, 16, 3, 3); R(x, '#d8262f', 53, 17, 2, 2); R(x, OUT, 53, 17, 1, 1); L(x, OUT, 50, 14, 56, 16, 1);
    TRI(x, gold, [[56, 17], [63, 22 + (atk ? -2 : 0)], [56, 23]]); TRI(x, '#c88a14', [[56, 23], [62, 25 + (atk ? 3 : 0)], [56, 25]]);
    // sparks
    [[10, 10], [56, 36], [4, 40], [60, 8]].forEach(([px, py], k) => { if ((i + k) % 2) { R(x, '#fff', px, py, 2, 2); R(x, '#7ffcff', px - 1, py + 1, 4, 1); R(x, '#7ffcff', px + 0, py - 1, 1, 4); } });
  }
  function bossKnight(x, i, atk) {
    const cape = [0, 1, 2, 1][i], sw = atk ? -40 : -8;
    const dk = ['#3a3452', '#221e33', '#7a6fa8'], pur = '#b05cff';
    // cape
    TRI(x, '#5a1f9f', [[26, 20], [4 - cape * 2, 58], [30, 58]]); TRI(x, '#3a1470', [[26, 22], [10 - cape * 2, 58], [28, 58]]);
    // legs
    R(x, dk[1], 26, 42, 9, 18); R(x, dk[0], 27, 42, 7, 16); R(x, dk[1], 38, 42, 9, 18); R(x, dk[0], 39, 42, 7, 16);
    R(x, dk[2], 26, 42, 9, 2); R(x, dk[2], 38, 42, 9, 2); R(x, dk[1], 24, 58, 12, 4); R(x, dk[1], 37, 58, 12, 4);
    // torso
    R(x, dk[1], 24, 18, 26, 26); R(x, dk[0], 25, 18, 24, 23); R(x, dk[2], 27, 20, 8, 3);
    R(x, pur, 33, 22, 4, 14); R(x, '#e0b0ff', 34, 24, 1, 8); R(x, pur, 28, 36, 20, 2); R(x, '#5a3418', 24, 40, 26, 3); R(x, '#ffd23f', 34, 40, 4, 3);
    // pauldrons
    E(x, dk[1], 24, 20, 8, 6); E(x, dk[0], 24, 19, 7, 5); E(x, dk[1], 50, 20, 8, 6); E(x, dk[0], 50, 19, 7, 5);
    TRI(x, dk[2], [[19, 16], [17, 6], [23, 14]]); TRI(x, dk[2], [[50, 14], [55, 6], [56, 16]]);
    // helm
    R(x, dk[1], 28, 2, 18, 17); R(x, dk[0], 29, 3, 16, 14); R(x, dk[2], 31, 3, 6, 2);
    R(x, OUT, 31, 9, 14, 4); R(x, pur, 34, 10, 3, 2); R(x, pur, 40, 10, 3, 2); R(x, '#fff', 35, 10, 1, 1); R(x, '#fff', 41, 10, 1, 1);
    R(x, dk[1], 36, 13, 2, 5);
    TRI(x, '#e8e0ff', [[28, 6], [20, -2], [31, 2]]); TRI(x, '#e8e0ff', [[46, 6], [54, -2], [43, 2]]);
    R(x, '#d8262f', 36, -1, 3, 6);
    // great sword
    const hx = 56, hy = 30, a = sw * Math.PI / 180;
    L(x, '#6b3a19', hx - 3, hy + 4, hx, hy, 3);
    const dx = Math.cos(a), dy = Math.sin(a);
    L(x, '#ffd23f', hx - 4 * dy, hy + 4 * dx, hx + 4 * dy, hy - 4 * dx, 2);
    L(x, '#5a1f9f', hx + dx * 3, hy + dy * 3 - 1, hx + dx * 30, hy + dy * 30 - 1, 5);
    L(x, pur, hx + dx * 3, hy + dy * 3 - 1, hx + dx * 30, hy + dy * 30 - 1, 3);
    L(x, '#f3e0ff', hx + dx * 4, hy + dy * 4, hx + dx * 29, hy + dy * 29, 1);
    R(x, dk[2], hx - 2, hy - 2, 4, 4);
  }
  const BOSS = {
    slimekingA: bossSlime, frostgolem: bossGolem, pharaoh: bossPharaoh, lavadrake: bossDrake, stormroc: bossRoc, dreadknight: bossKnight
  };
  const bossCache = {};
  A.hue = function (cv, deg, sat, lum) {
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height;
    const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data; sat = sat == null ? 1 : sat; lum = lum || 0;
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0, l = (mx + mn) / 2;
      if (mx !== mn) { const df = mx - mn; s = l > .5 ? df / (2 - mx - mn) : df / (mx + mn); h = mx === r ? (g - b) / df + (g < b ? 6 : 0) : mx === g ? (b - r) / df + 2 : (r - g) / df + 4; h *= 60; }
      h = (h + deg + 360) % 360; s = Math.min(1, s * sat); l = Math.max(0, Math.min(1, l + lum));
      const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q, f = t => { t = (t + 360) % 360 / 360; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
      if (s === 0) { r = g = b = l; } else { r = f(h * 360 / 360 + 120); g = f(h); b = f(h - 120); }
      d[i] = r * 255; d[i + 1] = g * 255; d[i + 2] = b * 255;
    }
    x.putImageData(im, 0, 0); return c;
  };
  A.boss = function (id, hue) {
    if (hue) { const k = id + '@' + hue; if (bossCache[k]) return bossCache[k]; const b = A.boss(id); return bossCache[k] = { idle: b.idle.map(c => A.hue(c, hue, 1, 0)), atk: b.atk && A.hue(b.atk, hue, 1, 0), fps: b.fps }; }
    if (bossCache[id]) return bossCache[id];
    const fn = id === 'slimeking' ? bossSlime : BOSS[id];
    const idle = [], atk = [];
    for (let i = 0; i < 4; i++) { const [c, x] = mk(64, 64); fn(x, i, false); idle.push(outline(c)); }
    { const [c, x] = mk(64, 64); fn(x, 1, true); atk.push(outline(c)); }
    const o = { idle, atk: atk[0], fps: 6 }; bossCache[id] = o; return o;
  };

  /* =========================================================
   * ITEMS & EFFECTS
   * ========================================================= */
  const items = {};
  A.items = function () {
    if (items.coin) return items;
    items.coin = [10, 8, 4, 8].map(w => { const [c, x] = mk(12, 12); E(x, '#c88a14', 6, 6, w / 2, 5); E(x, '#ffd23f', 6, 6, Math.max(1, w / 2 - 1), 4); if (w > 6) { R(x, '#fff3a0', 5 - (w > 8 ? 1 : 0), 3, 1, 5); R(x, '#c88a14', 5, 5, 3, 2); R(x, '#ffd23f', 6, 5, 1, 2); } return outline(c); });
    items.gem = [0, 1, 2, 3].map(i => { const [c, x] = mk(12, 12); TRI(x, '#2b8fe0', [[1, 5], [11, 5], [6, 11]]); TRI(x, '#6fd8ff', [[1, 5], [6, 0], [11, 5]]); TRI(x, '#e8fbff', [[3, 5], [6, 1], [6, 5]]); R(x, '#fff', 4 + (i % 3), 2 + (i >> 1), 1, 1); R(x, '#2b5fd8', 6, 6, 2, 3); return outline(c); });
    const heart = (x, ox, oy, col, hi, dk) => { R(x, col, ox + 1, oy, 3, 2); R(x, col, ox + 6, oy, 3, 2); R(x, col, ox, oy + 1, 10, 3); R(x, col, ox + 1, oy + 4, 8, 1); R(x, col, ox + 2, oy + 5, 6, 1); R(x, col, ox + 3, oy + 6, 4, 1); R(x, col, ox + 4, oy + 7, 2, 1); if (hi) R(x, hi, ox + 1, oy + 1, 2, 2); if (dk) { R(x, dk, ox + 8, oy + 3, 1, 2); R(x, dk, ox + 5, oy + 6, 2, 1); } };
    A.heart = (full, s) => { const [c, x] = mk(10, 8); full ? heart(x, 0, 0, '#ff3b4a', '#ffb0b8', '#b01a2a') : heart(x, 0, 0, '#4a3050', '#6a5070', null); return outline(c); };
    items.heart = [0, 1].map(() => { const [c, x] = mk(10, 8); heart(x, 0, 0, '#ff3b4a', '#ffb0b8', '#b01a2a'); return outline(c); });
    items.chestC = (() => { const [c, x] = mk(16, 14); R(x, '#6b3a19', 0, 4, 16, 10); R(x, '#a8692f', 1, 5, 14, 8); R(x, '#c88a4a', 1, 5, 14, 2); E(x, '#a8692f', 8, 5, 7, 4); R(x, '#6b3a19', 1, 0, 14, 5); R(x, '#a8692f', 2, 1, 12, 3); R(x, '#ffd23f', 0, 6, 16, 2); R(x, '#c88a14', 0, 8, 16, 1); R(x, '#ffd23f', 6, 5, 4, 5); R(x, OUT, 7, 7, 2, 2); R(x, '#fff3a0', 1, 1, 4, 1); return outline(c); })();
    items.chestO = (() => { const [c, x] = mk(16, 18); R(x, '#6b3a19', 0, 8, 16, 10); R(x, '#a8692f', 1, 9, 14, 8); R(x, '#ffd23f', 0, 10, 16, 2); R(x, '#3a1f0e', 1, 8, 14, 3); R(x, '#ffd23f', 3, 6, 10, 3); R(x, '#fff3a0', 5, 5, 3, 2); R(x, '#6b3a19', 0, 0, 16, 3); R(x, '#a8692f', 1, 1, 14, 2); R(x, '#6b3a19', 0, 2, 2, 6); R(x, '#6b3a19', 14, 2, 2, 6); return outline(c); })();
    items.flag = [0, 1, 2].map(i => { const [c, x] = mk(18, 32); R(x, '#cfd4e0', 2, 2, 2, 30); R(x, '#fff', 2, 2, 1, 30); E(x, '#ffd23f', 3, 2, 2, 2); const w = [0, 1, 2][i]; for (let k = 0; k < 11; k++) R(x, '#d8262f', 4 + k, 4 + Math.round(Math.sin(k / 2 + i * 2) * 1) + (k > 5 ? 0 : 0), 1, 9 - Math.floor(k / 3)); R(x, '#ff7a7a', 4, 4, 6, 1); R(x, '#4a2f1a', 0, 30, 6, 2); return outline(c); });
    items.flagOn = [0, 1, 2].map(i => { const [c, x] = mk(18, 32); R(x, '#cfd4e0', 2, 2, 2, 30); R(x, '#fff', 2, 2, 1, 30); E(x, '#6fff8a', 3, 2, 2, 2); for (let k = 0; k < 11; k++) R(x, '#2fd84a', 4 + k, 4 + Math.round(Math.sin(k / 2 + i * 2) * 1), 1, 9 - Math.floor(k / 3)); R(x, '#b0ffb8', 4, 4, 6, 1); R(x, '#4a2f1a', 0, 30, 6, 2); return outline(c); });
    // goal castle (open / closed)
    const castle = (open) => { const [c, x] = mk(56, 72); const st = ['#9aa3c0', '#6c7388', '#cfd6ee'];
      const tower = (tx, ty, w, h) => { R(x, st[1], tx, ty, w, h); R(x, st[0], tx + 1, ty, w - 3, h); R(x, st[2], tx + 1, ty, 2, h); for (let k = 0; k < w; k += 4) R(x, st[0], tx + k, ty - 4, 3, 4); for (let r = 0; r < h; r += 6) R(x, st[1], tx + 1, ty + r + 5, w - 2, 1); R(x, OUT, tx + w / 2 - 1, ty + 8, 3, 6); R(x, '#ffd23f', tx + w / 2, ty + 9, 1, 3); TRI(x, '#d8262f', [[tx - 2, ty - 4], [tx + w / 2, ty - 16], [tx + w + 2, ty - 4]]); TRI(x, '#ff6a5a', [[tx - 1, ty - 4], [tx + w / 2, ty - 15], [tx + w / 2 - 1, ty - 4]]); R(x, '#cfd4e0', tx + w / 2, ty - 22, 1, 7); R(x, '#ffd23f', tx + w / 2 + 1, ty - 22, 5, 3); };
      tower(2, 26, 14, 46); tower(40, 26, 14, 46);
      R(x, st[1], 14, 36, 28, 36); R(x, st[0], 15, 36, 24, 34); for (let k = 14; k < 42; k += 4) R(x, st[0], k, 32, 3, 4);
      for (let r = 0; r < 36; r += 6) R(x, st[1], 15, 42 + r, 26, 1);
      R(x, OUT, 21, 50, 14, 22); E(x, OUT, 28, 50, 7, 6);
      if (open) { R(x, '#ffcf5a', 22, 52, 12, 20); E(x, '#ffcf5a', 28, 52, 6, 5); R(x, '#fff3b0', 25, 56, 6, 16); }
      else { R(x, '#5a4a3a', 22, 51, 12, 21); for (let k = 22; k < 34; k += 3) R(x, '#8a7a6a', k, 51, 1, 21); for (let r = 54; r < 72; r += 5) R(x, '#8a7a6a', 22, r, 12, 1); }
      R(x, '#d8262f', 24, 38, 8, 6); R(x, '#ffd23f', 26, 39, 4, 4);
      return outline(c); };
    items.castleC = castle(false); items.castleO = castle(true);
    // hazards
    items.spikes = {}; // per world in tiles
    items.projectile = {};
    const pj = (name, fn, n) => { items.projectile[name] = []; for (let i = 0; i < (n || 2); i++) { const [c, x] = mk(10, 10); fn(x, i); items.projectile[name].push(outline(c)); } };
    pj('bone', (x, i) => { const r = i ? 1 : 0; L(x, BONE[0], 2 + r, 5, 7, 5 - r * 0, 2); R(x, BONE[0], 1, 3 + r, 2, 2); R(x, BONE[0], 1, 6, 2, 2); R(x, BONE[0], 7, 3, 2, 2); R(x, BONE[0], 7, 6, 2, 2); }, 4);
    pj('fire', (x, i) => { E(x, '#e0402a', 5, 5, 4, 4); E(x, '#ff9a2f', 5, 5, 3, 3); E(x, '#ffee66', 5 + i, 5, 1, 2); });
    pj('ice', (x, i) => { TRI(x, '#7ab8e8', [[0, 5], [9, 2], [9, 8]]); TRI(x, '#e8fbff', [[1, 5], [8, 3], [8, 5]]); });
    pj('sand', (x, i) => { E(x, '#c88a3a', 5, 5, 4, 4); E(x, '#f2cf7a', 5, 5, 3, 3); R(x, '#fff3b0', 4 + i, 3, 2, 2); });
    pj('feather', (x, i) => { TRI(x, '#7a9ae0', [[0, 5], [9, 1], [8, 9]]); TRI(x, '#e8f0ff', [[1, 5], [8, 3], [7, 6]]); R(x, '#ffee66', 7 + i, 4, 2, 2); });
    pj('orb', (x, i) => { E(x, '#5a1f9f', 5, 5, 4, 4); E(x, '#b05cff', 5, 5, 3, 3); E(x, '#f3e0ff', 5 - i, 4, 1, 1); });
    pj('bolt', (x, i) => { L(x, '#ffee66', 5, 0, 2, 4, 2); L(x, '#ffee66', 2, 4, 7, 6, 2); L(x, '#ffee66', 7, 6, 4, 10, 2); L(x, '#fff', 5, 1, 3, 4, 1); });
    pj('wave', (x, i) => { E(x, '#b05cff', 5, 5, 3, 5); E(x, '#f3e0ff', 6, 5, 1, 4); R(x, '#5a1f9f', 2, 4 + i, 1, 3); });
    pj('shock', (x, i) => { TRI(x, '#8af070', [[0, 9], [5, 0], [10, 9]]); TRI(x, '#e8ffe0', [[3, 9], [5, 3], [7, 9]]); }, 2);
    return items;
  };
  /* heart for HUD */
  A.hudHeart = { full: null, empty: null };

  A.init = function () { A.items(); A.hudHeart.full = A.heart(true); A.hudHeart.empty = A.heart(false); };
})(window.OP = window.OP || {});
