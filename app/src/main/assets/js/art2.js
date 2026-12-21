/* OUTPOST: PIXEL QUEST - tilesets, decor, parallax backgrounds, UI icons (procedural) */
(function (OP) {
  'use strict';
  const A = OP.Art;
  const { mk, R, E, L, TRI, outline } = A;
  const OUT = '#1b1030';

  /* ---------- world tile specs ---------- */
  const TS = [
    { top: ['#5ccf3b', '#9af060', '#2c7a22'], fill: ['#a8692f', '#8a4f22', '#6b3a19', '#c98a4a'], fillT: 'dirt', topT: 'grass', block: ['#8a93a8', '#6c7388', '#4b5166', '#c4ccdf'], blockT: 'stone', plank: ['#c98a4a', '#8a5a2a'], fluid: ['#2b8fe0', '#6fd8ff', '#e8fbff'], spike: ['#cfd6ee', '#8a93a8'] },
    { top: ['#f4fbff', '#ffffff', '#b0cce8'], fill: ['#6d7fa0', '#56688a', '#3f5070', '#8fa2c4'], fillT: 'frozen', topT: 'snow', block: ['#8fd0f0', '#5aa0d8', '#2f6aa8', '#e8fbff'], blockT: 'ice', plank: ['#b9ecff', '#7ab8e8'], fluid: ['#2a6fb8', '#4a9ae0', '#d0f0ff'], spike: ['#e8fbff', '#7ab8e8'] },
    { top: ['#f2cf7a', '#fff0a8', '#c28a3a'], fill: ['#d9a24d', '#c28a3a', '#a8702a', '#ecb860'], fillT: 'sand', topT: 'sand', block: ['#c98f4a', '#a8702a', '#7a4a1c', '#e8b070'], blockT: 'sandstone', plank: ['#e8b070', '#a8702a'], fluid: ['#b8822c', '#d9a24d', '#f2cf7a'], spike: ['#f2eedc', '#a89868'] },
    { top: ['#5b3a3a', '#8a5a5a', '#2b1b1b'], fill: ['#3a2323', '#2b1818', '#1d0f0f', '#4b3030'], fillT: 'rock', topT: 'basalt', block: ['#4b3a4b', '#33243a', '#1f1426', '#7a6080'], blockT: 'obsidian', plank: ['#6a5470', '#33243a'], fluid: ['#ff5a1a', '#ffb52e', '#fff0a0'], spike: ['#ff7a3a', '#8a2a1a'] },
    { top: ['#7ae85a', '#c0ff90', '#3fae3a'], fill: ['#dfe8f5', '#bfd0ea', '#9fb4d8', '#ffffff'], fillT: 'cloud', topT: 'grass', block: ['#dfe8f5', '#b4c6e4', '#8aa0c8', '#ffffff'], blockT: 'marble', plank: ['#ffffff', '#9fb4d8'], fluid: ['#ffffff', '#e8f2ff', '#c8dcf5'], spike: ['#ffe9a0', '#d9a020'] },
    { top: ['#6a5a8a', '#9a8ac0', '#3a2f55'], fill: ['#3a3350', '#2b2540', '#1f1a30', '#4b4468'], fillT: 'brick', topT: 'moss', block: ['#5a5270', '#3f3858', '#2b2540', '#8a82a8'], blockT: 'darkbrick', plank: ['#7a5a3a', '#4a3320'], fluid: ['#9b4be0', '#c27aff', '#f0d0ff'], spike: ['#b8b0d0', '#5a5270'] },
    { top: ['#5ee8d0', '#b8fff0', '#1f8a8a'], fill: ['#2a3a5a', '#202c4a', '#161f38', '#3c5078'], fillT: 'rock', topT: 'moss', block: ['#8a6af0', '#6a4ac8', '#4a30a0', '#d0c0ff'], blockT: 'ice', plank: ['#7ab8d8', '#3a6a90'], fluid: ['#2ee8c8', '#8affee', '#e8fff8'], spike: ['#b8ffff', '#4ab8c8'] },
    { top: ['#7a9a3a', '#b0c860', '#3a5a22'], fill: ['#4a3a2a', '#3a2c20', '#2a2018', '#5e4a36'], fillT: 'dirt', topT: 'grass', block: ['#6a7a68', '#4a5a4a', '#33402f', '#9aaa8a'], blockT: 'stone', plank: ['#8a6a3a', '#5a4020'], fluid: ['#6ac03a', '#b8f060', '#f0ffa8'], spike: ['#c8d0a0', '#6a7a48'] },
    { top: ['#e8a0b0', '#ffd0d8', '#a8506a'], fill: ['#b8607a', '#a04a68', '#803454', '#d07a92'], fillT: 'sand', topT: 'sand', block: ['#d8a0c8', '#a86898', '#783c68', '#f8d8f0'], blockT: 'sandstone', plank: ['#e8a0b8', '#a8506a'], fluid: ['#c04080', '#e870a8', '#ffc0e0'], spike: ['#ffe0f0', '#b06890'] },
    { top: ['#e4dcff', '#f8f4ff', '#9d8fd0'], fill: ['#4a4670', '#3a365c', '#2a2748', '#5e5a88'], fillT: 'frozen', topT: 'snow', block: ['#a89cf0', '#7a6ad0', '#5040a0', '#ece6ff'], blockT: 'ice', plank: ['#c4b8ff', '#8a7ad8'], fluid: ['#3a2f8a', '#6f60d8', '#e0dcff'], spike: ['#f0ecff', '#8a7ad0'] },
  ];
  A.TS = TS;

  function fillTex(x, s, ox, oy, rng, type) {
    const f = s.fill;
    R(x, f[0], ox, oy, 16, 16);
    if (type === 'brick') {
      for (let r = 0; r < 4; r++) { R(x, f[2], ox, oy + r * 4 + 3, 16, 1); const off = r % 2 ? 4 : 0; for (let c = -1; c < 3; c++) R(x, f[2], ox + off + c * 8 + 7, oy + r * 4, 1, 3); R(x, f[3], ox, oy + r * 4, 16, 1); }
      for (let k = 0; k < 4; k++) R(x, f[1], ox + (rng() * 14 | 0), oy + (rng() * 15 | 0), 2, 1);
      return;
    }
    if (type === 'cloud') {
      for (let k = 0; k < 5; k++) E(x, f[3], ox + rng() * 16, oy + rng() * 16, 3 + rng() * 2, 2); for (let k = 0; k < 5; k++) E(x, f[1], ox + rng() * 16, oy + rng() * 16, 3, 1.5);
      R(x, f[2], ox, oy + 15, 16, 1); return;
    }
    for (let k = 0; k < 7; k++) R(x, f[1], ox + (rng() * 14 | 0), oy + (rng() * 15 | 0), 2, 1 + (rng() * 2 | 0));
    for (let k = 0; k < 5; k++) R(x, f[3], ox + (rng() * 15 | 0), oy + (rng() * 15 | 0), 1, 1);
    for (let k = 0; k < 2; k++) R(x, f[2], ox + (rng() * 13 | 0), oy + (rng() * 14 | 0), 2, 2);
    if (type === 'dirt') for (let k = 0; k < 2; k++) { const px = ox + (rng() * 12 | 0), py = oy + 4 + (rng() * 10 | 0); R(x, '#9aa0a8', px, py, 3, 2); R(x, '#c0c6cc', px, py, 2, 1); }
    if (type === 'sand') for (let r = 0; r < 3; r++) { const yy = oy + 3 + r * 5; R(x, f[1], ox, yy, 16, 1); R(x, f[3], ox + (rng() * 8 | 0), yy - 1, 5, 1); }
    if (type === 'frozen') for (let k = 0; k < 3; k++) { const px = ox + (rng() * 12 | 0), py = oy + (rng() * 12 | 0); R(x, '#bfe4ff', px, py, 1, 3); R(x, '#bfe4ff', px - 1, py + 1, 3, 1); }
    if (type === 'rock') { for (let k = 0; k < 2; k++) { const px = ox + (rng() * 12 | 0), py = oy + (rng() * 12 | 0); L(x, '#ff6a1a', px, py, px + 3, py + 2); R(x, '#ffb52e', px + 1, py + 1, 1, 1); } }
  }
  function topBand(x, s, ox, oy, rng, type) {
    const t = s.top;
    const depth = []; let d = 4 + (rng() * 3 | 0);
    for (let i = 0; i < 16; i++) { d = Math.max(3, Math.min(8, d + ((rng() * 3 | 0) - 1))); depth.push(d); }
    if (type === 'grass' || type === 'moss' || type === 'snow') {
      const snowy = type === 'snow';
      for (let i = 0; i < 16; i++) {
        const dd = snowy ? Math.max(4, depth[i]) : depth[i];
        R(x, t[0], ox + i, oy, 1, dd); R(x, t[2], ox + i, oy + dd - 1, 1, 1);
        if (!snowy) R(x, t[2], ox + i, oy + dd - 2 > 0 ? oy + dd - 2 : oy, 1, 1);
        R(x, t[1], ox + i, oy, 1, 1);
      }
      for (let k = 0; k < 3; k++) R(x, t[1], ox + (rng() * 14 | 0), oy + 1 + (rng() * 2 | 0), 2, 1);
      if (type === 'snow') for (let k = 0; k < 4; k++) R(x, '#fff', ox + (rng() * 15 | 0), oy + (rng() * 3 | 0), 1, 1);
      if (type === 'moss') for (let k = 0; k < 3; k++) R(x, '#7affc8', ox + (rng() * 15 | 0), oy + 1 + (rng() * 2 | 0), 1, 1);
    } else if (type === 'sand') {
      R(x, t[0], ox, oy, 16, 4); R(x, t[1], ox, oy, 16, 1); R(x, t[2], ox, oy + 3, 16, 1);
      for (let k = 0; k < 4; k++) R(x, t[1], ox + (rng() * 12 | 0), oy + 1 + (rng() * 2 | 0), 3, 1);
    } else if (type === 'basalt') {
      R(x, t[0], ox, oy, 16, 5); R(x, t[1], ox, oy, 16, 1); R(x, t[2], ox, oy + 4, 16, 1);
      for (let k = 0; k < 2; k++) { const px = ox + 2 + (rng() * 11 | 0); R(x, '#ff6a1a', px, oy + 2, 3, 1); R(x, '#ffb52e', px + 1, oy + 2, 1, 1); R(x, '#ff6a1a', px + 1, oy + 3, 1, 1); }
    }
  }
  function blockTex(x, s, ox, oy, rng, type, frame) {
    const b = s.block;
    R(x, b[2], ox, oy, 16, 16); R(x, b[0], ox + 1, oy + 1, 14, 14); R(x, b[3], ox + 1, oy + 1, 14, 1); R(x, b[3], ox + 1, oy + 1, 1, 14); R(x, b[1], ox + 1, oy + 14, 14, 1); R(x, b[1], ox + 14, oy + 1, 1, 14);
    if (type === 'stone' || type === 'darkbrick') { R(x, b[1], ox + 1, oy + 7, 14, 1); R(x, b[1], ox + 7, oy + 1, 1, 6); R(x, b[1], ox + 11, oy + 8, 1, 6); for (let k = 0; k < 3; k++) R(x, b[3], ox + 2 + (rng() * 11 | 0), oy + 2 + (rng() * 11 | 0), 2, 1); }
    if (type === 'ice') { L(x, b[3], ox + 3, oy + 12, ox + 9, oy + 4); L(x, b[3], ox + 6, oy + 13, ox + 12, oy + 6); R(x, '#fff', ox + 3, oy + 3, 2, 2); }
    if (type === 'sandstone') { for (let r = 0; r < 3; r++) R(x, b[1], ox + 1, oy + 4 + r * 4, 14, 1); R(x, b[2], ox + 5, oy + 5, 6, 1); R(x, b[3], ox + 6, oy + 9, 4, 1); }
    if (type === 'obsidian') { TRI(x, b[1], [[ox + 1, oy + 15], [ox + 1, oy + 5], [ox + 9, oy + 15]]); L(x, b[3], ox + 3, oy + 3, ox + 12, oy + 12); L(x, '#b05cff', ox + 5, oy + 12, ox + 9, oy + 8); R(x, '#ff6a1a', ox + 11, oy + 4, 2, 1); }
    if (type === 'marble') { L(x, b[1], ox + 2, oy + 4, ox + 8, oy + 9); L(x, b[1], ox + 8, oy + 9, ox + 13, oy + 7); R(x, '#fff', ox + 3, oy + 11, 3, 1); }
    // rivets
    R(x, b[2], ox + 2, oy + 2, 1, 1); R(x, b[2], ox + 13, oy + 2, 1, 1); R(x, b[2], ox + 2, oy + 13, 1, 1); R(x, b[2], ox + 13, oy + 13, 1, 1);
  }
  const QM = ['..kkkkk.', '.kk...kk', '.k.....k', '......kk', '.....kk.', '....kk..', '....k...', '........', '....k...', '....k...'];
  const tileCache = {};
  A.tiles = function (w) {
    if (tileCache[w]) return tileCache[w];
    const s = TS[w], rng = OP.rng(1000 + w * 77);
    const T = { top: [], fill: [], block: null, plank: null, q: [], used: null, crate: null, spike: null, fluidS: [], fluidD: [], slick: null, fillAlt: [] };
    for (let v = 0; v < 3; v++) {
      let [c, x] = mk(16, 16); fillTex(x, s, 0, 0, rng, s.fillT); T.fill.push(c);
      [c, x] = mk(16, 16); fillTex(x, s, 0, 0, rng, s.fillT); topBand(x, s, 0, 0, rng, s.topT); T.top.push(c);
    }
    { const [c, x] = mk(16, 16); blockTex(x, s, 0, 0, rng, s.blockT); T.block = c; }
    { const [c, x] = mk(16, 16); fillTex(x, s, 0, 0, rng, 'frozen'); R(x, '#8fd0f0', 0, 0, 16, 16); R(x, '#bfe8ff', 0, 0, 16, 4); R(x, '#fff', 0, 0, 16, 1); L(x, '#e8fbff', 3, 10, 8, 5); L(x, '#e8fbff', 9, 13, 14, 8); R(x, '#5aa0d8', 0, 15, 16, 1); T.slick = c; }
    { const [c, x] = mk(16, 16); const p = s.plank; R(x, OUT, 0, 0, 16, 6); R(x, p[0], 0, 1, 16, 4); R(x, p[1], 0, 4, 16, 1); R(x, '#fff', 0, 1, 16, 1); R(x, p[1], 5, 2, 1, 2); R(x, p[1], 11, 2, 1, 2); R(x, OUT, 2, 2, 1, 1); R(x, OUT, 13, 2, 1, 1); R(x, p[1], 1, 5, 2, 1); R(x, p[1], 13, 5, 2, 1); T.plank = c; }
    for (let f = 0; f < 2; f++) {
      const [c, x] = mk(16, 16);
      R(x, '#8a4a0a', 0, 0, 16, 16); R(x, '#ffb52e', 1, 1, 14, 14); R(x, '#ffd23f', 1, 1, 14, 2); R(x, '#fff3a0', 1, 1, 1, 14); R(x, '#d98a14', 1, 13, 14, 2); R(x, '#d98a14', 13, 1, 2, 14);
      [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(p => R(x, '#8a4a0a', p[0], p[1], 2, 2));
      for (let r = 0; r < QM.length; r++) for (let q = 0; q < 8; q++) if (QM[r][q] === 'k') R(x, f ? '#fff' : '#8a4a0a', 4 + q, 3 + r, 1, 1);
      if (f) R(x, '#fff', 11, 2, 2, 1);
      T.q.push(c);
    }
    { const [c, x] = mk(16, 16); R(x, '#4a3a30', 0, 0, 16, 16); R(x, '#6a5848', 1, 1, 14, 14); R(x, '#4a3a30', 3, 3, 10, 10); R(x, '#5a4838', 4, 4, 8, 8); T.used = c; }
    { const [c, x] = mk(16, 16); R(x, '#5a3418', 0, 0, 16, 16); R(x, '#c98a4a', 1, 1, 14, 14); R(x, '#a8692f', 2, 2, 12, 12); L(x, '#5a3418', 1, 1, 14, 14, 2); L(x, '#5a3418', 14, 1, 1, 14, 2); R(x, '#e8b070', 1, 1, 14, 1); R(x, '#5a3418', 2, 2, 12, 1); T.crate = c; }
    { const [c, x] = mk(16, 16); const sp = s.spike; R(x, sp[1], 0, 13, 16, 3); for (let k = 0; k < 4; k++) { TRI(x, sp[1], [[k * 4, 13], [k * 4 + 2, 3], [k * 4 + 4, 13]]); TRI(x, sp[0], [[k * 4 + 1, 13], [k * 4 + 2, 4], [k * 4 + 2, 13]]); } T.spike = outline(c).getContext ? c : c; T.spikeO = outline(c); }
    for (let f = 0; f < 4; f++) {
      const fl = s.fluid;
      let [c, x] = mk(16, 16); R(x, fl[0], 0, 4, 16, 12); R(x, fl[1], 0, 4, 16, 2);
      for (let i = 0; i < 16; i++) { const h = 3 + Math.round(Math.sin((i + f * 4) / 16 * Math.PI * 2) * 1.2); R(x, fl[0], i, h, 1, 4 - h + 1); if (Math.round(Math.sin((i + f * 4) / 16 * Math.PI * 4)) > 0) R(x, fl[2], i, h, 1, 1); else R(x, fl[1], i, h, 1, 1); }
      for (let k = 0; k < 3; k++) R(x, fl[1], (k * 7 + f * 3) % 15, 8 + k * 2, 3, 1);
      T.fluidS.push(c);
      [c, x] = mk(16, 16); R(x, fl[0], 0, 0, 16, 16); for (let k = 0; k < 4; k++) R(x, fl[1], (k * 5 + f * 4) % 14, (k * 5 + 2) % 14, 3, 1);
      T.fluidD.push(c);
    }
    tileCache[w] = T; return T;
  };

  /* ---------- decor sprites (feet at bottom centre) ---------- */
  const blob = (x, cols, cx, cy, rx, ry) => { E(x, cols[2], cx, cy + 1, rx, ry); E(x, cols[0], cx, cy, rx - 1, ry - 1); E(x, cols[1], cx - rx / 3, cy - ry / 3, rx / 2.5, ry / 3); };
  function roundTree(w, h, trunk, leaf, blossom, seed) {
    const [c, x] = mk(w, h), rng = OP.rng(seed), tw = 5;
    R(x, trunk[1], w / 2 - tw / 2, h * .45, tw, h * .55); R(x, trunk[0], w / 2 - tw / 2, h * .45, 3, h * .55); R(x, trunk[1], w / 2 - 5, h - 3, 11, 3);
    L(x, trunk[1], w / 2, h * .6, w / 2 + 5, h * .5, 2);
    const n = 6; for (let i = 0; i < n; i++) { const a = i / n * 6.28; blob(x, leaf, w / 2 + Math.cos(a) * w * .22, h * .3 + Math.sin(a) * h * .16, w * .26, h * .2); }
    blob(x, leaf, w / 2, h * .3, w * .3, h * .22);
    if (blossom) for (let k = 0; k < 9; k++) R(x, blossom, 3 + rng() * (w - 8), 3 + rng() * h * .45, 2, 2);
    return outline(c);
  }
  function pine(w, h, leaf, snow) {
    const [c, x] = mk(w, h);
    R(x, '#6b3a19', w / 2 - 2, h - 8, 4, 8);
    const tiers = 4; for (let i = 0; i < tiers; i++) { const ty = 4 + i * ((h - 14) / tiers), tw = w * (0.45 + i * .18), th = (h - 14) / tiers + 6; TRI(x, leaf[2], [[w / 2 - tw / 2, ty + th], [w / 2, ty - 2], [w / 2 + tw / 2, ty + th]]); TRI(x, leaf[0], [[w / 2 - tw / 2 + 2, ty + th - 1], [w / 2 - 1, ty], [w / 2 + tw / 2 - 5, ty + th - 1]]); if (snow) TRI(x, '#fff', [[w / 2 - tw / 4, ty + th * .4], [w / 2, ty - 2], [w / 2 + tw / 4, ty + th * .4]]); }
    return outline(c);
  }
  function cactus(h) { const [c, x] = mk(20, h); const g = ['#3fae4a', '#2c7a32', '#7ae870']; R(x, g[1], 7, 2, 7, h - 2); R(x, g[0], 7, 2, 5, h - 2); R(x, g[2], 8, 3, 1, h - 6); E(x, g[0], 10, 3, 3, 2); R(x, g[1], 1, 12, 7, 4); R(x, g[0], 1, 12, 6, 3); R(x, g[1], 1, 6, 4, 9); R(x, g[0], 1, 6, 3, 8); R(x, g[1], 13, 16, 6, 4); R(x, g[0], 13, 16, 5, 3); R(x, g[1], 16, 9, 4, 11); R(x, g[0], 16, 9, 3, 10); for (let k = 0; k < 6; k++) R(x, '#fff', 8 + (k % 2) * 3, 6 + k * 4, 1, 1); R(x, '#ff6aa8', 9, 0, 3, 2); return outline(c); }
  function palm() { const [c, x] = mk(34, 46); for (let k = 0; k < 8; k++) { R(x, k % 2 ? '#6b3a19' : '#8a5a2a', 16 + Math.round(Math.sin(k / 3) * 2) , 43 - k * 5, 4, 5); } const tx = 16 + Math.round(Math.sin(8 / 3) * 2); [[-14, 6], [-9, -1], [-3, -4], [3, -3], [9, 0], [14, 6]].forEach(([dx, dy], i) => { L(x, '#2c7a32', tx + 2, 5, tx + 2 + dx, 5 + dy + 3, 3); L(x, '#3fae4a', tx + 2, 4, tx + 2 + dx, 4 + dy + 3, 2); L(x, '#7ae870', tx + 2, 4, tx + 2 + dx * .6, 3 + dy * .6 + 2, 1); }); E(x, '#6b3a19', tx + 1, 6, 2, 2); E(x, '#6b3a19', tx + 4, 7, 2, 2); return outline(c); }
  function deadTree(col, glow) { const [c, x] = mk(30, 46); R(x, col[1], 13, 18, 5, 28); R(x, col[0], 13, 18, 3, 28); R(x, col[1], 10, 42, 11, 4); const br = (x0, y0, x1, y1) => { L(x, col[1], x0, y0, x1, y1, 3); L(x, col[0], x0, y0, x1, y1 + 0, 1); }; br(15, 24, 3, 12); br(3, 12, 2, 4); br(15, 20, 27, 8); br(27, 8, 28, 2); br(9, 17, 8, 8); br(20, 14, 22, 6); if (glow) { R(x, glow, 14, 30, 1, 6); R(x, glow, 4, 11, 1, 2); R(x, glow, 26, 8, 1, 2); } return outline(c); }
  function crystal(cols, h) { const [c, x] = mk(24, h); [[12, 0, 5, h], [5, 8, 4, h - 8], [19, 10, 4, h - 10]].forEach(([cx, top, hw, hh]) => { TRI(x, cols[2], [[cx - hw, top + hh], [cx, top], [cx + hw, top + hh]]); TRI(x, cols[0], [[cx - hw + 1, top + hh], [cx, top + 1], [cx, top + hh]]); TRI(x, cols[1], [[cx - hw + 2, top + hh], [cx - 1, top + 5], [cx - 1, top + hh]]); R(x, '#fff', cx - 1, top + 5, 1, 3); }); return outline(c); }
  function bush(cols, w) { const [c, x] = mk(w, 12); for (let i = 0; i < 3; i++) blob(x, cols, w * (.25 + i * .25), 7, w * .25, 5); R(x, cols[2], 1, 10, w - 2, 2); return outline(c); }
  function rockS(cols, w, h) { const [c, x] = mk(w, h); E(x, cols[2], w / 2, h - h / 2 + 1, w / 2, h / 2); E(x, cols[0], w / 2, h / 2, w / 2 - 1, h / 2 - 1); E(x, cols[1], w / 2 - 2, h / 2 - 2, w / 4, h / 5); R(x, cols[2], 0, h - 2, w, 2); return outline(c); }
  function tuft(cols, h) { const [c, x] = mk(10, h); for (let k = 0; k < 5; k++) { const hh = h - Math.abs(k - 2) * 1.5; L(x, k % 2 ? cols[0] : cols[1], 1 + k * 2, h - 1, 1 + k * 2 + (k - 2), h - hh, 1); } return c; }
  function flower(petal, center) { const [c, x] = mk(8, 12); R(x, '#2c7a22', 3, 5, 1, 7); R(x, '#3fae4a', 1, 8, 2, 1); R(x, '#3fae4a', 4, 9, 2, 1); R(x, petal, 2, 2, 4, 4); R(x, petal, 3, 1, 2, 6); R(x, center, 3, 3, 2, 2); return c; }
  function pillar(cols, h) { const [c, x] = mk(14, h); R(x, cols[2], 1, 0, 12, 3); R(x, cols[0], 1, 0, 12, 2); R(x, cols[1], 3, 3, 8, h - 6); R(x, cols[0], 3, 3, 3, h - 6); R(x, cols[3], 4, 4, 1, h - 8); for (let r = 0; r < h - 8; r += 5) R(x, cols[2], 3, 6 + r, 8, 1); R(x, cols[2], 0, h - 3, 14, 3); R(x, cols[0], 0, h - 3, 14, 1); return outline(c); }
  function torch() { const [c, x] = mk(10, 32); R(x, '#4a3a55', 3, 10, 4, 22); R(x, '#6a5a80', 3, 10, 2, 22); R(x, '#2b2540', 1, 8, 8, 3); R(x, '#6a5a80', 1, 8, 8, 1); R(x, '#4a3a55', 0, 28, 10, 4); return outline(c); }
  function flame(f) { const [c, x] = mk(10, 12); const h = [8, 10, 9][f % 3]; E(x, '#e0402a', 5, 12 - h / 2, 3, h / 2); E(x, '#ff9a2f', 5, 12 - h / 2 + 1, 2, h / 2 - 1); E(x, '#ffee66', 5, 12 - 3, 1, 2); return c; }
  A.flame = flame;
  function grave() { const [c, x] = mk(16, 22); R(x, '#5a5270', 6, 0, 4, 18); R(x, '#5a5270', 2, 5, 12, 4); R(x, '#8a82a8', 6, 0, 2, 18); R(x, '#8a82a8', 2, 5, 12, 1); R(x, '#3a3350', 0, 18, 16, 4); R(x, '#5a5270', 0, 18, 16, 1); return outline(c); }
  function snowman() { const [c, x] = mk(18, 24); E(x, '#d0e4f5', 9, 17, 7, 6); E(x, '#fff', 9, 16, 6, 5); E(x, '#d0e4f5', 9, 8, 5, 5); E(x, '#fff', 9, 7, 4, 4); R(x, OUT, 7, 6, 1, 1); R(x, OUT, 11, 6, 1, 1); R(x, '#ff8a1c', 9, 8, 4, 1); R(x, '#d8262f', 5, 11, 9, 2); R(x, '#d8262f', 12, 12, 2, 4); R(x, OUT, 6, 1, 7, 2); R(x, OUT, 8, -1 + 1, 3, 2); R(x, OUT, 8, 15, 1, 1); R(x, OUT, 8, 18, 1, 1); L(x, '#6b3a19', 2, 14, -0, 10); L(x, '#6b3a19', 16, 14, 18, 10); return outline(c); }
  function skull() { const [c, x] = mk(18, 12); E(x, '#f2eedc', 8, 6, 6, 4); R(x, '#f2eedc', 12, 5, 5, 3); R(x, OUT, 6, 4, 2, 3); R(x, OUT, 10, 4, 2, 3); R(x, OUT, 15, 5, 1, 1); R(x, '#f2eedc', 2, 0, 2, 3); R(x, '#f2eedc', 12, 0, 2, 3); R(x, '#f2eedc', 1, 0, 4, 1); return outline(c); }
  function sign() { const [c, x] = mk(16, 18); R(x, '#6b3a19', 7, 8, 3, 10); R(x, '#c98a4a', 1, 1, 14, 8); R(x, '#8a5a2a', 1, 8, 14, 1); R(x, '#e8b070', 1, 1, 14, 1); R(x, '#6b3a19', 4, 4, 6, 1); L(x, '#6b3a19', 9, 3, 11, 4); L(x, '#6b3a19', 11, 4, 9, 6); return outline(c); }
  function stump() { const [c, x] = mk(16, 11); R(x, '#6b3a19', 2, 2, 12, 9); R(x, '#a8692f', 2, 2, 5, 9); E(x, '#e8b070', 8, 2, 6, 2); E(x, '#c98a4a', 8, 2, 3, 1); R(x, '#5a8a2a', 1, 8, 3, 2); return outline(c); }
  function wind() { const [c, x] = mk(16, 36); R(x, '#cfd6ee', 7, 6, 2, 30); R(x, '#fff', 7, 6, 1, 30); R(x, '#d8262f', 9, 6, 7, 4); R(x, '#ffd23f', 9, 10, 6, 3); R(x, '#3f8fff', 9, 13, 5, 3); R(x, '#8a93a8', 3, 34, 10, 2); E(x, '#ffd23f', 8, 4, 2, 2); return outline(c); }
  function statue() { const [c, x] = mk(18, 34); const s = ['#5a5270', '#3f3858', '#8a82a8']; R(x, s[1], 2, 28, 14, 6); R(x, s[0], 2, 28, 14, 2); R(x, s[1], 5, 12, 8, 16); R(x, s[0], 5, 12, 3, 16); E(x, s[1], 9, 9, 4, 4); E(x, s[0], 8, 8, 3, 3); R(x, '#b05cff', 7, 8, 1, 1); R(x, '#b05cff', 10, 8, 1, 1); TRI(x, s[1], [[5, 14], [-1, 6], [6, 20]]); TRI(x, s[1], [[13, 14], [19, 6], [12, 20]]); TRI(x, s[2], [[5, 4], [4, 0], [7, 3]]); TRI(x, s[2], [[13, 4], [14, 0], [11, 3]]); return outline(c); }
  function ruin() { const [c, x] = mk(14, 32); const s = ['#c98f4a', '#a8702a', '#7a4a1c', '#e8b070']; R(x, s[1], 2, 6, 10, 26); R(x, s[0], 2, 6, 4, 26); TRI(x, s[1], [[2, 6], [12, 6], [10, 2]]); R(x, s[2], 2, 14, 10, 1); R(x, s[2], 2, 22, 10, 1); R(x, s[3], 3, 8, 1, 16); R(x, s[2], 5, 17, 5, 1); R(x, s[2], 0, 29, 14, 3); return outline(c); }
  const decorDef = [
    () => ({ tree1: roundTree(34, 48, ['#a8692f', '#6b3a19'], ['#3fae4a', '#7ae870', '#1f6a2a'], null, 1), tree2: roundTree(24, 32, ['#a8692f', '#6b3a19'], ['#4fc050', '#9af080', '#2a7a30'], '#ff7a7a', 2), bush: bush(['#3fae4a', '#7ae870', '#1f6a2a'], 20), rock: rockS(['#8a93a8', '#c4ccdf', '#4b5166'], 12, 9), tuft: tuft(['#5ccf3b', '#2c7a22'], 6), flowers: [flower('#ff5a8a', '#ffee66'), flower('#ffee66', '#ff8a1c'), flower('#fff', '#ffd23f')], f1: sign(), f2: stump() }),
    () => ({ tree1: pine(30, 52, ['#2f8a5a', '#5ad08a', '#1d5a3a'], true), tree2: pine(22, 34, ['#2f8a5a', '#5ad08a', '#1d5a3a'], true), bush: bush(['#e8f4ff', '#ffffff', '#9fc0e0'], 20), rock: rockS(['#a0b0c8', '#e8f4ff', '#6a7a98'], 13, 9), tuft: tuft(['#bfe4ff', '#7ab8e8'], 6), flowers: [flower('#8fd0f0', '#fff'), flower('#e8fbff', '#7ab8e8'), flower('#b9a0ff', '#fff')], f1: snowman(), f2: crystal(['#8fd0f0', '#e8fbff', '#3f8fd0'], 22) }),
    () => ({ tree1: cactus(44), tree2: palm(), bush: bush(['#b8a050', '#e8d080', '#7a6a30'], 18), rock: rockS(['#c98f4a', '#e8b070', '#7a4a1c'], 13, 9), tuft: tuft(['#d9b860', '#a8802a'], 6), flowers: [flower('#ff6aa8', '#ffee66'), flower('#ff8a3a', '#fff'), flower('#ffee66', '#d8262f')], f1: skull(), f2: ruin() }),
    () => ({ tree1: deadTree(['#4a3a3a', '#241818'], '#ff6a1a'), tree2: crystal(['#ff6a3a', '#ffb070', '#8a1a14'], 36), bush: bush(['#4b3030', '#7a5050', '#241818'], 18), rock: rockS(['#5b4a4a', '#8a7070', '#2b1b1b'], 14, 10), tuft: tuft(['#ff8a2a', '#c02a1a'], 5), flowers: [flower('#ff6a1a', '#ffee66'), flower('#ff3a2a', '#fff0a0'), flower('#ffb52e', '#d8262f')], f1: skull(), f2: crystal(['#b05cff', '#e0b0ff', '#5a1f9f'], 26) }),
    () => ({ tree1: roundTree(32, 44, ['#d8b08a', '#a8805a'], ['#ff9ac8', '#ffd0e8', '#c0568a'], '#fff', 5), tree2: roundTree(22, 30, ['#d8b08a', '#a8805a'], ['#7ae85a', '#c0ff90', '#3fae3a'], '#ffee66', 6), bush: bush(['#7ae85a', '#c0ff90', '#3fae3a'], 18), rock: rockS(['#dfe8f5', '#ffffff', '#9fb4d8'], 12, 9), tuft: tuft(['#7ae85a', '#3fae3a'], 6), flowers: [flower('#ff9ac8', '#fff'), flower('#fff', '#ffee66'), flower('#9ad0ff', '#fff')], f1: pillar(['#e8f0ff', '#cfdcf0', '#8aa0c8', '#fff'], 34), f2: wind() }),
    () => ({ tree1: deadTree(['#5a4a78', '#2b2142'], '#b05cff'), tree2: grave(), bush: bush(['#5a3a8a', '#8a5ac0', '#2b1a4a'], 18), rock: rockS(['#5a5270', '#8a82a8', '#2b2540'], 13, 9), tuft: tuft(['#6a5a8a', '#3a2f55'], 6), flowers: [flower('#b05cff', '#7affc8'), flower('#7affc8', '#fff'), flower('#ff5a8a', '#ffee66')], f1: torch(), f2: statue() })
  ];
  const decorCache = {};
  function hueAny(o, h, s, l) { if (o instanceof HTMLCanvasElement) return A.hue(o, h, s, l); if (Array.isArray(o)) return o.map(v => hueAny(v, h, s, l)); return o; }
  A.decor = function (w) {
    if (decorCache[w]) return decorCache[w];
    const W = OP.WORLDS[w];
    if (W.base !== undefined) { const b = decorDef[W.base](), o = {}; for (const k in b) o[k] = hueAny(b[k], W.hue, W.sat, W.lum); return decorCache[w] = o; }
    return decorCache[w] = decorDef[w]();
  };
  A.flames = [0, 1, 2].map(i => flame(i));

  /* =========================================================
   * BACKGROUNDS  (512px tileable layers, 300px tall)
   * ========================================================= */
  const BW = 512, BH = 300;
  function wrap(ctx, fn, x, margin) { fn(x); if (x < margin) fn(x + BW); if (x > BW - margin) fn(x - BW); }
  function mixc(a, b, t) { const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16); const r = (pa >> 16) * (1 - t) + (pb >> 16) * t, g = ((pa >> 8) & 255) * (1 - t) + ((pb >> 8) & 255) * t, bl = (pa & 255) * (1 - t) + (pb & 255) * t; return '#' + ((1 << 24) | (r << 16) | (g << 8) | (bl | 0)).toString(16).slice(1).replace(/^(.{6}).*/, '$1'); }
  function hex(r, g, b) { return '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function mix(a, b, t) { const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16)); return hex(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, pa[2] + (pb[2] - pa[2]) * t); }
  function sky(sk) {
    const [c, x] = mk(BW, BH), N = 20;
    const col = (t) => t < .6 ? mix(sk[0], sk[1], t / .6) : mix(sk[1], sk[2], (t - .6) / .4);
    const bands = []; for (let i = 0; i <= N; i++) bands.push(col(Math.min(1, i / N * 1.15)));
    for (let b = 0; b < N; b++) { const y0 = Math.floor(b * BH / N), y1 = Math.floor((b + 1) * BH / N); R(x, bands[b], 0, y0, BW, y1 - y0); x.fillStyle = bands[b + 1]; for (let yy = y1 - 3; yy < y1; yy++) for (let xx = (yy & 1); xx < BW; xx += 2) x.fillRect(xx, yy, 1, 1); }
    return c;
  }
  function cloudShape(x, cx, cy, s, cols) { const bumps = [[-14, 2, 9, 6], [-5, -3, 11, 9], [6, -1, 10, 8], [15, 3, 8, 5], [0, 3, 18, 5]]; bumps.forEach(b => E(x, cols[1], cx + b[0] * s, cy + b[1] * s + 2, b[2] * s, b[3] * s)); bumps.forEach(b => E(x, cols[0], cx + b[0] * s, cy + b[1] * s, b[2] * s, b[3] * s)); R(x, cols[1], cx - 20 * s, cy + 6 * s, 40 * s, 2); }
  function cloudLayer(rng, n, cols, y0, y1, sMin, sMax) { const [c, x] = mk(BW, BH); for (let i = 0; i < n; i++) { const cx = (i + .5) / n * BW + (rng() - .5) * 40, cy = y0 + rng() * (y1 - y0), s = sMin + rng() * (sMax - sMin); wrap(x, X => cloudShape(x, X, cy, s, cols), cx, 40 * s); } return c; }
  function ridge(rng, base, amp, terms) { const ph = terms.map(() => rng() * 6.28); return (xx) => { let v = 0; terms.forEach((k, i) => { v += Math.sin(xx / BW * 6.2832 * k + ph[i]) / (i + 1); }); return base - amp * (v * .5 + .5); }; }
  function mountains(rng, base, amp, cols, snow) { const [c, x] = mk(BW, BH), f = ridge(rng, base, amp, [2, 3, 5, 9]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, cols[0], xx, y, 1, BH - y); const sl = f(xx - 1) - f(xx + 1); if (sl > 0.6) R(x, cols[1], xx, y, 1, 2); else if (sl < -0.6) R(x, cols[2], xx, y + 2, 1, 14); if (snow && y < base - amp * .62) R(x, snow, xx, y, 1, Math.max(2, (base - amp * .62 - y) * .8)); } return c; }
  function hillsL(rng, base, amp, cols, trees, treeCols) { const [c, x] = mk(BW, BH), f = ridge(rng, base, amp, [2, 4, 7]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, cols[0], xx, y, 1, BH - y); R(x, cols[1], xx, y, 1, 2); R(x, cols[2], xx, y + 6 + (xx * 7 % 5), 1, 1); } if (trees) for (let i = 0; i < trees; i++) { const tx = Math.round(i / trees * BW + rng() * 20), ty = Math.round(f(tx)); wrap(x, X => { if (treeCols.pine) { TRI(x, treeCols.c[0], [[X - 5, ty + 2], [X, ty - 14], [X + 5, ty + 2]]); TRI(x, treeCols.c[1], [[X - 5, ty + 2], [X - 1, ty - 12], [X, ty + 2]]); if (treeCols.snow) TRI(x, '#fff', [[X - 2, ty - 7], [X, ty - 14], [X + 2, ty - 7]]); } else { E(x, treeCols.c[0], X, ty - 8, 6, 7); E(x, treeCols.c[1], X - 2, ty - 10, 3, 3); R(x, '#6b3a19', X - 1, ty - 2, 2, 4); } }, tx, 10); } return c; }
  function castleBG(x, cx, by, s, cols, lit) { const tw = (tx, w, h, roof) => { R(x, cols[0], cx + tx * s, by - h * s, w * s, h * s); R(x, cols[1], cx + (tx + w * .65) * s, by - h * s, w * .35 * s, h * s); for (let k = 0; k < w; k += 3) R(x, cols[0], cx + (tx + k) * s, by - (h + 3) * s, 2 * s, 3 * s); if (roof) TRI(x, roof, [[cx + (tx - 1) * s, by - h * s], [cx + (tx + w / 2) * s, by - (h + 12) * s], [cx + (tx + w + 1) * s, by - h * s]]); if (lit) { R(x, lit, cx + (tx + w / 2 - 1) * s, by - (h - 6) * s, 2 * s, 3 * s); } }; tw(-26, 10, 40, cols[2]); tw(16, 10, 46, cols[2]); tw(-10, 20, 30, null); tw(-3, 6, 50, cols[2]); R(x, cols[3] || '#000', cx - 2 * s, by - 8 * s, 4 * s, 8 * s); }
  function pyramid(x, cx, by, w, cols) { TRI(x, cols[0], [[cx - w, by], [cx, by - w * .8], [cx + w, by]]); TRI(x, cols[1], [[cx, by - w * .8], [cx + w, by], [cx + 2, by]]); for (let k = 1; k < 6; k++) { const yy = by - k * w * .8 / 6; R(x, cols[2], cx - (w * (1 - k / 6)), yy, w * 2 * (1 - k / 6), 1); } }
  function island(x, cx, cy, w, cols, trees, rng) { // floating island
    const ru = [cols.rock || '#8a7a6a', cols.rock2 || '#5a4a3a'];
    for (let yy = 0; yy < w * .55; yy++) { const hw = Math.round(w * (1 - yy / (w * .6)) * (0.9 + Math.sin(yy * 1.3) * .08)); R(x, yy % 5 < 2 ? ru[1] : ru[0], cx - hw, cy + yy, hw * 2, 1); }
    R(x, cols.grass[0], cx - w, cy - 4, w * 2, 6); R(x, cols.grass[1], cx - w, cy - 4, w * 2, 2); E(x, cols.grass[0], cx - w, cy - 1, 2, 3); E(x, cols.grass[0], cx + w, cy - 1, 2, 3);
    for (let i = 0; i < trees; i++) { const tx = cx - w * .7 + rng() * w * 1.4; E(x, cols.leaf[0], tx, cy - 12, 5, 6); E(x, cols.leaf[1], tx - 1, cy - 14, 2, 2); R(x, '#6b3a19', tx - 1, cy - 7, 2, 4); }
  }
  const bgCache = {};
  A.background = function (w) {
    if (bgCache[w]) return bgCache[w];
    { const W0 = OP.WORLDS[w]; if (W0.base !== undefined) { const b = A.background(W0.base); return bgCache[w] = b.map(l => Object.assign({}, l, { c: A.hue(l.c, W0.hue, W0.sat, W0.lum) })); } }
    const rng = OP.rng(5000 + w * 31), Wd = OP.WORLDS[w], layers = [];
    const skyC = sky(Wd.sky);
    const L0 = { c: skyC, f: 0, y: 0 };
    const add = (c, f, y) => layers.push({ c, f, y: y || 0 });
    if (w === 0) {
      { const [c, x] = mk(BW, BH); const sx = 392, sy = 70; for (let r = 40; r > 0; r -= 6) { x.globalAlpha = .08; E(x, '#fff4a0', sx, sy, r + 12, r + 12); } x.globalAlpha = 1; E(x, '#ffb02a', sx, sy, 22, 22); E(x, '#ffd23f', sx, sy, 20, 20); E(x, '#ffee66', sx - 2, sy - 2, 15, 15); E(x, '#fff8c0', sx - 6, sy - 6, 6, 5); layers.push({ c, f: 0.01, y: 0, fixed: true }); }
      add(cloudLayer(rng, 6, ['#ffffff', '#cfe6fa'], 20, 130, .9, 1.5), .05);
      add(mountains(rng, 215, 90, ['#7fb8c8', '#a0d0dc', '#5f98a8'], null), .1);
      add(hillsL(rng, 235, 36, ['#5fbf6a', '#8ae890', '#3f9f50'], 12, { c: ['#3f9f50', '#5fbf6a'] }), .2);
      { const [c, x] = mk(BW, BH); hillsCopy(x, rng, 245, 22, ['#4fb050', '#7ae070', '#3a8f3a']); castleBG(x, 300, 250, 1.4, ['#a8b0d0', '#7f88b0', '#d85a5a', '#2b2542'], '#ffe080'); castleBG(x, 60, 258, .7, ['#b8c0dc', '#9098c0', '#d85a5a', '#2b2542']); add(c, .3); }
      add(hillsL(rng, 262, 20, ['#3fa04a', '#6ad060', '#2a7a32'], 14, { c: ['#2a7a32', '#3fa04a'] }), .45);
      add(hillsL(rng, 284, 12, ['#2f8a3a', '#52b848', '#206a2a'], 8, { c: ['#1f6a2a', '#2f8a3a'] }), .65);
    } else if (w === 1) {
      { const [c, x] = mk(BW, BH); const sx = 120, sy = 60; for (let r = 30; r > 0; r -= 6) { x.globalAlpha = .1; E(x, '#fff', sx, sy, r + 8, r + 8); } x.globalAlpha = 1; E(x, '#fffbe0', sx, sy, 14, 14); E(x, '#fff', sx - 2, sy - 2, 10, 10); layers.push({ c, f: 0.01, y: 0, fixed: true }); }
      add(cloudLayer(rng, 5, ['#ffffff', '#cfe0f5'], 20, 120, 1, 1.6), .05);
      add(mountains(rng, 205, 110, ['#aac6e8', '#d8ebff', '#7fa0cc'], '#ffffff'), .1);
      add(mountains(rng, 235, 70, ['#8fb0d8', '#bcd4f0', '#6a8cba'], '#f0f8ff'), .2);
      { const [c, x] = mk(BW, BH); hillsCopy(x, rng, 250, 18, ['#dff0ff', '#ffffff', '#b0cce8']); castleBG(x, 340, 256, 1.3, ['#b9ecff', '#7ab8e8', '#5aa0d8', '#2a4a7a'], '#fff7a0'); add(c, .32); }
      add(hillsL(rng, 262, 18, ['#e8f4ff', '#ffffff', '#b8d0ea'], 16, { pine: 1, snow: 1, c: ['#2f7a5a', '#4aa07a'] }), .45);
      add(hillsL(rng, 285, 10, ['#f4faff', '#ffffff', '#c8dcf0'], 9, { pine: 1, snow: 1, c: ['#1d5a3a', '#2f7a5a'] }), .65);
    } else if (w === 2) {
      { const [c, x] = mk(BW, BH); const sx = 300, sy = 110; for (let r = 70; r > 0; r -= 10) { x.globalAlpha = .1; E(x, '#fff3a0', sx, sy, r + 30, r + 30); } x.globalAlpha = 1; E(x, '#ffd23f', sx, sy, 38, 38); E(x, '#fff0a0', sx, sy, 33, 33); E(x, '#fffbe0', sx - 5, sy - 5, 20, 20); layers.push({ c, f: 0.02, y: 0, fixed: true }); }
      add(cloudLayer(rng, 3, ['#ffe9c0', '#f2c08a'], 30, 100, .8, 1.2), .04);
      { const [c, x] = mk(BW, BH); pyramid(x, 150, 232, 70, ['#d9a24d', '#b07a2a', '#c28a3a']); pyramid(x, 360, 232, 46, ['#d9a24d', '#b07a2a', '#c28a3a']); pyramid(x, 440, 232, 28, ['#e0aa55', '#b88232', '#c28a3a']); add(c, .12); }
      add(hillsL(rng, 240, 20, ['#e8b25a', '#ffd88a', '#c2822f'], 0), .2);
      { const [c, x] = mk(BW, BH), f = ridge(rng, 262, 22, [2, 3, 6]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, '#e0a84a', xx, y, 1, BH - y); R(x, '#ffd88a', xx, y, 1, 2); const sl = f(xx - 2) - f(xx + 2); if (sl < -.8) R(x, '#b8782a', xx, y + 2, 1, 10); } for (let i = 0; i < 6; i++) { const tx = Math.round(i * 85 + rng() * 40), ty = Math.round(f(tx)); wrap(x, X => { R(x, '#3a8a3a', X - 1, ty - 14, 3, 14); R(x, '#3a8a3a', X - 5, ty - 9, 2, 4); R(x, '#3a8a3a', X - 5, ty - 6, 5, 2); R(x, '#3a8a3a', X + 3, ty - 11, 2, 4); R(x, '#3a8a3a', X + 1, ty - 8, 4, 2); }, tx, 10); } add(c, .38); }
      add(hillsL(rng, 286, 14, ['#c98f3a', '#f0c060', '#a86a22'], 0), .6);
    } else if (w === 3) {
      { const [c, x] = mk(BW, BH); for (let r = 80; r > 0; r -= 10) { x.globalAlpha = .07; E(x, '#ff9a2a', 256, 245, r + 120, r + 40); } x.globalAlpha = 1; layers.push({ c, f: 0.01, y: 0, fixed: true }); }
      { const [c, x] = mk(BW, BH); const vol = (cx, by, w2, h, col) => { TRI(x, col[0], [[cx - w2, by], [cx - 10, by - h], [cx + 10, by - h], [cx + w2, by]].slice(0, 3)); TRI(x, col[0], [[cx - 10, by - h], [cx + 10, by - h], [cx + w2, by]]); R(x, '#ff6a1a', cx - 10, by - h, 20, 3); R(x, '#ffb52e', cx - 6, by - h, 12, 2); for (let k = 0; k < 3; k++) { E(x, 'rgba(60,40,40,.5)', cx + k * 6 - 4, by - h - 8 - k * 9, 8 + k * 2, 5 + k); } L(x, '#ff6a1a', cx - 3, by - h + 3, cx - 12, by - 6); L(x, '#ff6a1a', cx + 4, by - h + 3, cx + 16, by - 4); }; vol(150, 240, 100, 120, ['#3a2323']); vol(400, 240, 70, 80, ['#412828']); add(c, .1); }
      add(mountains(rng, 250, 50, ['#4a2a2a', '#6a3a3a', '#2a1515'], null), .2);
      { const [c, x] = mk(BW, BH), f = ridge(rng, 268, 16, [3, 5, 8]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, '#241414', xx, y, 1, BH - y); R(x, '#ff6a1a', xx, y, 1, (xx * 13 % 17 < 3) ? 2 : 0); } for (let i = 0; i < 7; i++) { const tx = Math.round(i * 72 + rng() * 30), ty = Math.round(f(tx)); wrap(x, X => { TRI(x, '#1a0d0d', [[X - 4, ty + 2], [X, ty - 24 - (i % 3) * 8], [X + 4, ty + 2]]); R(x, '#ff6a1a', X, ty - 10, 1, 4); }, tx, 10); } add(c, .4); }
      { const [c, x] = mk(BW, BH), f = ridge(rng, 290, 10, [4, 7]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, '#150a0a', xx, y, 1, BH - y); } add(c, .62); }
    } else if (w === 4) {
      add(cloudLayer(rng, 5, ['#ffffff', '#d4e8fa'], 10, 90, 1.4, 2.2), .04);
      { const [c, x] = mk(BW, BH); const cols = { grass: ['#7ad65a', '#b0ff8a'], leaf: ['#4fb050', '#7ae870'], rock: '#b8a898', rock2: '#8a7a6a' }; island(x, 100, 120, 44, cols, 2, rng); island(x, 330, 90, 36, cols, 1, rng); island(x, 460, 150, 26, cols, 1, rng); add(c, .12); }
      { const [c, x] = mk(BW, BH); const cols = { grass: ['#6ad050', '#a0f078'], leaf: ['#3fae4a', '#6ad060'], rock: '#a89888', rock2: '#7a6a5a' }; island(x, 210, 170, 56, cols, 3, rng); island(x, 440, 200, 40, cols, 2, rng); castleBG(x, 214, 164, .7, ['#e8f0ff', '#b8c8e8', '#d85a5a', '#2b2542'], null); add(c, .26); }
      add(cloudLayer(rng, 6, ['#ffffff', '#e0eefc'], 200, 270, 1.6, 2.6), .45);
      add(cloudLayer(rng, 5, ['#ffffff', '#cfe0f5'], 250, 300, 2, 3.2), .7);
    } else {
      { const [c, x] = mk(BW, BH); for (let i = 0; i < 90; i++) { const sx = rng() * BW, sy = rng() * 180; R(x, rng() < .15 ? '#fff' : '#b8a8e8', sx | 0, sy | 0, 1, 1); } const mx = 360, my = 70; for (let r = 40; r > 0; r -= 6) { x.globalAlpha = .06; E(x, '#d8ccff', mx, my, r + 18, r + 18); } x.globalAlpha = 1; E(x, '#e8e0ff', mx, my, 20, 20); E(x, '#c8bce8', mx + 6, my + 4, 5, 5); E(x, '#c8bce8', mx - 7, my - 6, 3, 3); E(x, '#c8bce8', mx - 4, my + 9, 3, 2); layers.push({ c, f: 0.01, y: 0, fixed: true }); }
      add(cloudLayer(rng, 5, ['#6a5a98', '#4a3a78'], 40, 150, 1, 1.7), .06);
      { const [c, x] = mk(BW, BH); const cols = ['#2b1f4a', '#1d1535', '#3a2a60', '#120a22']; castleBG(x, 90, 250, 1.7, cols, '#ffe080'); castleBG(x, 330, 252, 1.3, cols, '#ffe080'); castleBG(x, 480, 250, 1, cols, null); add(c, .18); }
      { const [c, x] = mk(BW, BH); const cols = ['#1d1535', '#150f28', '#2b1f4a', '#0a0614']; castleBG(x, 200, 262, 1.1, cols, '#b05cff'); castleBG(x, 420, 266, 1.4, cols, '#b05cff'); const f = ridge(rng, 272, 10, [3, 6]); for (let xx = 0; xx < BW; xx++) R(x, '#120a22', xx, Math.round(f(xx)), 1, BH); add(c, .36); }
      { const [c, x] = mk(BW, BH), f = ridge(rng, 286, 10, [3, 5, 9]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, '#0a0614', xx, y, 1, BH - y); } for (let i = 0; i < 7; i++) { const tx = Math.round(i * 74 + rng() * 30), ty = Math.round(f(tx)); wrap(x, X => { L(x, '#0a0614', X, ty + 2, X, ty - 22, 2); L(x, '#0a0614', X, ty - 12, X - 8, ty - 22); L(x, '#0a0614', X, ty - 16, X + 7, ty - 26); R(x, '#0a0614', X - 4, ty - 8, 9, 3); }, tx, 12); } add(c, .6); }
    }
    layers.unshift(L0);
    bgCache[w] = layers; return layers;
  };
  function hillsCopy(x, rng, base, amp, cols) { const f = ridge(rng, base, amp, [2, 4]); for (let xx = 0; xx < BW; xx++) { const y = Math.round(f(xx)); R(x, cols[0], xx, y, 1, BH - y); R(x, cols[1], xx, y, 1, 2); } }
  A.BW = BW; A.BH = BH;

  /* =========================================================
   * ICONS
   * ========================================================= */
  const icoCache = {}, urlCache = {};
  const IC = {
    play: x => { TRI(x, '#ffd23f', [[3, 1], [12, 7], [3, 13]]); TRI(x, '#fff3a0', [[4, 3], [8, 6], [4, 6]]); },
    cart: x => { L(x, '#cfd6ee', 0, 1, 2, 1, 2); L(x, '#cfd6ee', 2, 1, 4, 9, 1); R(x, '#ffd23f', 4, 3, 10, 5); R(x, '#fff3a0', 4, 3, 10, 1); R(x, '#c88a14', 4, 7, 10, 1); R(x, '#cfd6ee', 4, 9, 9, 1); E(x, '#8a93a8', 6, 12, 1.5, 1.5); E(x, '#8a93a8', 12, 12, 1.5, 1.5); },
    gear: x => { E(x, '#cfd6ee', 7, 7, 5, 5); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; R(x, '#cfd6ee', 7 + Math.cos(a) * 5.5 - 1, 7 + Math.sin(a) * 5.5 - 1, 3, 3); } E(x, '#8a93a8', 7, 7, 3.5, 3.5); E(x, '#3a3f66', 7, 7, 2, 2); R(x, '#fff', 4, 4, 2, 1); },
    trophy: x => { R(x, '#ffd23f', 3, 1, 8, 6); E(x, '#ffd23f', 7, 7, 4, 3); R(x, '#fff3a0', 4, 2, 2, 5); R(x, '#c88a14', 9, 2, 2, 6); R(x, '#ffd23f', 1, 2, 2, 4); R(x, '#ffd23f', 11, 2, 2, 4); R(x, '#c88a14', 6, 9, 2, 3); R(x, '#ffd23f', 3, 12, 8, 2); },
    pin: x => { E(x, '#e0322f', 7, 5, 4.5, 4.5); TRI(x, '#e0322f', [[3, 7], [11, 7], [7, 13]]); E(x, '#fff', 7, 5, 1.7, 1.7); R(x, '#ff8a8a', 5, 3, 2, 1); },
    lock: x => { R(x, '#cfd6ee', 4, 1, 1, 6); R(x, '#cfd6ee', 9, 1, 1, 6); R(x, '#cfd6ee', 5, 0, 4, 1); R(x, '#ffd23f', 2, 6, 10, 7); R(x, '#fff3a0', 2, 6, 10, 1); R(x, '#c88a14', 2, 12, 10, 1); R(x, OUT, 6, 8, 2, 3); },
    star: x => { TRI(x, '#ffd23f', [[7, 0], [9, 5], [5, 5]]); TRI(x, '#ffd23f', [[0, 5], [14, 5], [7, 11]]); TRI(x, '#ffd23f', [[3, 13], [7, 8], [5, 7]]); TRI(x, '#ffd23f', [[11, 13], [7, 8], [9, 7]]); R(x, '#ffd23f', 2, 5, 10, 3); R(x, '#fff3a0', 6, 2, 2, 3); R(x, '#c88a14', 5, 8, 4, 3); },
    star0: x => { TRI(x, '#4a3a60', [[7, 0], [9, 5], [5, 5]]); TRI(x, '#4a3a60', [[0, 5], [14, 5], [7, 11]]); TRI(x, '#4a3a60', [[3, 13], [7, 8], [5, 7]]); TRI(x, '#4a3a60', [[11, 13], [7, 8], [9, 7]]); R(x, '#4a3a60', 2, 5, 10, 3); R(x, '#6a5a80', 6, 2, 2, 3); },
    music: x => { E(x, '#6fd8ff', 4, 11, 3, 2.5); R(x, '#6fd8ff', 6, 2, 2, 10); R(x, '#6fd8ff', 6, 2, 7, 3); R(x, '#3f8fff', 11, 4, 2, 5); E(x, '#6fd8ff', 11, 9, 2.5, 2); },
    sound: x => { R(x, '#cfd6ee', 1, 5, 3, 4); TRI(x, '#cfd6ee', [[4, 4], [8, 1], [8, 13]]); TRI(x, '#cfd6ee', [[4, 10], [8, 13], [8, 8]]); R(x, '#cfd6ee', 4, 5, 4, 4); L(x, '#6fd8ff', 10, 4, 11, 4); L(x, '#6fd8ff', 11, 5, 11, 9); L(x, '#6fd8ff', 10, 10, 11, 10); L(x, '#6fd8ff', 12, 2, 13, 2); L(x, '#6fd8ff', 13, 3, 13, 11); },
    monitor: x => { R(x, '#cfd6ee', 0, 1, 14, 9); R(x, '#3a3f66', 1, 2, 12, 7); R(x, '#6fd8ff', 2, 3, 10, 5); R(x, '#fff', 3, 3, 3, 1); R(x, '#8a93a8', 5, 10, 4, 2); R(x, '#cfd6ee', 3, 12, 8, 1); },
    globe: x => { E(x, '#3f8fff', 7, 7, 6, 6); E(x, '#4fd86a', 5, 5, 2.5, 2); E(x, '#4fd86a', 9, 9, 2.5, 3); R(x, '#4fd86a', 4, 8, 2, 2); L(x, '#9fd0ff', 7, 1, 7, 13); R(x, '#9fd0ff', 1, 7, 12, 1); R(x, '#fff', 4, 3, 2, 1); },
    pad: x => { R(x, '#8a93a8', 1, 4, 12, 7); R(x, '#cfd6ee', 2, 3, 10, 7); R(x, '#cfd6ee', 0, 6, 3, 5); R(x, '#cfd6ee', 11, 6, 3, 5); R(x, '#3a3f66', 3, 5, 3, 1); R(x, '#3a3f66', 4, 4, 1, 3); R(x, '#e0322f', 9, 4, 2, 2); R(x, '#3f8fff', 8, 6, 2, 2); R(x, '#4fd86a', 10, 6, 2, 2); },
    back: x => { TRI(x, '#ffffff', [[1, 7], [8, 1], [8, 13]]); R(x, '#ffffff', 8, 4, 5, 6); },
    pause: x => { R(x, '#ffffff', 3, 2, 3, 10); R(x, '#ffffff', 8, 2, 3, 10); },
    door: x => { R(x, '#a8692f', 1, 1, 7, 12); R(x, '#c98a4a', 1, 1, 7, 2); R(x, '#6b3a19', 2, 3, 5, 9); E(x, '#ffd23f', 6, 8, 1, 1); L(x, '#ff6a5a', 9, 7, 13, 7, 2); TRI(x, '#ff6a5a', [[11, 3], [14, 7], [11, 11]]); },
    bolt: x => { L(x, '#ffee66', 8, 0, 3, 7, 3); L(x, '#ffee66', 3, 7, 10, 7, 2); L(x, '#ffee66', 10, 7, 5, 14, 3); R(x, '#fff', 7, 1, 1, 3); },
    shield: x => { R(x, '#3f8fff', 2, 1, 10, 7); TRI(x, '#3f8fff', [[2, 8], [12, 8], [7, 13]]); R(x, '#6fd8ff', 2, 1, 10, 1); R(x, '#ffd23f', 6, 3, 2, 7); R(x, '#ffd23f', 4, 5, 6, 2); R(x, '#1d4aa0', 11, 2, 1, 6); },
    magnet: x => { E(x, '#e0322f', 7, 8, 6, 6); E(x, 'rgba(0,0,0,1)', 7, 8, 2.5, 2.5); x.clearRect(0, 8, 14, 1); R(x, '#fff', 1, 9, 3, 4); R(x, '#fff', 10, 9, 3, 4); R(x, '#cfd6ee', 1, 12, 3, 2); R(x, '#cfd6ee', 10, 12, 3, 2); },
    skull: x => { E(x, '#f2eedc', 7, 6, 5.5, 5); R(x, '#f2eedc', 4, 9, 6, 4); R(x, OUT, 3, 5, 3, 3); R(x, OUT, 8, 5, 3, 3); R(x, OUT, 6, 8, 2, 1); R(x, OUT, 5, 11, 1, 2); R(x, OUT, 7, 11, 1, 2); R(x, OUT, 9, 11, 1, 2); },
    check: x => { L(x, '#4fd86a', 2, 7, 5, 11, 3); L(x, '#4fd86a', 5, 11, 12, 2, 3); },
    plus: x => { R(x, '#4fd86a', 5, 2, 4, 10); R(x, '#4fd86a', 2, 5, 10, 4); R(x, '#b0ffb8', 5, 2, 1, 10); },
    life: x => { const h = (ox, oy, c) => { R(x, c, ox + 1, oy, 3, 2); R(x, c, ox + 6, oy, 3, 2); R(x, c, ox, oy + 1, 10, 3); R(x, c, ox + 1, oy + 4, 8, 1); R(x, c, ox + 2, oy + 5, 6, 1); R(x, c, ox + 3, oy + 6, 4, 1); R(x, c, ox + 4, oy + 7, 2, 1); }; h(1, 1, '#ff3b4a'); R(x, '#ffb0b8', 2, 2, 2, 2); R(x, '#4fd86a', 9, 8, 5, 2); R(x, '#4fd86a', 11, 6, 1, 6); },
    heartup: x => { const h = (ox, oy, c) => { R(x, c, ox + 1, oy, 3, 2); R(x, c, ox + 6, oy, 3, 2); R(x, c, ox, oy + 1, 10, 3); R(x, c, ox + 1, oy + 4, 8, 1); R(x, c, ox + 2, oy + 5, 6, 1); R(x, c, ox + 3, oy + 6, 4, 1); R(x, c, ox + 4, oy + 7, 2, 1); }; h(2, 3, '#ffd23f'); R(x, '#fff3a0', 3, 4, 2, 2); R(x, '#fff', 6, 0, 2, 4); R(x, '#fff', 5, 1, 4, 2); },
    home: x => { TRI(x, '#e0322f', [[0, 7], [7, 0], [14, 7]]); R(x, '#f2e0b8', 2, 7, 10, 6); R(x, '#6b3a19', 6, 9, 3, 4); },
    restart: x => { E(x, '#ffffff', 7, 7, 5.5, 5.5); E(x, 'rgba(0,0,0,1)', 7, 7, 3, 3); x.clearRect(7, 2, 7, 4); TRI(x, '#ffffff', [[8, 0], [14, 4], [8, 7]]); },
    arrowL: x => { TRI(x, '#ffffff', [[3, 7], [11, 1], [11, 13]]); },
    arrowR: x => { TRI(x, '#ffffff', [[11, 7], [3, 1], [3, 13]]); },
    sword: x => { L(x, '#6fd8ff', 3, 11, 12, 2, 3); L(x, '#e8fbff', 4, 10, 12, 2, 1); L(x, '#ffd23f', 1, 6, 6, 11, 2); L(x, '#6b3a19', 0, 13, 3, 10, 2); },
    scroll: x => { R(x, '#f2e0b8', 2, 2, 10, 10); R(x, '#c9b888', 2, 11, 10, 1); R(x, '#a89868', 0, 1, 14, 2); R(x, '#a89868', 0, 11, 14, 2); R(x, '#6b3a19', 4, 5, 6, 1); R(x, '#6b3a19', 4, 7, 5, 1); R(x, '#6b3a19', 4, 9, 6, 1); },
    flag: x => { R(x, '#cfd4e0', 2, 1, 2, 13); R(x, '#d8262f', 4, 2, 8, 6); R(x, '#ff7a7a', 4, 2, 8, 1); },
    fullscreen: x => { [[1, 1, 1], [9, 1, 2], [1, 9, 3], [9, 9, 4]].forEach(([px, py, k]) => { R(x, '#fff', px, py, 4, 1); R(x, '#fff', px + (k % 2 ? 0 : 3), py, 1, 4); R(x, '#fff', px, py + 3, 4, 1); }); },
    x2: x => { OP.Font.draw(x, 'X2', 1, 4, { scale: 2, color: '#ffd23f', edge: OUT }); }
  };
  A.icon = function (name) {
    if (icoCache[name]) return icoCache[name];
    const [c, x] = mk(14, 14);
    if (IC[name]) IC[name](x);
    else if (name === 'coin') x.drawImage(A.items().coin[0], 1, 1);
    else if (name === 'gem') x.drawImage(A.items().gem[0], 1, 1);
    else if (name === 'heart') x.drawImage(A.heart(true), 2, 3);
    const o = (name === 'x2' || name === 'coin' || name === 'gem' || name === 'heart') ? c : outline(c);
    icoCache[name] = o; return o;
  };
  A.url = (c) => c.toDataURL();
  A.iconURL = (name) => urlCache['i' + name] || (urlCache['i' + name] = A.icon(name).toDataURL());
  A.swordIcon = function (id) {
    const sw = OP.SWORDS.find(s => s.id === id) || OP.SWORDS[0];
    const k = 'sw' + id; if (urlCache[k]) return urlCache[k];
    const [c, x] = mk(16, 16);
    L(x, sw.col[2], 3, 12, 13, 2, 4); L(x, sw.col[1], 3, 12, 13, 2, 3); L(x, sw.col[0], 4, 11, 12, 3, 1);
    L(x, '#ffd23f', 1, 7, 8, 14, 2); L(x, '#6b3a19', 0, 15, 3, 12, 2); R(x, sw.col[0], 13, 1, 2, 2);
    return (urlCache[k] = outline(c).toDataURL());
  };
  A.heroHead = function (charId, skinId) {
    const k = 'hh' + charId + skinId; if (urlCache[k]) return urlCache[k];
    const f = A.hero(charId, skinId, 'blue').idle.f[0];
    const [c, x] = mk(26, 22); x.drawImage(f, 12, 0, 26, 22, 0, 0, 26, 22);
    return (urlCache[k] = c.toDataURL());
  };
  A.heroHeadCanvas = function (charId, skinId) { const f = A.hero(charId, skinId, 'blue').idle.f[0]; const [c, x] = mk(26, 22); x.drawImage(f, 12, 0, 26, 22, 0, 0, 26, 22); return c; };
  A.skinIcon = (skinId, charId) => A.heroHead(charId || 'rowan', skinId);
  A.worldThumb = function (w) {
    const k = 'wt' + w; if (urlCache[k]) return urlCache[k];
    const layers = A.background(w), [c, x] = mk(160, 90);
    layers.forEach(l => { x.drawImage(l.c, 0, 140, 512, 130, 0, 0, 512 * .5, 65 * .5 * 1.38 + 0); });
    // simple: redraw scaled
    x.clearRect(0, 0, 160, 90);
    layers.forEach((l, i) => { x.drawImage(l.c, 120, 40, 340, 230, 0, 0, 160, 108); });
    const T = A.tiles(w);
    for (let i = 0; i < 10; i++) { x.drawImage(i % 3 === 0 ? T.top[0] : T.top[1], i * 16, 74); }
    for (let i = 0; i < 10; i++) x.drawImage(T.fill[i % 3], i * 16, 90 - 0, 16, 0.01);
    x.drawImage(A.decor(w).tree2, 20, 74 - A.decor(w).tree2.height + 2);
    x.drawImage(A.decor(w).bush, 100, 74 - 11);
    return (urlCache[k] = c.toDataURL());
  };
})(window.OP = window.OP || {});
