/* OUTPOST: PIXEL QUEST - 5x7 bitmap font + logo renderer (all original) */
(function (OP) {
  'use strict';
  const G = {
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110',
    C: '01111 10000 10000 10000 10000 10000 01111', D: '11110 10001 10001 10001 10001 10001 11110',
    E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
    G: '01111 10000 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001',
    I: '11111 00100 00100 00100 00100 00100 11111', J: '00111 00010 00010 00010 00010 10010 01100',
    K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
    M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001',
    O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000',
    Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
    S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100',
    U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100',
    W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001',
    Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
    0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
    2: '01110 10001 00001 00010 00100 01000 11111', 3: '01110 10001 00001 00110 00001 10001 01110',
    4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
    6: '01110 10000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
    8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00001 01110',
    '.': '00000 00000 00000 00000 00000 01100 01100', ':': '00000 01100 01100 00000 01100 01100 00000',
    '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00001 00110 00100 00000 00100',
    '+': '00000 00100 00100 11111 00100 00100 00000', '-': '00000 00000 00000 11111 00000 00000 00000',
    '/': '00001 00001 00010 00100 01000 10000 10000', '%': '11001 11010 00010 00100 01000 01011 10011',
    "'": '00100 00100 00000 00000 00000 00000 00000', '•': '00000 00000 01110 01110 01110 00000 00000',
    ',': '00000 00000 00000 00000 01100 00100 01000', '*': '00000 10101 01110 11111 01110 10101 00000',
    ' ': '00000 00000 00000 00000 00000 00000 00000'
  };
  const glyph = {};
  for (const k in G) glyph[k] = G[k].split(' ');
  const cache = new Map();

  function norm(s) {
    return String(s).toUpperCase()
      .replace(/[ÁÀÂÄ]/g, 'A').replace(/[ÉÈÊË]/g, 'E').replace(/[ÍÌÎÏ]/g, 'I').replace(/[ÓÒÔÖ]/g, 'O').replace(/[ÚÙÛÜ]/g, 'U')
      .replace(/Ñ/g, 'N').replace(/Ç/g, 'C').replace(/[¡]/g, '!').replace(/[¿]/g, '?').replace(/x/g, 'X');
  }
  /* width in px (font units * scale) */
  function width(text, scale) { return norm(text).length * 6 * (scale || 1) - (scale || 1); }

  /* returns cached canvas containing the text in colour (+1px shadow / outline) */
  function render(text, scale, color, edge) {
    const key = text + '|' + scale + '|' + color + '|' + (edge || '');
    let c = cache.get(key);
    if (c) return c;
    const s = norm(text), pad = edge ? scale : 0;
    const w = width(s, scale) + pad * 2 + (edge ? scale : 0), h = 7 * scale + pad * 2 + (edge ? scale : 0);
    c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = h;
    const x = c.getContext('2d');
    const pass = (col, ox, oy) => {
      x.fillStyle = col;
      let cx = pad + ox;
      for (const ch of s) {
        const g = glyph[ch] || glyph['?'];
        for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r][q] === '1') x.fillRect(cx + q * scale, pad + oy + r * scale, scale, scale);
        cx += 6 * scale;
      }
    };
    if (edge) {
      const d = scale;
      [[-d, 0], [d, 0], [0, -d], [0, d], [-d, -d], [d, d], [-d, d], [d, -d]].forEach(o => pass(edge, o[0], o[1]));
      pass(edge, 0, d); pass(edge, d, d);
    }
    pass(color, 0, 0);
    if (cache.size > 400) cache.clear();
    cache.set(key, c);
    return c;
  }
  /* draw text to ctx. opts: scale, color, edge, align ('l','c','r') */
  function draw(ctx, text, x, y, o) {
    o = o || {};
    const sc = o.scale || 1;
    text = String(text);
    if (!OP.hasLatin() && /[^\x00-\x7f]/.test(text) && !/[À-ÿ¡¿•]/.test(text)) {
      ctx.save(); ctx.font = 'bold ' + (7 * sc + 2) + 'px sans-serif'; ctx.textBaseline = 'top';
      ctx.textAlign = o.align === 'c' ? 'center' : o.align === 'r' ? 'right' : 'left';
      if (o.edge) { ctx.fillStyle = o.edge; ctx.fillText(text, x + 1, y + 1); }
      ctx.fillStyle = o.color || '#fff'; ctx.fillText(text, x, y); ctx.restore(); return;
    }
    const c = render(text, sc, o.color || '#ffffff', o.edge);
    const off = o.edge ? sc : 0;
    let dx = x - off;
    if (o.align === 'c') dx = Math.round(x - (c.width) / 2);
    else if (o.align === 'r') dx = Math.round(x - c.width + off);
    ctx.drawImage(c, dx, y - off);
  }
  OP.Font = { draw, width, render };

  /* ---------- LOGO (OUTPOST / PIXEL QUEST) ---------- */
  OP.makeLogo = function (scale) {
    scale = scale || 6;
    const t1 = 'OUTPOST', s1 = scale, s2 = Math.max(2, Math.round(scale / 2.2));
    const w1 = width(t1, s1), w2 = width('PIXEL QUEST', s2);
    const W = Math.max(w1, w2) + 40, H = 7 * s1 + 7 * s2 + 70;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const ox = Math.round((W - w1) / 2), oy = 34;
    // text mask canvas
    const mk = (col) => render(t1, s1, col);
    // extrusion (dark purple depth)
    const depth = Math.round(s1 * 0.9);
    for (let i = depth; i > 0; i--) x.drawImage(mk(i > depth / 2 ? '#2a1458' : '#3a1c7a'), ox + i, oy + i);
    // outline (thick dark)
    const o = render(t1, s1, '#160a33');
    for (let dx = -s1; dx <= s1; dx += s1) for (let dy = -s1; dy <= s1; dy += s1) x.drawImage(o, ox + dx, oy + dy);
    // gradient fill: teal-cyan top to gold bottom, clip to glyph via source-in
    const f = document.createElement('canvas'); f.width = w1 + 4; f.height = 7 * s1;
    const fx = f.getContext('2d');
    fx.drawImage(mk('#fff'), 0, 0);
    fx.globalCompositeOperation = 'source-in';
    const g = fx.createLinearGradient(0, 0, 0, f.height);
    g.addColorStop(0, '#8ff7ff'); g.addColorStop(0.45, '#3fc6ff'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff8a1c');
    fx.fillStyle = g; fx.fillRect(0, 0, f.width, f.height);
    x.drawImage(f, ox, oy);
    // highlight stripe
    x.globalAlpha = .5; x.fillStyle = '#fff'; x.fillRect(ox, oy + 1, w1, s1 > 4 ? 2 : 1); x.globalAlpha = 1;
    // sub title
    const ox2 = Math.round((W - w2) / 2), oy2 = oy + 7 * s1 + depth + 8;
    const o2 = render('PIXEL QUEST', s2, '#160a33');
    for (let dx = -s2; dx <= s2; dx += s2) for (let dy = -s2; dy <= s2; dy += s2) x.drawImage(o2, ox2 + dx, oy2 + dy);
    x.drawImage(render('PIXEL QUEST', s2, '#ffffff'), ox2, oy2);
    // emblem: tower banner above the title (original crest: crossed swords + tower)
    const cx = W / 2, cy = 16;
    const p = (px, py, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(cx + px), Math.round(cy + py), w, h); };
    const u = Math.max(2, Math.round(s1 / 3));
    // tower
    p(-3 * u, -2 * u, 6 * u, 5 * u, '#160a33');
    p(-2 * u, -1 * u, 4 * u, 4 * u, '#9aa3c0'); p(-2 * u, -1 * u, 4 * u, u, '#d6dcf2'); p(-u / 2, u, u, 2 * u, '#2a1458');
    [-3, -1, 1].forEach(i => p(i * u, -3 * u, u, u, '#9aa3c0'));
    // flag
    p(0, -5 * u, Math.max(1, u / 2), 2 * u, '#160a33'); p(u / 2, -5 * u, 2 * u, u, '#ff4a4a');
    // swords
    for (let i = 0; i < 6; i++) { p(-8 * u - i * 0 + i * u * .7, -3 * u + i * u * .7, u, u, i < 4 ? '#6fd8ff' : '#ffd23f'); p(8 * u - i * u * .7 - u, -3 * u + i * u * .7, u, u, i < 4 ? '#6fd8ff' : '#ffd23f'); }
    return c;
  };
})(window.OP = window.OP || {});
