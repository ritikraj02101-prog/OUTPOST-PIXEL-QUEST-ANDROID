/* OUTPOST: PIXEL QUEST - co-op boss mission client (Phase 6).
 * Renders the SERVER's snapshots and events only. It never decides damage, pickups, switches, doors,
 * rewards or victory; those come from the server. The static tiles are rebuilt from the same shared
 * generator (js/coop/sim.js) and checked against the server's hash before anything is drawn.
 * (c) RIXOP Games */
(function (OP) {
  'use strict';
  const T = 16, VW = 480, VH = 270, SHOCK_R = 60, GROUND_ROW = 14;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const C = OP.CoopClient = {
    room: null, info: null, M: null, snap: null, prev: null, snapAt: 0, result: null,
    myUid: null, notice: '', noticeUntil: 0, error: '', paused: false, lastSent: '', lastSendAt: 0,
    raf: 0, canvas: null, ctx: null, hurtAt: {}, bossHitAt: 0, texts: [], banner: null, lastSnapTick: -1, lastTickAt: 0,

    // Called by social.js for each joined room (same pattern as OP.Duel.bind).
    bind(room) {
      this.room = room;
      room.onMessage('coopStart', (m) => this.onStart(m));
      room.onMessage('coopSnap', (m) => this.onSnap(m));
      room.onMessage('coopResult', (m) => this.onResult(m));
      room.onMessage('playerDisconnected', (m) => this.setNotice(`${this.nameOf(m.uid)} disconnected. Waiting up to ${m.graceSeconds || 20} s for them to return. The mission is paused.`));
      room.onMessage('playerReconnected', (m) => this.setNotice(`${this.nameOf(m.uid)} is back. The mission continues.`, 4000));
      room.onMessage('playerLeft', (m) => this.setNotice(`${this.nameOf(m.uid)} left the room.`, 6000));
      // the server holds the whole mission while any seat has asked for a pause
      room.onMessage('coopPauseState', (m) => {
        const by = (m && m.by) || [];
        this.serverPausedBy = by;
        if (by.length) this.setNotice(`${by.map((u) => this.nameOf(u)).join(' and ')} paused the mission. Resume to continue.`);
        else if (this.result === null && this.snap && this.snap.phase === 'play') this.setNotice('The mission continues.', 3000);
      });
      room.onMessage('closed', () => { this.reset(); if (OP.UI.cur === 'coop') OP.UI.show('party'); });
      room.onMessage('error', (m) => { if (m && m.code === 'settle_failed') this.setNotice('The mission could not be recorded. Please try again later.', 8000); });
    },

    reset() { this.info = null; this.M = null; this.snap = null; this.prev = null; this.result = null; this.texts = []; this.banner = null; },

    nameOf(uid) { return (this.info && this.info.names && this.info.names[uid]) || 'Teammate'; },

    setNotice(text, ms = 0) { this.notice = text; this.noticeUntil = ms ? performance.now() + ms : 0; this.renderHud(); },

    onStart(m) {
      this.myUid = OP.Account.user && OP.Account.user.uid;
      if (this.info && this.info.matchId === m.matchId) { this.info = m; this.renderHud(); return; }   // reconnect: same mission
      this.info = m; this.snap = null; this.prev = null; this.result = null; this.texts = []; this.banner = null; this.hurtAt = {};
      this.error = '';
      let M = null;
      try { M = OP.Coop.buildMission(m.mission.w, m.mission.l, m.mission.di); } catch (e) { M = null; }
      if (!M || M.hash !== m.mission.hash) { this.M = null; this.error = 'This mission does not match the server version. Please update the game.'; }
      else this.M = M;
      if (OP.UI.cur !== 'coop') OP.UI.show('coop'); else this.renderHud();
    },

    onSnap(m) {
      if (!this.info) return;
      const now = performance.now();
      for (const e of m.events || []) this.apply(e, now);
      if (this.snap) this.prev = this.snap;
      this.snap = m.snap;
      this.snapAt = now;
      this.lastTickAt = now;   // any snapshot proves the server is alive (a paused mission repeats its tick)
      if (m.snap.tick !== this.lastSnapTick) { this.lastSnapTick = m.snap.tick; }
      if (OP.UI.cur === 'coop') this.renderHud();
    },

    // Server events. Each one is a message to the player; none of them changes the game state here,
    // except tile changes, which mirror the server's map so the drawing matches.
    apply(e, now) {
      const M = this.M;
      if (e.k === 'tile' && M && e.tx >= 0 && e.tx < M.cols && e.ty >= 0 && e.ty < M.rows) M.tiles[e.ty * M.cols + e.tx] = e.v;
      const who = (uid) => this.posOf(uid);
      switch (e.k) {
        case 'hurt': this.hurtAt[e.uid] = now; this.say(who(e.uid), e.cause === 'shock' ? 'OUCH' : '-1', now); break;
        case 'down': this.hurtAt[e.uid] = now; this.say(who(e.uid), 'DOWN', now, '#ff6b6b'); break;
        case 'pit': this.say(who(e.uid), 'PIT', now, '#ff6b6b'); break;
        case 'revived': this.say(who(e.uid), 'REVIVED', now, '#7dff9a'); break;
        case 'respawn': this.say(who(e.uid), 'RESPAWN', now); break;
        case 'checkpoint': this.banner = { text: 'CHECKPOINT', until: now + 1500 }; break;
        case 'spring': this.say(who(e.uid), 'BOING!', now, '#9dff6a'); break;
        case 'switch': this.say(who(e.uid), 'SWITCH', now); break;
        case 'door': this.banner = { text: 'DOOR OPEN', until: now + 1500 }; break;
        case 'mark': this.banner = { text: 'A NEW PATH OPENED', until: now + 2000 }; break;
        case 'lock': this.say(who(e.uid), 'LOCK OPEN', now); break;
        case 'key': this.say(who(e.uid), 'KEY', now, '#ffd23f'); break;
        case 'potion': this.say(who(e.uid), 'SHIELD 8s', now, '#ff9ad5'); break;
        case 'gem': this.say(who(e.uid), 'STAR ITEM', now, '#c08bff'); break;
        case 'bossStart': this.banner = { text: 'BOSS FIGHT!', until: now + 2000 }; break;
        case 'bossPhase': this.banner = { text: `PHASE ${e.phase}`, until: now + 1800 }; break;
        case 'bossCharge': this.banner = { text: 'CHARGE INCOMING!', until: now + 1100 }; break;
        case 'summon': this.banner = { text: 'MINIONS!', until: now + 1100 }; break;
        case 'bossHit': this.bossHitAt = now; break;
        case 'bossDefeated': this.banner = { text: 'BOSS DEFEATED!', until: now + 2500 }; break;
        default: break;
      }
    },

    posOf(uid) {
      const p = this.snap && this.snap.players.find((q) => q.uid === uid);
      return p ? { x: p.x + 5, y: p.y } : { x: 0, y: 0 };
    },

    say(pos, text, now, color = '#ffffff') { this.texts.push({ x: pos.x, y: pos.y - 8, text, color, until: now + 900 }); },

    onResult(m) {
      this.result = m;
      this.setNotice(m.outcome === 'won' ? 'Mission complete.' : m.reason === 'abandoned' ? 'Your teammate left. The mission was abandoned.' : 'The mission failed.', 0);
      this.renderResult();
    },

    // ---- input: the same keys and touch buttons as Single Player, sent to the server ----
    sendInput(now) {
      if (!this.room || !this.info || !this.snap || this.result) { OP.Input.endFrame(); return; }
      const I = OP.Input;
      I.pollPad();
      // The server keeps the last input it received, so a paused or finished client must send one neutral input.
      if (this.paused || this.result) {
        if (!this.neutralSent) { this.room.send('input', { l: false, r: false, jh: false, dn: false, jp: false, ap: false }); this.neutralSent = true; }
        this.lastSent = '';
        I.endFrame(); return;
      }
      this.neutralSent = false;
      const msg = { l: !!I.left, r: !!I.right, jh: !!I.jumpHeld, dn: !!I.down, jp: !!I.jumpPressed, ap: !!I.atkPressed };
      const key = `${msg.l}${msg.r}${msg.jh}${msg.dn}`;
      const edge = msg.jp || msg.ap;
      // at most ~40 messages a second: held-state changes are throttled to one per 25 ms, presses always go out
      if (edge || (key !== this.lastSent && now - this.lastSendAt >= 25)) {
        this.room.send('input', msg); this.lastSent = key; this.lastSendAt = now;
      }
      I.endFrame();
    },

    // ---- screen ----
    build(el) {
      el.innerHTML = `<div class="coopWrap">
        <div class="coopTop"><div class="cBox" id="cMe"></div><div class="cBox" id="cMate"></div>
          <div class="cBox cBoss" id="cBoss"></div></div>
        <div class="coopStage"><canvas id="cCanvas" width="${VW}" height="${VH}"></canvas>
          <div class="cOver" id="cOver" hidden></div></div>
        <div class="cStat" id="cStat"></div>
        <div class="coopBar"><span class="cMsg" id="cMsg"></span>
          <button class="btn blue small" id="cPause"><span>Pause</span></button>
          <button class="btn red small" id="cLeave"><span>Leave</span></button></div>
      </div>`;
      this.canvas = el.querySelector('#cCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      const pb = el.querySelector('#cPause'), lb = el.querySelector('#cLeave');
      // pointerdown, not click: a tap is not a click while the other thumb holds a movement button
      pb.onpointerdown = (e) => { e.preventDefault(); this.unfocus(e); this.togglePause(); };
      lb.onpointerdown = (e) => { e.preventDefault(); this.unfocus(e); this.leave(); };
      el.dataset.built = '1';
    },

    togglePause() { this.setPaused(!this.paused); },

    // Local pause: releases our controls at once and asks the server to hold the mission for both players.
    setPaused(on) {
      this.paused = !!on; this.lastSent = '';
      if (this.room && this.room.connection && this.room.connection.isOpen) this.room.send('coopPause', { on: this.paused });
      this.sentPause = this.paused;
      this.renderHud();
    },

    // Buttons must not keep keyboard focus: Space would click them while the player is jumping.
    unfocus(e) { if (e && e.currentTarget && e.currentTarget.blur) e.currentTarget.blur(); },

    leave() {
      const room = this.room;
      this.reset(); this.paused = false;
      if (room && OP.Social) OP.Social.leaveRoom(); else OP.UI.show('party');
    },

    renderHud() {
      const el = document.getElementById('sc-coop');
      if (!el || !el.dataset.built) return;
      const msg = el.querySelector('#cMsg');
      const stale = this.snap && this.snap.phase === 'play' && performance.now() - this.lastTickAt > 1200 && !this.result;
      const noticeOn = this.noticeUntil === 0 || performance.now() < this.noticeUntil;
      msg.textContent = this.error || (this.paused ? 'Paused. Your controls are released.' : (noticeOn && this.notice) || (stale ? 'Waiting for the server…' : ''));
      el.querySelector('#cPause').querySelector('span').textContent = this.paused ? 'Resume' : 'Pause';
      el.querySelector('#cLeave').hidden = !!this.result;
      if (!this.snap || !this.info) return;
      const me = this.snap.players.find((p) => p.uid === this.myUid) || this.snap.players[0];
      const mate = this.snap.players.find((p) => p.uid !== me.uid);
      const heart = (n, max) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, max - Math.max(0, n)));
      el.querySelector('#cMe').innerHTML = `<b>You</b> <span class="cHearts">${heart(me.hp, 3)}</span>${me.down ? ' <i class="cDown">DOWN</i>' : ''}${me.pot ? ' <i class="cPot">SHIELD</i>' : ''}`;
      if (mate) {
        el.querySelector('#cMate').innerHTML = `<b>${esc(this.nameOf(mate.uid))}</b> <span class="cHearts">${heart(mate.hp, 3)}</span>${mate.down ? ` <i class="cDown">DOWN · revive ${Math.round(mate.reviveT / 1.8)}%</i>` : ''}`;
      }
      const b = this.snap.boss;
      const bossBox = el.querySelector('#cBoss');
      if (b.active) {
        const pct = clamp((b.hp / b.maxHp) * 100, 0, 100);
        bossBox.innerHTML = `<b>Slime King</b> <span class="cBar"><i style="width:${pct}%"></i></span> ${b.hp}/${b.maxHp} · phase ${b.phase}`;
      } else bossBox.innerHTML = `<b>Slime King</b> · both players must enter the arena`;
      const need = this.M ? this.M.gems.length : 3;
      const cp = this.M ? this.M.checks.length : 0;
      const secs = Math.floor(this.snap.tick / 60);
      const shield = this.snap.players.some((p) => p.pot);
      el.querySelector('#cStat').innerHTML = `Coins ${this.snap.coins} · Star items ${this.snap.gems}/${need} · Keys ${this.snap.keys} · Checkpoint ${this.snap.cp + 1}/${cp} · Team deaths ${this.snap.teamDeaths}/10 · ${String(Math.floor(secs / 60)).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}${shield ? ' · shield' : ''}`;
    },

    renderResult() {
      const el = document.getElementById('sc-coop');
      const box = el && el.querySelector('#cOver');
      if (!box) return;
      const r = this.result;
      if (!r) { box.hidden = true; return; }
      const won = r.outcome === 'won';
      const heading = won ? 'VICTORY' : r.reason === 'abandoned' ? 'MISSION ABANDONED' : 'DEFEAT';
      const stars = [1, 2, 3].map((i) => (i <= (r.stars || 0) ? '★' : '☆')).join(' ');
      const mins = Math.floor((r.seconds || 0) / 60), secs = Math.floor((r.seconds || 0) % 60);
      box.hidden = false;
      box.innerHTML = `<div class="cResTitle ${won ? 'win' : 'lose'}">${heading}</div>
        ${won ? `<div class="cStars">${stars}</div>` : ''}
        <div class="cResRow">Time ${mins}:${String(secs).padStart(2, '0')} · Team deaths ${r.deaths} · Star items ${r.gems}</div>
        <div class="cResRow">Your rewards: XP +${r.you.xp} · Coins +${r.you.coins}${r.duplicate ? ' (already recorded earlier, no new reward)' : ''}</div>
        <div class="row"><button class="btn green small" id="cBack"><span>Back to party</span></button></div>`;
      box.querySelector('#cBack').onclick = (e) => { this.unfocus(e); this.leave(); };
    },

    start() {
      if (this.raf) return;
      const tick = () => {
        if (OP.UI.cur !== 'coop') { this.raf = 0; return; }
        const now = performance.now();
        this.sendInput(now);
        this.draw(now);
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    },

    // ---- drawing (server state only) ----
    draw(now) {
      const c = this.ctx;
      if (!c) return;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, VH);
      g.addColorStop(0, '#3d9bea'); g.addColorStop(1, '#c6ebff');
      c.fillStyle = g; c.fillRect(0, 0, VW, VH);
      if (!this.M || !this.snap) { this.centerText(c, this.error || 'Loading mission…', 16); return; }
      const M = this.M, snap = this.snap;
      const alpha = clamp((now - this.snapAt) / 50, 0, 1);
      const lerp = (a, b) => a + (b - a) * alpha;
      const interp = (uid, key) => {
        const cur = snap.players.find((p) => p.uid === uid);
        const pv = this.prev && this.prev.players.find((p) => p.uid === uid);
        if (!cur) return null;
        return { ...cur, x: pv ? lerp(pv.x, cur.x) : cur.x, y: pv ? lerp(pv.y, cur.y) : cur.y };
      };
      const me = interp(this.myUid) || interp(snap.players[0].uid);
      const camX = clamp(me.x + 5 - VW / 2, 0, M.cols * T - VW);
      const camY = clamp(me.y + 7 - VH / 2 + 24, 0, M.rows * T - VH);
      c.save();
      c.translate(-Math.round(camX), -Math.round(camY));
      this.drawTiles(c, M, camX, camY);
      this.drawPickups(c, M, snap, now);
      this.drawBoss(c, M, snap, now);
      for (const e of snap.enemies) this.drawEnemy(c, e, now);
      for (const p of snap.players) this.drawPlayer(c, interp(p.uid), p, now);
      this.drawWarnings(c, M, snap, now);
      for (const t of this.texts) if (t.until > now) {
        c.globalAlpha = clamp((t.until - now) / 400, 0, 1);
        c.font = 'bold 8px monospace'; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(t.text, t.x + 1, t.y + 1);
        c.fillStyle = t.color; c.fillText(t.text, t.x, t.y - (now - (t.until - 900)) / 40); c.globalAlpha = 1;
      }
      this.texts = this.texts.filter((t) => t.until > now);
      c.restore();
      // screen-space overlays
      if (me && me.hp <= 1 && !me.down) { c.fillStyle = 'rgba(200,0,0,.18)'; c.fillRect(0, 0, VW, VH); }
      if (snap.phase === 'countdown') this.centerText(c, String(Math.max(1, Math.ceil(snap.countdownMs / 1000))), 40);
      else if (this.banner && this.banner.until > now) this.centerText(c, this.banner.text, 18);
      if (this.paused) { c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(0, 0, VW, VH); this.centerText(c, 'PAUSED', 24); }
    },

    centerText(c, text, size) {
      c.save(); c.font = `bold ${size}px monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,.5)'; c.fillText(text, VW / 2 + 2, VH / 2 + 2);
      c.fillStyle = '#ffd23f'; c.fillText(text, VW / 2, VH / 2); c.restore();
    },

    tileSprites() {
      if (this._ts) return this._ts;
      try { this._ts = OP.Art.tiles(0); } catch (e) { this._ts = null; }
      return this._ts;
    },

    drawTiles(c, M, camX, camY) {
      const TS = this.tileSprites();
      const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(M.cols - 1, Math.ceil((camX + VW) / T));
      const y0 = Math.max(0, Math.floor(camY / T)), y1 = Math.min(M.rows - 1, Math.ceil((camY + VH) / T));
      const solid = (v) => v === 1 || v === 3 || v === 5 || v === 6 || v === 7 || v === 12 || v === 14 || v === 15 || v === 16 || v === 17;
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
        const v = M.tiles[ty * M.cols + tx];
        if (v === 0) continue;
        const X = tx * T, Y = ty * T;
        const up = ty > 0 ? M.tiles[(ty - 1) * M.cols + tx] : 0;
        if (v === 1 || v === 12) {
          if (TS && TS.top && TS.fill) {
            const img = !solid(up) ? TS.top[0] : TS.fill[(tx * 7 + ty * 13) % TS.fill.length];
            c.drawImage(img, X, Y);
          } else { c.fillStyle = '#6a4727'; c.fillRect(X, Y, T, T); }
        } else if (v === 3) {
          if (TS && TS.block) c.drawImage(TS.block, X, Y); else { c.fillStyle = '#7d7d8a'; c.fillRect(X, Y, T, T); }
        } else if (v === 4) {
          if (TS && TS.plank) c.drawImage(TS.plank, X, Y); else { c.fillStyle = '#c98a4a'; c.fillRect(X, Y + 2, T, 4); }
        } else if (v === 8) {
          if (TS && TS.spike) c.drawImage(TS.spike, X, Y); else { c.fillStyle = '#ccc'; c.fillRect(X, Y + 8, T, 8); }
        } else if (v === 10) {
          c.fillStyle = 'rgba(40,120,220,.75)'; c.fillRect(X, Y, T, T);
        } else if (v === 13) {                       // switch pad (state from the server)
          const i = M.switches.findIndex((s) => s.tx === tx && s.ty === ty);
          const on = i >= 0 && this.snap && this.snap.switches[i];
          c.fillStyle = '#555'; c.fillRect(X, Y + 11, T, 5);
          c.fillStyle = on ? '#7dff9a' : '#ff5a5a'; c.fillRect(X + 3, Y + 8, T - 6, 4);
        } else if (v === 14) {                       // door (wooden, closed until both switches are held)
          c.fillStyle = '#7a4a22'; c.fillRect(X, Y, T, T);
          c.fillStyle = '#4e2e14'; c.fillRect(X, Y + 5, T, 1); c.fillRect(X, Y + 11, T, 1); c.fillRect(X + 7, Y, 1, T);
        } else if (v === 15) {                       // marked object (hit it to open a path)
          const pulse = 0.6 + 0.4 * Math.sin(performance.now() / 200);
          c.fillStyle = `rgba(255,210,63,${pulse})`; c.fillRect(X, Y, T, T);
          c.fillStyle = '#5a3d00'; c.fillRect(X + 6, Y + 4, 4, 8); c.fillRect(X + 6, Y + 13, 4, 2);
        } else if (v === 16) {                       // spring pad
          c.fillStyle = '#444'; c.fillRect(X, Y + 10, T, 6);
          c.fillStyle = '#4fd35a'; c.fillRect(X + 2, Y + 4, T - 4, 6);
          c.fillStyle = '#b8ffb0'; c.fillRect(X + 6, Y + 2, 4, 2);
        } else if (v === 17) {                       // lock
          c.fillStyle = '#5b6470'; c.fillRect(X, Y, T, T);
          c.fillStyle = '#ffd23f'; c.fillRect(X + 6, Y + 6, 4, 4); c.fillRect(X + 7, Y + 10, 2, 4);
        } else {
          c.fillStyle = '#888'; c.fillRect(X, Y, T, T);
        }
      }
      // checkpoints: a flag that turns green when the team has reached it
      M.checks.forEach((ch) => {
        const on = this.snap && ch.id <= this.snap.cp;
        c.fillStyle = '#ddd'; c.fillRect(ch.x - 1, ch.y - 30, 2, 30);
        c.fillStyle = on ? '#4fd35a' : '#888'; c.fillRect(ch.x + 1, ch.y - 30, 8, 6);
      });
    },

    drawPickups(c, M, snap, now) {
      const bob = Math.sin(now / 200) * 1.5;
      const got = (arr, id) => arr.indexOf(id) >= 0;
      for (const co of M.coins) if (!got(snap.coinsGot, co.id)) {
        c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(co.x, co.y + bob, 4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#fff3a0'; c.fillRect(co.x - 2, co.y + bob - 2, 1, 1);
      }
      for (const gm of M.gems) if (!got(snap.gemsGot, gm.id)) {
        c.fillStyle = '#c08bff'; c.beginPath(); c.moveTo(gm.x, gm.y - 6 + bob); c.lineTo(gm.x + 5, gm.y + bob); c.lineTo(gm.x, gm.y + 6 + bob); c.lineTo(gm.x - 5, gm.y + bob); c.fill();
      }
      for (const k of M.keys) if (!got(snap.keysGot, k.id)) {
        c.fillStyle = '#ffd23f'; c.fillRect(k.x - 4, k.y - 2 + bob, 6, 4); c.fillRect(k.x + 2, k.y + bob, 4, 2);
      }
      for (const q of M.potions) if (!got(snap.potionsGot, q.id)) {
        c.fillStyle = '#ff9ad5'; c.fillRect(q.x - 3, q.y - 4 + bob, 6, 8); c.fillStyle = '#e0e0e0'; c.fillRect(q.x - 2, q.y - 6 + bob, 4, 2);
      }
    },

    drawBoss(c, M, snap, now) {
      const b = snap.boss;
      if (!b.active && b.hp >= b.maxHp && !b.air) {
        // not yet started: a dormant slime at the back of the arena
      }
      if (b.hp <= 0) return;
      const frames = OP.Art.boss('slimeking');
      const img = b.air ? frames.atk : frames.idle[Math.floor(now / 180) % frames.idle.length];
      const flip = b.dir !== undefined && b.dir < 0;
      c.save();
      c.translate(b.x + 23, 0);
      if (flip) c.scale(-1, 1);
      if (now - this.bossHitAt < 120) c.globalAlpha = 0.6;
      c.drawImage(img, -32, b.y + 38 - 60);
      c.restore();
      c.globalAlpha = 1;
      for (const s of b.spits) { c.fillStyle = '#9dff6a'; c.beginPath(); c.arc(s[0], s[1], 3, 0, Math.PI * 2); c.fill(); }
    },

    drawWarnings(c, M, snap, now) {
      const b = snap.boss;
      if (!b.active || b.hp <= 0) return;
      const pulse = 0.35 + 0.35 * Math.sin(now / 90);
      // shockwave zone: shown while the boss is in the air, before it lands
      if (b.air) {
        c.fillStyle = `rgba(255,120,40,${pulse * 0.6})`;
        c.beginPath(); c.ellipse(b.x + 23, GROUND_ROW * T, SHOCK_R, 5, 0, 0, Math.PI * 2); c.fill();
      }
      // charge telegraph: a red lane in the charge direction, shown before the run
      if (b.charge === 'warn') {
        const dir = b.dir || 1;
        c.fillStyle = `rgba(255,40,40,${pulse})`;
        c.fillRect(dir > 0 ? b.x + 23 : b.x + 23 - 200, GROUND_ROW * T - 22, 200, 22);
        c.fillStyle = '#fff'; c.font = 'bold 10px monospace'; c.textAlign = 'center';
        c.fillText('!!!', b.x + 23, b.y - 6);
      }
    },

    drawEnemy(c, e, now) {
      const sprite = OP.Art.enemy(e.k, 0);
      const frames = sprite.f;
      const img = frames[Math.floor(now / (1000 / (sprite.fps || 6))) % frames.length];
      const d = OP.Coop.EN[e.k] || { w: 12, h: 12, hp: 1 };
      c.save();
      c.translate(e.x + d.w / 2, 0);
      if (e.face < 0) c.scale(-1, 1);
      c.drawImage(img, -img.width / 2, e.y + d.h - img.height + 1);
      c.restore();
      if (d.hp > 1) { c.fillStyle = '#222'; c.fillRect(e.x, e.y - 4, d.w, 2); c.fillStyle = '#ff5a5a'; c.fillRect(e.x, e.y - 4, d.w * e.hp / d.hp, 2); }
    },

    drawPlayer(c, p, raw, now) {
      if (!p) return;
      const info = this.info || {};
      const charId = (info.avatars && info.avatars[p.uid]) || 'rowan';
      const H = OP.Art.hero(charId, 'classic', 'blue');
      const tt = Math.floor(now / 90);
      let a, fi;
      if (raw.down) { a = H.death; fi = 3; }
      else if (raw.atk) { a = H.attack; fi = 2; }
      else if (Math.abs(raw.vy) > 1) { a = raw.vy < 0 ? H.jump : H.fall; fi = 0; }
      else if (Math.abs(raw.vx) > 0.2) { a = H.run; fi = tt % a.f.length; }
      else { a = H.idle; fi = Math.floor(tt / 2) % 4; }
      const img = a.f[fi];
      const hurt = this.hurtAt[p.uid] && now - this.hurtAt[p.uid] < 200;
      c.save();
      c.translate(Math.round(p.x + 5), 0);
      if (raw.face < 0) c.scale(-1, 1);
      if (raw.pot) { c.fillStyle = 'rgba(255,154,213,.35)'; c.beginPath(); c.arc(0, p.y + 7 - 12, 14, 0, Math.PI * 2); c.fill(); }
      if (hurt) c.globalAlpha = 0.45;
      c.drawImage(img, -25, Math.round(p.y + 14 - 32));
      c.restore();
      c.globalAlpha = 1;
      if (raw.down) {
        c.fillStyle = '#000'; c.fillRect(p.x - 2, p.y - 8, 14, 2);
        c.fillStyle = '#7dff9a'; c.fillRect(p.x - 2, p.y - 8, 14 * clamp(raw.reviveT / 180, 0, 1), 2);
      }
      if (p.uid === this.myUid) { c.fillStyle = '#ffd23f'; c.fillRect(p.x + 3, p.y - 14, 4, 2); }
    },
  };

  // Screen renderer (same pattern as the duel screen).
  // Leaving the app (Android: switching apps, locking the screen) pauses the mission for everyone.
  document.addEventListener('visibilitychange', () => { if (document.hidden && C.info && !C.result && !C.paused) C.setPaused(true); });
  OP.UI && (OP.UI.r_coop = function (el) {
    if (!C.info) { OP.UI.show('party'); return; }
    if (!el.dataset.built) C.build(el);
    OP.Input.reset();
    C.lastSent = '';
    if (C.sentPause && C.room && C.room.connection && C.room.connection.isOpen) C.room.send('coopPause', { on: false });
    C.paused = false; C.sentPause = false; C.neutralSent = false;
    const pb = document.getElementById('pausebtn'); if (pb) pb.classList.remove('on');   // the global pause button is Single Player only
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    // touch controls on the co-op screen use the same settings as Single Player (auto = on for touch devices)
    const st = OP.D().settings, touch = document.getElementById('touch');
    OP.UI.touchOn = st.touch === 'on' || (st.touch === 'auto' && !!OP.isTouch);
    const wrap = el.querySelector('.coopWrap');
    if (wrap) { wrap.classList.toggle('touchUI', !!OP.UI.touchOn); wrap.style.setProperty('--bs', st.btnSize); }   // reserves a band for the on-screen controls
    if (touch) {
      touch.classList.toggle('on', OP.UI.touchOn);
      touch.classList.toggle('left', st.layout === 'left');
      touch.style.setProperty('--bs', st.btnSize);
    }
    C.renderHud();
    C.renderResult();
    C.start();
  });
})(window.OP = window.OP || {});
