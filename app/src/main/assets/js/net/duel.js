/* OUTPOST: PIXEL QUEST - 1v1 duel screen. The server runs the match; this file only sends key states and draws what it receives. */
(function (OP) {
  'use strict';
  const AW = 480, AH = 240, GROUND = 200;
  const LANG = {
    en: { you: 'You', opp: 'Opponent', victory: 'VICTORY', defeat: 'DEFEAT', draw: 'DRAW', ko: 'Knockout', timeout: 'Time is up', forfeit: 'Opponent left the match',
      rewards: 'Rewards', xp: 'XP', coins: 'Coins', rating: 'Rating', rematch: 'REMATCH', rematchWait: 'Waiting for your opponent…', lobby: 'LOBBY',
      leave: 'FORFEIT', leaveSure: 'TAP AGAIN TO FORFEIT', fight: 'FIGHT!', paused: 'Opponent reconnecting… match paused', time: 'Time', settleFailed: 'The result could not be recorded. Please try again later.' },
    es: { you: 'Tú', opp: 'Rival', victory: 'VICTORIA', defeat: 'DERROTA', draw: 'EMPATE', ko: 'K.O.', timeout: 'Se acabó el tiempo', forfeit: 'El rival abandonó la partida',
      rewards: 'Recompensas', xp: 'XP', coins: 'Monedas', rating: 'Clasificación', rematch: 'REVANCHA', rematchWait: 'Esperando a tu rival…', lobby: 'SALA',
      leave: 'ABANDONAR', leaveSure: 'TOCA DE NUEVO PARA ABANDONAR', fight: '¡PELEA!', paused: 'El rival se reconecta… partida en pausa', time: 'Tiempo', settleFailed: 'No se pudo registrar el resultado. Inténtalo más tarde.' },
    fr: { you: 'Toi', opp: 'Adversaire', victory: 'VICTOIRE', defeat: 'DÉFAITE', draw: 'ÉGALITÉ', ko: 'K.O.', timeout: 'Temps écoulé', forfeit: "L'adversaire a quitté la partie",
      rewards: 'Récompenses', xp: 'XP', coins: 'Pièces', rating: 'Classement', rematch: 'REVANCHE', rematchWait: "En attente de l'adversaire…", lobby: 'SALON',
      leave: 'ABANDONNER', leaveSure: 'APPUIE ENCORE POUR ABANDONNER', fight: 'COMBAT !', paused: "L'adversaire se reconnecte… partie en pause", time: 'Temps', settleFailed: "Le résultat n'a pas pu être enregistré. Réessaie plus tard." },
    hi: { you: 'आप', opp: 'प्रतिद्वंदी', victory: 'जीत', defeat: 'हार', draw: 'बराबरी', ko: 'नॉकआउट', timeout: 'समय समाप्त', forfeit: 'प्रतिद्वंदी ने मैच छोड़ दिया',
      rewards: 'इनाम', xp: 'XP', coins: 'सिक्के', rating: 'रेटिंग', rematch: 'रीमैच', rematchWait: 'प्रतिद्वंदी का इंतज़ार…', lobby: 'लॉबी',
      leave: 'छोड़ें', leaveSure: 'छोड़ने के लिए फिर से दबाएँ', fight: 'लड़ो!', paused: 'प्रतिद्वंदी फिर से जुड़ रहा है… मैच रुका है', time: 'समय', settleFailed: 'नतीजा दर्ज नहीं हो सका। बाद में फिर कोशिश करें।' },
  };
  const t = (k) => {
    const lang = (OP.Save && OP.Save.data && OP.Save.data.settings && OP.Save.data.settings.lang) || 'en';
    return (LANG[lang] && LANG[lang][k]) || LANG.en[k] || k;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const D = OP.Duel = {
    room: null, info: null, snap: null, prev: null, snapAt: 0, result: null, votes: [], notice: '',
    flash: {}, leaveArmed: false, lastSent: '', ctx: null, canvas: null, raf: 0, fightUntil: 0, lastPhase: null,

    // Called by the room connection (social.js) for each new room.
    bind(room) {
      this.room = room;
      room.onMessage('duelStart', (m) => this.onStart(m));
      room.onMessage('snap', (m) => this.onSnap(m));
      room.onMessage('matchResult', (m) => { this.result = m; this.leaveArmed = false; this.renderHud(); this.renderResult(); });
      room.onMessage('rematchVote', (m) => { this.votes = m.uids || []; this.renderResult(); });
      room.onMessage('rematchStarted', () => { this.info = null; this.snap = null; this.result = null; this.votes = []; OP.UI.show('party'); });
      room.onMessage('playerDisconnected', (m) => { this.notice = m.uid; });
      room.onMessage('playerReconnected', () => { this.notice = ''; });
      room.onMessage('closed', () => { this.info = null; this.snap = null; if (OP.UI.cur === 'duel') OP.UI.show('party'); });
      room.onMessage('error', (m) => { if (m && m.code === 'settle_failed' && this.result === null) { this.notice = 'settle'; this.renderResult(); } });
    },

    onStart(m) {
      const same = this.info && this.info.matchId === m.matchId;
      this.info = m;
      if (!same) { this.snap = null; this.prev = null; this.result = null; this.votes = []; this.flash = {}; this.lastPhase = null; this.leaveArmed = false; }
      if (OP.UI.cur !== 'duel') OP.UI.show('duel'); else this.renderHud();
    },

    onSnap(m) {
      if (!this.info) return;
      if (this.snap) this.prev = this.snap;
      this.snap = m;
      this.snapAt = performance.now();
      for (const e of m.events || []) if (e.type === 'hit') this.flash[e.on] = this.snapAt + 140;
      if (m.phase === 'fighting' && this.lastPhase !== 'fighting') this.fightUntil = this.snapAt + 700;
      this.lastPhase = m.phase;
      if (OP.UI.cur === 'duel') this.renderHud();
    },

    // --- screen --------------------------------------------------------------------------------
    build(el) {
      el.innerHTML = `<div class="duelWrap">
        <div class="duelHud"><div class="dPl" id="dA"><span class="dName"></span><div class="dBar"><i></i></div></div>
          <div class="dTime" id="dT">--:--</div>
          <div class="dPl r" id="dB"><span class="dName"></span><div class="dBar"><i></i></div></div></div>
        <div class="duelStage"><canvas id="dCanvas" width="${AW}" height="${AH}"></canvas>
          <div class="dResult" id="dRes" hidden></div></div>
        <div class="duelBar"><span id="dStatus"></span><button class="btn red small" id="dLeave"><span></span></button></div>
      </div>`;
      this.canvas = el.querySelector('#dCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      el.querySelector('#dLeave').onclick = () => this.leave();
      el.dataset.built = '1';
    },

    leave() {
      if (!this.result && !this.leaveArmed) { this.leaveArmed = true; this.renderHud(); return; }
      const room = this.room; this.info = null; this.snap = null; this.result = null;
      if (room && OP.Social) OP.Social.leaveRoom();
      else OP.UI.show('party');
    },

    renderHud() {
      const el = OP.UI.screens ? OP.UI.screens.duel : document.getElementById('sc-duel');
      if (!el || !this.info) return;
      const me = OP.Account.user && OP.Account.user.uid;
      const names = this.info.names || {};
      const opp = this.info.uids.find(u => u !== me) || this.info.uids[1];
      const left = me || this.info.uids[0];
      const hpOf = (uid) => { const f = this.snap && this.snap.fighters.find(x => x.uid === uid); return f ? f.hp : 100; };
      const set = (id, uid, label) => {
        const box = el.querySelector(id); if (!box) return;
        box.querySelector('.dName').textContent = label;
        box.querySelector('.dBar i').style.width = Math.max(0, Math.min(100, hpOf(uid))) + '%';
      };
      set('#dA', left, t('you') + ' · ' + (names[left] || ''));
      set('#dB', opp, (names[opp] || t('opp')));
      const timeLeft = this.snap ? this.snap.timeLeftMs : this.info.durationMs;
      el.querySelector('#dT').textContent = `${t('time')} ${Math.ceil(timeLeft / 1000)}s`;
      const status = el.querySelector('#dStatus');
      const btn = el.querySelector('#dLeave span');
      if (this.snap && this.snap.paused && !this.result) status.textContent = t('paused');
      else status.textContent = this.notice === 'settle' ? t('settleFailed') : '';
      btn.textContent = this.leaveArmed ? t('leaveSure') : t('leave');
      el.querySelector('#dLeave').hidden = !!this.result;
    },

    renderResult() {
      const el = document.getElementById('sc-duel');
      const box = el && el.querySelector('#dRes');
      if (!box) return;
      if (!this.result) { box.hidden = true; return; }
      const r = this.result;
      const outcome = r.outcome;
      const heading = outcome === 'win' ? t('victory') : outcome === 'loss' ? t('defeat') : t('draw');
      const why = r.reason === 'ko' ? t('ko') : r.reason === 'timeout' ? t('timeout') : t('forfeit');
      const waiting = this.votes.length === 1 && this.votes[0] === (OP.Account.user && OP.Account.user.uid);
      box.hidden = false;
      box.innerHTML = `<div class="dResTitle ${outcome}">${esc(heading)}</div>
        <div class="dResWhy">${esc(why)}</div>
        <div class="dResRow">${esc(t('rewards'))}: ${esc(t('xp'))} +${r.you.xp} · ${esc(t('coins'))} +${r.you.coins}</div>
        <div class="dResRow">${esc(t('rating'))}: ${r.you.rating.delta >= 0 ? '+' : ''}${r.you.rating.delta} → ${r.you.rating.after}</div>
        <div class="row"><button class="btn green small" id="dRematch"><span>${esc(t('rematch'))}</span></button>
        <button class="btn blue small" id="dLobby"><span>${esc(t('lobby'))}</span></button></div>
        ${waiting ? `<div class="dResWhy">${esc(t('rematchWait'))}</div>` : ''}`;
      box.querySelector('#dRematch').onclick = () => { if (this.room) this.room.send('rematch', {}); };
      box.querySelector('#dLobby').onclick = () => { this.leave(); };
      box.querySelector('#dRematch').disabled = waiting;
    },

    start() {
      if (this.raf) return;
      const tick = () => {
        if (OP.UI.cur !== 'duel') { this.raf = 0; return; }
        this.frame();
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    },

    // Sends the held keys (on change) and presses (edges). Uses the same input module as Single Player.
    sendInput() {
      if (!this.room || !this.info || !this.snap || this.result) return;
      if (this.snap.phase !== 'countdown' && this.snap.phase !== 'fighting') return;
      const I = OP.Input;
      I.pollPad();
      const msg = { l: !!I.left, r: !!I.right, jp: !!I.jumpPressed, ap: !!I.atkPressed };
      const key = `${msg.l}${msg.r}`;
      if (key !== this.lastSent || msg.jp || msg.ap) { this.room.send('input', msg); this.lastSent = key; }
      I.endFrame();
    },

    frame() {
      this.sendInput();
      if (!this.ctx || !this.info) return;
      this.draw(performance.now());
    },

    draw(now) {
      const c = this.ctx, info = this.info, snap = this.snap;
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, AH);
      g.addColorStop(0, '#24365e'); g.addColorStop(1, '#86b4d6');
      c.fillStyle = g; c.fillRect(0, 0, AW, AH);
      c.fillStyle = '#4c7448';                       // far hills
      c.beginPath(); c.moveTo(0, GROUND); c.lineTo(60, 150); c.lineTo(140, GROUND); c.lineTo(230, 160); c.lineTo(330, GROUND); c.lineTo(420, 150); c.lineTo(AW, GROUND); c.fill();
      c.fillStyle = '#6a4727'; c.fillRect(0, GROUND, AW, AH - GROUND);   // ground
      c.fillStyle = '#8fc75a'; c.fillRect(0, GROUND, AW, 5);
      c.fillStyle = '#3a2716'; c.fillRect(0, 0, 4, AH); c.fillRect(AW - 4, 0, 4, AH);   // arena edges
      for (const p of info.platforms || []) {
        c.fillStyle = '#c98a4a'; c.fillRect(p.x, p.y, p.w, 3);
        c.fillStyle = '#8a5526'; c.fillRect(p.x, p.y + 3, p.w, 5);
        c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(p.x, p.y + 8, p.w, 2);
      }
      if (!snap) return;
      // draw the state one tick behind the newest snapshot, interpolated between the last two
      const alpha = Math.max(0, Math.min(1, (now - this.snapAt) / 33.3));
      for (const f of snap.fighters) {
        const pf = this.prev && this.prev.fighters.find(x => x.uid === f.uid);
        const x = pf ? pf.x + (f.x - pf.x) * alpha : f.x;
        const y = pf ? pf.y + (f.y - pf.y) * alpha : f.y;
        this.drawFighter(c, f, x, y, now, info);
      }
      // countdown and fight banner
      if (snap.phase === 'countdown') {
        const n = Math.max(1, Math.ceil(snap.countdownMs / 1000));
        this.banner(c, String(n));
      } else if (now < this.fightUntil) {
        this.banner(c, t('fight'));
      }
    },

    banner(c, text) {
      c.save(); c.font = 'bold 44px monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText(text, AW / 2 + 3, AH / 2 + 3);
      c.fillStyle = '#ffd23f'; c.fillText(text, AW / 2, AH / 2); c.restore();
    },

    drawFighter(c, f, x, y, now, info) {
      const charId = (info.avatars && info.avatars[f.uid]) || 'rowan';
      const H = OP.Art.hero(charId, 'classic', 'blue');
      let a, fi;
      const tt = Math.floor(now / 90);
      if (f.hp <= 0) { a = H.death; fi = 3; }
      else if (f.stun) { a = H.hurt; fi = 0; }
      else if (f.atk) { a = H.attack; fi = 2; }
      else if (Math.abs(f.vy) > 20) { a = f.vy < 0 ? H.jump : H.fall; fi = 0; }
      else if (Math.abs(f.vx) > 20) { a = H.run; fi = tt % a.f.length; }
      else { a = H.idle; fi = Math.floor(tt / 2) % 4; }
      const img = a.f[fi];
      c.save();
      c.translate(Math.round(x + 6), 0);
      if (f.face < 0) c.scale(-1, 1);
      if (this.flash[f.uid] && now < this.flash[f.uid]) c.globalAlpha = 0.45;
      c.drawImage(img, -25, Math.round(y + 26 - 32));
      c.restore();
    },
  };

  // Screen renderer: built once, then the canvas loop takes over.
  OP.UI && (OP.UI.r_duel = function (el) {
    if (!D.info) { OP.UI.show('party'); return; }
    if (!el.dataset.built) D.build(el);
    OP.Input.reset();
    D.lastSent = '';
    D.leaveArmed = false;
    const touch = document.getElementById('touch');
    if (touch) touch.classList.toggle('on', !!OP.UI.touchOn);
    D.renderHud();
    D.renderResult();
    D.start();
  });
})(window.OP = window.OP || {});
