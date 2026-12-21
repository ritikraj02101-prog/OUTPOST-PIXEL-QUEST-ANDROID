// Friends, online status, invites and private rooms (Party screens).
// Talks to the server with the signed-in account's Firebase token: REST for friends, and real Colyseus
// rooms over WebSocket for the lobby and parties. Single Player never loads or uses any of this.
(function () {
  const OP = window.OP;
  const LANG = {
    en: { friends: 'FRIENDS', party: 'PARTY', yourId: 'Your Player ID', search: 'Search', searchId: 'Player ID (ABCD-2345)',
      send: 'ADD FRIEND', accept: 'ACCEPT', reject: 'REJECT', cancel: 'CANCEL', remove: 'REMOVE', invite: 'INVITE',
      requests: 'Requests', incoming: 'Incoming', outgoing: 'Sent', friendsList: 'Friends', noFriends: 'No friends yet. Share your Player ID or search for one.',
      noRequests: 'No pending requests.', online: 'Online', offline: 'Offline', found: 'Player found', self: 'This is you.',
      isFriend: 'Already friends', sent: 'Request sent.', pending: 'Request pending', theyAsked: 'Sent you a request', nothing: 'No player with that ID.',
      createDuel: 'CREATE 1v1 DUEL', createCoop: 'CREATE CO-OP', joinCode: 'Room code (ABC123)', join: 'JOIN', roomCode: 'Room code',
      ready: 'READY', notReady: 'NOT READY', start: 'START', leave: 'LEAVE', close: 'CLOSE ROOM', host: 'HOST', waiting: 'Waiting for a second player…',
      mode1v1: '1v1 Duel', modeCoop: 'Co-op Boss Hunt', invitedBy: 'invites you to a room', accept2: 'JOIN ROOM', decline: 'DECLINE',
      notSetup: 'Online features are not set up yet. Single Player works without them.', signIn: 'Sign in on the Account screen first.',
      needProfile: 'Create your profile on the Account screen first.', disconnected: 'A player lost connection. Waiting for them to return…',
      reconnected: 'Player is back.', left: 'A player left the room.', hostChanged: 'The host changed.', closed: 'The room was closed.',
      closedIdle: 'The room was closed after a long wait.', started: 'Both players are ready. The match is starting.',
      inviteSent: 'Invite sent.', lobbyLost: 'Connection lost. Reconnecting…', you: 'you', errGeneric: 'Something went wrong. Try again.',
      errNet: 'No connection to the server.', lobbyOn: 'Online', refresh: 'REFRESH', rejoin: 'Rejoin' },
    es: { friends: 'AMIGOS', party: 'GRUPO', yourId: 'Tu ID de jugador', search: 'Buscar', searchId: 'ID de jugador (ABCD-2345)',
      send: 'AGREGAR', accept: 'ACEPTAR', reject: 'RECHAZAR', cancel: 'CANCELAR', remove: 'QUITAR', invite: 'INVITAR',
      requests: 'Solicitudes', incoming: 'Recibidas', outgoing: 'Enviadas', friendsList: 'Amigos', noFriends: 'Aún no tienes amigos.',
      noRequests: 'No hay solicitudes pendientes.', online: 'En línea', offline: 'Desconectado', found: 'Jugador encontrado', self: 'Eres tú.',
      isFriend: 'Ya son amigos', sent: 'Solicitud enviada.', pending: 'Solicitud pendiente', theyAsked: 'Te envió una solicitud', nothing: 'No hay ningún jugador con ese ID.',
      createDuel: 'CREAR DUELO 1v1', createCoop: 'CREAR COOP', joinCode: 'Código de sala (ABC123)', join: 'UNIRSE', roomCode: 'Código de sala',
      ready: 'LISTO', notReady: 'NO LISTO', start: 'INICIAR', leave: 'SALIR', close: 'CERRAR SALA', host: 'ANFITRIÓN', waiting: 'Esperando a un segundo jugador…',
      mode1v1: 'Duelo 1v1', modeCoop: 'Caza de jefes en coop', invitedBy: 'te invita a una sala', accept2: 'UNIRSE', decline: 'RECHAZAR',
      notSetup: 'Las funciones en línea aún no están configuradas. Un jugador individual funciona sin ellas.', signIn: 'Primero inicia sesión en la pantalla de cuenta.',
      needProfile: 'Primero crea tu perfil en la pantalla de cuenta.', disconnected: 'Un jugador perdió la conexión. Esperando que regrese…',
      reconnected: 'El jugador volvió.', left: 'Un jugador salió de la sala.', hostChanged: 'El anfitrión cambió.', closed: 'La sala se cerró.',
      closedIdle: 'La sala se cerró por inactividad.', started: 'Ambos están listos. La partida comienza.',
      inviteSent: 'Invitación enviada.', lobbyLost: 'Conexión perdida. Reconectando…', you: 'tú', errGeneric: 'Algo salió mal. Inténtalo de nuevo.',
      errNet: 'Sin conexión con el servidor.', lobbyOn: 'En línea', refresh: 'ACTUALIZAR', rejoin: 'Volver' },
    fr: { friends: 'AMIS', party: 'GROUPE', yourId: 'Ton ID joueur', search: 'Chercher', searchId: 'ID joueur (ABCD-2345)',
      send: 'AJOUTER', accept: 'ACCEPTER', reject: 'REFUSER', cancel: 'ANNULER', remove: 'RETIRER', invite: 'INVITER',
      requests: 'Demandes', incoming: 'Reçues', outgoing: 'Envoyées', friendsList: 'Amis', noFriends: 'Pas encore d\u2019amis.',
      noRequests: 'Aucune demande en attente.', online: 'En ligne', offline: 'Hors ligne', found: 'Joueur trouvé', self: 'C\u2019est toi.',
      isFriend: 'Déjà amis', sent: 'Demande envoyée.', pending: 'Demande en attente', theyAsked: 'T\u2019a envoyé une demande', nothing: 'Aucun joueur avec cet ID.',
      createDuel: 'CRÉER DUEL 1v1', createCoop: 'CRÉER COOP', joinCode: 'Code de salon (ABC123)', join: 'REJOINDRE', roomCode: 'Code du salon',
      ready: 'PRÊT', notReady: 'PAS PRÊT', start: 'DÉMARRER', leave: 'QUITTER', close: 'FERMER', host: 'HÔTE', waiting: 'En attente d\u2019un deuxième joueur…',
      mode1v1: 'Duel 1v1', modeCoop: 'Chasse aux boss coop', invitedBy: 't\u2019invite dans un salon', accept2: 'REJOINDRE', decline: 'REFUSER',
      notSetup: 'Les fonctions en ligne ne sont pas encore configurées. Le solo fonctionne sans elles.', signIn: 'Connecte-toi d\u2019abord sur l\u2019écran Compte.',
      needProfile: 'Crée d\u2019abord ton profil sur l\u2019écran Compte.', disconnected: 'Un joueur a perdu la connexion. Attente de son retour…',
      reconnected: 'Le joueur est revenu.', left: 'Un joueur a quitté le salon.', hostChanged: 'L\u2019hôte a changé.', closed: 'Le salon a été fermé.',
      closedIdle: 'Le salon a été fermé après une longue attente.', started: 'Les deux joueurs sont prêts. La partie commence.',
      inviteSent: 'Invitation envoyée.', lobbyLost: 'Connexion perdue. Reconnexion…', you: 'toi', errGeneric: 'Une erreur est survenue. Réessaie.',
      errNet: 'Pas de connexion au serveur.', lobbyOn: 'En ligne', refresh: 'ACTUALISER', rejoin: 'Retour' },
    hi: { friends: 'दोस्त', party: 'पार्टी', yourId: 'आपकी प्लेयर ID', search: 'खोजें', searchId: 'प्लेयर ID (ABCD-2345)',
      send: 'दोस्त जोड़ें', accept: 'स्वीकार', reject: 'अस्वीकार', cancel: 'रद्द', remove: 'हटाएं', invite: 'आमंत्रित',
      requests: 'अनुरोध', incoming: 'प्राप्त', outgoing: 'भेजे गए', friendsList: 'दोस्त', noFriends: 'अभी कोई दोस्त नहीं।',
      noRequests: 'कोई अनुरोध लंबित नहीं।', online: 'ऑनलाइन', offline: 'ऑफ़लाइन', found: 'खिलाड़ी मिला', self: 'यह आप हैं।',
      isFriend: 'पहले से दोस्त', sent: 'अनुरोध भेजा गया।', pending: 'अनुरोध लंबित', theyAsked: 'ने अनुरोध भेजा', nothing: 'इस ID वाला कोई खिलाड़ी नहीं।',
      createDuel: '1v1 डुएल बनाएं', createCoop: 'को-ऑप बनाएं', joinCode: 'रूम कोड (ABC123)', join: 'जुड़ें', roomCode: 'रूम कोड',
      ready: 'तैयार', notReady: 'तैयार नहीं', start: 'शुरू करें', leave: 'छोड़ें', close: 'रूम बंद करें', host: 'होस्ट', waiting: 'दूसरे खिलाड़ी का इंतज़ार…',
      mode1v1: '1v1 डुएल', modeCoop: 'को-ऑप बॉस हंट', invitedBy: 'ने आपको रूम में बुलाया', accept2: 'रूम में जुड़ें', decline: 'अस्वीकार',
      notSetup: 'ऑनलाइन सुविधाएं अभी सेट नहीं हैं। सिंगल प्लेयर इनके बिना चलता है।', signIn: 'पहले अकाउंट स्क्रीन पर साइन इन करें।',
      needProfile: 'पहले अकाउंट स्क्रीन पर प्रोफ़ाइल बनाएं।', disconnected: 'एक खिलाड़ी का कनेक्शन टूट गया। उनके लौटने का इंतज़ार…',
      reconnected: 'खिलाड़ी लौट आया।', left: 'एक खिलाड़ी रूम से चला गया।', hostChanged: 'होस्ट बदल गया।', closed: 'रूम बंद हो गया।',
      closedIdle: 'लंबे इंतज़ार के बाद रूम बंद हो गया।', started: 'दोनों तैयार हैं। मैच शुरू हो रहा है।',
      inviteSent: 'आमंत्रण भेजा गया।', lobbyLost: 'कनेक्शन टूटा। फिर से जुड़ रहे हैं…', you: 'आप', errGeneric: 'कुछ गड़बड़ हुई। फिर से कोशिश करें।',
      errNet: 'सर्वर से कनेक्शन नहीं।', lobbyOn: 'ऑनलाइन', refresh: 'ताज़ा करें', rejoin: 'वापस' },
  };
  const t = (k) => {
    const lang = (OP.Save && OP.Save.data && OP.Save.data.settings && OP.Save.data.settings.lang) || 'en';
    return (LANG[lang] && LANG[lang][k]) || LANG.en[k] || k;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const Soc = OP.Social = {
    client: null, lobby: null, friends: [], incoming: [], outgoing: [], search: null,
    room: null, roomState: null, roomCode: null, invite: null, started: null,
    notice: '', msg: '', msgKind: '', busy: false,

    configured() { return !!(OP.Account && OP.Account.isConfigured && OP.Account.isConfigured()); },
    signedIn() { return !!(OP.Account && OP.Account.user && OP.Account.profile); },
    sdk() { return window.ColyseusSDK; },
    hasSdk() { return !!(window.ColyseusSDK && window.ColyseusSDK.Client); },

    say(text, kind) { this.msg = text; this.msgKind = kind || 'info'; this.rerender(); },
    rerender() { if (OP.UI && OP.UI.cur && (OP.UI.cur === 'friends' || OP.UI.cur === 'party')) OP.UI.rerender(); },
    errText(e) {
      if (e && e.code === 'offline') return t('errNet');
      if (e && e.code === 'signed_out') return t('signIn');
      if (e && e.message) return e.message;
      return t('errGeneric');
    },

    async token() {
      const p = await OP.Account.ensureProvider();
      return p ? p.idToken() : null;
    },
    client_() {
      if (!this.client) this.client = new (this.sdk().Client)(OP.Account.serverUrl());
      return this.client;
    },

    // --- lobby: presence and invites ------------------------------------------------------------
    async ensureLobby() {
      if (this.lobby || !this.signedIn() || !this.hasSdk()) return;
      const token = await this.token();
      const room = await this.client_().joinOrCreate('lobby', { token });
      this.lobby = room;
      room.onMessage('presence', (m) => {
        const f = this.friends.find(x => x.uid === m.uid);
        if (f) f.online = m.online;
        else this.refresh();
        this.rerender();
      });
      room.onMessage('friendsChanged', () => this.refresh());
      room.onMessage('roomInvite', (m) => {
        this.invite = m;
        this.say(`${esc(m.from.username)} ${t('invitedBy')}`, 'info');
      });
      room.onLeave(() => {
        this.lobby = null;
        this.notice = t('lobbyLost');
        this.rerender();
        setTimeout(() => this.ensureLobby().catch(() => {}), 1500);
      });
    },

    // --- friends (REST) --------------------------------------------------------------------------
    async refresh() {
      if (!this.signedIn()) return;
      try {
        const [f, r] = await Promise.all([OP.Account.api('GET', '/api/friends'), OP.Account.api('GET', '/api/friends/requests')]);
        this.friends = f.friends; this.incoming = r.incoming; this.outgoing = r.outgoing;
      } catch (e) { this.say(this.errText(e), 'error'); return; }
      this.rerender();
    },
    async lookup(code) {
      this.busy = true; this.search = null; this.rerender();
      try { this.search = await OP.Account.api('GET', `/api/players/search?code=${encodeURIComponent(code)}`); this.msg = ''; }
      catch (e) { this.say(e.code === 'not_found' ? t('nothing') : this.errText(e), 'error'); }
      finally { this.busy = false; this.rerender(); }
    },
    async act(path, method, body, okText) {
      this.busy = true; this.rerender();
      try {
        await OP.Account.api(method, path, body);
        await this.refresh();
        if (this.search) await this.lookup(this.search.profile.playerCode);
        this.say(okText || '', 'ok');   // after the refresh, so the lookup cannot clear it
      } catch (e) { this.say(this.errText(e), 'error'); }
      finally { this.busy = false; this.rerender(); }
    },
    sendRequest(code) { return this.act('/api/friends/requests', 'POST', { code }, t('sent')); },
    accept(uid) { return this.act(`/api/friends/requests/${uid}/accept`, 'POST'); },
    reject(uid) { return this.act(`/api/friends/requests/${uid}/reject`, 'POST'); },
    cancel(uid) { return this.act(`/api/friends/requests/${uid}`, 'DELETE'); },
    remove(uid) { return this.act(`/api/friends/${uid}`, 'DELETE'); },

    // --- parties (private rooms) -----------------------------------------------------------------
    attach(room) {
      this.room = room;
      // The SDK waits 5 s after joining before it reconnects automatically; a player who drops earlier should still get back in.
      if (room.reconnection) room.reconnection.minUptime = 0;
      this.roomState = null; this.started = null; this.notice = '';
      if (OP.Duel) OP.Duel.bind(room);
      if (OP.CoopClient) OP.CoopClient.bind(room);
      room.onMessage('joined', (m) => { this.roomCode = m.code; this.rerender(); });
      room.onMessage('lobby', (m) => { this.roomState = m; this.rerender(); });
      room.onMessage('started', (m) => { this.started = m; this.say(t('started'), 'ok'); });
      room.onMessage('playerDisconnected', () => { this.notice = t('disconnected'); this.rerender(); });
      room.onMessage('playerReconnected', () => { this.notice = t('reconnected'); this.rerender(); });
      room.onMessage('playerLeft', () => { this.notice = t('left'); this.rerender(); });
      room.onMessage('hostChanged', () => { this.notice = t('hostChanged'); this.rerender(); });
      room.onMessage('closed', (m) => { this.notice = m.reason === 'idle' ? t('closedIdle') : t('closed'); this.dropRoom(); this.rerender(); });
      room.onMessage('error', (m) => { this.say(m.message, 'error'); });
      room.onMessage('inviteSent', () => this.say(t('inviteSent'), 'ok'));
      room.onMessage('inviteFailed', (m) => this.say(m.message, 'error'));
      room.onLeave((code) => {
        if (this.room !== room) return;
        // Deliberate leaves (4000) end here. Anything else is a drop: try to get the same seat back for the grace period.
        // (the SDK retries drops itself; this runs only after it has given up)
        this.dropRoom(); this.notice = t('lobbyLost'); this.rerender();
      });
    },
    dropRoom() { this.room = null; this.roomState = null; this.roomCode = null; this.started = null; },
    async createRoom(mode) {
      if (!this.signedIn()) return this.say(t('signIn'), 'error');
      if (this.room) return;
      this.busy = true; this.rerender();
      try {
        const token = await this.token();
        this.attach(await this.client_().create('private', { token, mode }));
        this.msg = '';
      } catch (e) { this.say(this.errText(e), 'error'); }
      finally { this.busy = false; this.rerender(); }
    },
    async joinByCode(code) {
      if (!this.signedIn()) return this.say(t('signIn'), 'error');
      if (this.room) return;
      this.busy = true; this.rerender();
      try {
        const r = await OP.Account.api('POST', '/api/rooms/resolve', { code });
        const token = await this.token();
        this.attach(await this.client_().joinById(r.roomId, { token }));
        this.invite = null; this.msg = '';
      } catch (e) { this.say(this.errText(e), 'error'); }
      finally { this.busy = false; this.rerender(); }
    },
    acceptInvite() { const i = this.invite; this.invite = null; if (i) this.joinByCode(i.code); },
    ready(on) { if (this.room) this.room.send('ready', { ready: !!on }); },
    start() { if (this.room) this.room.send('start'); },
    sendInvite(uid) { if (this.room) this.room.send('invite', { uid }); },
    leaveRoom() { const r = this.room; this.dropRoom(); if (r) r.leave(true); this.rerender(); },
    closeRoom() { if (this.room) this.room.send('close'); },

    // --- navigation and boot ---------------------------------------------------------------------
    homeButtonsHtml() {
      return `<button class="accBtn socBtn" data-go="friends">${t('friends')}</button><button class="accBtn socBtn2" data-go="party">${t('party')}</button>`;
    },
  };

  // --- screens ------------------------------------------------------------------------------------
  function gate(el, title, back) {
    if (!Soc.configured()) return OP.UI.bar(title, back) + `<div class="accWrap"><div class="accCard"><p>${t('notSetup')}</p></div></div>`;
    if (!OP.Account.user) return OP.UI.bar(title, back) + `<div class="accWrap"><div class="accCard"><p>${t('signIn')}</p></div></div>`;
    if (!OP.Account.profile) return OP.UI.bar(title, back) + `<div class="accWrap"><div class="accCard"><p>${t('needProfile')}</p></div></div>`;
    return null;
  }
  function msgHtml() {
    return Soc.msg ? `<div class="accMsg ${Soc.msgKind}">${Soc.msg}</div>` : '';
  }
  function bindGo(el) {
    el.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { OP.Audio.sfx('back'); OP.UI.show(b.dataset.go); });
  }
  function bindClicks(el, map) {
    for (const [sel, fn] of map) el.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  }

  OP.UI && (OP.UI.r_friends = function (el) {
    const g = gate(el, t('friends'), 'home');
    if (g) { el.innerHTML = g; bindGo(el); return; }
    if (!Soc._loaded) { Soc._loaded = true; Soc.ensureLobby().catch(() => {}); Soc.refresh(); }
    const row = (p, actions) => `<div class="socRow"><span class="dot ${p.online ? 'on' : ''}" title="${p.online ? t('online') : t('offline')}"></span><b>${esc(p.username)}</b><span class="socId">${esc(p.playerCode)}</span><span class="socActs">${actions}</span></div>`;
    const friends = Soc.friends.length
      ? Soc.friends.map(f => row(f, `${Soc.room && Soc.roomState && Soc.roomState.hostUid === OP.Account.user.uid && f.online ? `<button class="btn green small" data-inv="${esc(f.uid)}">${t('invite')}</button>` : ''}<button class="btn red small" data-rm="${esc(f.uid)}">${t('remove')}</button>`)).join('')
      : `<p>${t('noFriends')}</p>`;
    const inc = Soc.incoming.length ? Soc.incoming.map(r => row(r.profile, `<button class="btn green small" data-acc="${esc(r.profile.uid)}">${t('accept')}</button><button class="btn red small" data-rej="${esc(r.profile.uid)}">${t('reject')}</button>`)).join('') : `<p>${t('noRequests')}</p>`;
    const out = Soc.outgoing.length ? Soc.outgoing.map(r => row(r.profile, `<button class="btn red small" data-can="${esc(r.profile.uid)}">${t('cancel')}</button>`)).join('') : '';
    let found = '';
    if (Soc.search) {
      const s = Soc.search, p = s.profile;
      const rel = { self: t('self'), friends: t('isFriend'), outgoing: t('pending'), incoming: t('theyAsked'), none: '' }[s.relationship];
      found = `<div class="socFound"><b>${esc(p.username)}</b> <span class="socId">${esc(p.playerCode)}</span> <span class="socNote">${rel}</span>${s.relationship === 'none' ? `<button class="btn green small" data-add="${esc(p.playerCode)}">${t('send')}</button>` : ''}${s.relationship === 'incoming' ? `<button class="btn green small" data-acc="${esc(p.uid)}">${t('accept')}</button>` : ''}</div>`;
    }
    el.innerHTML = OP.UI.bar(t('friends'), 'home') + `<div class="accWrap">
      <div class="accCard"><p>${t('yourId')}: <b class="socId big">${esc(OP.Account.profile.playerCode)}</b></p>
        <form id="fSearch" class="accForm"><input id="iCode" maxlength="11" placeholder="${t('searchId')}" autocomplete="off">
        <button class="btn blue small" type="submit" ${Soc.busy ? 'disabled' : ''}><span>${t('search')}</span></button></form>
        ${found}${msgHtml()}
        <div class="socNote">${Soc.notice ? esc(Soc.notice) : ''}</div></div>
      <div class="accCard"><p><b>${t('friendsList')}</b> <button class="btn blue small" id="bRefresh"><span>${t('refresh')}</span></button></p>${friends}</div>
      <div class="accCard"><p><b>${t('incoming')}</b></p>${inc}<p><b>${t('outgoing')}</b></p>${out || `<p>${t('noRequests')}</p>`}</div>
    </div>`;
    bindGo(el);
    el.querySelector('#fSearch').onsubmit = (e) => { e.preventDefault(); const c = el.querySelector('#iCode').value.trim(); if (c) Soc.lookup(c); };
    bindClicks(el, [
      ['[data-add]', b => Soc.sendRequest(b.dataset.add)],
      ['[data-acc]', b => Soc.accept(b.dataset.acc)],
      ['[data-rej]', b => Soc.reject(b.dataset.rej)],
      ['[data-can]', b => Soc.cancel(b.dataset.can)],
      ['[data-rm]', b => Soc.remove(b.dataset.rm)],
      ['[data-inv]', b => Soc.sendInvite(b.dataset.inv)],
      ['#bRefresh', () => Soc.refresh()],
    ]);
  });

  OP.UI && (OP.UI.r_party = function (el) {
    const g = gate(el, t('party'), 'home');
    if (g) { el.innerHTML = g; bindGo(el); return; }
    if (!Soc._loaded) { Soc._loaded = true; Soc.ensureLobby().catch(() => {}); Soc.refresh(); }
    const inv = Soc.invite ? `<div class="accCard"><p>${esc(Soc.invite.from.username)} ${t('invitedBy')} <b class="socId">${esc(Soc.invite.code)}</b></p>
      <div class="row"><button class="btn green small" id="bAcceptInv">${t('accept2')}</button><button class="btn red small" id="bDeclineInv">${t('decline')}</button></div></div>` : '';
    let body;
    if (!Soc.room) {
      body = `<div class="accCard"><div class="row"><button class="btn green" id="bDuel" ${Soc.busy ? 'disabled' : ''}><span>${t('createDuel')}</span></button>
        <button class="btn blue" id="bCoop" ${Soc.busy ? 'disabled' : ''}><span>${t('createCoop')}</span></button></div>
        <form id="fJoin" class="accForm"><input id="iRoom" maxlength="8" placeholder="${t('joinCode')}" autocomplete="off">
        <button class="btn blue small" type="submit" ${Soc.busy ? 'disabled' : ''}><span>${t('join')}</span></button></form>${msgHtml()}</div>`;
    } else {
      const st = Soc.roomState;
      const mode = st ? (st.mode === 'coop' ? t('modeCoop') : t('mode1v1')) : '';
      const me = st && st.players.find(p => p.uid === OP.Account.user.uid);
      const isHost = st && st.hostUid === OP.Account.user.uid;
      const players = st ? st.players.map(p => `<div class="socRow"><span class="dot ${p.connected ? 'on' : ''}"></span><b>${esc(p.username)}</b>${p.isHost ? `<span class="socNote">${t('host')}</span>` : ''}<span class="socNote">${p.ready ? t('ready') : t('notReady')}</span></div>`).join('') : '';
      const seats = st && st.players.length < 2 ? `<p>${t('waiting')}</p>` : '';
      body = `<div class="accCard"><p>${t('roomCode')}: <b class="socId big">${esc(Soc.roomCode || '')}</b> · ${esc(mode)}</p>
        ${players}${seats}
        <div class="row">${me ? `<button class="btn ${me.ready ? 'red' : 'green'}" id="bReady"><span>${me.ready ? t('notReady') : t('ready')}</span></button>` : ''}
        ${isHost ? `<button class="btn green" id="bStart"><span>${t('start')}</span></button>` : ''}
        ${isHost ? `<button class="btn red small" id="bClose">${t('close')}</button>` : ''}
        <button class="btn blue small" id="bLeave">${t('leave')}</button></div>
        ${Soc.notice ? `<div class="socNote">${esc(Soc.notice)}</div>` : ''}${msgHtml()}</div>`;
    }
    el.innerHTML = OP.UI.bar(t('party'), 'home') + `<div class="accWrap">${inv}${body}</div>`;
    bindGo(el);
    const bind = (id, fn) => { const b = el.querySelector(id); if (b) b.onclick = fn; };
    bind('#bDuel', () => Soc.createRoom('1v1'));
    bind('#bCoop', () => Soc.createRoom('coop'));
    bind('#bAcceptInv', () => Soc.acceptInvite());
    bind('#bDeclineInv', () => { Soc.invite = null; Soc.rerender(); });
    bind('#bReady', () => { const me = Soc.roomState && Soc.roomState.players.find(p => p.uid === OP.Account.user.uid); Soc.ready(!(me && me.ready)); });
    bind('#bStart', () => Soc.start());
    bind('#bClose', () => Soc.closeRoom());
    bind('#bLeave', () => Soc.leaveRoom());
    const fj = el.querySelector('#fJoin');
    if (fj) fj.onsubmit = (e) => { e.preventDefault(); const c = el.querySelector('#iRoom').value.trim(); if (c) Soc.joinByCode(c); };
  });

  OP.Social.boot = function () {
    // The lobby connects when a Friends or Party screen opens; nothing connects in Single Player.
  };
})();
