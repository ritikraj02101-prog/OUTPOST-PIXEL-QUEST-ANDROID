/* OUTPOST: PIXEL QUEST - co-op boss mission: shared PURE simulation (Phase 6).
 * Runs in the browser (attaches to window.OP.Coop) and on the server (loaded into a Node vm context).
 * The server is the only authority. No Math.random, no DOM, no timers: everything is driven by tick(inputs).
 * Physics constants are ported from js/game.js (G.move, G.updatePlayer). Single Player is not affected:
 * the co-op tile ids below are only written into co-op mission copies, never into Single Player levels.
 * (c) RIXOP Games */
(function (root) {
  'use strict';
  const OP = root.OP || (root.OP = {});
  // Shared with js/game.js. Ids 13-17 are co-op only.
  const TL = { AIR: 0, GROUND: 1, BLOCK: 3, ONEWAY: 4, Q: 5, USED: 6, CRATE: 7, SPIKE: 8, FAKE: 9, FLUID: 10, SLICK: 12,
    SWITCH: 13, DOOR: 14, MARK: 15, SPRING: 16, LOCK: 17 };
  const SOLID = new Set([1, 3, 5, 6, 7, 12, 14, 15, 16, 17]);
  const BASE_ROW = 14;   // ground row of the arena floor (level.js BASE)

  const CFG = {
    tickHz: 60,
    player: { w: 10, h: 14, maxHp: 3, hurtFrames: 60, downFrames: 600, reviveFrames: 80, reviveRange: 40, reach: 24,
      atkFrames: 18, atkCd: 30, hitFrom: 0.3, hitTo: 0.85, potionFrames: 480, springVy: -12.5 },
    boss: { hp: 30, w: 46, h: 38, speed: 1.1, hopP1: 110, hopP2: 100, hopP3: 90, jumpP1: -9.2, jumpP2: -8.6, jumpP3: -8.2,
      shockRadius: 60, spitEvery: 150, chargeEvery: 260, chargeWarn: 45, chargeFrames: 40, chargeSpeed: 3.6, summonEvery: 300, maxMinions: 3,
      phase2Hp: 18, phase3Hp: 8 },
    rating: { parSec: 150, okSec: 240, maxTeamDeaths: 10 },
    gemsRequired: 3,
    maxDeathsBeforeFail: 10
  };

  const EN = {
    slime: { w: 12, h: 10, hp: 1, ai: 'hop', spd: 0.35 },
    mushroom: { w: 12, h: 13, hp: 2, ai: 'walk', spd: 0.45 },
    skeleton: { w: 10, h: 20, hp: 2, ai: 'walk', spd: 0.4 },
    armored: { w: 12, h: 20, hp: 4, ai: 'walk', spd: 0.35 },
    bat: { w: 12, h: 10, hp: 1, ai: 'fly', spd: 1.1 }
  };

  // Deterministic FNV-1a over tile bytes: the client compares this with the server's value.
  function hashTiles(tiles) {
    let h = 0x811c9dc5;
    for (let i = 0; i < tiles.length; i++) { h ^= tiles[i]; h = Math.imul(h, 0x01000193) >>> 0; }
    return h >>> 0;
  }

  // ---- mission build (deterministic) ----
  function surfaceRow(L, c) {               // first solid row from the top, or -1
    for (let r = 0; r < L.rows; r++) if (SOLID.has(L.tiles[r * L.cols + c])) return r;
    return -1;
  }
  function setT(L, c, r, v) { if (c >= 0 && c < L.cols && r >= 0 && r < L.rows) L.tiles[r * L.cols + c] = v; }
  function getT(L, c, r) { return (c < 0 || c >= L.cols || r < 0 || r >= L.rows) ? 0 : L.tiles[r * L.cols + c]; }

  // Co-op layout: switch-and-door puzzle, key and lock, a spring pad, a potion, and a marked object that opens a wall.
  // Positions come from flat ground runs in the first part of the stage, so the level stays deterministic and fair.
  function layoutCoop(L, A0) {
    const flat = [];
    for (let c = 6; c < A0 - 8; c++) {
      const s = surfaceRow(L, c);
      if (s < 7) continue;
      let ok = true;
      for (let d = -2; d <= 2 && ok; d++) if (surfaceRow(L, c + d) !== s) ok = false;
      for (let r = s - 6; r < s && ok; r++) if (getT(L, c, r) !== 0) ok = false;
      if (ok) flat.push({ c, s });
    }
    const at = (f) => flat[Math.min(flat.length - 1, Math.floor(flat.length * f))];
    const out = { switches: [], doors: [], marks: [], springs: [], locks: [], potions: [], keys: [], enemies: [], trail: [], checks: [] };
    if (flat.length < 12) return out;      // too little room: no puzzle layer on this level (never expected)
    // Extra content for the co-op mission (boss levels have none): enemies, a coin trail and checkpoints.
    const kinds = ['slime', 'mushroom', 'skeleton', 'mushroom', 'slime', 'bat', 'armored', 'slime', 'skeleton', 'bat'];
    [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.85].forEach((f, i) => {
      const p = at(f); out.enemies.push({ k: kinds[i % kinds.length], tx: p.c, ty: p.s });
    });
    for (let i = 0; i < 16; i++) { const p = at(0.04 + i * 0.058); out.trail.push({ tx: p.c, ty: p.s - 3 }); }
    out.checks.push({ tx: at(0.22).c, ty: at(0.22).s }, { tx: at(0.5).c, ty: at(0.5).s }, { tx: at(0.8).c, ty: at(0.8).s });
    const spring = at(0.18);
    setT(L, spring.c, spring.s - 1, TL.SPRING); out.springs.push({ tx: spring.c, ty: spring.s - 1 });
    const key = at(0.08); out.keys.push({ tx: key.c, ty: key.s - 1 });
    const lock = at(0.42);
    for (let r = lock.s - 4; r < lock.s; r++) setT(L, lock.c, r, TL.LOCK); out.locks.push({ tx: lock.c, ty: lock.s - 4 });
    const pot = at(0.30); out.potions.push({ tx: pot.c, ty: pot.s - 1 });
    const sw1 = at(0.52), sw2 = at(0.6);
    setT(L, sw1.c, sw1.s - 1, TL.SWITCH); setT(L, sw2.c, sw2.s - 1, TL.SWITCH);
    out.switches.push({ tx: sw1.c, ty: sw1.s - 1 }, { tx: sw2.c, ty: sw2.s - 1 });
    const door = at(0.7);
    for (let r = door.s - 5; r < door.s; r++) setT(L, door.c, r, TL.DOOR);
    out.doors.push({ tx: door.c, ty: door.s - 5, h: 5 });
    const wall = at(0.9), mk = at(0.8);
    for (let r = wall.s - 7; r < wall.s; r++) setT(L, wall.c, r, TL.BLOCK);
    setT(L, mk.c, mk.s - 1, TL.MARK);
    out.marks.push({ tx: mk.c, ty: mk.s - 1, opens: [] });
    for (let r = wall.s - 7; r < wall.s; r++) out.marks[0].opens.push({ tx: wall.c, ty: r });
    return out;
  }

  // Build the co-op mission from the existing deterministic level generator.
  function buildMission(w, l, di) {
    const T = OP.T;
    const L = OP.Level.gen(w, l, di);
    if (!L.arena || !L.boss) throw new Error('co-op missions need a boss level');
    const coins = [], gems = [], checks = [], enemies = [];
    let boss = null, goal = null;
    for (const e of L.ents) {
      if (e.t === 'coin') coins.push({ id: coins.length, x: e.x, y: e.y, v: e.v || 1 });
      else if (e.t === 'gem') gems.push({ id: gems.length, x: e.x, y: e.y });
      else if (e.t === 'check') checks.push({ id: checks.length, x: e.x, y: e.y });
      else if (e.t === 'boss') boss = { k: e.k || 'slimeking', x: e.x, y: e.y };
      else if (e.t === 'goal') goal = { x: e.x, y: e.y };
      else if (e.t === 'enemy' && EN[e.k]) enemies.push({ id: enemies.length, k: e.k, x: e.x, y: e.y });
    }
    if (!boss || !goal) throw new Error('boss level is missing boss or goal');
    const tiles = Uint8Array.from(L.tiles);
    const M = { cols: L.cols, rows: L.rows, tiles };
    // The boss arena is an open floor in co-op: remove level platforms above the arena ground so the boss
    // cannot hop onto ledges the players cannot reach. (Single Player keeps its own arena.)
    const A0 = L.arena.A0, AW = 38, GROUND = 14;   // level.js ARENA_W, BASE
    for (let c = A0; c < A0 + AW; c++) for (let r = 1; r < GROUND; r++) M.tiles[r * M.cols + c] = 0;
    const lay = layoutCoop(M, L.arena.A0);
    const T0 = OP.T;
    for (const e of lay.enemies) enemies.push({ id: enemies.length, k: e.k, x: e.tx * T0 + 8, y: e.ty * T0 });
    for (const c of lay.trail) coins.push({ id: coins.length, x: c.tx * T0 + 8, y: c.ty * T0 + 8, v: 1 });
    for (const c of lay.checks) checks.push({ id: 0, x: c.tx * T0 + 8, y: c.ty * T0 });
    // Checkpoints in travel order; ids follow the order so the furthest checkpoint wins.
    checks.sort((a, b) => a.x - b.x); checks.forEach((c, i) => { c.id = i; });
    coins.sort((a, b) => a.x - b.x); coins.forEach((c, i) => { c.id = i; });
    enemies.forEach((e, i) => { e.id = i; });
    // Co-op star items: three coins are promoted to required items (deterministic, spread across the stage).
    if (gems.length < CFG.gemsRequired && coins.length >= CFG.gemsRequired) {
      const picks = new Set([1, 2, 3].map((k) => Math.floor((coins.length * k) / (CFG.gemsRequired + 1))));
      const keep = [];
      coins.forEach((c) => { if (picks.has(c.id)) gems.push({ id: gems.length, x: c.x, y: c.y }); else keep.push(c); });
      keep.forEach((c, i) => { c.id = i; });
      coins.length = 0; coins.push(...keep);
    }
    // Keys and potions are pickups placed by the layout (not level coins).
    const keys = lay.keys.map((k, i) => ({ id: i, x: k.tx * T + 8, y: k.ty * T + 8 }));
    const potions = lay.potions.map((p, i) => ({ id: i, x: p.tx * T + 8, y: p.ty * T + 8 }));
    return {
      w, l, di, cols: M.cols, rows: M.rows, tiles, T,
      spawn: { x: L.spawn.x, y: L.spawn.y },
      coins, gems, checks, goal, keys, potions, enemies,
      switches: lay.switches, doors: lay.doors, marks: lay.marks, springs: lay.springs, locks: lay.locks,
      arena: { x0: L.arena.x0, x1: L.arena.x1, trig: L.arena.trig, gateCol: L.arena.gateCol, wallRows: L.arena.wallRows },
      bossSpawn: { x: boss.x, y: boss.y, k: boss.k },
      hash: hashTiles(tiles)
    };
  }

  // ---- tile helpers (port of G.tile / G.isSolid) ----
  function tileAt(m, tx, ty) {
    if (tx < 0 || tx >= m.cols) return TL.BLOCK;
    if (ty < 0 || ty >= m.rows) return TL.AIR;
    return m.tiles[ty * m.cols + tx];
  }
  const isSolid = (m, tx, ty) => SOLID.has(tileAt(m, tx, ty));

  // Port of G.move for an axis-aligned box. Returns flags; the caller decides on gravity.
  function moveBox(m, b, isPlayer) {
    const T = m.T;
    b.hitX = false; b.hitY = false;
    if (b.vx) {
      b.x += b.vx;
      const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.01) / T), y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.01) / T);
      outer: for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (isSolid(m, tx, ty)) {
        if (b.vx > 0) b.x = tx * T - b.w; else b.x = (tx + 1) * T;
        b.hitX = true; if (isPlayer) b.vx = 0; break outer;
      }
      if (b.x < 0) { b.x = 0; b.hitX = true; }
      const mx = m.cols * T - b.w; if (b.x > mx) { b.x = mx; b.hitX = true; }
    }
    const prevBottom = b.y + b.h; b.onGround = false;
    b.y += b.vy;
    const x0 = Math.floor(b.x / T), x1 = Math.floor((b.x + b.w - 0.01) / T), y0 = Math.floor(b.y / T), y1 = Math.floor((b.y + b.h - 0.01) / T);
    let landed = false;
    outer2: for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const v = tileAt(m, tx, ty);
      if (SOLID.has(v)) {
        if (b.vy > 0) { b.y = ty * T - b.h; landed = true; b.hitY = true; b.vy = 0; }
        else if (b.vy < 0) { b.y = (ty + 1) * T; b.hitY = true; b.vy = 0; }
        break outer2;
      } else if (v === TL.ONEWAY && b.vy >= 0 && !b.drop && prevBottom <= ty * T + 1 && b.y + b.h > ty * T) {
        b.y = ty * T - b.h; landed = true; b.hitY = true; b.vy = 0; break outer2;
      }
    }
    if (landed) b.onGround = true;
    return { onGround: b.onGround, hitX: b.hitX, hitY: b.hitY, landed };
  }

  function rectHit(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  const sgn = (v) => (v > 0 ? 1 : v < 0 ? -1 : 0);

  function spawnPoint(m, cp) {
    if (cp >= 0 && m.checks[cp]) return { x: m.checks[cp].x - 5, y: m.checks[cp].y - 14 };
    return { x: m.spawn.x - 5, y: m.spawn.y - 14 };
  }

  function makePlayer(m, uid, slot, cp) {
    const sp = spawnPoint(m, cp);
    return {
      uid, slot, x: sp.x + slot * 12, y: sp.y, vx: 0, vy: 0, w: CFG.player.w, h: CFG.player.h,
      face: 1, onGround: false, coyote: 0, buf: 0, jumps: 0, runT: 0, jumpCut: false, drop: false,
      hp: CFG.player.maxHp, inv: 0, hurtT: 0, potionT: 0, down: false, downT: 0, reviveT: 0,
      atkT: 0, atkCd: 0, hitDone: new Set(), deaths: 0, cp, lastInput: null
    };
  }

  function createMission(m, uids) {
    const players = uids.map((uid, i) => makePlayer(m, uid, i, -1));
    const st = {
      mission: m, tick: 0, phase: 'play', players,
      cp: -1, coinsGot: new Set(), gemsGot: new Set(), keysGot: new Set(), potionsGot: new Set(),
      coinCount: 0, gemCount: 0, keyCount: 0, potionCount: 0,
      switchOn: m.switches.map(() => false), doorOpen: m.doors.map(() => false), markDone: m.marks.map(() => false),
      lockOpen: m.locks.map(() => false), springHits: 0,
      boss: { k: m.bossSpawn.k, x: m.bossSpawn.x - CFG.boss.w / 2, y: m.bossSpawn.y - CFG.boss.h, w: CFG.boss.w, h: CFG.boss.h,
        vx: 0, vy: 0, hp: CFG.boss.hp, maxHp: CFG.boss.hp, onGround: false, airborne: false, hopT: 0, active: false,
        phase: 1, spits: [], hits: 0, chargeT: 0, chargeDir: 0, chargeState: 'idle', summonT: 0, lastDir: 1 },
      enemies: m.enemies.map((e) => spawnEnemy(e)),
      gateClosed: false, teamDeaths: 0, bossDefeated: false, events: []
    };
    return st;
  }

  function spawnEnemy(e, summoned = false) {
    const d = EN[e.k];
    return { id: e.id, k: e.k, x: e.x - d.w / 2, y: e.y - d.h, w: d.w, h: d.h, vx: 0, vy: 0, hp: d.hp, max: d.hp,
      face: -1, onGround: false, homeX: e.x, homeY: e.y - d.h, st: 'walk', t: 0, dead: false, summoned, ai: d.ai, spd: d.spd,
      cool: 0 };
  }

  function event(st, e) { st.events.push(Object.assign({ tick: st.tick }, e)); }

  // Change one tile on the shared mission copy and tell both clients.
  function setTile(st, tx, ty, v) {
    const m = st.mission;
    if (tx < 0 || tx >= m.cols || ty < 0 || ty >= m.rows) return;
    if (m.tiles[ty * m.cols + tx] === v) return;
    m.tiles[ty * m.cols + tx] = v;
    event(st, { k: 'tile', tx, ty, v });
  }

  function respawn(st, p, reason) {
    const m = st.mission;
    let sp = spawnPoint(m, p.cp);
    // Once the arena gate is closed, a respawn must land inside the arena (never behind the closed gate).
    if (st.gateClosed) sp = { x: (m.arena.gateCol + 1) * m.T + 4 + p.slot * 12, y: BASE_ROW * m.T - CFG.player.h };
    p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0; p.hp = 2; p.inv = 90; p.down = false; p.downT = 0; p.reviveT = 0; p.hurtT = 0;
    event(st, { k: 'respawn', uid: p.uid, reason });
  }

  function goDown(st, p, cause) {
    if (p.down) return;
    p.down = true; p.downT = 0; p.reviveT = 0; p.hp = 0; p.deaths++; st.teamDeaths++;
    event(st, { k: 'down', uid: p.uid, cause });
  }

  function hurt(st, p, cause) {
    if (p.down || p.inv > 0 || p.potionT > 0) return;
    p.hp--; p.inv = CFG.player.hurtFrames; p.hurtT = 12;
    event(st, { k: 'hurt', uid: p.uid, cause, hp: p.hp });
    if (p.hp <= 0) goDown(st, p, cause);
  }

  function pitDeath(st, p) {
    if (p.down) return;
    p.deaths++; st.teamDeaths++;
    event(st, { k: 'pit', uid: p.uid });
    respawn(st, p, 'pit');
  }

  function bossVulnerable(st) {
    const b = st.boss;
    if (!b.active || b.airborne || b.hp <= 0 || b.chargeState !== 'idle') return false;
    const a = st.mission.arena;
    return st.players.every((q) => !q.down && q.x >= a.x0 && q.x <= a.x1);
  }

  function damageBoss(st, by) {
    const b = st.boss;
    b.hp = Math.max(0, b.hp - 1); b.hits++;
    event(st, { k: 'bossHit', uid: by.uid, hp: b.hp });
    if (b.hp <= 0 && !st.bossDefeated) {
      st.bossDefeated = true;
      event(st, { k: 'bossDefeated' });
    }
  }

  function damageEnemy(st, e, by) {
    e.hp--;
    e.st = 'hurt'; e.t = 0;
    event(st, { k: 'enemyHit', id: e.id, uid: by.uid, hp: e.hp, summoned: e.summoned });
    if (e.hp <= 0 && !e.dead) { e.dead = true; event(st, { k: 'enemyDead', id: e.id, summoned: e.summoned }); }
  }

  // Player physics, tile hazards, switches, marks, keys, springs and attacks.
  function stepPlayer(st, p, inp) {
    const m = st.mission, P = CFG.player, T = m.T;
    if (p.down) { p.downT++; p.vx *= 0.9; p.vy = Math.min(7, p.vy + 0.32); moveBox(m, p, true); return; }
    if (p.inv > 0) p.inv--; if (p.hurtT > 0) p.hurtT--; if (p.potionT > 0) p.potionT--;
    let dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (p.hurtT > 8) dir = 0;
    if (dir !== 0) { p.face = dir; p.runT = Math.min(60, p.runT + 1); } else p.runT = 0;
    const run = p.runT > 22, maxS = run ? 2.05 : 1.5;
    const acc = p.onGround ? 0.3 : 0.2, fr = p.onGround ? 0.3 : 0.03;
    if (dir !== 0) { if (Math.abs(p.vx) < maxS || sgn(p.vx) !== dir) p.vx += dir * acc; if (Math.abs(p.vx) > maxS && p.onGround) p.vx -= sgn(p.vx) * 0.2; }
    else { if (Math.abs(p.vx) <= fr) p.vx = 0; else p.vx -= sgn(p.vx) * fr; }
    if (p.onGround) { p.coyote = 6; p.jumps = 0; } else if (p.coyote > 0) p.coyote--;
    if (inp.jp) p.buf = 7; else if (p.buf > 0) p.buf--;
    p.drop = false;
    if (p.buf > 0) {
      if (inp.dn && p.onGround) { p.drop = true; p.y += 2; p.onGround = false; p.buf = 0; p.coyote = 0; }
      else if (p.coyote > 0) { p.vy = -6.1; p.coyote = 0; p.buf = 0; p.jumps = 1; p.jumpCut = true; }
    }
    if (inp.dn && !p.onGround) p.drop = true;
    if (p.jumpCut && !inp.jh && p.vy < -2.4) { p.vy *= 0.55; p.jumpCut = false; }
    if (p.vy >= 0) p.jumpCut = false;
    p.vy = Math.min(7.2, p.vy + 0.32);
    const mv = moveBox(m, p, true);
    if (p.hitX && dir === 0) p.vx = 0;

    // Spring: landing on a spring pad launches the player upward.
    if (mv.landed) {
      const under = tileAt(m, Math.floor((p.x + p.w / 2) / T), Math.floor((p.y + p.h) / T));
      if (under === TL.SPRING) { p.vy = P.springVy; p.onGround = false; st.springHits++; event(st, { k: 'spring', uid: p.uid }); }
    }

    // hazards on tiles overlapped by the box
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + p.w - 0.01) / T), y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + p.h - 0.01) / T);
    let spike = false, fluid = false;
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const v = tileAt(m, tx, ty); if (v === TL.SPIKE) spike = true; else if (v === TL.FLUID) fluid = true;
    }
    if (fluid) { pitDeath(st, p); return; }
    if (spike) hurt(st, p, 'spike');
    if (p.y > m.rows * T + 40) { pitDeath(st, p); return; }

    // switches (both must be pressed at the same time), keys and locks
    for (let i = 0; i < m.switches.length; i++) {
      const s = m.switches[i];
      if (rectHit(p, { x: s.tx * T, y: s.ty * T - 4, w: T, h: T + 4 })) {
        if (!st.switchOn[i]) { st.switchOn[i] = true; event(st, { k: 'switch', i, uid: p.uid }); }
      }
    }
    for (const k of m.keys) if (!st.keysGot.has(k.id) && rectHit(p, { x: k.x - 6, y: k.y - 6, w: 12, h: 12 })) {
      st.keysGot.add(k.id); st.keyCount++; event(st, { k: 'key', id: k.id, uid: p.uid });
    }
    for (const q of m.potions) if (!st.potionsGot.has(q.id) && rectHit(p, { x: q.x - 6, y: q.y - 6, w: 12, h: 12 })) {
      st.potionsGot.add(q.id); st.potionCount++; p.potionT = P.potionFrames; event(st, { k: 'potion', id: q.id, uid: p.uid });
    }

    // attack: hits enemies, the boss (teamwork rule) and marked objects
    if (p.atkCd > 0) p.atkCd--;
    if (inp.ap && p.atkT <= 0 && p.atkCd <= 0) { p.atkT = P.atkFrames; p.atkCd = P.atkCd; p.hitDone = new Set(); event(st, { k: 'swing', uid: p.uid }); }
    if (p.atkT > 0) {
      const progress = 1 - p.atkT / P.atkFrames; p.atkT--;
      if (progress >= P.hitFrom && progress <= P.hitTo) {
        const hb = { x: p.face > 0 ? p.x + p.w : p.x - P.reach, y: p.y - 2, w: P.reach, h: p.h + 4 };
        if (!p.hitDone.has('boss') && st.boss.hp > 0 && rectHit(hb, st.boss) && bossVulnerable(st)) { p.hitDone.add('boss'); damageBoss(st, p); }
        for (const e of st.enemies) if (!e.dead && !p.hitDone.has('e' + e.id) && rectHit(hb, e)) { p.hitDone.add('e' + e.id); damageEnemy(st, e, p); }
        m.marks.forEach((mk, i) => {
          if (!st.markDone[i] && rectHit(hb, { x: mk.tx * T, y: mk.ty * T, w: T, h: T })) {
            st.markDone[i] = true; event(st, { k: 'mark', i, uid: p.uid });
            for (const o of mk.opens) setTile(st, o.tx, o.ty, TL.AIR);
          }
        });
      }
    }
  }

  // Enemies: server-controlled AI. Stomp from above hurts them; touching them hurts the player.
  function stepEnemies(st) {
    const m = st.mission, T = m.T;
    const alive = st.players.filter((q) => !q.down);
    for (const e of st.enemies) {
      if (e.dead) continue;
      if (e.k === undefined) continue;
      const near = alive.length ? alive.reduce((n, q) => (Math.abs(q.x - e.x) < Math.abs(n.x - e.x) ? q : n)) : null;
      const dx = near ? near.x + near.w / 2 - (e.x + e.w / 2) : 999, dy = near ? near.y - e.y : 999;
      e.cool = Math.max(0, e.cool - 1);
      if (e.ai === 'hop') {
        e.t++;
        const period = 55 + ((e.id * 23) % 60);
        if (e.onGround && e.t >= period) { e.t = 0; e.vy = -3.1; e.vx = (dx >= 0 ? 1 : -1) * (1 + e.spd * 1.2); }
        e.vy = Math.min(7.2, e.vy + 0.32);
        if (e.onGround && !e.vy) e.vx *= 0.8;
        moveBox(m, e, false);
        if (e.onGround) e.vx = 0;
      } else if (e.ai === 'fly') {
        const sx = Math.sign(dx), sy = Math.sign((near ? near.y + 7 : e.homeY) - e.y);
        if (near && Math.abs(dx) < 140 && Math.abs(dy) < 110) { e.vx = sx * e.spd; e.vy = sy * 0.8; }
        else { e.vx = Math.sign(e.homeX - (e.x + e.w / 2)) * 0.5; e.vy = Math.sign(e.homeY - e.y) * 0.5; }
        e.x += e.vx; e.y += e.vy;
      } else {
        // walker (mushroom, skeleton, armored): patrol, notice, wind up, charge
        if (e.st === 'windup') { e.t++; e.vx = 0; if (e.t >= 30) { e.st = 'charge'; e.t = 0; } }
        else if (e.st === 'charge') { e.t++; e.vx = e.face * 1.7; if (e.t >= 40 || e.hitX) { e.st = 'rest'; e.t = 0; } }
        else if (e.st === 'rest') { e.t++; e.vx = 0; if (e.t >= 60) { e.st = 'walk'; e.t = 0; } }
        else if (e.st === 'hurt') { e.t++; e.vx = 0; if (e.t >= 10) { e.st = 'walk'; e.t = 0; } }
        else {
          if (near && Math.abs(dx) < 110 && Math.abs(dy) < 40) {
            e.face = dx >= 0 ? 1 : -1;
            if (Math.abs(dx) < 90) { e.st = 'windup'; e.t = 0; }
            e.vx = e.face * e.spd;
          } else {
            e.vx = e.face * e.spd;
            if (e.hitX) e.face = -e.face;
          }
        }
        e.vy = Math.min(7.2, e.vy + 0.32);
        const was = e.hitX;
        moveBox(m, e, false);
        if (was === undefined) e.hitX = false;
        if (e.hitX && (e.st === 'walk' || e.st === 'hurt')) e.face = -e.face;
      }
      if (e.y > m.rows * T + 40) { e.dead = true; event(st, { k: 'enemyDead', id: e.id, summoned: e.summoned }); continue; }
      // touching: stomp or hurt
      for (const q of st.players) {
        if (q.down || e.dead) continue;
        if (!rectHit(q, e)) continue;
        const stomp = q.vy > 0 && q.y + q.h - e.y < 8 && e.ai !== 'fly' || (q.vy > 0 && q.y + q.h <= e.y + 6 && e.ai === 'fly');
        if (stomp) {
          damageEnemy(st, e, q); q.vy = -4.2; q.jumps = 1;
        } else if (e.cool === 0) { e.cool = 30; hurt(st, q, 'enemy'); }
      }
    }
    st.enemies = st.enemies.filter((e) => !e.dead || e.t !== -1);
  }

  function stepBoss(st) {
    const m = st.mission, b = st.boss, B = CFG.boss, a = m.arena;
    if (b.hp <= 0) { b.vx = 0; return; }
    // Gate: closes when BOTH players have crossed the trigger (cooperative entry).
    if (!b.active && st.players.every((q) => !q.down && q.x >= a.trig)) {
      b.active = true; closeGate(st); event(st, { k: 'bossStart' });
    }
    if (!b.active) return;
    const prev = b.phase;
    b.phase = b.hp <= B.phase3Hp ? 3 : b.hp <= B.phase2Hp ? 2 : 1;
    if (b.phase !== prev) event(st, { k: 'bossPhase', phase: b.phase });
    const alive = st.players.filter((q) => !q.down);
    const target = alive.length ? alive.reduce((n, q) => (Math.abs(q.x - b.x) < Math.abs(n.x - b.x) ? q : n)) : null;
    const tdx = target ? target.x - b.x : 0;
    const wasAir = b.airborne;

    // charge: telegraph, then a fast run along the ground
    if (b.phase >= 2 && b.chargeState === 'idle' && target && st.tick % B.chargeEvery === 0 && Math.abs(tdx) > 60 && b.onGround) {
      b.chargeState = 'warn'; b.chargeT = 0; b.chargeDir = Math.sign(tdx) || 1; event(st, { k: 'bossCharge', dir: b.chargeDir });
    }
    if (b.chargeState === 'warn') { b.chargeT++; b.vx = 0; if (b.chargeT >= B.chargeWarn) { b.chargeState = 'run'; b.chargeT = 0; } }
    else if (b.chargeState === 'run') {
      b.chargeT++; b.vx = b.chargeDir * B.chargeSpeed; b.vy = Math.min(7.2, b.vy + 0.32); moveBox(m, b, false);
      // the charge is a ground sweep: it hits only the lower 18 px of the boss (feet level), so a jump clears it
      const sweep = { x: b.x, y: b.y + 20, w: b.w, h: b.h - 20 };
      for (const q of alive) if (rectHit(sweep, q)) hurt(st, q, 'charge');
      if (b.chargeT >= B.chargeFrames || b.hitX) { b.chargeState = 'idle'; b.chargeT = 0; b.vx = 0; event(st, { k: 'chargeEnd' }); }
    } else {
      // hop (normal movement)
      b.hopT++;
      const hopEvery = b.phase === 3 ? B.hopP3 : b.phase === 2 ? B.hopP2 : B.hopP1;
      if (!wasAir && b.hopT >= hopEvery && target) {
        b.hopT = 0;
        b.vy = b.phase === 3 ? B.jumpP3 : b.phase === 2 ? B.jumpP2 : B.jumpP1;
        // phase 1 hops toward the target; phases 2-3 stomp in place so the shock becomes a readable pattern to dodge
        // (phase 1 only drifts toward a player who is more than 90 px away: a close fight stays in place, so the boss cannot corner the team against a wall)
        const cxArena = (a.x0 + a.x1) / 2, bcxNow = b.x + b.w / 2;
        if (b.phase === 1) b.vx = Math.abs(tdx) > 90 ? Math.sign(tdx) * B.speed * 0.5 : 0;
        // phases 2-3 hop in place, but drift back toward the arena centre after charges have pushed it toward a wall
        else b.vx = Math.abs(bcxNow - cxArena) > 120 ? Math.sign(cxArena - bcxNow) * B.speed * 0.5 : 0;
        event(st, { k: 'bossHop' });
      }
      b.vy = Math.min(7.2, b.vy + 0.32);
      b.vx = Math.max(-B.speed * 2, Math.min(B.speed * 2, b.vx));
      moveBox(m, b, false);
      b.x = Math.max(a.x0, Math.min(a.x1 - b.w, b.x));
      b.airborne = !b.onGround;
      if (wasAir && b.onGround) {
        b.vx = 0;
        event(st, { k: 'shock' });
        for (const q of alive) {
          const cx = b.x + b.w / 2, qx = q.x + q.w / 2;
          if (Math.abs(qx - cx) < CFG.boss.shockRadius && q.onGround) hurt(st, q, 'shock');
        }
      }
    }
    b.airborne = !b.onGround;

    // spit (phase 2+)
    if (b.phase >= 2 && st.tick % B.spitEvery === 0 && target) {
      b.spits.push({ x: b.x + b.w / 2, y: b.y + 10, vx: Math.sign(tdx || 1) * 2.2, life: 240 });
      event(st, { k: 'spit' });
    }
    for (const s of b.spits) {
      s.x += s.vx; s.life--;
      for (const q of alive) if (!q.down && rectHit({ x: s.x - 4, y: s.y - 4, w: 8, h: 8 }, q)) { hurt(st, q, 'spit'); s.life = 0; }
    }
    b.spits = b.spits.filter((s) => s.life > 0);

    // summons (phase 2+): minions join the fight, capped
    if (b.phase >= 2) {
      b.summonT++;
      const live = st.enemies.filter((e) => e.summoned && !e.dead).length;
      if (b.summonT >= B.summonEvery && live < B.maxMinions) {
        b.summonT = 0;
        const id = 1000 + st.tick;
        const e = spawnEnemy({ id, k: 'slime', x: b.x + b.w / 2, y: b.y + b.h }, true);
        e.x = Math.max(a.x0 + 8, Math.min(a.x1 - 20, e.x)); e.vy = -3.5; e.vx = 0;
        st.enemies.push(e);
        event(st, { k: 'summon', id });
      }
    }
    // body contact
    if (b.chargeState !== 'run') for (const q of alive) if (rectHit(b, q) && !b.airborne) hurt(st, q, 'boss');
  }

  function closeGate(st) {
    const m = st.mission, a = m.arena;
    if (st.gateClosed) return;
    st.gateClosed = true;
    for (let y = 0; y < a.wallRows; y++) setTile(st, a.gateCol, y, TL.BLOCK);
    for (const q of st.players) if (q.x < (a.gateCol + 1) * m.T + 4) q.x = (a.gateCol + 1) * m.T + 4;
  }
  function openGate(st) {
    const a = st.mission.arena;
    for (let y = 0; y < a.wallRows; y++) setTile(st, a.gateCol, y, TL.AIR);
    st.gateClosed = false;
  }

  // Door: opens for good when both switches are held down together.
  function stepPuzzles(st) {
    const m = st.mission;
    if (st.switchOn.length && st.switchOn.every(Boolean)) {
      m.doors.forEach((d, i) => {
        if (st.doorOpen[i]) return;
        st.doorOpen[i] = true;
        for (let r = d.ty; r < d.ty + d.h; r++) setTile(st, d.tx, r, TL.AIR);
        event(st, { k: 'door', i });
      });
    }
    // Locks: a key opens the first lock a player touches while the team holds a key.
    if (st.keyCount > 0) {
      m.locks.forEach((lk, i) => {
        if (st.lockOpen[i]) return;
        const T = m.T;
        const near = st.players.some((q) => !q.down && rectHit(q, { x: lk.tx * T - 14, y: lk.ty * T - 4, w: T + 28, h: 4 * T + 8 }));
        if (near) {
          st.lockOpen[i] = true; st.keyCount--;
          for (let r = lk.ty; r < lk.ty + 4; r++) setTile(st, lk.tx, r, TL.AIR);
          event(st, { k: 'lock', i });
        }
      });
    }
  }

  function revive(st) {
    const R = CFG.player;
    for (const p of st.players) {
      if (!p.down) continue;
      const partner = st.players.find((q) => q !== p && !q.down);
      const inRange = partner && Math.abs(partner.x - p.x) <= R.reviveRange && Math.abs(partner.y - p.y) <= 24;
      if (inRange) {
        p.reviveT++;
        if (p.reviveT >= R.reviveFrames) {
          p.down = false; p.hp = Math.ceil(R.maxHp / 2); p.inv = R.hurtFrames; p.downT = 0; p.reviveT = 0;
          event(st, { k: 'revived', uid: p.uid, by: partner.uid });
        }
      } else p.reviveT = Math.max(0, p.reviveT - 2);
      if (p.down && p.downT >= R.downFrames) respawn(st, p, 'timeout');
    }
  }

  function collect(st) {
    const m = st.mission;
    const boxOf = (cx, cy, s) => ({ x: cx - s / 2, y: cy - s / 2, w: s, h: s });
    for (const q of st.players) {
      if (q.down) continue;
      for (const c of m.coins) if (!st.coinsGot.has(c.id) && rectHit(q, boxOf(c.x, c.y, 10))) { st.coinsGot.add(c.id); st.coinCount += c.v; event(st, { k: 'coin', id: c.id, uid: q.uid }); }
      for (const g of m.gems) if (!st.gemsGot.has(g.id) && rectHit(q, boxOf(g.x, g.y, 12))) { st.gemsGot.add(g.id); st.gemCount++; event(st, { k: 'gem', id: g.id, uid: q.uid }); }
      for (const c of m.checks) if (c.id > st.cp && rectHit(q, { x: c.x - 8, y: c.y - 32, w: 16, h: 32 })) { st.cp = c.id; event(st, { k: 'checkpoint', id: c.id }); }
    }
    for (const q of st.players) q.cp = st.cp;
  }

  function checkGoal(st) {
    const g = st.mission.goal;
    if (!st.bossDefeated || st.phase !== 'play') return;
    if (st.players.every((q) => !q.down && rectHit(q, { x: g.x - 8, y: g.y - 64, w: 48, h: 64 }))) {
      st.phase = 'won';
      openGate(st);
      event(st, { k: 'won' });
    }
  }

  // Advance one fixed tick. inputs: { [uid]: {l,r,jh,jp,ap,dn} }. jp/ap are edge flags.
  function tick(st, inputs) {
    if (st.phase !== 'play') return st;
    st.tick++;
    for (const p of st.players) stepPlayer(st, p, inputs[p.uid] || { l: false, r: false, jh: false, jp: false, ap: false, dn: false });
    stepEnemies(st);
    revive(st);
    collect(st);
    stepPuzzles(st);
    stepBoss(st);
    if (st.bossDefeated && st.gateClosed) openGate(st);
    checkGoal(st);
    if (st.teamDeaths >= CFG.maxDeathsBeforeFail && st.phase === 'play') { st.phase = 'lost'; event(st, { k: 'lost' }); }
    return st;
  }

  // Rating: 1-3 stars from time, team deaths and the required star items. Server-only computation.
  function rate(st) {
    const R = CFG.rating, sec = st.tick / CFG.tickHz;
    const gemsNeed = Math.min(CFG.gemsRequired, st.mission.gems.length);
    const deaths = st.teamDeaths;
    let stars = 1;
    if (sec <= R.okSec && deaths <= 2) stars = 2;
    if (sec <= R.parSec && deaths === 0 && st.gemCount >= gemsNeed) stars = 3;
    return { stars, seconds: Math.round(sec * 10) / 10, deaths, gems: st.gemCount, gemsNeed, coins: st.coinCount };
  }

  const round = (v) => Math.round(v * 100) / 100;
  // Compact snapshot for the wire (events are drained separately).
  function snapshot(st) {
    return {
      tick: st.tick, phase: st.phase, cp: st.cp, gate: st.gateClosed, teamDeaths: st.teamDeaths,
      coins: st.coinCount, gems: st.gemCount, keys: st.keyCount, potions: st.potionCount,
      coinsGot: [...st.coinsGot], gemsGot: [...st.gemsGot], keysGot: [...st.keysGot], potionsGot: [...st.potionsGot],
      switches: st.switchOn.slice(), doors: st.doorOpen.slice(), marks: st.markDone.slice(), locks: st.lockOpen.slice(),
      boss: { hp: st.boss.hp, maxHp: st.boss.maxHp, x: round(st.boss.x), y: round(st.boss.y), phase: st.boss.phase, active: st.boss.active,
        air: st.boss.airborne, charge: st.boss.chargeState, dir: st.boss.chargeDir, spits: st.boss.spits.map((s) => [round(s.x), round(s.y)]) },
      enemies: st.enemies.filter((e) => !e.dead).map((e) => ({ id: e.id, k: e.k, x: round(e.x), y: round(e.y), hp: e.hp, face: e.face, st: e.st, s: e.summoned ? 1 : 0 })),
      players: st.players.map((p) => ({ uid: p.uid, x: round(p.x), y: round(p.y), vx: round(p.vx), vy: round(p.vy), face: p.face,
        hp: p.hp, down: p.down, reviveT: p.reviveT, deaths: p.deaths, ground: p.onGround, atk: p.atkT > 0, pot: p.potionT > 0 }))
    };
  }

  function drainEvents(st) { const e = st.events; st.events = []; return e; }

  OP.Coop = { CFG, TL, EN, buildMission, createMission, tick, rate, snapshot, drainEvents, hashTiles, tileAt, moveBox };
  if (typeof module !== 'undefined' && module.exports) module.exports = OP.Coop;
})(typeof window !== 'undefined' ? window : globalThis);
