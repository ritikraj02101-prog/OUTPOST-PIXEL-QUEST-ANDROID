// Accounts and cloud save. Single Player never needs this file to work: it only talks to the
// server when the player opens the Account screen. Auth is Firebase (email/password); the server
// verifies the ID token on every request. Rewards and stats are never written by the client.
(function (OP) {
  'use strict';
  const FIREBASE_SDK = 'https://cdn.jsdelivr.net/npm/firebase@13.5.1';
  const NAME_RE = /^[A-Za-z][A-Za-z0-9_]{2,15}$/;

  const LANG = {
    en: { account: 'ACCOUNT', notSetup: 'Online accounts are not set up yet. Single Player works without them.',
      login: 'LOG IN', signup: 'SIGN UP', email: 'Email', password: 'Password', username: 'Username',
      displayName: 'Display name', avatar: 'Avatar', bio: 'Bio', logout: 'LOG OUT', forgot: 'Forgot password?',
      resetSent: 'Password reset email sent.', chooseUsername: 'Choose a username to finish your profile.',
      create: 'CREATE PROFILE', save: 'SAVE PROFILE', syncUp: 'SAVE TO CLOUD', syncDown: 'RESTORE FROM CLOUD',
      noCloud: 'No cloud save found.', synced: 'Saved to cloud.', restored: 'Progress restored from cloud.',
      restoreWarn: 'Replace this device\u2019s progress with the cloud save?', stats: 'Stats', level: 'Level',
      coins: 'Coins', rank: 'Rank', wins: 'Wins', losses: 'Losses', matches: 'Matches', signedIn: 'Signed in as',
      errTaken: 'That username is taken. Try another.', errUsername: 'Username: 3-16 letters, digits or _, starting with a letter.',
      errNet: 'No connection to the server. Check your internet.', errAuth: 'Email or password is wrong.',
      errPw: 'Password must be at least 6 characters.', errGeneric: 'Something went wrong. Try again.',
      saved: 'Saved.', busy: 'Please wait…', google: 'Google sign-in comes with the Android app.', online: 'Online', offline: 'Offline' },
    hi: { account: 'अकाउंट', notSetup: 'ऑनलाइन अकाउंट अभी सेट नहीं हैं। सिंगल प्लेयर बिना इसके चलता है।',
      login: 'लॉग इन', signup: 'साइन अप', email: 'ईमेल', password: 'पासवर्ड', username: 'यूज़रनेम',
      displayName: 'डिस्प्ले नाम', avatar: 'अवतार', bio: 'बायो', logout: 'लॉग आउट', forgot: 'पासवर्ड भूल गए?',
      resetSent: 'पासवर्ड रीसेट ईमेल भेज दिया गया।', chooseUsername: 'प्रोफ़ाइल पूरी करने के लिए यूज़रनेम चुनें।',
      create: 'प्रोफ़ाइल बनाएं', save: 'प्रोफ़ाइल सेव करें', syncUp: 'क्लाउड पर सेव करें', syncDown: 'क्लाउड से वापस लाएं',
      noCloud: 'क्लाउड पर कोई सेव नहीं मिला।', synced: 'क्लाउड पर सेव हो गया।', restored: 'क्लाउड से प्रगति वापस लाई गई।',
      restoreWarn: 'क्या इस डिवाइस की प्रगति क्लाउड सेव से बदल दें?', stats: 'आंकड़े', level: 'लेवल',
      coins: 'सिक्के', rank: 'रैंक', wins: 'जीत', losses: 'हार', matches: 'मैच', signedIn: 'इस अकाउंट से साइन इन',
      errTaken: 'यह यूज़रनेम पहले से लिया गया है।', errUsername: 'यूज़रनेम: 3-16 अक्षर, अंक या _, अक्षर से शुरू।',
      errNet: 'सर्वर से कनेक्शन नहीं है। इंटरनेट जांचें।', errAuth: 'ईमेल या पासवर्ड गलत है।',
      errPw: 'पासवर्ड कम से कम 6 अक्षरों का हो।', errGeneric: 'कुछ गलत हो गया। फिर कोशिश करें।',
      saved: 'सेव हो गया।', busy: 'कृपया प्रतीक्षा करें…', google: 'Google साइन-इन Android ऐप के साथ आएगा।', online: 'ऑनलाइन', offline: 'ऑफ़लाइन' },
    es: { account: 'CUENTA', notSetup: 'Las cuentas en línea aún no están configuradas. Un jugador funciona sin ellas.',
      login: 'INICIAR SESIÓN', signup: 'REGISTRARSE', email: 'Correo', password: 'Contraseña', username: 'Usuario',
      displayName: 'Nombre visible', avatar: 'Avatar', bio: 'Bio', logout: 'CERRAR SESIÓN', forgot: '¿Olvidaste la contraseña?',
      resetSent: 'Correo para restablecer enviado.', chooseUsername: 'Elige un usuario para terminar tu perfil.',
      create: 'CREAR PERFIL', save: 'GUARDAR PERFIL', syncUp: 'GUARDAR EN LA NUBE', syncDown: 'RESTAURAR DE LA NUBE',
      noCloud: 'No hay partida guardada en la nube.', synced: 'Guardado en la nube.', restored: 'Progreso restaurado desde la nube.',
      restoreWarn: '¿Reemplazar el progreso de este dispositivo con el de la nube?', stats: 'Estadísticas', level: 'Nivel',
      coins: 'Monedas', rank: 'Rango', wins: 'Victorias', losses: 'Derrotas', matches: 'Partidas', signedIn: 'Sesión iniciada como',
      errTaken: 'Ese usuario ya está en uso.', errUsername: 'Usuario: 3-16 letras, números o _, empieza con letra.',
      errNet: 'Sin conexión con el servidor. Revisa tu internet.', errAuth: 'Correo o contraseña incorrectos.',
      errPw: 'La contraseña debe tener al menos 6 caracteres.', errGeneric: 'Algo salió mal. Inténtalo de nuevo.',
      saved: 'Guardado.', busy: 'Espera…', google: 'El inicio con Google llega con la app de Android.', online: 'En línea', offline: 'Sin conexión' },
    fr: { account: 'COMPTE', notSetup: 'Les comptes en ligne ne sont pas encore configurés. Le solo fonctionne sans eux.',
      login: 'CONNEXION', signup: 'INSCRIPTION', email: 'E-mail', password: 'Mot de passe', username: 'Pseudo',
      displayName: 'Nom affiché', avatar: 'Avatar', bio: 'Bio', logout: 'DÉCONNEXION', forgot: 'Mot de passe oublié ?',
      resetSent: 'E-mail de réinitialisation envoyé.', chooseUsername: 'Choisis un pseudo pour finir ton profil.',
      create: 'CRÉER LE PROFIL', save: 'ENREGISTRER', syncUp: 'SAUVEGARDER DANS LE CLOUD', syncDown: 'RESTAURER DEPUIS LE CLOUD',
      noCloud: 'Aucune sauvegarde dans le cloud.', synced: 'Sauvegardé dans le cloud.', restored: 'Progression restaurée depuis le cloud.',
      restoreWarn: 'Remplacer la progression de cet appareil par la sauvegarde cloud ?', stats: 'Statistiques', level: 'Niveau',
      coins: 'Pièces', rank: 'Rang', wins: 'Victoires', losses: 'Défaites', matches: 'Matchs', signedIn: 'Connecté en tant que',
      errTaken: 'Ce pseudo est déjà pris.', errUsername: 'Pseudo : 3-16 lettres, chiffres ou _, commence par une lettre.',
      errNet: 'Pas de connexion au serveur. Vérifie ton internet.', errAuth: 'E-mail ou mot de passe incorrect.',
      errPw: 'Le mot de passe doit contenir au moins 6 caractères.', errGeneric: 'Une erreur est survenue. Réessaie.',
      saved: 'Enregistré.', busy: 'Patiente…', google: 'La connexion Google arrive avec l\u2019application Android.', online: 'En ligne', offline: 'Hors ligne' }
  };
  const t = (k) => {
    const lang = (OP.Save && OP.Save.data && OP.Save.data.settings && OP.Save.data.settings.lang) || 'en';
    return (LANG[lang] && LANG[lang][k]) || LANG.en[k] || k;
  };

  const Acc = OP.Account = {
    provider: null,      // { signUp, signIn, signOut, sendReset, idToken, current }
    user: null,          // { uid, email }
    wallet: null,        // private: { coins, gems, inventory } (owner only)
    profile: null,       // server profile (public + own economy fields)
    online: null,        // null = unknown, true/false after the last server call
    busy: false,
    msg: '', msgKind: '',
    t,

    serverUrl() { return (window.OP_NET && window.OP_NET.serverUrl || '').replace(/\/$/, ''); },
    isConfigured() {
      const n = window.OP_NET || {};
      return !!(n.serverUrl && !/^REPLACE_ME/.test(n.serverUrl));
    },
    isFirebaseConfigured() {
      const f = (window.OP_NET && window.OP_NET.firebase) || {};
      return !!(f.apiKey && !/^REPLACE_ME/.test(f.apiKey) && f.projectId && !/^REPLACE_ME/.test(f.projectId));
    },
    setProvider(p) { this.provider = p; },

    // Loads the Firebase SDK only when the account screen needs it (keeps Single Player offline).
    async ensureProvider() {
      if (this.provider) return this.provider;
      if (!this.isFirebaseConfigured()) return null;
      const app = await import(`${FIREBASE_SDK}/app/+esm`);
      const auth = await import(`${FIREBASE_SDK}/auth/+esm`);
      const a = auth.getAuth(app.initializeApp(window.OP_NET.firebase));
      this.provider = {
        signUp: async (email, pw) => { const c = await auth.createUserWithEmailAndPassword(a, email, pw); auth.sendEmailVerification(c.user).catch(() => {}); return { uid: c.user.uid, email: c.user.email }; },
        signIn: async (email, pw) => { const c = await auth.signInWithEmailAndPassword(a, email, pw); return { uid: c.user.uid, email: c.user.email }; },
        signOut: () => auth.signOut(a),
        sendReset: (email) => auth.sendPasswordResetEmail(a, email),
        idToken: () => (a.currentUser ? a.currentUser.getIdToken() : null),
        current: () => (a.currentUser ? { uid: a.currentUser.uid, email: a.currentUser.email } : null),
      };
      return this.provider;
    },

    async restoreSession() {
      const p = await this.ensureProvider();
      this.user = p ? p.current() : null;
      if (this.user) await this.refreshProfile();
    },

    // Every server call carries the Firebase ID token. The server verifies it; the client's word is never trusted.
    async api(method, path, body) {
      const p = await this.ensureProvider();
      const token = p && await p.idToken();
      if (!token) throw { code: 'signed_out', message: t('errAuth') };
      let r;
      try {
        r = await fetch(this.serverUrl() + path, {
          method, headers: { Authorization: 'Bearer ' + token, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
          body: body !== undefined ? JSON.stringify(body) : undefined,
        });
      } catch (e) { this.online = false; throw { code: 'offline', message: t('errNet') }; }
      this.online = true;
      const json = await r.json().catch(() => ({}));
      if (!r.ok) throw { code: json.error || 'http_' + r.status, message: json.message || t('errGeneric'), status: r.status };
      return json;
    },

    async run(fn) {
      const busyText = t('busy');
      this.busy = true; this.msg = busyText; this.msgKind = 'info';
      try { await fn(); } catch (e) { this.setError(e); } finally { this.busy = false; }
      if (this.msg === busyText) { this.msg = ''; this.msgKind = ''; } // success with no message
      if (OP.UI && OP.UI.cur === 'account') OP.UI.rerender();
    },
    setError(e) {
      const map = { username_taken: 'errTaken', invalid_username: 'errUsername', reserved_username: 'errUsername', offline: 'errNet', signed_out: 'errAuth' };
      const fbCode = e && e.code && String(e.code).startsWith('auth/');
      let text = map[e && e.code] ? t(map[e.code]) : (fbCode ? t(e.code === 'auth/weak-password' ? 'errPw' : 'errAuth') : (e && e.message) || t('errGeneric'));
      this.msg = text; this.msgKind = 'error';
    },
    ok(text) { this.msg = text; this.msgKind = 'ok'; },

    async refreshProfile() {
      try {
        const r = await this.api('GET', '/api/me');
        this.profile = r.profile; if (r.wallet) this.wallet = r.wallet;
      } catch (e) {
        if (e.status === 404) { this.profile = null; this.wallet = null; } else throw e;
      }
    },

    signUp(email, pw, username) {
      return this.run(async () => {
        if (String(pw).length < 6) throw { code: 'auth/weak-password' };
        if (!NAME_RE.test(username || '')) throw { code: 'invalid_username' };
        const p = await this.ensureProvider();
        this.user = await p.signUp(email, pw);
        setSignedInHint(true);
        await this.createProfile(username);
      });
    },
    signIn(email, pw) {
      return this.run(async () => {
        const p = await this.ensureProvider();
        this.user = await p.signIn(email, pw);
        setSignedInHint(true);
        await this.refreshProfile();
      });
    },
    logout() {
      return this.run(async () => {
        const p = await this.ensureProvider();
        if (p) await p.signOut();
        setSignedInHint(false);
        this.user = null; this.profile = null; this.wallet = null; this.msg = ''; this.msgKind = '';
        mode = 'login';
      });
    },
    forgot(email) {
      return this.run(async () => {
        const p = await this.ensureProvider();
        await p.sendReset(email);
        this.ok(t('resetSent'));
      });
    },
    createProfile(username) {
      return this.run(async () => {
        if (!NAME_RE.test(username || '')) throw { code: 'invalid_username' };
        const r = await this.api('POST', '/api/profile', { username });
        this.profile = r.profile; if (r.wallet) this.wallet = r.wallet;
        this.ok(t('saved'));
      });
    },
    updateProfile(patch) {
      return this.run(async () => {
        const r = await this.api('PATCH', '/api/profile', patch);
        this.profile = r.profile; if (r.wallet) this.wallet = r.wallet; this.ok(t('saved'));
      });
    },
    // Cloud save: uploads the single-player save. Single Player progress is not competitive, so the
    // server only checks shape and size (see server/src/http/api.js).
    saveToCloud() {
      return this.run(async () => {
        const data = Object.assign({}, OP.Save.data, { version: OP.Save.data.version || 1 });
        await this.api('PUT', '/api/save', { save: data });
        this.ok(t('synced'));
      });
    },
    restoreFromCloud() {
      return this.run(async () => {
        const r = await this.api('GET', '/api/save');
        if (!r.save) { this.msg = t('noCloud'); this.msgKind = 'error'; return; }
        Object.assign(OP.Save.data, r.save);
        OP.Save.touch(); OP.Save.flush();
        this.ok(t('restored'));
      });
    },
  };

  // ---- Account screen ----
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let mode = 'login';

  function msgHtml() {
    return Acc.msg ? `<div class="accMsg ${Acc.msgKind}" role="status">${esc(Acc.msg)}</div>` : '';
  }

  OP.UI && (OP.UI.r_account = function (el) {
    const body = (() => {
      if (!Acc.isConfigured() && !Acc.provider) return `<div class="accCard"><p>${t('notSetup')}</p></div>`;
      if (!Acc.user) return signedOutHtml();
      if (!Acc.profile) return `<div class="accCard"><p>${esc(t('signedIn'))} <b>${esc(Acc.user.email)}</b></p><p>${t('chooseUsername')}</p>
        <form id="fUser" class="accForm"><input id="iUser" maxlength="16" placeholder="${t('username')}" autocomplete="username" required>
        <button class="btn green" type="submit" ${Acc.busy ? 'disabled' : ''}><span>${t('create')}</span></button>${msgHtml()}</form>
        <button class="btn red small" id="bOut">${t('logout')}</button></div>`;
      return profileHtml();
    })();
    el.innerHTML = OP.UI.bar(t('account'), 'home') + `<div class="accWrap"><div class="accStatus ${Acc.online === false ? 'off' : ''}">${Acc.online === false ? t('offline') : (Acc.online ? t('online') : '')}</div>${body}</div>`;
    // Same navigation as the other screens: [data-go] buttons (Back) switch screens.
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { OP.Audio.sfx('back'); OP.UI.show(b.dataset.go); });
    bindAccount(el);
  });

  function signedOutHtml() {
    return `<div class="accCard">
      <div class="accTabs"><button class="tab ${mode === 'login' ? 'on' : ''}" data-m="login">${t('login')}</button><button class="tab ${mode === 'signup' ? 'on' : ''}" data-m="signup">${t('signup')}</button></div>
      <form id="fAuth" class="accForm">
        <input id="iEmail" type="email" placeholder="${t('email')}" autocomplete="email" required>
        <input id="iPw" type="password" minlength="6" placeholder="${t('password')}" autocomplete="${mode === 'login' ? 'current-password' : 'new-password'}" required>
        ${mode === 'signup' ? `<input id="iName" maxlength="16" placeholder="${t('username')}" autocomplete="username" required>` : ''}
        <button class="btn green" type="submit" ${Acc.busy ? 'disabled' : ''}><span>${mode === 'login' ? t('login') : t('signup')}</span></button>
        ${mode === 'login' ? `<button class="linkBtn" type="button" id="bForgot">${t('forgot')}</button>` : ''}
        ${msgHtml()}
      </form>
      <p class="accNote">${t('google')}</p></div>`;
  }

  function avatarImg(id) {
    try { const c = OP.Art.heroHeadCanvas(id, 'default'); return `<img src="${c.toDataURL()}" alt="">`; } catch (e) { return ''; }
  }

  function profileHtml() {
    const p = Acc.profile, s = p.stats || {};
    const avatars = ['rowan', 'mira', 'brom', 'zeph'];
    return `<div class="accCard">
      <div class="accHead"><b>${esc(p.username)}</b> <span class="accRank">${esc(p.rank)}</span></div>
      <div class="accStats"><span>${t('level')} ${p.level}</span><span>${t('coins')} ${(Acc.wallet && Acc.wallet.coins) || 0}</span><span>${t('wins')} ${s.wins || 0}</span><span>${t('losses')} ${s.losses || 0}</span><span>${t('matches')} ${s.matchesPlayed || 0}</span></div>
      <form id="fProfile" class="accForm">
        <input id="iDisp" maxlength="20" value="${esc(p.displayName)}" placeholder="${t('displayName')}">
        <div class="accAvatars">${avatars.map(a => `<button type="button" class="av ${p.avatarId === a ? 'on' : ''}" data-av="${a}" aria-label="${a}">${avatarImg(a)}<i>${a}</i></button>`).join('')}</div>
        <input id="iBio" maxlength="120" value="${esc(p.bio)}" placeholder="${t('bio')}">
        <button class="btn blue small" type="submit" ${Acc.busy ? 'disabled' : ''}><span>${t('save')}</span></button>
      </form>
      <div class="accSync">
        <button class="btn green small" id="bUp" ${Acc.busy ? 'disabled' : ''}><span>${t('syncUp')}</span></button>
        <button class="btn blue small" id="bDown" ${Acc.busy ? 'disabled' : ''}><span>${t('syncDown')}</span></button>
      </div>
      ${msgHtml()}
      <button class="btn red small" id="bOut">${t('logout')}</button></div>`;
  }

  function bindAccount(el) {
    el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { mode = b.dataset.m; Acc.msg = ''; OP.UI.rerender(); });
    const fa = el.querySelector('#fAuth');
    if (fa) fa.onsubmit = (e) => {
      e.preventDefault();
      const email = el.querySelector('#iEmail').value.trim(), pw = el.querySelector('#iPw').value;
      if (mode === 'login') Acc.signIn(email, pw);
      else Acc.signUp(email, pw, el.querySelector('#iName').value.trim());
    };
    const bf = el.querySelector('#bForgot');
    if (bf) bf.onclick = () => { const e = el.querySelector('#iEmail').value.trim(); if (!e) { Acc.msg = t('email'); Acc.msgKind = 'error'; OP.UI.rerender(); return; } Acc.forgot(e); };
    const fu = el.querySelector('#fUser');
    if (fu) fu.onsubmit = (e) => { e.preventDefault(); Acc.createProfile(el.querySelector('#iUser').value.trim()); };
    const fp = el.querySelector('#fProfile');
    if (fp) {
      let avatar = Acc.profile.avatarId;
      el.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { avatar = b.dataset.av; el.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); });
      fp.onsubmit = (e) => { e.preventDefault(); Acc.updateProfile({ displayName: el.querySelector('#iDisp').value, bio: el.querySelector('#iBio').value, avatarId: avatar }); };
    }
    const up = el.querySelector('#bUp'); if (up) up.onclick = () => Acc.saveToCloud();
    const down = el.querySelector('#bDown');
    if (down) down.onclick = () => { if (confirm(t('restoreWarn'))) Acc.restoreFromCloud(); };
    const out = el.querySelector('#bOut'); if (out) out.onclick = () => Acc.logout();
  }

  // Account button on the home screen (brand row). Adds no layout change to the main menu grid.
  OP.Account.homeButtonHtml = () => `<button class="accBtn" data-go="account">${t('account')}</button>`;
  const SIGNED_IN_HINT = 'op.acc.signedIn';
  function hasSignedInHint() { try { return localStorage.getItem(SIGNED_IN_HINT) === '1'; } catch (e) { return false; } }
  function setSignedInHint(on) { try { if (on) localStorage.setItem(SIGNED_IN_HINT, '1'); else localStorage.removeItem(SIGNED_IN_HINT); } catch (e) { /* storage blocked: no hint */ } }
  // Startup loads the Firebase SDK only for a player who was signed in last time (a local hint, never a secret).
  // A new or signed-out player, and every Single Player session, makes no Firebase request at startup.
  OP.Account.boot = async () => {
    if (!Acc.provider && !hasSignedInHint()) return;
    try { await Acc.restoreSession(); } catch (e) { /* offline or SDK blocked: stay signed out */ }
  };
  OP.Account.boot();
})(window.OP = window.OP || {});
