/* OUTPOST: PIXEL QUEST - game engine: physics, player, combat, rendering, HUD, level flow */
(function (OP) {
  'use strict';
  const T = OP.T, TL = OP.TILE, A = OP.Art, Ents = OP.Ents;
  const STRIP = 1024;
  const G = OP.Game = {
    canvas: null, ctx: null, running: false, state: 'none', W: 480, H: 270, quality: 'high'
  };
  const sgn = v => v < 0 ? -1 : 1;
  const rectHit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  G.init = function (canvas) { this.canvas = canvas; this.ctx = canvas.getContext('2d', { alpha: false }); this.ctx.imageSmoothingEnabled = false; };
  G.resize = function (W, H) { this.W = W; this.H = H; this.canvas.width = W; this.canvas.height = H; this.ctx.imageSmoothingEnabled = false; this.vig = null; };
  G.sfx = n => OP.Audio.sfx(n);

  /* ---------------- tiles ---------------- */
  G.tile = function (tx, ty) { if (tx < 0 || tx >= this.cols) return 3; if (ty < 0 || ty >= this.rows) return 0; return this.tiles[ty * this.cols + tx]; };
  G.isSolid = function (tx, ty) { const v = this.tile(tx, ty); return v === 1 || v === 3 || v === 5 || v === 6 || v === 7 || v === 12; };
  G.solidPx = function (px, py) { return this.isSolid(Math.floor(px / T), Math.floor(py / T)); };
  G.oneway = function (px, py) { return this.tile(Math.floor(px / T), Math.floor(py / T)) === 4 && (py % T) < 6; };

  G.move = function (b) {
    b.hitX = false; b.hitY = false;
    if (b.vx) {
      b.x += b.vx;
      const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - .01) / T), y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - .01) / T);
      outer: for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.isSolid(tx, ty)) {
        if (b.vx > 0) b.x = tx * T - b.w; else b.x = (tx + 1) * T;
        b.hitX = true; if (b.isPlayer) b.vx = 0; break outer;
      }
      if (b.x < 0) { b.x = 0; b.hitX = true; } const mx = this.cols * T - b.w; if (b.x > mx) { b.x = mx; b.hitX = true; }
    }
    const prevBottom = b.y + b.h; b.onGround = false;
    b.y += b.vy;
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - .01) / T), y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - .01) / T);
    let landed = false;
    outer2: for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const v = this.tile(tx, ty);
      if (v === 1 || v === 3 || v === 5 || v === 6 || v === 7 || v === 12) {
        if (b.vy > 0) { b.y = ty * T - b.h; landed = true; b.hitY = true; b.vy = 0; }
        else if (b.vy < 0) { b.y = (ty + 1) * T; b.hitY = true; b.vy = 0; if (b.isPlayer) this.bump(tx, ty); }
        break outer2;
      } else if (v === 4 && b.vy >= 0 && !b.drop && prevBottom <= ty * T + 1 && b.y + b.h > ty * T) {
        b.y = ty * T - b.h; landed = true; b.hitY = true; b.vy = 0; break outer2;
      }
    }
    if (b.useP && b.vy >= 0 && !landed) {
      for (const pl of this.platforms) if (b.x + b.w > pl.x + 1 && b.x < pl.x + pl.w - 1 && prevBottom <= pl.y + 2 && b.y + b.h >= pl.y && !b.drop) { b.y = pl.y - b.h; b.vy = 0; landed = true; b.ride = pl; b.hitY = true; break; }
    }
    if (landed) b.onGround = true; else if (b.ride) b.ride = null;
  };

  G.bump = function (tx, ty) {
    const v = this.tile(tx, ty);
    if (v === TL.Q) {
      this.tiles[ty * this.cols + tx] = TL.USED; this.redrawTile(tx, ty);
      this.bumps.push({ tx, ty, t: 0 });
      this.sfx('block');
      const r = OP.Rand.next();
      if (r < .12) this.pickups.push({ k: 'heart', x: tx * T + 3, y: ty * T - 12, w: 10, h: 8, vy: -2.5, vx: 0, pop: 20, phys: true });
      else if (r < .2) this.pickups.push({ k: 'gem', x: tx * T + 2, y: ty * T - 14, w: 12, h: 12, vy: -3, vx: 0, pop: 20, phys: true });
      else { const n = 1 + (OP.Rand.next() < .5 ? 1 : 0); for (let i = 0; i < n; i++) this.popCoin(tx * T + 8 + i * 4, ty * T - 6, (i - .5) * 1, -4); }
      this.part(tx * T + 8, ty * T, 5, '#ffd23f', 1.4);
    } else this.sfx('bump');
  };
  G.popCoin = function (x, y, vx, vy) { this.pickups.push({ k: 'coin', x: x - 5, y: y - 5, w: 10, h: 10, vx: vx || 0, vy: vy || -3.5, v: 1, pop: 16, phys: true, t: Math.random() * 8 }); };
  G.breakTile = function (tx, ty) {
    if (this.tile(tx, ty) === TL.CRATE) {
      this.tiles[ty * this.cols + tx] = 0; this.redrawTile(tx, ty);
      this.part(tx * T + 8, ty * T + 8, 10, '#c98a4a', 2); this.part(tx * T + 8, ty * T + 8, 4, '#6b3a19', 1.6); this.sfx('block'); OP.stat('blocks');
      const n = 1 + ((OP.Rand.next() * 2) | 0); for (let i = 0; i < n; i++) this.popCoin(tx * T + 8, ty * T + 4, (OP.Rand.next() - .5) * 2, -3.5);
      if (OP.Rand.next() < .08) this.pickups.push({ k: 'heart', x: tx * T + 3, y: ty * T, w: 10, h: 8, vy: -2.5, vx: 0, pop: 20, phys: true });
    }
  };

  /* ---------------- helper API used by entities ---------------- */
  G.proj = function (kind, x, y, vx, vy, o) { this.projs.push(Ents.makeProj(this, kind, x, y, vx, vy, o)); if (o && o.ground) { const p = this.projs[this.projs.length - 1]; p.y = y - p.h / 2; } };
  G.zone = function (kind, x, y, w, h, tele, act) { this.zones.push(Ents.makeZone(this, kind, x, y, w, h, tele, act)); };
  G.addEnemy = function (k, x, y) { const e = Ents.makeEnemy(this, k, x, y); this.enemies.push(e); return e; };
  G.shake = function (n) { if (this.quality !== 'low') this.shk = Math.max(this.shk, n); };
  G.part = function (x, y, n, col, sp) {
    const q = this.quality === 'low' ? .4 : this.quality === 'medium' ? .7 : 1;
    n = Math.ceil(n * q); if (this.parts.length > 260) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = (.3 + Math.random()) * (sp || 1.5); this.parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - .6, life: 18 + Math.random() * 18, max: 36, col, s: Math.random() < .4 ? 2 : 1 }); }
  };
  G.toast = function (text, col) { this.toasts.push({ text, t: 0, col: col || '#fff' }); if (this.toasts.length > 3) this.toasts.shift(); };
  G.text = function (x, y, text, col) { this.texts.push({ x, y, text, t: 0, col: col || '#ffd23f' }); };

  /* ---------------- level start ---------------- */
  G.start = function (w, l, di) {
    const D = OP.D(), S = D.settings;
    this.w = w; this.l = l; this.di = di; this.D = OP.DIFFS[di]; this.world = OP.WORLDS[w];
    this.quality = S.gfx;
    const lvl = this.lvl = OP.Level.gen(w, l, di);
    this.cols = lvl.cols; this.rows = lvl.rows; this.tiles = lvl.tiles;
    this.enemies = []; this.pickups = []; this.projs = []; this.zones = []; this.parts = []; this.platforms = []; this.chests = []; this.checks = []; this.traps = []; this.lavaballs = [];
    this.bumps = []; this.toasts = []; this.texts = []; this.boss = null; this.goal = null; this.waterfalls = [];
    this.qList = []; this.fakeList = [];
    for (let y = 0; y < this.rows; y++) for (let x = 0; x < this.cols; x++) { const v = this.tiles[y * this.cols + x]; if (v === TL.FAKE) this.fakeList.push({ tx: x, ty: y }); }
    lvl.ents.forEach(e => {
      switch (e.t) {
        case 'coin': this.pickups.push({ k: 'coin', x: e.x - 5, y: e.y - 5, w: 10, h: 10, v: e.v || 1, t: Math.random() * 8, base: true }); break;
        case 'gem': this.pickups.push({ k: 'gem', x: e.x - 6, y: e.y - 6, w: 12, h: 12, t: Math.random() * 8, base: true }); break;
        case 'enemy': this.addEnemy(e.k, e.x, e.y); break;
        case 'chest': this.chests.push({ x: e.x - 8, y: e.y - 14, w: 16, h: 14, open: false, secret: e.secret }); break;
        case 'check': this.checks.push({ x: e.x, y: e.y, on: false, w: 16, h: 32 }); break;
        case 'goal': this.goal = { x: e.x, y: e.y, locked: e.locked, w: 28, h: 64 }; break;
        case 'mplat': this.platforms.push({ x: e.x, y: e.y, w: e.w, h: 8, ax: e.ax, a: e.a, b: e.b, spd: e.spd, dir: 1, dx: 0, dy: 0 }); break;
        case 'trap': this.traps.push({ x: e.x, y: e.y, k: e.k, t: OP.Rand.next() * 100 | 0, off: e.off || 0, state: 0 }); break;
        case 'lavaball': this.lavaballs.push({ x: e.x, y0: e.y, y: e.y, vy: 0, t: (OP.Rand.next() * 120) | 0, st: 'wait' }); break;
        case 'boss': this.boss = Ents.makeBoss(this, e.k, e.x, e.y); break;
      }
    });
    lvl.decor.forEach(d => { if (d.k === 'waterfall') this.waterfalls.push(d); });
    this.coinTotal = lvl.totalCoins;
    // player
    const ch = OP.CHARS.find(c => c.id === D.equip.char) || OP.CHARS[0], sk = D.equip.skin, sw = OP.SWORDS.find(s => s.id === D.equip.sword) || OP.SWORDS[0];
    const maxH = Math.max(2, this.D.hearts + ch.hp + (D.heartUp || 0));
    const p = this.p = { isPlayer: true, useP: true, w: 10, h: 14, x: lvl.spawn.x - 5, y: lvl.spawn.y - 14, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, buf: 0, jumps: 0, runT: 0,
      atkT: 0, atkCd: 0, swing: 0, inv: 0, hurtT: 0, hearts: maxH, maxH, lives: this.D.lives, dead: false, deadT: 0, anim: 0, animT: 0, ch, skin: sk, sw, djT: 0, ride: null, drop: false, jumpCut: false,
      speedT: 0, magnetT: 0, doubleT: 0, shield: 0, lastSafe: { x: lvl.spawn.x - 5, y: lvl.spawn.y - 14 }, safeT: 0, spawn: { x: lvl.spawn.x - 5, y: lvl.spawn.y - 14 } };
    // boosts & lives from inventory
    if (D.inv.lives > 0) { p.lives += D.inv.lives; D.inv.lives = 0; }
    POWERS_USE(p, D);
    OP.Save.touch();
    this.hero = A.hero(ch.id, sk, sw.id);
    // stats for the run
    this.run = { coins: 0, gems: 0, kills: 0, secrets: 0, chests: 0, time: 0, livesLost: 0, dmgTaken: false, flawless: true, stomp: 0 };
    this.checkpoint = null; this.state = 'intro'; this.stateT = 0; this.t = 0; this.shk = 0; this.fade = 1; this.flash = 0; this.hint = 0; this.bossIntro = 0; this.armoredHint = false;
    this.cam = { x: 0, y: 0 }; this.camSnap();
    this.tiles_art = A.tiles(w); this.dec = A.decor(w); this.bgLayers = A.background(w); this.buildStrips();
    this.weather = this.makeWeather();
    this.running = true; this.paused = false; this.accum = 0; this.last = performance.now();
    OP.Input.reset();
    OP.Audio.music(w);
    this.hintText = OP.Save.data.progress['0-0'] ? '' : (this.touchMode ? '' : OP.t('hint_kbd'));
    if (!OP.anyProgress() && w === 0 && l === 0) this.hint = 420;
    if (lvl.arena) { lvl.arena.started = false; lvl.arena.closed = false; }
  };
  function POWERS_USE(p, D) {
    ['speed', 'shield', 'magnet', 'double'].forEach(id => {
      if (D.loadout[id] && D.inv[id] > 0) {
        D.inv[id]--; const pw = OP.POWERS.find(q => q.id === id);
        if (id === 'speed') p.speedT = pw.dur; if (id === 'magnet') p.magnetT = pw.dur; if (id === 'double') p.doubleT = pw.dur; if (id === 'shield') p.shield = 2;
      }
    });
  }

  /* ---------------- prerendered tile layers ---------------- */
  G.buildStrips = function () {
    const n = Math.ceil(this.cols * T / STRIP), H = this.rows * T;
    this.backS = []; this.tileS = [];
    for (let i = 0; i < n; i++) {
      const [b] = A.mk(STRIP, H), [t] = A.mk(STRIP, H);
      this.backS.push(b); this.tileS.push(t);
    }
    const TS = A.tiles(this.w), dec = A.decor(this.w);
    this.lvl.decor.forEach(d => {
      if (d.k === 'waterfall') return;
      let spr = d.k === 'flower' ? dec.flowers[d.v || 0] : d.k === 'sign' ? A.decor(0).f1 : dec[d.k]; if (!spr) return;
      const x0 = Math.round(d.x - spr.width / 2), y0 = Math.round(d.y - spr.height + 1);
      for (let i = 0; i < n; i++) {
        const sx = i * STRIP; if (x0 + spr.width < sx || x0 > sx + STRIP) continue;
        (d.front ? this.tileS[i] : this.backS[i]).getContext('2d').drawImage(spr, x0 - sx, y0);
      }
    });
    for (let ty = 0; ty < this.rows; ty++) for (let tx = 0; tx < this.cols; tx++) this.drawTileTo(tx, ty, false);
    // dynamic blocks list
    this.qList = []; for (let ty = 0; ty < this.rows; ty++) for (let tx = 0; tx < this.cols; tx++) if (this.tiles[ty * this.cols + tx] === TL.Q) this.qList.push({ tx, ty });
  };
  G.drawTileTo = function (tx, ty, clear) {
    const v = this.tiles[ty * this.cols + tx], si = Math.floor(tx * T / STRIP), cv = this.tileS[si]; if (!cv) return;
    const x = cv.getContext('2d'), ox = tx * T - si * STRIP, oy = ty * T, TS = this.tiles_art || A.tiles(this.w);
    if (clear) x.clearRect(ox, oy - 8, T, T + 8);
    if (v === 0 || v === TL.Q || v === TL.FAKE || v === TL.FLUID) return;
    const vr = (tx * 7 + ty * 13) % 3;
    const solid = (a, b) => this.isSolid(a, b) || this.tile(a, b) === TL.FAKE;
    if (v === TL.GROUND || v === TL.SLICK) {
      const up = solid(tx, ty - 1) ;
      let img = up ? TS.fill[vr] : (v === TL.SLICK ? TS.slick : TS.top[vr]);
      x.drawImage(img, ox, oy);
      if (!solid(tx - 1, ty)) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(ox, oy + (up ? 0 : 4), 1, up ? 16 : 12); x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(ox + 1, oy + (up ? 0 : 4), 1, up ? 16 : 12); }
      if (!solid(tx + 1, ty)) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(ox + 15, oy + (up ? 0 : 4), 1, up ? 16 : 12); }
      if (!solid(tx, ty + 1)) { x.fillStyle = 'rgba(0,0,0,.3)'; x.fillRect(ox, oy + 15, 16, 1); x.fillStyle = this.world.sky[0] === '#26080f' ? '#2b1818' : A.TS[this.w].fill[1]; for (let k = 0; k < 4; k++) { x.fillRect(ox + k * 4 + 1, oy + 16, 2, 3 + ((tx + k) % 3)); x.fillRect(ox + k * 4 + 2, oy + 16 + 3, 1, 2 + ((tx * 3 + k) % 3)); } }
    } else if (v === TL.BLOCK) x.drawImage(TS.block, ox, oy);
    else if (v === TL.ONEWAY) x.drawImage(TS.plank, ox, oy);
    else if (v === TL.USED) x.drawImage(TS.used, ox, oy);
    else if (v === TL.CRATE) x.drawImage(TS.crate, ox, oy);
    else if (v === TL.SPIKE) x.drawImage(TS.spikeO, ox - 1, oy - 1);
  };
  G.redrawTile = function (tx, ty) { this.drawTileTo(tx, ty, true); };

  /* ---------------- weather ---------------- */
  G.makeWeather = function () {
    const n = this.quality === 'low' ? 0 : this.quality === 'medium' ? 14 : 30, a = [];
    for (let i = 0; i < n; i++) a.push({ x: Math.random() * 700, y: Math.random() * 300, s: .5 + Math.random(), p: Math.random() * 6 });
    return a;
  };

  G.camSnap = function () { const p = this.p; this.cam.x = Math.max(0, Math.min(this.cols * T - this.W, p.x - this.W / 2)); this.cam.y = Math.max(0, Math.min(this.rows * T - this.H, p.y - this.H * .6)); };

  /* ---------------- main loop ---------------- */
  G.frame = function (now) {
    if (!this.running) return;
    let dt = now - this.last; this.last = now; if (dt > 100) dt = 100;
    if (!this.paused) {
      this.accum += dt;
      let steps = 0;
      while (this.accum >= 1000 / 60 && steps < 4) { this.update(); this.accum -= 1000 / 60; steps++; }
      if (steps === 4) this.accum = 0;
    }
    this.render();
  };
  G.pause = function () { if (!this.running || this.paused || this.state === 'over' || this.state === 'complete') return; this.paused = true; OP.Input.reset(); OP.UI.showPause(); };
  G.resume = function () { this.paused = false; this.last = performance.now(); this.accum = 0; OP.Input.reset(); };
  G.stop = function () { this.running = false; this.paused = false; OP.Input.reset(); OP.Save.flush(); };

  /* ---------------- update ---------------- */
  G.update = function () {
    const I = OP.Input; I.pollPad();
    if (I.pausePressed && (this.state === 'play' || this.state === 'intro')) { I.endFrame(); this.pause(); return; }
    this.t++; this.stateT++;
    const p = this.p;
    if (this.fade > 0 && this.state !== 'win') this.fade = Math.max(0, this.fade - .04);
    if (this.hint > 0) this.hint--;
    if (this.state === 'intro') { if (this.stateT > 70) { this.state = 'play'; this.stateT = 0; } }
    if (this.state === 'play' || this.state === 'intro' || this.state === 'dead') this.run.time += 1 / 60;
    // platforms
    this.platforms.forEach(pl => {
      const ox = pl.x, oy = pl.y;
      if (pl.ax === 'x') { pl.x += pl.dir * pl.spd; if (pl.x > pl.b) { pl.x = pl.b; pl.dir = -1; } if (pl.x < pl.a) { pl.x = pl.a; pl.dir = 1; } }
      pl.dx = pl.x - ox; pl.dy = pl.y - oy;
    });
    this.updatePlayer(I);
    if (this.state !== 'win') {
      this.enemies.forEach(e => { if (Math.abs(e.x - (this.cam.x + this.W / 2)) < this.W + 160 || e.k === 'bat' && e.st === 'swoop') { Ents.updateEnemy(this, e); } });
      this.enemies = this.enemies.filter(e => !e.dead);
      if (this.boss) this.updateBossFlow();
      this.projs.forEach(pr => Ents.updateProj(this, pr)); this.projs = this.projs.filter(pr => !pr.dead);
      this.zones.forEach(z => Ents.updateZone(this, z)); this.zones = this.zones.filter(z => !z.dead);
      this.traps.forEach(tr => { if (Math.abs(tr.x - p.x) < this.W) Ents.updateTrap(this, tr); });
      this.lavaballs.forEach(lb => this.updateLava(lb));
      this.checkContacts();
    }
    this.updatePickups();
    // particles, texts, bumps
    this.parts.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += .06; q.life--; }); this.parts = this.parts.filter(q => q.life > 0);
    this.texts.forEach(q => { q.t++; q.y -= .4; }); this.texts = this.texts.filter(q => q.t < 50);
    this.toasts.forEach(q => q.t++); this.toasts = this.toasts.filter(q => q.t < 110);
    this.bumps.forEach(b => b.t++); this.bumps = this.bumps.filter(b => b.t < 8);
    if (this.shk > 0) this.shk = Math.max(0, this.shk - .4);
    if (this.flash > 0) this.flash--;
    this.updateCamera();
    // goal & state transitions
    if (this.state === 'play') this.checkGoal();
    if (this.state === 'win') this.updateWin();
    if (this.state === 'dead' && p.deadT > 85) this.afterDeath();
    I.endFrame();
  };

  G.updateLava = function (lb) {
    lb.t++;
    if (lb.st === 'wait') { if (lb.t > 150 && Math.abs(lb.x - this.p.x) < 220) { lb.st = 'rise'; lb.vy = -8.2; lb.t = 0; this.sfx('fire'); } if (lb.t > 400) lb.t = 0; }
    else { lb.vy += .24; lb.y += lb.vy; if (lb.y >= lb.y0 && lb.vy > 0) { lb.y = lb.y0; lb.st = 'wait'; lb.t = 0; this.part(lb.x, lb.y0, 6, '#ff9a2f', 1.5); } else if (lb.t % 3 === 0) this.part(lb.x, lb.y, 1, '#ffb52e', .5); }
  };

  /* ---- player ---- */
  G.updatePlayer = function (I) {
    const p = this.p, D = this.D, ch = p.ch, sw = p.sw, sd = OP.D().settings;
    p.anim++;
    if (p.dead) { p.deadT++; p.vy = Math.min(7, p.vy + .3); p.y += p.vy; p.x += p.vx; p.vx *= .96; return; }
    if (this.state === 'win') return;
    if (p.inv > 0) p.inv--; if (p.hurtT > 0) p.hurtT--;
    if (p.speedT > 0) p.speedT--; if (p.magnetT > 0) p.magnetT--; if (p.doubleT > 0) p.doubleT--;
    const frozen = this.state === 'intro' && false;
    let dir = (I.right ? 1 : 0) - (I.left ? 1 : 0);
    if (p.hurtT > 8) dir = 0;
    const spdMul = ch.speed * (p.speedT > 0 ? 1.28 : 1);
    const slick = this.slickUnder(p);
    if (dir !== 0) { p.face = dir; p.runT = Math.min(60, p.runT + 1); } else p.runT = 0;
    const run = p.runT > 22, maxS = (run ? 2.05 : 1.5) * spdMul;
    const acc = p.onGround ? (slick ? .14 : .3) : .2, fr = p.onGround ? (slick ? .06 : .3) : .03;
    if (dir !== 0) { if (Math.abs(p.vx) < maxS || sgn(p.vx) !== dir) p.vx += dir * acc; if (Math.abs(p.vx) > maxS && p.onGround) p.vx -= sgn(p.vx) * .2; }
    else { if (Math.abs(p.vx) <= fr) p.vx = 0; else p.vx -= sgn(p.vx) * fr; }
    // jump
    if (p.onGround) { p.coyote = 6; p.jumps = 0; } else if (p.coyote > 0) p.coyote--;
    if (I.jumpPressed) p.buf = 7; else if (p.buf > 0) p.buf--;
    p.drop = false;
    if (p.buf > 0) {
      if (I.down && p.onGround && this.tileUnderIsOneway(p)) { p.drop = true; p.y += 2; p.onGround = false; p.buf = 0; p.coyote = 0; p.jumps = 1; }
      else if (p.coyote > 0) { p.vy = -6.1 * ch.jump; p.coyote = 0; p.buf = 0; p.jumps = 1; p.jumpCut = true; p.ride = null; this.sfx('jump'); this.part(p.x + 5, p.y + 14, 3, '#fff', .8); }
      else if (sd.dj && p.jumps === 1 && !p.onGround) { p.vy = -5.5 * ch.jump * (ch.id === 'zeph' ? 1.08 : 1); p.jumps = 2; p.buf = 0; p.djT = 18; p.jumpCut = false; this.sfx('djump'); OP.stat('dj'); for (let i = 0; i < 6; i++) this.parts.push({ x: p.x + 5 + (i - 2.5) * 3, y: p.y + 14, vx: (i - 2.5) * .3, vy: .8, life: 14, max: 14, col: '#bfe8ff', s: 2 }); }
    }
    if (I.down && !p.onGround) p.drop = true; // pass through platforms while holding down in air
    if (p.jumpCut && !I.jumpHeld && p.vy < -2.4) { p.vy *= .55; p.jumpCut = false; }
    if (p.vy >= 0) p.jumpCut = false;
    if (p.djT > 0) p.djT--;
    p.vy = Math.min(7.2, p.vy + .32);
    // carry by platform
    if (p.ride) { p.x += p.ride.dx; p.y = p.ride.y - p.h + 0; }
    // attack
    if (p.atkCd > 0) p.atkCd--;
    const atkLen = Math.round(18 / (ch.atk * sw.spd));
    if (I.atkPressed && p.atkCd <= 0 && p.atkT <= 0) { p.atkT = atkLen; p.atkLen = atkLen; p.atkCd = atkLen + 1; p.swing++; this.sfx('slash'); if (p.onGround && dir === 0) p.vx += p.face * .8; }
    if (p.atkT > 0) { p.atkT--; const prog = 1 - p.atkT / p.atkLen; if (prog > .3 && prog < .85) this.swordHit(); }
    this.move(p);
    if (p.hitY && p.vy === 0 && !p.onGround) { /* head bump handled in move */ }
    // lastSafe
    if (p.onGround && !p.ride) { p.safeT++; if (p.safeT > 12 && !this.nearHazard(p)) { p.lastSafe.x = p.x; p.lastSafe.y = p.y; } } else p.safeT = 0;
    // hazards: spikes & fluid & void
    const cx0 = Math.floor((p.x + 2) / T), cx1 = Math.floor((p.x + p.w - 2) / T), cy0 = Math.floor((p.y + 4) / T), cy1 = Math.floor((p.y + p.h - 1) / T);
    for (let ty = cy0; ty <= cy1; ty++) for (let tx = cx0; tx <= cx1; tx++) {
      const v = this.tile(tx, ty);
      if (v === TL.SPIKE && p.y + p.h > ty * T + 6) { this.hurtPlayer(1, p.x + p.w / 2, { spike: true }); }
    }
    if (!this.lvl.noFluid) { if (p.y + p.h > (this.rows - 2) * T + 6) this.fallDeath(); }
    else if (p.y > this.rows * T + 10) this.fallDeath();
    // arena gate trigger
    // (handled in updateBossFlow)
  };
  G.slickUnder = function (p) { if (!p.onGround) return false; const tx = Math.floor((p.x + p.w / 2) / T), ty = Math.floor((p.y + p.h + 1) / T); return this.tile(tx, ty) === TL.SLICK; };
  G.tileUnderIsOneway = function (p) { const ty = Math.floor((p.y + p.h + 1) / T); return this.tile(Math.floor((p.x + 2) / T), ty) === TL.ONEWAY || this.tile(Math.floor((p.x + p.w - 2) / T), ty) === TL.ONEWAY || !!p.ride; };
  G.nearHazard = function (p) {
    const tx = Math.floor((p.x + p.w / 2) / T), ty = Math.floor((p.y + p.h - 1) / T);
    for (let dx = -2; dx <= 2; dx++) { const v = this.tile(tx + dx, ty); if (v === TL.SPIKE) return true; }
    for (const e of this.enemies) if (Math.abs(e.x - p.x) < 32 && Math.abs(e.y - p.y) < 30) return true;
    for (const t of this.traps) if (Math.abs(t.x - p.x) < 20 && Math.abs(t.y - (p.y + p.h)) < 4) return true;
    // ground must extend at least 1 tile on both sides
    return !(this.isSolid(tx - 1, ty + 1) && this.isSolid(tx + 1, ty + 1));
  };

  /* sword */
  G.swordHit = function () {
    const p = this.p, reach = 24 + p.sw.reach, dmg = p.ch.dmg * p.sw.dmg;
    const r = { x: p.face > 0 ? p.x + p.w - 2 : p.x - reach + 2, y: p.y - 6, w: reach, h: p.h + 10 };
    this.enemies.forEach(e => { if (e.dead || e.swing === p.swing) return; if (rectHit(r, e)) { e.swing = p.swing; this.damageEnemy(e, dmg, p.face); } });
    const b = this.boss; if (b && b.active && !b.dying && b.inv <= 0 && rectHit(r, b)) { this.damageBoss(b, dmg, p.face, 12); }
    // tiles
    const x0 = Math.floor(r.x / T), x1 = Math.floor((r.x + r.w) / T), y0 = Math.floor(r.y / T), y1 = Math.floor((r.y + r.h) / T);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) { const v = this.tile(tx, ty); if (v === TL.CRATE) this.breakTile(tx, ty); else if (v === TL.Q && p.swing !== this.lastQ) { this.lastQ = p.swing; this.bump(tx, ty); } }
    this.chests.forEach(c => { if (!c.open && rectHit(r, c)) this.openChest(c); });
    this.projs.forEach(pr => { if (!pr.dead && (pr.kind === 'bone' || pr.kind === 'feather' || pr.kind === 'sand' || pr.kind === 'ice' || pr.kind === 'fire' || pr.kind === 'fireArc') && rectHit(r, pr)) { pr.dead = true; this.part(pr.x, pr.y, 5, '#fff', 1.5); this.sfx('hit'); } });
  };
  G.damageEnemy = function (e, dmg, dir) {
    e.hp -= dmg; e.hurtT = 8; e.kb = 10; e.kbx = dir * (e.k === 'armored' ? 1 : 2); if (!e.fly && e.vy > -2) e.vy = -2; e.hitFlag = true;
    this.sfx('hit'); this.part(e.x + e.w / 2, e.y + e.h / 2, 5, '#fff', 1.6);
    if (e.hp <= 0) this.killEnemy(e);
  };
  G.killEnemy = function (e) {
    if (e.dead) return; e.dead = true; this.run.kills++; OP.stat('kills'); this.sfx('kill');
    const col = A.enemy(e.k, this.w).f[0], cx = e.x + e.w / 2, cy = e.y + e.h / 2;
    this.part(cx, cy, 14, ['#fff', '#ffd23f', '#ff8a1c'][Math.floor(Math.random() * 3)], 2.4);
    const n = OP.ENDEF[e.k].coins; for (let i = 0; i < n; i++) this.popCoin(cx, cy, (OP.Rand.next() - .5) * 2.4, -3 - OP.Rand.next() * 1.5);
    if (OP.Rand.next() < .07) this.pickups.push({ k: 'heart', x: cx - 5, y: cy - 6, w: 10, h: 8, vy: -2.5, vx: 0, pop: 20, phys: true });
  };
  G.damageBoss = function (b, dmg, dir, inv) {
    b.hp -= dmg; b.hurtT = 8; b.inv = inv; this.sfx('hit'); this.part(b.x + b.w / 2, b.y + b.h / 2, 6, '#fff', 2);
    this.shake(1.5);
    if (b.hp <= 0 && b.dying <= 0) this.bossDown(b);
  };
  G.bossDown = function (b) {
    b.dying = 130; b.hp = 0; this.projs = []; this.zones = []; this.enemies.forEach(e => this.killEnemy(e));
    this.sfx('win'); this.flash = 12; this.shake(8); OP.Audio.music(null);
    this.toast(OP.t('boss_defeated'), '#ffd23f'); OP.stat('bosses');
    for (let i = 0; i < 22; i++) this.popCoin(b.x + b.w / 2 + (OP.Rand.next() - .5) * 40, b.y + b.h / 2, (OP.Rand.next() - .5) * 4, -4 - OP.Rand.next() * 3);
    this.pickups.push({ k: 'gem', x: b.x + b.w / 2 - 6, y: b.y + b.h / 2, w: 12, h: 12, vx: 0, vy: -5, pop: 30, phys: true });
    this.pickups.push({ k: 'gem', x: b.x + b.w / 2 + 8, y: b.y + b.h / 2, w: 12, h: 12, vx: 1, vy: -5, pop: 30, phys: true });
    this.pickups.push({ k: 'heart', x: b.x + b.w / 2 - 5, y: b.y + b.h / 2, w: 10, h: 8, vx: -1, vy: -5, pop: 30, phys: true });
    if (this.goal) this.goal.locked = false; this.run.bossKilled = true; setTimeout(() => { if (this.running && this.state === 'play') OP.Audio.music(this.w); }, 2500);
  };
  G.openChest = function (c) {
    c.open = true; this.sfx('chest'); this.run.chests++; OP.stat('chests');
    const n = c.secret ? 12 : 6; for (let i = 0; i < n; i++) this.popCoin(c.x + 8, c.y, (OP.Rand.next() - .5) * 3, -4 - OP.Rand.next() * 2);
    if (c.secret || OP.Rand.next() < .2) this.pickups.push({ k: 'gem', x: c.x + 2, y: c.y - 6, w: 12, h: 12, vx: 0, vy: -4.5, pop: 24, phys: true });
    if (OP.Rand.next() < .4) this.pickups.push({ k: 'heart', x: c.x + 3, y: c.y - 6, w: 10, h: 8, vx: 1, vy: -4, pop: 24, phys: true });
    this.part(c.x + 8, c.y, 14, '#ffd23f', 2); this.toast(OP.t('chest_open'), '#ffd23f');
  };

  /* hurt / death */
  G.hurtPlayer = function (dmg, srcx, o) {
    const p = this.p; if (p.dead || p.inv > 0 || this.state === 'win') return false;
    if (p.shield > 0) { p.shield--; p.inv = 50; this.sfx('hit'); this.part(p.x + 5, p.y + 7, 10, '#6fd8ff', 2); this.toast('SHIELD', '#6fd8ff'); return false; }
    p.hearts = Math.max(0, p.hearts - dmg); this.run.flawless = false; this.run.dmgTaken = true; p.inv = 90; p.hurtT = 18;
    p.vx = ((p.x + p.w / 2) < srcx ? -1 : 1) * 2.2; p.vy = (o && o.spike) ? -4.5 : -3.2; p.onGround = false; p.ride = null;
    this.sfx('hurt'); this.shake(3); this.part(p.x + 5, p.y + 7, 8, '#ff5a5a', 2);
    if (p.hearts <= 0) this.killPlayer();
    return true;
  };
  G.fallDeath = function () {
    const p = this.p; if (p.dead || this.state === 'win') return;
    this.run.flawless = false; this.run.dmgTaken = true; this.sfx('hurt');
    p.hearts -= 1; this.part(p.x + 5, Math.min(p.y + 14, (this.rows - 2) * T), 10, this.tiles_art ? '#9fd0ff' : '#fff', 2);
    if (p.hearts <= 0) { p.hearts = 0; this.killPlayer(); return; }
    p.x = p.lastSafe.x; p.y = p.lastSafe.y; p.vx = 0; p.vy = 0; p.inv = 110; p.hurtT = 0; p.ride = null; this.fade = .6; this.toast(OP.t('fall'), '#ffb0b0');
    this.camSnap();
  };
  G.killPlayer = function () {
    const p = this.p; if (p.dead) return;
    p.dead = true; p.deadT = 0; p.vy = -5; p.vx = -p.face * .6; p.lives--; this.run.livesLost++; this.run.flawless = false; this.state = 'dead'; this.stateT = 0;
    this.sfx('die'); OP.Audio.music(null); OP.stat('deaths');
  };
  G.afterDeath = function () {
    const p = this.p;
    if (p.lives <= 0) { this.state = 'over'; this.gameOver(); return; }
    // respawn
    const c = this.checkpoint || { x: this.lvl.spawn.x, y: this.lvl.spawn.y };
    p.dead = false; p.hearts = p.maxH; p.x = c.x - 5; p.y = c.y - 14; p.vx = p.vy = 0; p.inv = 130; p.ride = null; p.lastSafe = { x: p.x, y: p.y };
    this.state = 'play'; this.stateT = 0; this.fade = 1; this.camSnap(); OP.Audio.music(this.w);
    this.projs = []; this.zones = [];
    const ar = this.lvl.arena;
    if (ar && ar.started) { // reset boss fight
      for (let y = 0; y < ar.wallRows; y++) { this.tiles[y * this.cols + ar.gateCol] = 0; this.redrawTile(ar.gateCol, y); }
      ar.started = false; ar.closed = false; this.enemies = [];
      const e = this.lvl.ents.find(q => q.t === 'boss'); this.boss = Ents.makeBoss(this, e.k, e.x, e.y); this.bossIntro = 0;
    }
  };
  G.gameOver = function () { OP.Audio.sfx('lose'); this.bankStats(); OP.UI.onGameOver(this.summary(false)); };

  /* contacts */
  G.checkContacts = function () {
    const p = this.p; if (p.dead) return;
    const pb = { x: p.x + 1, y: p.y + 1, w: p.w - 2, h: p.h - 1 };
    for (const e of this.enemies) {
      if (e.dead || !rectHit(pb, e)) continue;
      const stomp = p.vy > .4 && (p.y + p.h) - e.y < 11;
      if (stomp) {
        if (e.nostomp) { p.vy = -4; this.sfx('hit'); this.part(p.x + 5, p.y + 14, 5, '#fff', 1.5); if (!this.armoredHint) { this.armoredHint = true; this.toast(OP.t('no_stomp'), '#ffd23f'); } }
        else { this.damageEnemy(e, 1.2, p.face); p.vy = OP.Input.jumpHeld ? -6.3 : -4.6; p.jumps = 1; this.sfx('stomp'); }
      } else if (e.hurtT <= 0 || true) { if (this.hurtPlayer(this.D.dmg, e.x + e.w / 2)) { e.hitFlag = true; } }
    }
    const b = this.boss;
    if (b && b.active && !b.dying && rectHit(pb, { x: b.x + 4, y: b.y + 4, w: b.w - 8, h: b.h - 6 })) {
      const stomp = p.vy > .5 && (p.y + p.h) - b.y < 12 && b.k !== 'frostgolem' && b.inv <= 0;
      if (stomp) { this.damageBoss(b, 1.5, p.face, 26); p.vy = -6.4; p.jumps = 1; this.sfx('stomp'); }
      else this.hurtPlayer(this.D.dmg, b.x + b.w / 2);
    }
    for (const pr of this.projs) if (!pr.dead && rectHit(pb, pr)) { if (this.hurtPlayer(pr.dmg, pr.x)) { pr.dead = true; this.part(pr.x, pr.y, 6, '#fff', 1.5); } }
    for (const z of this.zones) if (Ents.zoneActive(z) && rectHit(pb, z)) this.hurtPlayer(z.dmg, z.x + z.w / 2);
    for (const t of this.traps) if (Ents.trapUp(t) && rectHit(pb, { x: t.x - 7, y: t.y - 16, w: 14, h: 16 })) this.hurtPlayer(1, t.x, { spike: true });
    for (const lb of this.lavaballs) if (lb.st !== 'wait' && rectHit(pb, { x: lb.x - 5, y: lb.y - 5, w: 10, h: 10 })) this.hurtPlayer(1, lb.x);
    for (const c of this.chests) if (!c.open && rectHit(pb, c)) this.openChest(c);
    for (const c of this.checks) if (!c.on && Math.abs(p.x + 5 - c.x) < 14 && Math.abs(p.y + 14 - c.y) < 40) {
      c.on = true; this.checkpoint = { x: c.x, y: c.y }; this.sfx('checkpoint'); this.toast(OP.t('checkpoint'), '#6fff8a'); this.part(c.x, c.y - 24, 14, '#6fff8a', 2);
      if (p.hearts < p.maxH) p.hearts++;
    }
    // secrets
    this.lvl.secrets.forEach(s => {
      const inside = p.x + 5 > s.x0 && p.x + 5 < s.x1 && p.y + 7 > s.y0 && p.y + 7 < s.y1;
      s.reveal = inside;
      if (inside && !s.found) { s.found = true; this.run.secrets++; OP.stat('secrets'); this.toast(OP.t('secret_found'), '#b05cff'); this.sfx('powerup'); this.part(p.x + 5, p.y + 7, 16, '#e0b0ff', 2.2); }
    });
  };

  G.updatePickups = function () {
    const p = this.p, mag = p.magnetT > 0;
    for (const k of this.pickups) {
      if (k.dead) continue;
      k.t = (k.t || 0) + .25;
      if (k.phys) {
        if (k.pop > 0) k.pop--;
        k.vy += .22; k.x += k.vx; k.y += k.vy; k.vx *= .98;
        if (k.vy > 0 && (this.solidPx(k.x + k.w / 2, k.y + k.h) || this.oneway(k.x + k.w / 2, k.y + k.h))) { k.y = Math.floor((k.y + k.h) / T) * T - k.h; k.vy *= -.35; if (Math.abs(k.vy) < .6) { k.vy = 0; k.vx = 0; k.phys = false; } }
        if (this.solidPx(k.x + k.w / 2, k.y) ) { k.vy = Math.abs(k.vy); }
        if (k.y > this.rows * T) k.dead = true;
      }
      if (p.dead || (k.pop > 0 && k.pop > 8)) continue;
      const cx = k.x + k.w / 2, cy = k.y + k.h / 2, px = p.x + 5, py = p.y + 7;
      if (mag && k.k === 'coin' && Math.abs(cx - px) < 80 && Math.abs(cy - py) < 80 && !k.phys) { k.x += (px - cx) * .15; k.y += (py - cy) * .15; }
      if (Math.abs(cx - px) < 11 && Math.abs(cy - py) < 14) {
        k.dead = true;
        if (k.k === 'coin') { const v = (k.v || 1) * (p.doubleT > 0 ? 2 : 1); this.run.coins += 1; OP.D().coins += v; OP.stat('coins', 1); this.sfx('coin'); this.part(cx, cy, 3, '#ffd23f', 1); }
        else if (k.k === 'gem') { OP.D().gems++; this.run.gems++; this.sfx('gem'); this.part(cx, cy, 8, '#6fd8ff', 2); this.text(cx, cy - 8, '+1 GEM', '#6fd8ff'); }
        else if (k.k === 'heart') { if (p.hearts < p.maxH) p.hearts++; else p.maxH = p.maxH; this.sfx('powerup'); this.part(cx, cy, 8, '#ff5a6a', 2); this.text(cx, cy - 8, '+1', '#ff7a8a'); }
        OP.Save.touch();
      }
    }
    this.pickups = this.pickups.filter(k => !k.dead);
  };

  /* boss flow: arena trigger, intro, activation */
  G.updateBossFlow = function () {
    const b = this.boss, ar = this.lvl.arena, p = this.p;
    if (!b || !ar) return;
    if (!ar.started && p.x > ar.trig && !p.dead) {
      ar.started = true; ar.closed = true; this.bossIntro = 150;
      for (let y = 0; y < ar.wallRows; y++) { this.tiles[y * this.cols + ar.gateCol] = TL.BLOCK; this.redrawTile(ar.gateCol, y); this.part(ar.gateCol * T + 8, y * T + 8, 2, '#aaa', 1); }
      this.sfx('slam'); this.shake(6); OP.Audio.music('boss'); this.sfx('boss');
      if (p.x < (ar.gateCol + 1) * T + 4) p.x = (ar.gateCol + 1) * T + 4;
    }
    if (ar.started && this.bossIntro > 0) { this.bossIntro--; if (this.bossIntro === 0) b.active = true; }
    Ents.updateBoss(this, b);
    if (b.dead) { this.boss = null; this.bossDone = true; }
  };

  /* goal & win */
  G.checkGoal = function () {
    const g = this.goal, p = this.p; if (!g || g.locked || p.dead) return;
    if (Math.abs(p.x + 5 - g.x) < 18 && p.y + 14 > g.y - 60 && p.y < g.y) { this.state = 'win'; this.stateT = 0; this.sfx('win'); OP.Audio.music(null); p.vx = 0; p.runT = 0; this.winX = g.x; this.part(g.x, g.y - 30, 24, '#ffd23f', 3); }
  };
  G.updateWin = function () {
    const p = this.p; p.anim++;
    p.face = this.winX > p.x + 5 ? 1 : -1; p.vy = Math.min(7, p.vy + .32); const d = this.winX - (p.x + 5);
    p.vx = Math.abs(d) > 2 ? sgn(d) * 1 : 0; this.move(p); p.runT = 1;
    if (this.stateT > 50) this.fade = Math.min(1, this.fade + .03);
    if (this.stateT > 105 && !this.finished) { this.finished = true; this.finish(); }
  };
  G.summary = function (win) {
    const r = this.run, D = this.D;
    const coinPct = this.coinTotal ? Math.min(1, r.coins / this.coinTotal) : 1;
    let stars = 0; if (win) { stars = 1; if (coinPct >= .7 || r.secrets > 0 && coinPct >= .5) stars = 2; if (stars === 2 && r.livesLost === 0) stars = 3; if (stars === 1 && r.livesLost === 0 && coinPct >= .4) stars = 2; }
    return { win, w: this.w, l: this.l, di: this.di, coins: r.coins, coinTotal: this.coinTotal, kills: r.kills, secrets: r.secrets, chests: r.chests, time: r.time, stars, livesLost: r.livesLost, flawless: r.flawless, gems: r.gems };
  };
  G.bankStats = function () { OP.stat('minutes', Math.round(this.run.time / 60 * 10) / 10); OP.Save.save(); };
  G.finish = function () {
    const sum = this.summary(true), D = OP.D(), key = this.w + '-' + this.l, first = !OP.isDone(this.w, this.l);
    const bonus = Math.round((25 + this.w * 10 + this.l * 6 + sum.stars * 15) * this.D.coin * (first ? 1.5 : 1));
    D.coins += bonus; sum.bonus = bonus;
    let bossGems = 0; if (OP.isBoss(this.l) && first) { bossGems = 2; D.gems += bossGems; } sum.bossGems = bossGems;
    const old = D.progress[key] || {};
    const pr = D.progress[key] = { done: true, stars: Math.max(old.stars || 0, sum.stars), bestTime: old.bestTime ? Math.min(old.bestTime, sum.time) : sum.time, bestCoins: Math.max(old.bestCoins || 0, sum.coins), diff: Math.max(old.diff || 0, this.di) };
    sum.newBest = !old.bestTime || sum.time < old.bestTime - .01 || sum.stars > (old.stars || 0);
    if (first) OP.stat('levels'); if (sum.flawless) OP.stat('noDamage'); if (this.di === 3) OP.stat('nightmare');
    OP.stat('worlds', 0);
    D.last = { w: this.w, l: this.l, diff: this.di };
    OP.checkAch(); this.bankStats(); sum.first = first;
    this.state = 'complete'; OP.UI.onComplete(sum);
  };
  G.restart = function () { this.finished = false; this.start(this.w, this.l, this.di); };

  /* ---------------- camera ---------------- */
  G.updateCamera = function () {
    const p = this.p, ar = this.lvl.arena, W = this.W, H = this.H;
    let tx = p.x + 5 + p.face * 28 - W / 2, ty = p.y - H * .55;
    let minX = 0, maxX = this.cols * T - W;
    if (ar && ar.started) { const aw = ar.x1 - ar.x0; if (W >= aw) { minX = maxX = ar.x0 + aw / 2 - W / 2; } else { minX = ar.x0; maxX = ar.x1 - W; } }
    tx = Math.max(minX, Math.min(maxX, tx)); ty = Math.max(0, Math.min(this.rows * T - H, ty));
    this.cam.x += (tx - this.cam.x) * .12; this.cam.y += (ty - this.cam.y) * .1;
    if (this.state === 'dead') { /* hold */ }
  };

  /* ---------------- render ---------------- */
  G.render = function () {
    const c = this.ctx, W = this.W, H = this.H, cam = this.cam, p = this.p;
    let sx = 0, sy = 0; if (this.shk > 0) { sx = (Math.random() - .5) * this.shk * 2; sy = (Math.random() - .5) * this.shk * 2; }
    const cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sy);
    // background
    const layers = this.bgLayers, q = this.quality, t = this.t;
    const maxL = q === 'low' ? 3 : layers.length;
    for (let i = 0; i < layers.length; i++) {
      const l = layers[i]; if (q === 'low' && i > 0 && i < layers.length - 2 && (i % 2 === 0)) continue;
      const by = -Math.round(cy * (l.fixed || i === 0 ? .15 : .35)) ;
      if (i === 0) { c.drawImage(l.c, 0, by, A.BW, A.BH, 0, by, A.BW, A.BH); if (W > A.BW) c.drawImage(l.c, 0, by, A.BW, A.BH, A.BW, by, A.BW, A.BH); continue; }
      const off = -(((cx * l.f) % A.BW) + A.BW) % A.BW; const yy = by;
      for (let x = off; x < W; x += A.BW) c.drawImage(l.c, Math.round(x), yy);
    }
    if (q !== 'low') this.drawWeather(c, cx, 0);
    // back decor + waterfalls
    this.drawStrips(c, this.backS, cx, cy);
    this.drawWaterfalls(c, cx, cy);
    // tiles
    this.drawStrips(c, this.tileS, cx, cy);
    this.drawDynamicTiles(c, cx, cy);
    // entities
    const TS = this.tiles_art, items = A.items();
    c.save(); c.translate(-cx, -cy);
    this.checks.forEach(k => { const f = (k.on ? items.flagOn : items.flag)[(t >> 3) % 3]; c.drawImage(f, Math.round(k.x - 3), Math.round(k.y - 31)); });
    this.chests.forEach(k => { c.drawImage(k.open ? items.chestO : items.chestC, Math.round(k.x - 1), Math.round(k.y - (k.open ? 5 : 1))); if (!k.open && t % 90 < 6) { c.fillStyle = '#fff'; c.fillRect(Math.round(k.x + 3 + (t % 9)), Math.round(k.y + 1), 2, 2); } });
    if (this.goal) { const g = this.goal; const im = g.locked ? items.castleC : items.castleO; c.drawImage(im, Math.round(g.x - 29), Math.round(g.y - 71)); if (!g.locked && q !== 'low') { c.globalAlpha = .25 + Math.sin(t / 10) * .1; c.fillStyle = '#ffe9a0'; c.fillRect(Math.round(g.x - 7), Math.round(g.y - 22), 14, 22); c.globalAlpha = 1; } }
    this.platforms.forEach(pl => { for (let i = 0; i < pl.w / T; i++) c.drawImage(TS.plank, Math.round(pl.x + i * T), Math.round(pl.y - 1)); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(Math.round(pl.x), Math.round(pl.y + 5), pl.w, 2); });
    this.traps.forEach(tr => this.drawTrap(c, tr));
    this.lavaballs.forEach(lb => { if (lb.st !== 'wait') { c.drawImage(items.projectile.fire[(t >> 2) & 1], Math.round(lb.x - 6), Math.round(lb.y - 6), 12, 12); } else if (lb.t > 110) { c.fillStyle = '#ff9a2f'; c.fillRect(Math.round(lb.x - 1 + Math.sin(t) * 2), Math.round(lb.y0 - 2 - (lb.t % 6)), 2, 2); } });
    this.pickups.forEach(k => this.drawPickup(c, k, items));
    this.enemies.forEach(e => this.drawEnemy(c, e));
    if (this.boss) this.drawBoss(c, this.boss);
    this.zones.forEach(z => this.drawZone(c, z));
    this.projs.forEach(pr => this.drawProj(c, pr, items));
    this.drawPlayer(c);
    this.drawFakeWalls(c);
    this.parts.forEach(q2 => { c.globalAlpha = Math.min(1, q2.life / 14); c.fillStyle = q2.col; c.fillRect(Math.round(q2.x), Math.round(q2.y), q2.s, q2.s); }); c.globalAlpha = 1;
    this.texts.forEach(q2 => { OP.Font.draw(c, q2.text, Math.round(q2.x), Math.round(q2.y), { color: q2.col, edge: '#1b1030', align: 'c' }); });
    c.restore();
    // post
    if (q === 'high') this.drawVignette(c);
    if (this.flash > 0) { c.globalAlpha = this.flash / 14; c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    if (this.fade > 0) { c.globalAlpha = Math.min(1, this.fade); c.fillStyle = '#0a0614'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    this.drawHUD(c);
  };
  G.drawStrips = function (c, strips, cx, cy) {
    const W = this.W, H = this.H, rows = this.rows * T;
    const i0 = Math.max(0, Math.floor(cx / STRIP)), i1 = Math.min(strips.length - 1, Math.floor((cx + W) / STRIP));
    for (let i = i0; i <= i1; i++) {
      const sx = i * STRIP, from = Math.max(cx, sx), to = Math.min(cx + W, sx + STRIP);
      if (to <= from) continue;
      c.drawImage(strips[i], from - sx, cy, to - from, Math.min(H, rows - cy), from - cx, 0, to - from, Math.min(H, rows - cy));
    }
  };
  G.drawWaterfalls = function (c, cx, cy) {
    const w = this.w; if (w > 1) return; const col = w === 0 ? ['#6fd8ff', '#e8fbff', '#2b8fe0'] : ['#bfe8ff', '#ffffff', '#7ab8e8'];
    this.waterfalls.forEach(d => {
      if (d.x - cx > this.W + 40 || d.x - cx < -60) return;
      const x0 = Math.round(d.x - cx), y0 = Math.round(d.y0 - cy), y1 = Math.round(d.y1 - cy);
      c.fillStyle = col[2]; c.fillRect(x0 - 8, y0, 8, y1 - y0);
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? col[0] : col[1]; const off = (this.t * 2 + i * 7) % 16; for (let y = y0 - 16 + off; y < y1; y += 16) c.fillRect(x0 - 8 + i, Math.max(y0, y), 1, Math.min(8, y1 - Math.max(y0, y))); }
      c.fillStyle = col[1]; c.fillRect(x0 - 10, y1 - 2, 12, 2);
    });
  };
  G.drawDynamicTiles = function (c, cx, cy) {
    const TS = this.tiles_art, t = this.t, x0 = Math.max(0, Math.floor(cx / T)), x1 = Math.min(this.cols - 1, Math.floor((cx + this.W) / T));
    // fluid
    if (!this.lvl.noFluid) {
      const f = (t >> 3) & 3, yS = (this.rows - 2) * T - cy, yD = (this.rows - 1) * T - cy;
      for (let tx = x0; tx <= x1; tx++) if (this.tiles[(this.rows - 2) * this.cols + tx] === TL.FLUID) {
        c.drawImage(TS.fluidS[(f + tx) & 3], tx * T - cx, yS); c.drawImage(TS.fluidD[(f + tx) & 3], tx * T - cx, yD);
        if (this.w === 3 && this.quality !== 'low') { c.globalAlpha = .18; c.fillStyle = '#ff9a2f'; c.fillRect(tx * T - cx, yS - 10, T, 10); c.globalAlpha = 1; }
      }
    }
    // question blocks
    this.qList.forEach(q => {
      if (q.tx < x0 || q.tx > x1 || this.tiles[q.ty * this.cols + q.tx] !== TL.Q) return;
      let oy = 0; this.bumps.forEach(b => { if (b.tx === q.tx && b.ty === q.ty) oy = -Math.sin(b.t / 8 * Math.PI) * 5; });
      c.drawImage(TS.q[(t % 60 < 8) ? 1 : 0], q.tx * T - cx, q.ty * T - cy + Math.round(oy));
    });
    // bumped (used) blocks animate
    this.bumps.forEach(b => { if (this.tiles[b.ty * this.cols + b.tx] === TL.USED) { c.fillStyle = '#000'; } });
  };
  G.drawFakeWalls = function (c) {
    const TS = this.tiles_art, cx = this.cam.x, W = this.W;
    this.lvl.secrets.forEach(s => {
      if (s.fx0 * T < cx - 20 || s.fx0 * T > cx + W + 20) return;
      s.alpha = s.alpha === undefined ? 1 : s.alpha; s.alpha += ((s.reveal ? .12 : 1) - s.alpha) * .15;
      c.globalAlpha = s.alpha;
      for (let ty = s.fy0; ty <= s.fy1; ty++) { c.drawImage(TS.fill[(s.fx0 + ty) % 3], s.fx0 * T, ty * T); c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(s.fx0 * T, ty * T, 1, 16); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(s.fx0 * T + 1, ty * T, 1, 16); }
      c.globalAlpha = 1;
      if (!s.found && this.t % 70 < 4) { c.fillStyle = '#e0b0ff'; c.fillRect(s.fx0 * T + 4 + (this.t % 9), s.fy0 * T + 3 + (this.t % 7) * 2, 2, 2); }
    });
  };
  G.drawTrap = function (c, tr) {
    const st = tr.state || 0, t = this.tiles_art, sp = A.TS[this.w].spike, x = Math.round(tr.x), y = Math.round(tr.y);
    c.fillStyle = '#3a3040'; c.fillRect(x - 8, y - 2, 16, 2); c.fillStyle = '#6a5a70'; c.fillRect(x - 8, y - 2, 16, 1);
    if (Ents.trapUp(tr)) {
      const h = Math.min(16, (st - 100) * 2 + 4);
      if (this.w === 3) { c.fillStyle = '#e0402a'; c.fillRect(x - 5, y - h - 4, 10, h + 2); c.fillStyle = '#ff9a2f'; c.fillRect(x - 3, y - h - 6, 6, h + 2); c.fillStyle = '#ffee66'; c.fillRect(x - 1, y - h - 4, 2, h); }
      else for (let k = 0; k < 3; k++) { A.TRI(c, sp[1], [[x - 8 + k * 5.5, y - 2], [x - 5.5 + k * 5.5, y - h - 2], [x - 3 + k * 5.5, y - 2]]); A.TRI(c, sp[0], [[x - 7 + k * 5.5, y - 2], [x - 5.5 + k * 5.5, y - h - 1], [x - 5.5 + k * 5.5, y - 2]]); }
    } else if (Ents.trapWarn(tr)) { c.fillStyle = (this.t & 4) ? '#ff5a5a' : sp[1]; c.fillRect(x - 6, y - 5, 2, 3); c.fillRect(x - 1, y - 5, 2, 3); c.fillRect(x + 4, y - 5, 2, 3); }
    else { c.fillStyle = '#1b1030'; c.fillRect(x - 5, y - 3, 2, 1); c.fillRect(x, y - 3, 2, 1); c.fillRect(x + 5, y - 3, 2, 1); }
  };
  G.drawPickup = function (c, k, items) {
    const cx = this.cam.x, W = this.W; if (k.x < cx - 20 || k.x > cx + W + 20) return;
    if (k.k === 'coin') { c.drawImage(items.coin[Math.floor(k.t) & 3], Math.round(k.x - 1), Math.round(k.y - 1)); }
    else if (k.k === 'gem') { c.drawImage(items.gem[Math.floor(k.t) & 3], Math.round(k.x), Math.round(k.y + Math.sin(k.t) * 1)); }
    else if (k.k === 'heart') { c.drawImage(items.heart[0], Math.round(k.x - 1), Math.round(k.y - 1 + Math.sin(k.t) * 1)); }
  };
  G.drawEnemy = function (c, e) {
    const cx = this.cam.x, W = this.W; if (e.x < cx - 40 || e.x > cx + W + 40) return;
    let spr = A.enemy(e.k, this.w), img = spr.f[Math.floor(e.anim / (60 / spr.fps)) % spr.f.length];
    if (e.k === 'skeleton' && e.throwT > 0) img = spr.throw;
    if (e.k === 'slime' && !e.onGround) img = spr.f[2];
    if (e.hurtT > 0 && (e.hurtT & 2)) img = A.tinted(img, '#ffffff', .85);
    const flip = e.face < 0, mx = e.x + e.w / 2, by = e.y + e.h;
    c.save(); c.translate(Math.round(mx), 0); if (flip) c.scale(-1, 1);
    const wob = (e.st === 'wind') ? Math.sin(this.t * 2) * 1 : 0;
    c.drawImage(img, Math.round(-img.width / 2 + wob), Math.round(by - (img.height - 1))); c.restore();
    if (e.st === 'wind') OP.Font.draw(c, '!', Math.round(mx), Math.round(e.y - 12), { color: '#ff5a5a', edge: '#1b1030', align: 'c', scale: 1 });
    if (e.max > 1.5 && e.hp < e.max) { c.fillStyle = '#1b1030'; c.fillRect(Math.round(mx - 9), Math.round(e.y - 6), 18, 3); c.fillStyle = '#ff4a4a'; c.fillRect(Math.round(mx - 8), Math.round(e.y - 5), Math.max(0, 16 * e.hp / e.max), 1); }
  };
  G.drawBoss = function (c, b) {
    const spr = A.boss(b.k, b.hue), d = b.d;
    let img = (b.atk && spr.atk) ? spr.atk : spr.idle[Math.floor(b.anim / 10) % 4];
    if (b.hurtT > 0 && (b.hurtT & 2)) img = A.tinted(img, '#ffffff', .8);
    const alpha = b.k === 'dreadknight' && b.fade !== undefined ? b.fade : 1;
    if (b.dying > 0 && (b.dying & 4)) img = A.tinted(img, '#ffffff', .6);
    const hcx = b.x + b.w / 2, icx = d.ox + b.w / 2;
    c.save(); c.globalAlpha = alpha; c.translate(Math.round(hcx), Math.round(b.y - d.oy));
    if (b.face > 0) c.drawImage(img, Math.round(-icx), 0); else { c.scale(-1, 1); c.drawImage(img, Math.round(-icx), 0); }
    c.restore(); c.globalAlpha = 1;
    if (b.st === 'tele' || b.st === 'wind' && b.k === 'frostgolem') { if (this.t % 8 < 4) OP.Font.draw(c, '!', Math.round(hcx), Math.round(b.y - d.oy - 2), { color: '#ff5a5a', edge: '#1b1030', align: 'c', scale: 2 }); }
  };
  G.drawZone = function (c, z) {
    const act = Ents.zoneActive(z), x = Math.round(z.x), y = Math.round(z.y), cx = x + z.w / 2;
    if (!act) {
      const f = (this.t >> 2) & 1; c.fillStyle = f ? 'rgba(255,80,80,.55)' : 'rgba(255,200,80,.4)';
      if (z.kind === 'bolt') { c.fillRect(x + 6, y, 3, z.h); c.fillRect(x, y + z.h - 3, z.w, 3); }
      else c.fillRect(x, y + z.h - 3, z.w, 3);
      return;
    }
    const p = (z.t - z.tele) / z.act;
    if (z.kind === 'ice') { const h = Math.min(z.h, (z.t - z.tele + 1) * 9); A.TRI(c, '#7ab8e8', [[x, y + z.h], [cx, y + z.h - h], [x + z.w, y + z.h]]); A.TRI(c, '#e8fbff', [[x + 3, y + z.h], [cx, y + z.h - h + 3], [cx, y + z.h]]); }
    else if (z.kind === 'flame') { const h = z.h * Math.min(1, (z.t - z.tele + 3) / 6) * (1 - p * .2); c.fillStyle = '#e0402a'; c.fillRect(x, y + z.h - h, z.w, h); c.fillStyle = '#ff9a2f'; c.fillRect(x + 3, y + z.h - h + 4, z.w - 6, h - 4); c.fillStyle = '#ffee66'; c.fillRect(x + 8, y + z.h - h + 10, z.w - 16, h - 10); if (this.t % 3 === 0) this.part(cx, y + z.h - h, 1, '#ffb52e', 1); }
    else if (z.kind === 'bolt') { c.fillStyle = '#ffee66'; c.fillRect(x, y, z.w, z.h); c.fillStyle = '#fff'; c.fillRect(x + 4, y, z.w - 8, z.h); for (let k = 0; k < z.h; k += 16) { c.fillStyle = '#ffee66'; c.fillRect(x - 3 + ((k / 16 | 0) % 2) * 6, y + k, 4, 6); } }
  };
  G.drawProj = function (c, pr, items) {
    const arr = items.projectile[pr.spr] || items.projectile.fire; let img = arr[Math.floor(pr.t / 4) % arr.length];
    const x = Math.round(pr.x + pr.w / 2), y = Math.round(pr.y + pr.h / 2);
    if (pr.kind === 'tornado') { for (let i = 0; i < 6; i++) { const w = 4 + i * 2, ox = Math.sin(this.t / 3 + i) * 2; c.fillStyle = i % 2 ? '#c88a3a' : '#f2cf7a'; c.fillRect(Math.round(x - w / 2 + ox), y + 12 - i * 5, w, 4); } return; }
    c.save(); c.translate(x, y); if (pr.vx < 0 && pr.kind !== 'bone') c.scale(-1, 1); if (pr.kind === 'bone') c.rotate(pr.t / 4); else if (pr.kind === 'ice' || pr.kind === 'feather' || pr.kind === 'fire' || pr.kind === 'fireArc') c.rotate(Math.atan2(pr.vy, Math.abs(pr.vx) < .01 ? .01 : Math.abs(pr.vx))); c.drawImage(img, -img.width / 2, -img.height / 2);
    c.restore();
    if (this.quality !== 'low' && (pr.kind === 'fire' || pr.kind === 'orb')) { c.globalAlpha = .25; c.fillStyle = pr.kind === 'orb' ? '#b05cff' : '#ff9a2f'; c.fillRect(x - 6, y - 6, 12, 12); c.globalAlpha = 1; }
  };
  G.drawPlayer = function (c) {
    const p = this.p, H = this.hero; let a, fi;
    const atkP = p.atkT > 0 ? 1 - p.atkT / p.atkLen : -1;
    if (p.dead) { a = H.death; fi = Math.min(3, Math.floor(p.deadT / 7)); }
    else if (this.state === 'win') { a = p.vx !== 0 ? H.run : H.idle; fi = Math.floor(p.anim / (60 / a.fps)) % a.f.length; }
    else if (p.hurtT > 8) { a = H.hurt; fi = 0; }
    else if (atkP >= 0) { a = H.attack; fi = Math.min(4, Math.floor(atkP * 5)); }
    else if (!p.onGround) { if (p.djT > 0) { a = H.flip; fi = Math.floor(p.anim / 3) % 4; } else { a = p.vy < 0 ? H.jump : H.fall; fi = 0; } }
    else if (Math.abs(p.vx) > .3) { a = p.runT > 22 ? H.run : H.walk; fi = Math.floor(p.anim / (60 / a.fps)) % a.f.length; }
    else { a = H.idle; fi = Math.floor(p.anim / 15) % 4; }
    if (p.inv > 0 && !p.dead && (p.inv & 4) && p.hurtT === 0) return;
    const img = a.f[fi];
    c.save(); c.translate(Math.round(p.x + p.w / 2), 0); if (p.face < 0) c.scale(-1, 1);
    if (p.shield > 0) { c.globalAlpha = .35; c.fillStyle = '#6fd8ff'; c.beginPath(); c.arc(0, Math.round(p.y + 7), 12, 0, 6.3); c.fill(); c.globalAlpha = 1; }
    c.drawImage(img, -25, Math.round(p.y + p.h - 32));
    c.restore();
    if (p.speedT > 0 && this.t % 4 === 0) this.part(p.x + 5 - p.face * 5, p.y + 12, 1, '#ffee66', .5);
  };
  G.drawWeather = function (c, cx) {
    const W = this.W, H = this.H, k = this.world.weather, t = this.t;
    this.weather.forEach(w => {
      let x, y;
      if (k === 'snow') { x = (w.x + t * .3 * w.s + Math.sin(t / 40 + w.p) * 8 - cx * .2) % (W + 20); y = (w.y + t * .8 * w.s) % (H + 10); c.fillStyle = '#fff'; c.fillRect(Math.round((x + W + 20) % (W + 20)), Math.round(y), 2, 2); }
      else if (k === 'embers') { x = (w.x + Math.sin(t / 30 + w.p) * 10 - cx * .3) % (W + 20); y = H - ((w.y + t * .6 * w.s) % (H + 10)); c.fillStyle = w.p < 3 ? '#ff9a2f' : '#ffd23f'; c.fillRect(Math.round((x + W + 20) % (W + 20)), Math.round(y), 1, 2); }
      else if (k === 'leaves') { x = (w.x + t * .6 * w.s - cx * .3) % (W + 20); y = (w.y + t * .5 * w.s + Math.sin(t / 25 + w.p) * 6) % (H + 10); c.fillStyle = w.p < 3 ? '#7ae870' : '#e8c84a'; c.fillRect(Math.round((x + W + 20) % (W + 20)), Math.round(y), 3, 2); }
      else if (k === 'sand') { x = (w.x + t * 2.2 * w.s - cx * .5) % (W + 40); y = w.y % H; c.fillStyle = 'rgba(255,230,160,.5)'; c.fillRect(Math.round((x + W + 40) % (W + 40)), Math.round(y), 6, 1); }
      else if (k === 'wind') { x = (w.x + t * 2.5 * w.s - cx * .6) % (W + 40); y = w.y % H; c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(Math.round((x + W + 40) % (W + 40)), Math.round(y), 8, 1); }
      else { x = (w.x + Math.sin(t / 50 + w.p) * 12 - cx * .1) % (W + 20); y = (w.y - t * .15 * w.s) % (H + 10); c.fillStyle = 'rgba(200,170,255,.5)'; c.fillRect(Math.round((x + W + 20) % (W + 20)), Math.round((y + H + 10) % (H + 10)), 2, 2); }
    });
  };
  G.drawVignette = function (c) {
    const W = this.W, H = this.H;
    if (!this.vig || this.vig.width !== W) { const [v, x] = A.mk(W, H); const g = x.createRadialGradient(W / 2, H / 2, H * .45, W / 2, H / 2, W * .65); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,0,30,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H); this.vig = v; }
    c.drawImage(this.vig, 0, 0);
  };

  /* ---------------- HUD ---------------- */
  G.drawHUD = function (c) {
    const p = this.p, W = this.W, H = this.H, F = OP.Font, A2 = A, it = A.items();
    // panel
    c.fillStyle = 'rgba(14,8,40,.55)'; c.fillRect(2, 2, 40, 31); c.fillStyle = 'rgba(255,255,255,.15)'; c.fillRect(2, 2, 40, 1);
    c.drawImage(A.heroHeadCanvas(p.ch.id, p.skin), 4, 4);
    F.draw(c, 'X' + Math.max(0, p.lives), 8, 24, { color: '#fff', edge: '#1b1030' });
    // hearts
    const hf = A.hudHeart.full, he = A.hudHeart.empty;
    for (let i = 0; i < p.maxH; i++) c.drawImage(i < p.hearts ? hf : he, 46 + i * 11, 4);
    // power timers
    let px = 46;
    const ic = (n, t) => { c.drawImage(A.icon(n), px, 17, 12, 12); if (t !== null) { c.fillStyle = '#1b1030'; c.fillRect(px, 29, 12, 2); c.fillStyle = '#6fff8a'; c.fillRect(px, 29, Math.max(1, 12 * t), 2); } px += 15; };
    if (p.speedT > 0) ic('bolt', p.speedT / 1500); if (p.magnetT > 0) ic('magnet', p.magnetT / 1800); if (p.doubleT > 0) ic('x2', p.doubleT / 2400); if (p.shield > 0) ic('shield', null);
    // coins & gems (right, leave room for pause button)
    const D = OP.D(), rx = W - 46;
    c.fillStyle = 'rgba(14,8,40,.55)'; c.fillRect(rx - 62, 2, 62, 14); c.fillRect(rx - 62, 18, 62, 14);
    c.drawImage(A.icon('coin'), rx - 60, 1, 14, 14); F.draw(c, D.coins, rx - 4, 5, { color: '#fff', edge: '#1b1030', align: 'r' });
    c.drawImage(A.icon('gem'), rx - 60, 17, 14, 14); F.draw(c, D.gems, rx - 4, 21, { color: '#bfeaff', edge: '#1b1030', align: 'r' });
    // level label
    F.draw(c, OP.t(this.world.key) + ' ' + (this.w + 1) + '-' + (this.l + 1), W / 2, 4, { color: '#fff', edge: '#1b1030', align: 'c' });
    // boss bar
    const b = this.boss;
    if (b && (b.active || this.bossIntro > 0) && b.dying <= 0 || (b && b.dying > 0)) {
      const bw = Math.min(240, W - 100), bx = Math.round((W - bw) / 2), by = H - 22;
      c.fillStyle = '#1b1030'; c.fillRect(bx - 2, by - 2, bw + 4, 12); c.fillStyle = '#5a1f2a'; c.fillRect(bx, by, bw, 8);
      const frac = Math.max(0, b.hp / b.max); c.fillStyle = frac > .35 ? '#ff4a4a' : '#ff9a2f'; c.fillRect(bx, by, Math.round(bw * Math.min(1, this.bossIntro > 0 ? 1 - this.bossIntro / 150 : frac)), 8); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(bx, by, Math.round(bw * frac), 2);
      F.draw(c, b.d.name.toUpperCase(), W / 2, by - 12, { color: '#ffd23f', edge: '#1b1030', align: 'c' });
    }
    // banners
    if (this.state === 'intro' || (this.state === 'play' && this.stateT < 40 && false)) {
      const k = Math.min(1, this.stateT / 14), k2 = this.stateT > 55 ? 1 - (this.stateT - 55) / 15 : 1, a = Math.max(0, Math.min(k, k2));
      c.globalAlpha = a; c.fillStyle = 'rgba(14,8,40,.7)'; c.fillRect(0, H * .3, W, 44);
      F.draw(c, OP.t(this.world.key) + '  ' + (this.w + 1) + '-' + (this.l + 1), W / 2, H * .3 + 8, { color: '#ffd23f', edge: '#1b1030', align: 'c', scale: 3 });
      if (OP.isBoss(this.l)) F.draw(c, '- ' + OP.t('boss') + ' -', W / 2, H * .3 + 32, { color: '#ff7a7a', edge: '#1b1030', align: 'c' });
      c.globalAlpha = 1;
    }
    if (this.bossIntro > 20 && this.boss) { const a = Math.min(1, (150 - this.bossIntro) / 12, this.bossIntro / 20); c.globalAlpha = a; c.fillStyle = 'rgba(30,0,10,.65)'; c.fillRect(0, H * .35, W, 40); F.draw(c, (this.boss.name || this.boss.d.name).toUpperCase(), W / 2, H * .35 + 8, { color: '#ff5a5a', edge: '#1b1030', align: 'c', scale: 3 }); c.globalAlpha = 1; }
    // toasts
    this.toasts.forEach((q, i) => { const a = Math.min(1, q.t / 8, (110 - q.t) / 15); c.globalAlpha = Math.max(0, a); F.draw(c, q.text, W / 2, 40 + i * 14 + (q.t < 8 ? (8 - q.t) : 0), { color: q.col, edge: '#1b1030', align: 'c', scale: 2 }); c.globalAlpha = 1; });
    if (this.hint > 0 && this.hintText) { c.globalAlpha = Math.min(1, this.hint / 30); F.draw(c, this.hintText, W / 2, H - 14, { color: '#fff', edge: '#1b1030', align: 'c' }); c.globalAlpha = 1; }
    if (this.state === 'dead' && this.p.deadT > 30) { }
  };

  OP.loop = function (now) { requestAnimationFrame(OP.loop); if (OP.Game.running) OP.Game.frame(now); else if (OP.Menu && OP.Menu.active) OP.Menu.frame(now); };
})(window.OP = window.OP || {});
