/* OUTPOST: PIXEL QUEST - enemy AI, boss fights, projectiles, hazard zones */
(function (OP) {
  'use strict';
  const T = OP.T;
  const EN = {
    slime: { w: 12, h: 10, hp: 1, spd: .35, coins: 1 },
    mushroom: { w: 12, h: 13, hp: 2, spd: .55, coins: 2 },
    skeleton: { w: 10, h: 20, hp: 2, spd: .4, coins: 2 },
    bat: { w: 12, h: 10, hp: 1, spd: 1.2, coins: 1, fly: true },
    armored: { w: 12, h: 20, hp: 4, spd: .35, coins: 4, nostomp: true }
  };
  const BD = { // boss defs: hitbox size, image offset of hitbox (in 66x66 image), flying
    slimekingX: 0,
    slimeking: { w: 46, h: 38, ox: 10, oy: 26, name: 'Slime King' },
    frostgolem: { w: 40, h: 52, ox: 14, oy: 12, name: 'Frost Golem' },
    pharaoh: { w: 26, h: 50, ox: 20, oy: 6, fly: true, name: 'Sand Pharaoh' },
    lavadrake: { w: 54, h: 40, ox: 8, oy: 24, name: 'Lava Drake' },
    stormroc: { w: 40, h: 34, ox: 14, oy: 14, fly: true, name: 'Storm Roc' },
    dreadknight: { w: 28, h: 60, ox: 24, oy: 4, name: 'Dread Knight' }
  };
  OP.BOSSDEF = BD; OP.ENDEF = EN;
  const sgn = v => v < 0 ? -1 : 1;

  function makeEnemy(g, k, x, y) {
    const d = EN[k], D = g.D;
    const e = { k, w: d.w, h: d.h, x: x - d.w / 2, y: y - d.h, vx: 0, vy: 0, hp: d.hp * D.hp, max: d.hp * D.hp, face: OP.Rand.next() < .5 ? -1 : 1, t: (OP.Rand.next() * 60) | 0, st: 'walk', fly: !!d.fly, hurtT: 0, anim: OP.Rand.next() * 10, dead: false, home: y - d.h, nostomp: !!d.nostomp, onGround: false };
    if (k === 'slime') e.hopT = 60 + OP.Rand.next() * 60;
    if (k === 'bat') { e.st = 'hang'; e.y = y - d.h; e.bx = e.x; }
    if (k === 'skeleton') e.cd = 60 + OP.Rand.next() * 60;
    return e;
  }
  function edgeAhead(g, e, dist) {
    const fx = e.face > 0 ? e.x + e.w + dist : e.x - dist;
    return !g.solidPx(fx, e.y + e.h + 4) && !g.oneway(fx, e.y + e.h + 4);
  }
  function walk(g, e, spd) {
    e.vx = e.face * spd;
    if (e.hitX || (e.onGround && edgeAhead(g, e, 2))) { e.face *= -1; e.vx = e.face * spd; }
  }
  function updateEnemy(g, e) {
    const p = g.p, D = g.D, d = EN[e.k], spd = d.spd * D.spd;
    const dx = (p.x + p.w / 2) - (e.x + e.w / 2), dy = (p.y + p.h / 2) - (e.y + e.h / 2);
    e.anim += 1; if (e.hurtT > 0) e.hurtT--;
    if (e.k === 'bat') return updateBat(g, e, dx, dy, spd);
    if (e.kb > 0) { e.kb--; e.vx = e.kbx; } else
      switch (e.k) {
        case 'slime':
          if (e.onGround) {
            e.vx *= .6; e.t++;
            if (e.t > e.hopT) {
              e.t = 0; e.hopT = 55 + OP.Rand.next() * 60;
              if (Math.abs(dx) < 130 && OP.Rand.next() < .6) e.face = sgn(dx);
              if (edgeAhead(g, e, 10) || e.hitX) e.face *= -1;
              e.vy = -3.1; e.vx = e.face * (1 + spd * 1.2);
            }
          }
          break;
        case 'mushroom':
          if (e.st === 'walk') {
            walk(g, e, spd);
            if (Math.abs(dx) < 90 && Math.abs(dy) < 24 && e.onGround && sgn(dx) === e.face && e.cdc !== true) { e.st = 'wind'; e.t = 0; e.vx = 0; g.sfx('spawn'); }
          } else if (e.st === 'wind') { e.vx = 0; if (++e.t > 24) { e.st = 'charge'; e.t = 0; e.face = sgn(dx); } }
          else if (e.st === 'charge') { e.vx = e.face * 1.7 * D.spd; if (e.hitX || edgeAhead(g, e, 4)) { e.face *= -1; e.st = 'walk'; } if (++e.t > 50) { e.st = 'walk'; e.t = 0; } }
          break;
        case 'skeleton':
          e.cd--;
          if (Math.abs(dx) < 150 && Math.abs(dy) < 40) {
            e.face = sgn(dx); e.vx = 0;
            if (e.cd <= 0) { e.cd = 120 / Math.sqrt(D.spd); e.throwT = 14; g.sfx('spawn'); g.proj('bone', e.x + e.w / 2 + e.face * 6, e.y + 4, e.face * (1.5 * D.spd + Math.abs(dx) / 110), -3.2 - Math.min(1, Math.abs(dx) / 200), { dmg: 1 }); }
          } else walk(g, e, spd);
          if (e.throwT > 0) e.throwT--;
          break;
        case 'armored':
          if (e.st === 'walk') {
            walk(g, e, spd);
            if (Math.abs(dx) < 110 && Math.abs(dy) < 28 && e.onGround) { e.st = 'wind'; e.t = 0; e.face = sgn(dx); e.vx = 0; }
          } else if (e.st === 'wind') { e.vx = 0; if (++e.t > 32) { e.st = 'charge'; e.t = 0; g.sfx('spawn'); } }
          else if (e.st === 'charge') { e.vx = e.face * 1.7 * D.spd; if (e.hitX || edgeAhead(g, e, 4)) { e.st = 'rest'; e.t = 0; e.vx = 0; } if (++e.t > 46) { e.st = 'rest'; e.t = 0; } }
          else { e.vx = 0; if (++e.t > 40) { e.st = 'walk'; e.t = 0; } }
          break;
      }
    e.vy = Math.min(7, e.vy + .3);
    g.move(e);
    if (e.y > g.lvl.rows * T + 40) e.dead = true;
  }
  function updateBat(g, e, dx, dy, spd) {
    e.t++;
    const bob = Math.sin(e.anim / 14) * .35;
    if (e.st === 'hang') {
      e.vx *= .9; e.vy = bob; e.face = sgn(dx);
      if (Math.abs(dx) < 120 && Math.abs(dy) < 110 && e.t > 40) { e.st = 'swoop'; e.t = 0; g.sfx('spawn'); }
    } else if (e.st === 'swoop') {
      const m = Math.hypot(dx, dy) || 1, s = 1.25 * g.D.spd;
      e.vx += (dx / m * s - e.vx) * .06; e.vy += (dy / m * s + Math.sin(e.anim / 6) * .4 - e.vy) * .06; e.face = sgn(e.vx || dx);
      if (e.t > 130 || e.hitFlag) { e.st = 'back'; e.t = 0; e.hitFlag = false; }
    } else {
      const ty = e.home - 10, tx = e.bx;
      e.vx += (sgn(tx - e.x) * Math.min(1, Math.abs(tx - e.x) / 30) - e.vx) * .05; e.vy += ((ty - e.y) * .03 - e.vy) * .08;
      if (Math.abs(e.y - ty) < 6 && Math.abs(e.x - tx) < 12 || e.t > 150) { e.st = 'hang'; e.t = 0; }
    }
    if (e.kb > 0) { e.kb--; e.vx = e.kbx; }
    e.x += e.vx; e.y += e.vy;
    e.y = Math.max(8, e.y);
  }

  /* ---------- projectiles ---------- */
  const PD = {
    bone: { w: 6, h: 6, g: .12, life: 220, ter: true }, fire: { w: 7, h: 7, g: .0, life: 240, ter: true }, fireArc: { w: 7, h: 7, g: .14, life: 240, ter: true, spr: 'fire' },
    ice: { w: 8, h: 6, g: .09, life: 240, ter: true }, sand: { w: 7, h: 7, g: 0, life: 260, ter: true }, feather: { w: 8, h: 8, g: .03, life: 240, ter: true },
    orb: { w: 8, h: 8, g: 0, life: 360, ter: false, home: true }, wave: { w: 10, h: 14, g: 0, life: 130, ter: false }, shock: { w: 10, h: 10, g: 0, life: 170, ter: false },
    tornado: { w: 14, h: 28, g: 0, life: 230, ter: false }
  };
  function makeProj(g, kind, x, y, vx, vy, o) {
    const d = PD[kind];
    return Object.assign({ kind, spr: d.spr || kind, x: x - d.w / 2, y: y - d.h / 2, w: d.w, h: d.h, vx, vy, g: d.g, life: d.life, ter: d.ter, home: d.home, dmg: g.D.dmg, t: 0, hostile: true }, o || {});
  }
  function updateProj(g, p) {
    p.t++; p.life--;
    if (p.home && p.t < 260) { const q = g.p, tx = q.x + q.w / 2, ty = q.y + q.h / 2, a = Math.atan2(ty - (p.y + p.h / 2), tx - (p.x + p.w / 2)), cur = Math.atan2(p.vy, p.vx); let da = a - cur; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; const na = cur + Math.max(-.035, Math.min(.035, da)), s = Math.hypot(p.vx, p.vy); p.vx = Math.cos(na) * s; p.vy = Math.sin(na) * s; }
    p.vy += p.g; p.x += p.vx; p.y += p.vy;
    if (p.kind === 'wave' || p.kind === 'shock' || p.kind === 'tornado') { if (p.t % 4 === 0) g.part(p.x + p.w / 2, p.y + p.h, 1, p.kind === 'wave' ? '#b05cff' : p.kind === 'tornado' ? '#f2cf7a' : '#8af070', .6); }
    if (p.ter && g.solidPx(p.x + p.w / 2, p.y + p.h / 2)) { p.life = 0; g.part(p.x, p.y, 4, '#fff', 1); }
    if (p.life <= 0) p.dead = true;
  }

  /* ---------- zones (telegraphed hazards) ---------- */
  function makeZone(g, kind, x, y, w, h, tele, act) { return { kind, x, y, w, h, tele, act, t: 0, dmg: g.D.dmg }; }
  function updateZone(g, z) {
    z.t++;
    if (z.t === z.tele) { g.sfx(z.kind === 'bolt' ? 'zap' : z.kind === 'flame' ? 'fire' : 'slam'); if (z.kind === 'ice') g.shake(3); }
    if (z.t > z.tele + z.act) z.dead = true;
  }
  const zoneActive = z => z.t >= z.tele && z.t <= z.tele + z.act;

  /* ---------- traps ---------- */
  function updateTrap(g, tr) { tr.t++; tr.state = ((tr.t + (tr.off || 0)) % 160); }
  const trapUp = tr => tr.state >= 100;
  const trapWarn = tr => tr.state >= 70 && tr.state < 100;

  /* ---------- BOSSES ---------- */
  function makeBoss(g, k, x, y) {
    const d = BD[k], WD = OP.WORLDS[g.w], BF = OP.bossFor(g.w, g.l), nb = Math.max(1, WD.lv / 10), mult = nb > 1 ? .55 + .45 * (Math.floor(g.l / 10) + 1) / nb : 1;
    const max = Math.round(WD.hp * g.D.bossHp * mult);
    const b = { k, d, w: d.w, h: d.h, x: x - d.w / 2, y: y - d.h, vx: 0, vy: 0, hp: max, max, name: BF.name, hue: BF.hue, face: -1, st: 'idle', t: 0, n: 0, hurtT: 0, inv: 0, active: false, fly: !!d.fly, onGround: false, anim: 0, atk: false, dead: false, dying: 0, fade: 1 };
    b.hx = x; b.gy = y; // arena home
    if (b.fly) { b.y = y - 120; }
    return b;
  }
  const bx = b => b.x + b.w / 2, by = b => b.y + b.h / 2;
  function phase(b) { return b.hp < b.max * .35 ? 3 : b.hp < b.max * .67 ? 2 : 1; }
  function spawnMinion(g, kind, x, y) { g.addEnemy(kind, x, y); g.part(x, y - 8, 10, '#fff', 2); }
  function updateBoss(g, b) {
    const p = g.p, ar = g.lvl.arena, D = g.D, ph = phase(b);
    b.anim++; if (b.hurtT > 0) b.hurtT--; if (b.inv > 0) b.inv--;
    if (b.dying > 0) { b.dying--; b.vx = 0; if (b.dying % 5 === 0) { g.part(bx(b) + (Math.random() - .5) * b.w, by(b) + (Math.random() - .5) * b.h, 6, ['#ffd23f', '#ff8a1c', '#fff'][b.dying % 3], 2.5); g.sfx('hit'); g.shake(2); } if (b.fly) { b.vy = Math.min(5, b.vy + .1); b.y += b.vy; g.moveBodyNoClip && 0; } if (b.dying === 0) b.dead = true; return; }
    if (!b.active) { if (!b.fly) { b.vy += .4; g.move(b); } return; }
    const dx = (p.x + p.w / 2) - bx(b), faceP = sgn(dx), spd = D.spd, fast = ph === 3 ? .7 : ph === 2 ? .85 : 1;
    b.t++;
    const ground = b.gy - b.h;
    const L = ar.x0 + 16, Rr = ar.x1 - 16;
    switch (b.k) {
      case 'slimeking': {
        b.vy += .42;
        if (b.st === 'idle') { b.vx *= .8; b.face = faceP; if (b.t > 45 * fast) { b.st = 'jump'; b.t = 0; b.n++; const big = b.n % 3 === 0; b.vy = big ? -9.2 : -7.2; b.vx = faceP * (big ? Math.min(3.2, Math.abs(dx) / 28) : 2 + ph * .25) * spd; b.atk = true; g.sfx('jump'); } }
        else if (b.st === 'jump') { if (b.onGround && b.t > 8) { b.st = 'idle'; b.t = 0; b.vx = 0; b.atk = false; g.shake(5); g.sfx('slam'); g.part(bx(b), b.y + b.h, 14, '#8af070', 2.5);
            g.proj('shock', bx(b) - 20, b.y + b.h - 6, -1.8 * spd, 0, { ground: true }); g.proj('shock', bx(b) + 20, b.y + b.h - 6, 1.8 * spd, 0, { ground: true });
            if (ph >= 2 && g.enemies.filter(e => e.k === 'slime').length < 3 && b.n % 2 === 0) { spawnMinion(g, 'slime', bx(b) - 36, b.y + b.h); spawnMinion(g, 'slime', bx(b) + 36, b.y + b.h); } } }
        g.move(b); break;
      }
      case 'frostgolem': {
        b.vy += .4;
        if (b.st === 'idle') { b.face = faceP; b.vx = faceP * .55 * spd; if (b.t > 110 * fast) { b.st = (b.n++ % 2 && ph >= 2) ? 'ice' : 'wind'; b.t = 0; b.vx = 0; } }
        else if (b.st === 'wind') { b.vx = 0; b.atk = true; if (b.t === 55) { b.atk = false; g.shake(7); g.sfx('slam'); const px = p.x + p.w / 2, gy = b.gy; for (let i = -1; i <= 1; i++) g.zone('ice', px + i * 52 - 10, gy - 52, 20, 52, 36, 26); g.zone('ice', bx(b) + b.face * 40 - 10, gy - 52, 20, 52, 20, 24); } if (b.t > 90) { b.st = 'idle'; b.t = 0; } }
        else if (b.st === 'ice') { b.vx = 0; b.atk = true; if (b.t === 30 || b.t === 42 || b.t === 54) g.proj('ice', bx(b) + b.face * 16, b.y + 12, faceP * (2 + (b.t - 30) / 12 * .8), -3.4, { dmg: D.dmg }); if (b.t > 80) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        g.move(b); break;
      }
      case 'pharaoh': {
        const hover = ar.x0 + 0; const gy = b.gy;
        b.face = faceP;
        if (b.st === 'idle') {
          const tx = Math.max(L, Math.min(Rr, p.x + p.w / 2 - faceP * 110)); b.vx += ((tx - bx(b)) * .012 - b.vx) * .06;
          const ty = gy - b.h - 36 + Math.sin(b.anim / 24) * 10; b.vy += ((ty - b.y) * .05 - b.vy) * .1;
          if (b.t > 80 * fast) { const r = b.n++ % 3; b.st = r === 0 ? 'bolts' : r === 1 ? 'twister' : 'dash'; b.t = 0; }
        } else if (b.st === 'bolts') { b.vx *= .9; b.vy *= .9; b.atk = true; if (b.t % 16 === 0 && b.t < 60) { const n = ph >= 2 ? 5 : 3, a0 = Math.atan2((p.y + 8) - by(b), (p.x) - bx(b)); g.sfx('fire'); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .22; g.proj('sand', bx(b), by(b) - 6, Math.cos(a) * 2.2 * spd, Math.sin(a) * 2.2 * spd, {}); } } if (b.t > 70) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'twister') { b.vx *= .9; b.vy *= .9; b.atk = true; if (b.t === 24) { g.sfx('boss'); g.proj('tornado', bx(b) + faceP * 18, gy - 14, faceP * 1.5 * spd, 0, {}); if (ph >= 2) g.proj('tornado', bx(b) - faceP * 18, gy - 14, -faceP * 1.5 * spd, 0, {}); } if (b.t > 60) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'dash') {
          if (b.t < 36) { b.vx *= .8; b.vy += ((p.y - 10 - b.y) * .06 - b.vy) * .2; b.atk = (b.t % 6 < 3); b.dashDir = faceP; }
          else if (b.t < 80) { b.vx = b.dashDir * 4.2 * spd; b.vy *= .8; if (b.t === 36) g.sfx('boss'); if ((bx(b) < L - 8 && b.dashDir < 0) || (bx(b) > Rr + 8 && b.dashDir > 0)) b.t = 80; }
          else { b.vx *= .85; b.st = 'idle'; b.t = 0; b.atk = false; }
        }
        b.x += b.vx; b.y += b.vy; b.x = Math.max(ar.x0 + 8, Math.min(ar.x1 - 8 - b.w, b.x)); break;
      }
      case 'lavadrake': {
        b.vy += .45;
        if (b.st === 'idle') { b.vx *= .8; b.face = faceP; if (b.t > 60 * fast) { const r = b.n++ % 3; b.st = r === 0 ? 'tele' : r === 1 ? 'fire' : 'pillars'; b.t = 0; } }
        else if (b.st === 'tele') { b.vx = 0; b.atk = true; b.face = faceP; if (b.t % 8 === 0) g.part(bx(b) + b.face * 20, b.y + b.h, 3, '#aaa', 1); if (b.t === 1) g.sfx('boss'); if (b.t > 42) { b.st = 'charge'; b.t = 0; b.cdir = b.face; g.sfx('slam'); } }
        else if (b.st === 'charge') { b.atk = false; b.vx = b.cdir * (3.3 + ph * .3) * spd; if (b.t % 4 === 0) g.part(bx(b) - b.cdir * 24, b.y + b.h, 2, '#ff9a2f', 1.2); if ((b.x < ar.x0 + 20 && b.cdir < 0) || (b.x + b.w > ar.x1 - 20 && b.cdir > 0) || b.t > 110) { b.st = 'stun'; b.t = 0; b.vx = 0; g.shake(7); g.sfx('slam'); } }
        else if (b.st === 'stun') { b.vx = 0; if (b.t > 70) { b.st = 'idle'; b.t = 0; } }
        else if (b.st === 'fire') { b.vx = 0; b.face = faceP; b.atk = true; if (b.t === 20 || b.t === 32 || (ph >= 2 && b.t === 44)) { g.sfx('fire'); const a = Math.atan2(p.y - b.y, p.x - bx(b)); g.proj('fire', bx(b) + b.face * 30, b.y + 8, Math.cos(a) * 2.6 * spd, Math.sin(a) * 2.6 * spd, {}); g.proj('fireArc', bx(b) + b.face * 30, b.y + 8, faceP * (1.6 + (b.t % 3) * .5) * spd, -3.5, {}); } if (b.t > 60) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'pillars') { b.vx = 0; b.atk = true; if (b.t === 14) { const px = p.x + p.w / 2; for (let i = ph >= 2 ? -2 : -1; i <= (ph >= 2 ? 2 : 1); i++) g.zone('flame', px + i * 46 - 12, b.gy - 80, 24, 80, 44, 36); } if (b.t > 90) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        if (b.st !== 'charge') { b.x = Math.max(ar.x0 + 8, Math.min(ar.x1 - 8 - b.w, b.x)); }
        g.move(b); break;
      }
      case 'stormroc': {
        b.face = faceP;
        if (b.st === 'idle') {
          const tx = L + (Rr - L) * (.5 + .4 * Math.sin(b.anim / 90)), ty = b.gy - 130 + Math.sin(b.anim / 30) * 12;
          b.vx += ((tx - bx(b)) * .02 - b.vx) * .06; b.vy += ((ty - b.y) * .05 - b.vy) * .1;
          if (b.t > 90 * fast) { const r = b.n++ % 3; b.st = r === 0 ? 'dive' : r === 1 ? 'feather' : 'storm'; b.t = 0; b.tx = p.x; b.ty = p.y; }
        } else if (b.st === 'dive') {
          if (b.t < 40) { b.vx += (((p.x + p.w / 2) - bx(b)) * .05 - b.vx) * .15; b.vy += (-1.2 - b.vy) * .15; b.atk = true; b.tx = p.x + p.w / 2; b.ty = p.y + p.h; }
          else if (b.t < 90) { const a = Math.atan2(b.ty - by(b), b.tx - bx(b)); if (b.t === 40) { b.dvx = Math.cos(a) * 4.6 * spd; b.dvy = Math.sin(a) * 4.6 * spd; g.sfx('boss'); } b.vx = b.dvx; b.vy = b.dvy; if (b.y + b.h > b.gy) { b.y = b.gy - b.h; if (b.t < 85) { b.t = 85; g.shake(5); g.sfx('slam'); } } }
          else { b.vy = -2.6; b.vx *= .9; b.atk = false; if (b.t > 120) { b.st = 'idle'; b.t = 0; } }
        } else if (b.st === 'feather') { b.vx *= .92; b.vy *= .92; b.atk = true; if (b.t % 14 === 0 && b.t < 60) { g.sfx('fire'); const n = ph >= 2 ? 5 : 3; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + (i - (n - 1) / 2) * .3 + faceP * .2; g.proj('feather', bx(b), by(b), Math.cos(a) * 2.4 * spd, Math.sin(a) * 2.4 * spd, {}); } } if (b.t > 80) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'storm') { b.vx *= .92; b.vy *= .92; b.atk = true; if (b.t === 10) { g.sfx('boss'); const n = ph >= 2 ? 4 : 3; for (let i = 0; i < n; i++) { const zx = ar.x0 + 60 + OP.Rand.next() * (ar.x1 - ar.x0 - 120); g.zone('bolt', i === 0 ? p.x + p.w / 2 - 8 : zx, 0, 16, b.gy, 50 + i * 10, 16); } if (ph === 3 && g.enemies.filter(e => e.k === 'bat').length < 2) spawnMinion(g, 'bat', bx(b) + 20, by(b)); } if (b.t > 90) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        b.x += b.vx; b.y += b.vy; b.x = Math.max(ar.x0 + 8, Math.min(ar.x1 - 8 - b.w, b.x)); b.y = Math.max(10, b.y); break;
      }
      case 'dreadknight': {
        b.vy += .45;
        const cd = ph === 3 ? 34 : ph === 2 ? 44 : 55;
        if (b.fade === undefined) b.fade = 1;
        if (b.st === 'idle') { b.vx *= .8; b.face = faceP; b.fade = Math.min(1, b.fade + .1); if (ph >= 2 && !b.s2 && ph === 2) { b.s2 = true; b.st = 'summon'; b.t = 0; } else if (ph === 3 && !b.s3) { b.s3 = true; b.st = 'summon'; b.t = 0; } else if (b.t > cd) { const r = b.n++ % 4; b.st = r === 0 ? 'slash' : r === 1 ? 'tp' : r === 2 ? 'orbs' : 'slash'; b.t = 0; } else b.vx = faceP * .5 * spd; }
        else if (b.st === 'slash') { b.vx = 0; b.face = faceP; b.atk = b.t < 40; if (b.t === 28) { b.vx = b.face * 3.6 * spd; g.sfx('slash'); g.proj('wave', bx(b) + b.face * 30, b.y + b.h - 10, b.face * 2.8 * spd, 0, {}); } if (b.t > 28 && b.t < 42) b.vx *= .94; else if (b.t >= 42) b.vx = 0; if (b.t > 62) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'tp') { b.vx = 0; if (b.t < 18) b.fade = 1 - b.t / 18; else if (b.t === 18) { const nx = Math.max(L, Math.min(Rr, p.x + p.w / 2 - faceP * 50)); b.x = nx - b.w / 2; b.y = b.gy - b.h; b.face = faceP; g.part(bx(b), by(b), 14, '#b05cff', 2.5); g.sfx('spawn'); } else if (b.t < 36) b.fade = (b.t - 18) / 18; else { b.fade = 1; b.st = 'slash'; b.t = 8; } }
        else if (b.st === 'orbs') { b.vx = 0; b.atk = true; b.face = faceP; if (b.t === 20 || b.t === 34 || (ph >= 2 && b.t === 48)) { g.sfx('fire'); g.proj('orb', bx(b) + b.face * 18, b.y + 10, b.face * 1.5, -1.8, {}); } if (b.t > 70) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        else if (b.st === 'summon') { b.vx = 0; b.atk = true; if (b.t === 20) { g.sfx('boss'); spawnMinion(g, 'skeleton', ar.x0 + 60, b.gy); spawnMinion(g, 'skeleton', ar.x1 - 60, b.gy); } if (b.t > 60) { b.st = 'idle'; b.t = 0; b.atk = false; } }
        b.x = Math.max(ar.x0 + 8, Math.min(ar.x1 - 8 - b.w, b.x));
        g.move(b); break;
      }
    }
  }

  OP.Ents = { EN, BD, makeEnemy, updateEnemy, makeProj, updateProj, makeZone, updateZone, zoneActive, updateTrap, trapUp, trapWarn, makeBoss, updateBoss, phase };
})(window.OP = window.OP || {});
