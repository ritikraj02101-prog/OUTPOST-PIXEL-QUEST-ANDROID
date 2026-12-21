/* OUTPOST: PIXEL QUEST - core utilities, save system, progress & achievements
 * (c) RIXOP Games */
(function (OP) {
  'use strict';
  OP.W = 480; OP.H = 270; OP.T = 16;
  OP.VERSION = '1.0.0';

  OP.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  OP.lerp = (a, b, t) => a + (b - a) * t;
  OP.rnd = (a, b) => a + Math.random() * (b - a);
  OP.rndi = (a, b) => Math.floor(OP.rnd(a, b + 1));
  OP.rng = function (seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* tiny event bus */
  const handlers = {};
  OP.on = (n, f) => { (handlers[n] = handlers[n] || []).push(f); };
  OP.emit = (n, ...a) => { (handlers[n] || []).forEach(f => f(...a)); };

  /* ---------------- SAVE ---------------- */
  const KEY = 'rixop.outpost.pixelquest.save.v1';
  const defaults = () => ({
    v: 1,
    coins: 150, gems: 2,
    progress: {},
    owned: { skins: ['classic'], swords: ['blue'], chars: ['rowan'] },
    equip: { skin: 'classic', sword: 'blue', char: 'rowan' },
    inv: { speed: 0, double: 0, shield: 0, magnet: 0, lives: 0 },
    heartUp: 0,
    loadout: { speed: false, double: false, shield: false, magnet: false },
    settings: { music: 0.6, sfx: 0.8, gfx: 'high', lang: 'en', layout: 'right', btnSize: 1, dj: true, touch: 'auto' },
    ach: {},
    stats: { levels: 0, coins: 0, kills: 0, chests: 0, secrets: 0, bosses: 0, deaths: 0, noDamage: 0, dj: 0, nightmare: 0, buys: 0, minutes: 0, worlds: 0, blocks: 0 },
    last: { w: 0, l: 0, diff: 1 }
  });
  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    for (const k in base) {
      if (!(k in src)) continue;
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = merge(base[k], src[k]);
      else base[k] = src[k];
    }
    // keep dynamic keys for progress / ach
    if (src.progress) base.progress = src.progress;
    if (src.ach) base.ach = src.ach;
    return base;
  }
  OP.Save = {
    data: null,
    _dirty: false,
    load() {
      let d = defaults();
      try { const raw = localStorage.getItem(KEY); if (raw) d = merge(d, JSON.parse(raw)); } catch (e) { /* storage blocked */ }
      this.data = d;
      return d;
    },
    save() {
      this._dirty = false;
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
    },
    touch() { this._dirty = true; },
    flush() { if (this._dirty) this.save(); },
    reset() {
      const keepSettings = this.data.settings;
      this.data = defaults();
      this.data.settings = keepSettings;
      this.save();
    }
  };
  OP.D = () => OP.Save.data;

  /* ---------------- PROGRESS ---------------- */
  OP.LV = (w) => OP.WORLDS[w].lv;
  OP.isBoss = (l) => l % 10 === 9; // every 10th level is a boss
  OP.BOSS_IDS = ['slimeking', 'frostgolem', 'pharaoh', 'lavadrake', 'stormroc', 'dreadknight'];
  OP.BOSS_NAMES = { slimeking: 'Slime King', frostgolem: 'Frost Golem', pharaoh: 'Sand Pharaoh', lavadrake: 'Lava Drake', stormroc: 'Storm Roc', dreadknight: 'Dread Knight' };
  OP.bossFor = (w, l) => {
    const W = OP.WORLDS[w], k = Math.floor(l / 10), base = Math.max(0, OP.BOSS_IDS.indexOf(W.boss));
    const id = OP.BOSS_IDS[(base + k) % OP.BOSS_IDS.length];
    const hue = k === 0 ? W.bossHue : (k * 97 + w * 53) % 360;
    const name = k === 0 && W.bossName ? W.bossName : OP.BOSS_NAMES[id];
    return { id, hue, name, k };
  };
  OP.totalLevels = () => OP.WORLDS.reduce((a, w) => a + w.lv, 0);
  OP.levelBase = (w) => { let n = 0; for (let i = 0; i < w; i++) n += OP.WORLDS[i].lv; return n; };
  OP.prog = (w, l) => OP.Save.data.progress[w + '-' + l] || null;
  OP.isDone = (w, l) => !!(OP.prog(w, l) && OP.prog(w, l).done);
  OP.levelUnlocked = (w, l) => {
    if (l > 0) return OP.isDone(w, l - 1);
    if (w === 0) return true;
    return OP.isDone(w - 1, OP.LV(w - 1) - 1);
  };
  OP.worldUnlocked = (w) => OP.levelUnlocked(w, 0);
  OP.nextLevel = () => {
    for (let w = 0; w < OP.WORLDS.length; w++) for (let l = 0; l < OP.LV(w); l++) if (OP.levelUnlocked(w, l) && !OP.isDone(w, l)) return [w, l];
    const lw = OP.WORLDS.length - 1; return [lw, OP.LV(lw) - 1];
  };
  OP.worldStars = (w) => { let s = 0; for (let l = 0; l < OP.LV(w); l++) { const p = OP.prog(w, l); if (p) s += p.stars || 0; } return s; };
  OP.totalStars = () => { let s = 0; for (let w = 0; w < OP.WORLDS.length; w++) s += OP.worldStars(w); return s; };
  OP.anyProgress = () => Object.keys(OP.Save.data.progress).length > 0;

  /* ---------------- STATS & ACHIEVEMENTS ---------------- */
  OP.ACH = [
    { id: 'first', stat: 'levels', goal: 1, rc: 50 },
    { id: 'five', stat: 'levels', goal: 5, rc: 100 },
    { id: 'all', stat: 'levels', goal: 550, rc: 2000, rg: 40 },
    { id: 'coins100', stat: 'coins', goal: 100, rc: 40 },
    { id: 'coins1000', stat: 'coins', goal: 1000, rc: 200, rg: 3 },
    { id: 'kills25', stat: 'kills', goal: 25, rc: 60 },
    { id: 'kills250', stat: 'kills', goal: 250, rc: 300, rg: 3 },
    { id: 'boss1', stat: 'bosses', goal: 1, rc: 100, rg: 2 },
    { id: 'boss6', stat: 'bosses', goal: 6, rc: 800, rg: 10 },
    { id: 'chest5', stat: 'chests', goal: 5, rc: 80 },
    { id: 'secret3', stat: 'secrets', goal: 3, rc: 120, rg: 1 },
    { id: 'djump', stat: 'dj', goal: 50, rc: 40 },
    { id: 'flawless', stat: 'noDamage', goal: 1, rc: 100, rg: 1 },
    { id: 'stars30', stat: 'stars', goal: 90, rc: 600, rg: 10 },
    { id: 'shop', stat: 'buys', goal: 3, rc: 50 },
    { id: 'nightmare', stat: 'nightmare', goal: 1, rc: 500, rg: 8 }
  ];
  OP.achValue = (a) => (a.stat === 'stars' ? OP.totalStars() : (OP.Save.data.stats[a.stat] || 0));
  OP.checkAch = () => {
    const d = OP.Save.data;
    OP.ACH.forEach(a => {
      if (!d.ach[a.id] && OP.achValue(a) >= a.goal) {
        d.ach[a.id] = Date.now();
        d.coins += a.rc || 0; d.gems += a.rg || 0;
        OP.Save.touch();
        OP.emit('ach', a);
      }
    });
  };
  OP.stat = (k, n) => { const s = OP.Save.data.stats; s[k] = (s[k] || 0) + (n === undefined ? 1 : n); OP.Save.touch(); OP.checkAch(); };

  window.addEventListener('pagehide', () => OP.Save.flush());
  window.addEventListener('beforeunload', () => OP.Save.flush());
  document.addEventListener('visibilitychange', () => { if (document.hidden) OP.Save.flush(); });
  setInterval(() => OP.Save.flush(), 4000);
})(window.OP = window.OP || {});
