/* OUTPOST: PIXEL QUEST - procedural chiptune music & sound effects (WebAudio, no files) */
(function (OP) {
  'use strict';
  let ctx = null, master, musicG, sfxG, noiseBuf;
  let want = null, cur = null, timer = null, nextT = 0, step = 0, track = null;
  const SCALES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], minorpent: [0, 3, 5, 7, 10],
    phrygian: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11]
  };
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { return; }
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
    musicG = ctx.createGain(); sfxG = ctx.createGain(); musicG.connect(master); sfxG.connect(master);
    const len = ctx.sampleRate * 0.5; noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    setVolumes();
    if (want) music(want);
  }
  function setVolumes() {
    if (!ctx) return;
    const s = OP.Save.data.settings;
    musicG.gain.value = 0.32 * s.music * s.music * 2; sfxG.gain.value = 0.7 * s.sfx * s.sfx;
  }
  function resume() { if (!ctx) init(); if (ctx && ctx.state === 'suspended') ctx.resume(); }

  function osc(t, f0, f1, dur, type, vol, dest) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest || sfxG); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, dur, vol, f, dest, q) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = f || 2000; fl.Q.value = q || 0.8;
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest || sfxG); s.start(t); s.stop(t + dur + 0.02);
  }
  const lastSfx = {};
  const SFX = {
    jump: t => osc(t, 280, 620, .13, 'square', .22),
    djump: t => { osc(t, 420, 980, .14, 'square', .2); osc(t + .05, 600, 1300, .12, 'triangle', .15); },
    coin: t => { osc(t, 988, 988, .06, 'square', .16); osc(t + .06, 1319, 1319, .14, 'square', .16); },
    gem: t => [880, 1109, 1319, 1760].forEach((f, i) => osc(t + i * .06, f, f, .12, 'triangle', .22)),
    slash: t => { noise(t, .13, .5, 2600, null, .7); osc(t, 900, 300, .1, 'sawtooth', .1); },
    hit: t => { noise(t, .1, .7, 900); osc(t, 220, 80, .1, 'square', .25); },
    stomp: t => { osc(t, 200, 520, .1, 'square', .22); noise(t, .06, .3, 1500); },
    kill: t => { osc(t, 500, 100, .22, 'square', .22); noise(t, .15, .4, 1200); },
    hurt: t => { osc(t, 400, 90, .3, 'sawtooth', .3); noise(t, .1, .35, 700); },
    die: t => [440, 392, 330, 262, 196].forEach((f, i) => osc(t + i * .11, f, f * .96, .16, 'square', .22)),
    checkpoint: t => [523, 659, 784].forEach((f, i) => osc(t + i * .07, f, f, .16, 'triangle', .25)),
    chest: t => [392, 494, 587, 784, 988].forEach((f, i) => osc(t + i * .06, f, f, .14, 'square', .16)),
    block: t => { osc(t, 150, 90, .09, 'square', .3); },
    bump: t => osc(t, 330, 220, .07, 'square', .18),
    powerup: t => [523, 659, 784, 1047].forEach((f, i) => osc(t + i * .06, f, f, .12, 'square', .17)),
    click: t => osc(t, 700, 900, .05, 'square', .13),
    back: t => osc(t, 600, 380, .07, 'square', .13),
    buy: t => { osc(t, 988, 988, .05, 'square', .16); osc(t + .05, 1319, 1319, .05, 'square', .16); osc(t + .1, 1760, 1760, .16, 'square', .16); },
    deny: t => { osc(t, 180, 150, .12, 'square', .22); osc(t + .1, 150, 120, .14, 'square', .22); },
    equip: t => { osc(t, 660, 880, .08, 'triangle', .2); },
    boss: t => { osc(t, 90, 60, .9, 'sawtooth', .4); osc(t, 95, 62, .9, 'square', .25); noise(t, .7, .3, 300); },
    slam: t => { noise(t, .35, .8, 200, null, .5); osc(t, 120, 40, .3, 'sine', .6); },
    spawn: t => osc(t, 300, 900, .2, 'triangle', .15),
    fire: t => { noise(t, .22, .35, 1800); osc(t, 600, 200, .2, 'sawtooth', .1); },
    zap: t => { osc(t, 1800, 200, .2, 'sawtooth', .18); noise(t, .12, .35, 4000); },
    win: t => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => osc(t + i * .1, f, f, i === 6 ? .5 : .12, 'square', .2)),
    lose: t => [392, 349, 311, 262].forEach((f, i) => osc(t + i * .22, f, f, .3, 'triangle', .3)),
    ach: t => [784, 988, 1175, 1568].forEach((f, i) => osc(t + i * .08, f, f, .2, 'triangle', .22))
  };
  function sfx(name) {
    if (!ctx || ctx.state !== 'running' || !SFX[name]) return;
    const now = ctx.currentTime;
    if (lastSfx[name] && now - lastSfx[name] < 0.03) return; // anti-spam
    lastSfx[name] = now;
    try { SFX[name](now + 0.005); } catch (e) { /* ignore */ }
  }

  /* ---------- music sequencer ---------- */
  function build(id) {
    const w = (typeof id === 'number') ? OP.WORLDS[id] : null;
    const boss = id === 'boss';
    const cfg = w ? { bpm: w.bpm, scale: SCALES[w.scale], root: w.root, seed: 900 + id * 13, lead: id === 1 ? 'triangle' : id === 3 ? 'sawtooth' : 'square', prog: [[0, 4, 5, 3], [0, 5, 3, 4], [5, 3, 0, 4], [0, 2, 5, 4]][id % 4] }
      : boss ? { bpm: 158, scale: SCALES.minor, root: 45, seed: 777, lead: 'sawtooth', prog: [0, 5, 3, 4] }
        : { bpm: 112, scale: SCALES.major, root: 55, seed: 4242, lead: 'square', prog: [0, 3, 4, 0] };
    const rng = OP.rng(cfg.seed), sc = cfg.scale, n = sc.length;
    const deg = (d, oct) => cfg.root + sc[((d % n) + n) % n] + 12 * (Math.floor(d / n) + (oct || 0));
    // 4 bars x 16 steps melody
    const mel = [];
    let d = 0;
    for (let bar = 0; bar < 4; bar++) {
      const chord = cfg.prog[bar];
      for (let s = 0; s < 16; s++) {
        if (s % 2 === 0 && rng() < (boss ? .85 : .62)) {
          if (s % 8 === 0) d = chord + [0, 2, 4][rng() * 3 | 0] + n; else d += [-2, -1, -1, 0, 1, 1, 2][rng() * 7 | 0];
          d = Math.max(n - 2, Math.min(n * 2 + 3, d));
          mel.push(deg(d)); } else mel.push(0);
      }
    }
    return { cfg, mel, deg, boss };
  }
  function schedule() {
    if (!ctx || !track) return;
    const spb = 60 / track.cfg.bpm / 4; // 16th note
    while (nextT < ctx.currentTime + 0.25) {
      const s = step % 64, bar = (s / 16) | 0, i = s % 16, chord = track.cfg.prog[bar];
      const t = nextT, d = track.deg;
      // bass
      if (i % 4 === 0 || (track.boss && i % 2 === 0)) osc(t, mtof(d(chord, -2)), mtof(d(chord, -2)), spb * (track.boss ? 1.6 : 3), 'triangle', .5, musicG);
      // lead
      const m = track.mel[s];
      if (m) osc(t, mtof(m), mtof(m), spb * 1.8, track.cfg.lead, track.cfg.lead === 'sawtooth' ? .11 : .15, musicG);
      // arpeggio
      if (i % 2 === 1) { const ar = d(chord + [0, 2, 4, 2][(i >> 1) % 4], 0); osc(t, mtof(ar), mtof(ar), spb * 1.2, 'square', .045, musicG); }
      // drums
      if (i % 8 === 0 || (track.boss && i % 8 === 6)) { osc(t, 140, 40, .12, 'sine', .7, musicG); }
      if (i % 8 === 4) noise(t, .09, .22, 3000, musicG, .6);
      if (i % 2 === 0) noise(t, .03, .06, 8000, musicG, 1.5);
      nextT += spb; step++;
    }
  }
  function music(id) {
    want = id;
    if (!ctx) return;
    if (cur === id && timer) return;
    stopMusic();
    if (id === null || id === undefined) return;
    cur = id; track = build(id); step = 0; nextT = ctx.currentTime + 0.08;
    timer = setInterval(schedule, 40);
  }
  function stopMusic() { if (timer) { clearInterval(timer); timer = null; } cur = null; track = null; }

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (OP.Audio._active) ctx.resume();
  });
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => window.addEventListener(ev, () => { OP.Audio._active = true; resume(); }, { passive: true }));

  OP.Audio = { init, resume, sfx, music, stopMusic, setVolumes, _active: false, get ready() { return !!ctx; } };
})(window.OP = window.OP || {});
