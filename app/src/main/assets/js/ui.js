/* OUTPOST: PIXEL QUEST - all menus & overlays (DOM), every button wired */
(function (OP) {
  'use strict';
  const A = OP.Art;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const ico = (n, s) => `<img class="px" src="${A.iconURL(n)}" width="${s || 16}" height="${s || 16}" alt="">`;
  const UI = OP.UI = { cur: null, sel: { w: 0, l: 0 }, storeTab: 'skins', fromPlay: false };
  let root, screens = {};
  const D = () => OP.D();
  const fmtTime = s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const click = () => OP.Audio.sfx('click');

  UI.init = function () {
    root = $('#ui');
    root.innerHTML = '';
    ['home', 'diff', 'maps', 'store', 'char', 'settings', 'ach', 'exit', 'account', 'friends', 'party', 'duel', 'coop'].forEach(n => { const d = document.createElement('div'); d.className = 'screen'; d.id = 'sc-' + n; root.appendChild(d); screens[n] = d; });
    const ov = document.createElement('div'); ov.id = 'overlay'; root.appendChild(ov);
    const tc = document.createElement('div'); tc.id = 'achToast'; root.appendChild(tc);
    UI.buildTouch();
    OP.on('ach', a => UI.achToast(a));
    UI.applySettings();
    UI.show('home');
  };

  UI.show = function (name) {
    UI.hideOverlay();
    Object.keys(screens).forEach(k => screens[k].classList.toggle('on', k === name));
    UI.cur = name;
    $('#touch').classList.remove('on'); $('#pausebtn').classList.remove('on');
    OP.Menu.start(); OP.Game.running = false;
    if (name === 'maps') OP.Menu.setWorld(UI.sel.w); else if (name === 'home') OP.Menu.setWorld(0);
    OP.Audio.music('menu');
    const r = UI['r_' + name]; if (r) r(screens[name]);
  };
  UI.rerender = function () { if (UI.cur && screens[UI.cur]) UI['r_' + UI.cur](screens[UI.cur]); };
  UI.bar = function (title, back, wallet) {
    return `<div class="bar"><button class="btn blue back" data-go="${back}">${ico('back', 14)}<span>${OP.t('back')}</span></button><div class="title">${title}</div>${wallet === false ? '<div class="wallet"></div>' : UI.wallet()}</div>`;
  };
  UI.wallet = function () { const d = D(); return `<div class="wallet"><span class="chip">${ico('coin', 18)}<b>${d.coins}</b></span><span class="chip">${ico('gem', 18)}<b>${d.gems}</b></span></div>`; };
  function bindNav(el) {
    $$('[data-go]', el).forEach(b => b.onclick = () => { OP.Audio.sfx('back'); const g = b.dataset.go; if (g === 'home' && UI.cur === 'exit') UI.show('home'); else UI.show(g); });
  }

  /* ================= HOME ================= */
  UI.r_home = function (el) {
    const d = D(), has = OP.anyProgress();
    el.innerHTML = `
      <div class="brand">${ico('flag', 18)} <b>RIXOP</b> Games</div>
      ${OP.Account ? OP.Account.homeButtonHtml() : ''}
      ${OP.Social ? OP.Social.homeButtonsHtml() : ''}
      <div class="walletTop">${UI.wallet()}</div>
      <div class="homeMenu">
        <canvas id="logoC" class="logo"></canvas>
        <button class="btn play big" id="bPlay">${ico('play', 22)}<span>${OP.t('play')}</span></button>
        <button class="btn green big2 ${has ? '' : 'dis'}" id="bCont"><span>${OP.t('continue')}</span></button>
        <div class="grid3">
          <button class="btn blue" data-go="store">${ico('cart', 18)}<span>${OP.t('store')}</span></button>
          <button class="btn blue" data-go="char">${ico('sword', 18)}<span>${OP.t('character')}</span></button>
          <button class="btn blue" data-go="maps">${ico('pin', 18)}<span>${OP.t('maps')}</span></button>
          <button class="btn blue" data-go="settings">${ico('gear', 18)}<span>${OP.t('settings')}</span></button>
          <button class="btn blue" data-go="ach">${ico('trophy', 18)}<span>${OP.t('achievements')}</span></button>
          <button class="btn red" data-go="exit">${ico('door', 18)}<span>${OP.t('exit')}</span></button>
        </div>
      </div>
      <div class="socials">
        <a href="https://www.instagram.com/ritikk_kushwahaa/" target="_blank" rel="noopener"><b>IG</b> @ritikk_kushwahaa</a>
        <a href="https://www.instagram.com/_.rixscoss._/" target="_blank" rel="noopener"><b>IG</b> @_.rixscoss._</a>
        <a href="https://www.youtube.com/@rixop-47" target="_blank" rel="noopener"><b>YT</b> @rixop-47</a>
      </div>
      ${UI.rixtag('corner')}
      <div class="tag"><span>${OP.t('welcome')}</span></div>
      <div class="ver">v${OP.VERSION} · ${OP.t('tagline')}</div>`;
    const lc = $('#logoC', el), lg = OP.makeLogo(6); lc.width = lg.width; lc.height = lg.height; lc.getContext('2d').drawImage(lg, 0, 0);
    bindNav(el);
    $('#bPlay', el).onclick = () => { click(); UI.fromPlay = true; UI.show('diff'); };
    $('#bCont', el).onclick = () => { if (!has) { OP.Audio.sfx('deny'); return; } click(); const n = OP.nextLevel(), l = D().last; UI.startLevel(n[0], n[1], Math.min(3, l.diff !== undefined ? l.diff : 1)); };
  };

  /* ================= DIFFICULTY ================= */
  UI.r_diff = function (el) {
    const sel = D().last.diff;
    const stars = ['★', '★★', '★★★', '☠'], cols = ['green', 'blue', 'purple', 'red'];
    el.innerHTML = UI.bar(OP.t('select_diff'), 'home') + `<div class="diffRow">` + OP.DIFFS.map((df, i) => `
      <div class="dcard ${cols[i]} ${sel === i ? 'sel' : ''}" data-d="${i}">
        <div class="dstar">${i === 3 ? ico('skull', 30) : A_stars(i + 1)}</div>
        <div class="dname">${OP.t(df.key)}</div><div class="ddesc">${OP.t(df.desc)}</div>
        <div class="dstats"><div><span>${OP.t('mult_hp')}</span><b>×${df.hp}</b></div><div><span>${OP.t('mult_dmg')}</span><b>${df.dmg}</b></div><div><span>${OP.t('mult_spd')}</span><b>×${df.spd}</b></div><div><span>${OP.t('mult_hearts')}</span><b>${df.hearts}</b></div><div><span>${OP.t('lives_left')}</span><b>${df.lives}</b></div><div><span>${OP.t('coin_bonus')}</span><b>×${df.coin}</b></div></div>
      </div>`).join('') + `</div>`;
    bindNav(el);
    $$('.dcard', el).forEach(c => c.onclick = () => { click(); D().last.diff = +c.dataset.d; OP.Save.touch(); UI.show('maps'); });
  };
  function A_stars(n) { let s = ''; for (let i = 0; i < 3; i++) s += `<img class="px" src="${A.iconURL(i < n ? 'star' : 'star0')}" width="26" height="26">`; return s; }

  /* ================= MAPS ================= */
  UI.r_maps = function (el) {
    const d = D(), sw = UI.sel.w, sl = UI.sel.l;
    if (!OP.worldUnlocked(sw)) UI.sel.w = 0;
    if (!OP.levelUnlocked(UI.sel.w, UI.sel.l)) UI.sel.l = 0;
    const W = UI.sel.w, L = UI.sel.l;
    OP.Menu.setWorld(W);
    const diff = d.last.diff;
    el.innerHTML = UI.bar(OP.t('select_map'), 'home') + `
      <div class="worlds">${OP.WORLDS.map((w, i) => { const un = OP.worldUnlocked(i); return `<div class="wcard ${i === W ? 'sel' : ''} ${un ? '' : 'lock'}" data-w="${i}"><img class="thumb" src="${A.worldThumb(i)}"><div class="wname">${OP.t(w.key)}</div><div class="wstars">${ico('star', 12)} ${OP.worldStars(i)}/${OP.LV(i) * 3}</div>${un ? '' : `<div class="lockv">${ico('lock', 28)}</div>`}</div>`; }).join('')}</div>
      <div class="levels dense">${Array.from({ length: OP.LV(W) }, (_, l) => l).map(l => { const un = OP.levelUnlocked(W, l), p = OP.prog(W, l); return `<div class="lnode ${l === L ? 'sel' : ''} ${un ? '' : 'lock'} ${OP.isBoss(l) ? 'boss' : ''}" data-l="${l}"><div class="lcirc">${un ? (OP.isBoss(l) ? ico('skull', 22) : '<b>' + (l + 1) + '</b>') : ico('lock', 18)}</div><div class="lst">${[1, 2, 3].map(s => `<img class="px" src="${A.iconURL(p && p.stars >= s ? 'star' : 'star0')}" width="12" height="12">`).join('')}</div></div>`; }).join('<div class="lline"></div>')}</div>
      ${UI.rixtag('topr')}
      <div class="mapBottom">
        <div class="diffChips">${OP.DIFFS.map((df, i) => `<button class="chipb ${i === diff ? 'on' : ''} c${i}" data-df="${i}">${OP.t(df.key)}</button>`).join('')}</div>
        <div class="boosts">${OP.POWERS.filter(p => d.inv[p.id] > 0).map(p => `<button class="boost ${d.loadout[p.id] ? 'on' : ''}" data-b="${p.id}" title="${OP.t('p_' + p.id)}">${ico(PWI[p.id], 20)}<i>${d.inv[p.id]}</i></button>`).join('') || `<span class="dim">${OP.t('boosts')}: —</span>`}</div>
        <button class="btn green big2" id="bStart"><span>${OP.t('start')}</span>${ico('play', 18)}</button>
      </div>`;
    bindNav(el);
    $$('.wcard', el).forEach(c => c.onclick = () => { const i = +c.dataset.w; if (!OP.worldUnlocked(i)) { OP.Audio.sfx('deny'); UI.toast(OP.t('world_locked')); return; } click(); UI.sel.w = i; UI.sel.l = Math.min(UI.sel.l, OP.LV(i) - 1); if (!OP.levelUnlocked(i, UI.sel.l)) UI.sel.l = 0; UI.r_maps(el); });
    $$('.lnode', el).forEach(c => c.onclick = () => { const l = +c.dataset.l; if (!OP.levelUnlocked(W, l)) { OP.Audio.sfx('deny'); UI.toast(OP.t('level_locked')); return; } click(); UI.sel.l = l; UI.r_maps(el); });
    $$('.chipb', el).forEach(c => c.onclick = () => { click(); d.last.diff = +c.dataset.df; OP.Save.touch(); UI.r_maps(el); });
    $$('.boost', el).forEach(c => c.onclick = () => { click(); d.loadout[c.dataset.b] = !d.loadout[c.dataset.b]; OP.Save.touch(); UI.r_maps(el); });
    const lvStrip = el.querySelector('.levels'), selN = el.querySelector('.lnode.sel');
    if (lvStrip && selN) lvStrip.scrollLeft = selN.offsetLeft - lvStrip.clientWidth / 2 + selN.offsetWidth / 2;
    $('#bStart', el).onclick = () => { if (!OP.levelUnlocked(W, L)) { OP.Audio.sfx('deny'); return; } click(); UI.startLevel(W, L, diff); };
  };
  const PWI = { speed: 'bolt', shield: 'shield', magnet: 'magnet', double: 'x2' };

  UI.startLevel = function (w, l, di) {
    UI.sel.w = w; UI.sel.l = l;
    Object.keys(screens).forEach(k => screens[k].classList.remove('on')); UI.hideOverlay();
    OP.Menu.stop(); OP.Audio.resume();
    const t = D().settings.touch; UI.touchOn = t === 'on' || (t === 'auto' && OP.isTouch);
    $('#touch').classList.toggle('on', UI.touchOn); $('#pausebtn').classList.add('on');
    OP.Game.finished = false;
    OP.Game.touchMode = UI.touchOn;
    OP.Game.start(w, l, di);
  };

  /* ================= STORE ================= */
  const TABS = ['skins', 'swords', 'characters', 'powerups', 'lives', 'coins'];
  UI.r_store = function (el) {
    const d = D(), tab = UI.storeTab; let cards = '';
    const card = (o) => `<div class="icard ${o.cls || ''}"><div class="iimg">${o.img}</div><div class="iname">${o.name}</div><div class="idesc">${o.desc || ''}</div>${o.extra || ''}<button class="btn ${o.btn} sm" data-act="${o.act}" data-id="${o.id}" ${o.dis ? 'disabled' : ''}>${o.label}</button></div>`;
    const price = (p, gem) => `${ico(gem ? 'gem' : 'coin', 14)}<b>${p}</b>`;
    if (tab === 'skins') OP.SKINS.forEach(s => { const own = d.owned.skins.includes(s.id), eq = d.equip.skin === s.id; cards += card({ img: `<img class="px" src="${A.heroHead(d.equip.char, s.id)}" width="52">`, name: OP.t('s_' + s.id), id: s.id, act: 'skin', btn: eq ? 'blue' : own ? 'green' : 'play', label: eq ? OP.t('equipped') : own ? OP.t('equip') : price(s.price), dis: eq, cls: eq ? 'eq' : '' }); });
    if (tab === 'swords') OP.SWORDS.forEach(s => { const own = d.owned.swords.includes(s.id), eq = d.equip.sword === s.id; cards += card({ img: `<img class="px" src="${A.swordIcon(s.id)}" width="48">`, name: OP.t('sw_' + s.id), desc: `${OP.t('stat_power')} ×${s.dmg} · +${s.reach}`, id: s.id, act: 'sword', btn: eq ? 'blue' : own ? 'green' : 'play', label: eq ? OP.t('equipped') : own ? OP.t('equip') : price(s.price), dis: eq, cls: eq ? 'eq' : '' }); });
    if (tab === 'characters') OP.CHARS.forEach(s => { const own = d.owned.chars.includes(s.id), eq = d.equip.char === s.id; cards += card({ img: `<img class="px" src="${A.heroHead(s.id, d.equip.skin)}" width="52">`, name: OP.t('c_' + s.id), desc: OP.t('c_' + s.id + '_d'), id: s.id, act: 'char', btn: eq ? 'blue' : own ? 'green' : 'play', label: eq ? OP.t('equipped') : own ? OP.t('equip') : price(s.price), dis: eq, cls: eq ? 'eq' : '' }); });
    if (tab === 'powerups') {
      OP.POWERS.forEach(p => { cards += card({ img: ico(PWI[p.id], 44), name: OP.t('p_' + p.id), desc: OP.t('p_' + p.id + '_d'), extra: `<div class="own">×${d.inv[p.id]}</div>`, id: p.id, act: 'power', btn: 'play', label: price(p.price) }); });
      const hu = d.heartUp || 0; cards += card({ img: ico('heartup', 44), name: OP.t('heart_up'), desc: OP.t('heart_up_d'), extra: `<div class="own">${hu}/3</div>`, id: 'heart', act: 'heart', btn: hu >= 3 ? 'blue' : 'play', label: hu >= 3 ? 'MAX' : price(OP.HEARTUPS[hu]), dis: hu >= 3 });
    }
    if (tab === 'lives') OP.LIFEPACKS.forEach(p => { cards += card({ img: ico('life', 44), name: OP.t('life_n', p.n), desc: OP.t('life_d'), extra: `<div class="own">${OP.t('owned')}: ${d.inv.lives}</div>`, id: p.id, act: 'life', btn: 'play', label: price(p.price) }); });
    if (tab === 'coins') OP.COINPACKS.forEach(p => { cards += card({ img: `<div class="pile">${ico('coin', 36)}${p.coins > 500 ? ico('coin', 36) : ''}${p.coins > 1000 ? ico('coin', 36) : ''}</div>`, name: p.coins + ' ' + OP.t('coins'), desc: OP.t('coinpack_d'), id: p.id, act: 'pack', btn: 'play', label: price(p.gems, true) }); });
    el.innerHTML = UI.bar(`${ico('cart', 20)} ${OP.t('store')}`, 'home') + `<div class="tabs">${TABS.map(t => `<button class="tab ${t === tab ? 'on' : ''}" data-t="${t}">${OP.t(t)}</button>`).join('')}</div><div class="shop">${cards}</div>`;
    bindNav(el);
    $$('.tab', el).forEach(b => b.onclick = () => { click(); UI.storeTab = b.dataset.t; UI.r_store(el); });
    $$('[data-act]', el).forEach(b => b.onclick = () => UI.buy(b.dataset.act, b.dataset.id));
    const sh = $('.shop', el); if (UI._shopScroll) sh.scrollTop = UI._shopScroll; sh.onscroll = () => UI._shopScroll = sh.scrollTop;
  };
  UI.buy = function (act, id) {
    const d = D(); let ok = false, cost = 0, gem = false;
    const pay = (c) => { if (d.coins >= c) { d.coins -= c; return true; } OP.Audio.sfx('deny'); UI.toast(OP.t('need_coins')); return false; };
    if (act === 'skin') { if (d.owned.skins.includes(id)) { d.equip.skin = id; OP.Audio.sfx('equip'); ok = 'eq'; } else if (pay(OP.SKINS.find(s => s.id === id).price)) { d.owned.skins.push(id); d.equip.skin = id; ok = true; } }
    else if (act === 'sword') { if (d.owned.swords.includes(id)) { d.equip.sword = id; OP.Audio.sfx('equip'); ok = 'eq'; } else if (pay(OP.SWORDS.find(s => s.id === id).price)) { d.owned.swords.push(id); d.equip.sword = id; ok = true; } }
    else if (act === 'char') { if (d.owned.chars.includes(id)) { d.equip.char = id; OP.Audio.sfx('equip'); ok = 'eq'; } else if (pay(OP.CHARS.find(s => s.id === id).price)) { d.owned.chars.push(id); d.equip.char = id; ok = true; } }
    else if (act === 'power') { if (pay(OP.POWERS.find(s => s.id === id).price)) { d.inv[id]++; d.loadout[id] = true; ok = true; } }
    else if (act === 'heart') { const hu = d.heartUp || 0; if (hu < 3 && pay(OP.HEARTUPS[hu])) { d.heartUp = hu + 1; ok = true; } }
    else if (act === 'life') { const p = OP.LIFEPACKS.find(s => s.id === id); if (pay(p.price)) { d.inv.lives += p.n; ok = true; } }
    else if (act === 'pack') { const p = OP.COINPACKS.find(s => s.id === id); if (d.gems >= p.gems) { d.gems -= p.gems; d.coins += p.coins; ok = true; } else { OP.Audio.sfx('deny'); UI.toast(OP.t('need_gems')); } }
    if (ok === true) { OP.Audio.sfx('buy'); UI.toast(OP.t('bought')); OP.stat('buys'); }
    OP.Save.touch(); OP.Save.save(); UI.rerender();
  };

  /* ================= CHARACTER ================= */
  UI.r_char = function (el) {
    const d = D(), ch = OP.CHARS.find(c => c.id === d.equip.char), sw = OP.SWORDS.find(c => c.id === d.equip.sword);
    const hearts = OP.DIFFS[1].hearts + ch.hp + (d.heartUp || 0);
    const bar = (label, v, max) => `<div class="srow"><span>${label}</span><div class="sbar"><i style="width:${Math.min(100, v / max * 100)}%"></i></div></div>`;
    const pick = (list, own, eq, key, imgf, nm) => list.map(i => { const o = own.includes(i.id); return `<button class="pick ${eq === i.id ? 'sel' : ''} ${o ? '' : 'lock'}" data-k="${key}" data-id="${i.id}" title="${nm(i)}">${imgf(i)}${o ? '' : `<span class="lk">${ico('lock', 14)}</span>`}</button>`; }).join('');
    el.innerHTML = UI.bar(`${ico('sword', 20)} ${OP.t('character')}`, 'home') + `
      <div class="charWrap">
        <div class="preview panel"><canvas id="prev" width="120" height="120"></canvas><div class="cname">${OP.t('c_' + ch.id)}</div><div class="cdesc">${OP.t('c_' + ch.id + '_d')}</div></div>
        <div class="statsP panel">
          ${bar(OP.t('stat_speed'), ch.speed, 1.3)}${bar(OP.t('stat_jump'), ch.jump, 1.3)}${bar(OP.t('stat_health'), hearts, 9)}${bar(OP.t('stat_power'), ch.dmg * sw.dmg, 3.5)}${bar(OP.t('stat_atk'), ch.atk * sw.spd, 1.6)}
        </div>
        <div class="picks panel">
          <div class="plabel">${OP.t('characters')}</div><div class="prow">${pick(OP.CHARS, d.owned.chars, d.equip.char, 'char', c => `<img class="px" src="${A.heroHead(c.id, d.equip.skin)}" width="38">`, c => OP.t('c_' + c.id))}</div>
          <div class="plabel">${OP.t('skins')}</div><div class="prow">${pick(OP.SKINS, d.owned.skins, d.equip.skin, 'skin', c => `<img class="px" src="${A.heroHead(d.equip.char, c.id)}" width="38">`, c => OP.t('s_' + c.id))}</div>
          <div class="plabel">${OP.t('swords')}</div><div class="prow">${pick(OP.SWORDS, d.owned.swords, d.equip.sword, 'sword', c => `<img class="px" src="${A.swordIcon(c.id)}" width="32">`, c => OP.t('sw_' + c.id))}</div>
        </div>
      </div>`;
    bindNav(el);
    $$('.pick', el).forEach(b => b.onclick = () => {
      const k = b.dataset.k, id = b.dataset.id, own = k === 'char' ? d.owned.chars : k === 'skin' ? d.owned.skins : d.owned.swords;
      if (!own.includes(id)) { OP.Audio.sfx('deny'); UI.storeTab = k === 'char' ? 'characters' : k === 'skin' ? 'skins' : 'swords'; UI.show('store'); return; }
      OP.Audio.sfx('equip'); d.equip[k] = id; OP.Save.touch(); UI.r_char(el);
    });
    // animated preview
    const pc = $('#prev', el), px = pc.getContext('2d'); px.imageSmoothingEnabled = false;
    const H = A.hero(ch.id, d.equip.skin, sw.id); let t = 0, atk = 0;
    pc.onclick = () => { atk = 18; OP.Audio.sfx('slash'); };
    clearInterval(UI._prev); UI._prev = setInterval(() => { if (UI.cur !== 'char' || !pc.isConnected) { clearInterval(UI._prev); return; } t++; px.clearRect(0, 0, 120, 120); const fr = atk > 0 ? H.attack.f[Math.min(4, Math.floor((1 - atk / 18) * 5))] : H.idle.f[Math.floor(t / 15) % 4]; if (atk > 0) atk--; px.drawImage(fr, 60 - 75, 118 - 96, 150, 102); }, 16);
  };

  /* ================= SETTINGS ================= */
  UI.r_settings = function (el) {
    const s = D().settings;
    const sel = (key, opts) => `<div class="sel3"><button data-s="${key}" data-d="-1">${ico('arrowL', 14)}</button><span>${opts[s[key]] !== undefined ? opts[s[key]] : s[key]}</span><button data-s="${key}" data-d="1">${ico('arrowR', 14)}</button></div>`;
    const gfx = { low: OP.t('low'), medium: OP.t('medium'), high: OP.t('high') };
    const lay = { right: OP.t('layout_right'), left: OP.t('layout_left') };
    const sz = { 0.85: OP.t('small'), 1: OP.t('medium'), 1.2: OP.t('large') };
    const tch = { auto: OP.t('auto'), on: OP.t('on'), off: OP.t('off') };
    const lang = {}; OP.LANGS.forEach(l => lang[l] = ({ en: 'English', es: 'Español', fr: 'Français', hi: 'हिन्दी' })[l]);
    const tog = (key) => `<button class="tog ${s[key] ? 'on' : ''}" data-tg="${key}"><i></i></button>`;
    const fsOk = document.fullscreenEnabled || document.webkitFullscreenEnabled;
    el.innerHTML = UI.bar(`${ico('gear', 20)} ${OP.t('settings')}`, UI.returnTo || 'home', false) + `
      <div class="setPanel panel"><div class="setScroll">
        <div class="srow2">${ico('music', 18)}<span>${OP.t('music')}</span><input type="range" min="0" max="100" value="${Math.round(s.music * 100)}" data-v="music"></div>
        <div class="srow2">${ico('sound', 18)}<span>${OP.t('sfx')}</span><input type="range" min="0" max="100" value="${Math.round(s.sfx * 100)}" data-v="sfx"></div>
        <div class="srow2">${ico('monitor', 18)}<span>${OP.t('graphics')}</span>${sel('gfx', gfx)}</div>
        <div class="srow2">${ico('globe', 18)}<span>${OP.t('language')}</span>${sel('lang', lang)}</div>
        <div class="srow2">${ico('pad', 18)}<span>${OP.t('layout')}</span>${sel('layout', lay)}</div>
        <div class="srow2">${ico('pad', 18)}<span>${OP.t('btn_size')}</span>${sel('btnSize', sz)}</div>
        <div class="srow2">${ico('pad', 18)}<span>${OP.t('touch')}</span>${sel('touch', tch)}</div>
        <div class="srow2">${ico('bolt', 18)}<span>${OP.t('dj')}</span>${tog('dj')}</div>
        ${fsOk ? `<div class="srow2">${ico('fullscreen', 18)}<span>${OP.t('fullscreen')}</span><button class="tog ${document.fullscreenElement ? 'on' : ''}" id="tFs"><i></i></button></div>` : ''}
        <div class="srow2 last"><button class="btn red sm" id="bReset">${ico('skull', 14)}<span>${OP.t('reset')}</span></button></div>
      </div></div>`;
    bindNav(el);
    $$('input[type=range]', el).forEach(r => { r.oninput = () => { s[r.dataset.v] = r.value / 100; OP.Audio.setVolumes(); OP.Save.touch(); }; r.onchange = () => { OP.Audio.sfx('coin'); }; });
    const lists = { gfx: ['low', 'medium', 'high'], lang: OP.LANGS, layout: ['right', 'left'], btnSize: [0.85, 1, 1.2], touch: ['auto', 'on', 'off'] };
    $$('[data-s]', el).forEach(b => b.onclick = () => { click(); const k = b.dataset.s, L = lists[k]; let i = L.indexOf(s[k]); if (i < 0) i = 0; i = (i + +b.dataset.d + L.length) % L.length; s[k] = L[i]; OP.Save.touch(); OP.Save.save(); UI.applySettings(); UI.rerender(); });
    $$('[data-tg]', el).forEach(b => b.onclick = () => { click(); s[b.dataset.tg] = !s[b.dataset.tg]; OP.Save.touch(); UI.rerender(); });
    const fs = $('#tFs', el); if (fs) fs.onclick = () => { click(); UI.toggleFullscreen(); setTimeout(() => UI.rerender(), 300); };
    $('#bReset', el).onclick = () => { click(); UI.confirm(OP.t('reset_q'), () => { OP.Save.reset(); UI.applySettings(); UI.toast(OP.t('done')); UI.rerender(); }); };
  };
  UI.toggleFullscreen = function () {
    const de = document.documentElement;
    if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
    const rq = de.requestFullscreen || de.webkitRequestFullscreen; if (rq) { const pr = rq.call(de); if (pr && pr.then) pr.then(() => { try { screen.orientation.lock('landscape').catch(() => { }); } catch (e) { } }).catch(() => { }); }
  };
  UI.applySettings = function () {
    const s = D().settings; OP.Audio.setVolumes();
    const t = $('#touch'); t.classList.toggle('left', s.layout === 'left'); t.style.setProperty('--bs', s.btnSize);
    document.documentElement.lang = s.lang;
    OP.Game.quality = s.gfx;
  };

  /* ================= ACHIEVEMENTS ================= */
  UI.r_ach = function (el) {
    const d = D(); const done = OP.ACH.filter(a => d.ach[a.id]).length;
    el.innerHTML = UI.bar(`${ico('trophy', 20)} ${OP.t('achievements')} <small>${done}/${OP.ACH.length}</small>`, 'home') + `<div class="achList">${OP.ACH.map(a => {
      const v = Math.min(a.goal, Math.floor(OP.achValue(a))), ok = !!d.ach[a.id];
      const desc = OP.t('st_' + a.stat, a.goal);
      return `<div class="ach ${ok ? 'ok' : ''}"><div class="aico">${ico(ok ? 'trophy' : 'lock', 28)}</div><div class="ainf"><b>${OP.t('a_' + a.id)}</b><span>${desc}</span><div class="pbar"><i style="width:${v / a.goal * 100}%"></i></div></div><div class="arew">${a.rc ? `${ico('coin', 14)}${a.rc}` : ''}${a.rg ? `<br>${ico('gem', 14)}${a.rg}` : ''}<small>${v}/${a.goal}</small></div></div>`;
    }).join('')}</div>`;
    bindNav(el);
  };

  /* ================= EXIT ================= */
  UI.r_exit = function (el) {
    el.innerHTML = `<div class="exitBox panel"><div class="bigt">${OP.t('exit_q')}</div><div class="row"><button class="btn red" id="eYes">${OP.t('yes')}</button><button class="btn green" data-go="home">${OP.t('no')}</button></div></div>`;
    bindNav(el);
    $('#eYes', el).onclick = () => {
      click(); OP.Save.save(); try { window.close(); } catch (e) { }
      el.innerHTML = `<div class="exitBox panel"><div class="bigt">${OP.t('thanks')}</div><p>${OP.t('thanks2')}</p><div class="row"><button class="btn blue" data-go="home">${OP.t('to_title')}</button></div></div>`; bindNav(el); OP.Audio.music(null);
    };
  };

  /* ================= OVERLAYS ================= */
  UI.hideOverlay = function () { const o = $('#overlay'); o.className = ''; o.innerHTML = ''; };
  UI.rixtag = (kind) => `<div class="rixtag ${kind || ''}">RIXOP GAMES</div>`;
  UI.overlay = function (html, cls) {
    const o = $('#overlay'); o.className = 'on ' + (cls || ''); o.innerHTML = html;
    const dlg = o.querySelector('.dlg.pause, .dlg.result');
    if (dlg) dlg.insertAdjacentHTML('beforeend', UI.rixtag());
    return o;
  };
  UI.confirm = function (msg, yes) {
    const prev = $('#overlay').innerHTML, prevCls = $('#overlay').className;
    const o = UI.overlay(`<div class="dlg panel"><p>${msg}</p><div class="row"><button class="btn red" id="cY">${OP.t('yes')}</button><button class="btn green" id="cN">${OP.t('no')}</button></div></div>`, 'dim');
    $('#cY', o).onclick = () => { click(); UI.hideOverlay(); if (prev) { const o2 = $('#overlay'); o2.innerHTML = prev; o2.className = prevCls; UI.bindPause && UI.bindPause(); } yes(); };
    $('#cN', o).onclick = () => { OP.Audio.sfx('back'); if (prev) { o.innerHTML = prev; o.className = prevCls; UI.bindPause && UI.bindPause(); } else UI.hideOverlay(); };
  };
  UI.toast = function (msg) {
    let t = $('#toast'); if (!t) { t = document.createElement('div'); t.id = 'toast'; root.appendChild(t); }
    t.textContent = msg; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('on'), 1800);
  };
  UI.achToast = function (a) {
    OP.Audio.sfx('ach'); const t = $('#achToast');
    t.innerHTML = `${ico('trophy', 28)}<div><small>${OP.t('ach_unlocked')}</small><b>${OP.t('a_' + a.id)}</b><span>${a.rc ? ico('coin', 12) + a.rc : ''} ${a.rg ? ico('gem', 12) + a.rg : ''}</span></div>`;
    t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(UI._at); UI._at = setTimeout(() => t.classList.remove('on'), 3200);
  };

  UI.showPause = function () {
    const s = D().settings;
    UI.overlay(`<div class="dlg panel pause"><div class="bigt">${OP.t('paused')}</div>
      <div class="srow2">${ico('music', 16)}<span>${OP.t('music')}</span><input type="range" min="0" max="100" value="${Math.round(s.music * 100)}" data-v="music"></div>
      <div class="srow2">${ico('sound', 16)}<span>${OP.t('sfx')}</span><input type="range" min="0" max="100" value="${Math.round(s.sfx * 100)}" data-v="sfx"></div>
      <button class="btn green" id="pR">${ico('play', 16)}<span>${OP.t('resume')}</span></button>
      <div class="row"><button class="btn blue" id="pT">${ico('restart', 16)}<span>${OP.t('restart')}</span></button><button class="btn red" id="pQ">${ico('door', 16)}<span>${OP.t('quit_map')}</span></button></div></div>`, 'dim');
    UI.bindPause();
  };
  UI.bindPause = function () {
    const o = $('#overlay'); if (!$('#pR', o)) return;
    const s = D().settings;
    $$('input[type=range]', o).forEach(r => r.oninput = () => { s[r.dataset.v] = r.value / 100; OP.Audio.setVolumes(); OP.Save.touch(); });
    $('#pR', o).onclick = () => { click(); UI.hideOverlay(); OP.Game.resume(); };
    $('#pT', o).onclick = () => { click(); UI.hideOverlay(); OP.Game.finished = false; OP.Game.resume(); OP.Game.restart(); };
    $('#pQ', o).onclick = () => { click(); UI.confirm(OP.t('quit_map') + '?', () => { OP.Game.bankStats(); OP.Game.stop(); UI.show('maps'); }); };
  };
  UI.onComplete = function (r) {
    const last = r.w === OP.WORLDS.length - 1 && r.l === OP.LV(r.w) - 1;
    const nxt = last ? null : (r.l < OP.LV(r.w) - 1 ? [r.w, r.l + 1] : [r.w + 1, 0]);
    const o = UI.overlay(`<div class="dlg panel result"><div class="bigt win">${OP.t('level_complete')}</div>
      <div class="stars">${[1, 2, 3].map(i => `<img class="px star ${r.stars >= i ? 'got' : ''}" style="animation-delay:${i * .25}s" src="${A.iconURL(r.stars >= i ? 'star' : 'star0')}" width="44" height="44">`).join('')}</div>
      <div class="rgrid">
        <div>${ico('coin', 16)}<span>${OP.t('coins_got')}</span><b>${r.coins}/${r.coinTotal}</b></div>
        <div>${ico('skull', 16)}<span>${OP.t('enemies_def')}</span><b>${r.kills}</b></div>
        <div>${ico('lock', 16)}<span>${OP.t('secrets_f')}</span><b>${r.secrets}</b></div>
        <div>${ico('flag', 16)}<span>${OP.t('time')}</span><b>${fmtTime(r.time)}</b></div>
        <div class="hi">${ico('coin', 16)}<span>${OP.t('bonus')}</span><b>+${r.bonus}</b></div>
        ${r.bossGems ? `<div class="hi">${ico('gem', 16)}<span>${OP.t('boss')}</span><b>+${r.bossGems}</b></div>` : ''}
      </div>${r.newBest ? `<div class="newb">★ ${OP.t('new_best')}</div>` : ''}
      <div class="row">${nxt ? `<button class="btn green" id="rN"><span>${OP.t('next')}</span>${ico('play', 16)}</button>` : ''}<button class="btn blue" id="rR">${ico('restart', 16)}<span>${OP.t('replay')}</span></button><button class="btn red" id="rM">${ico('pin', 16)}<span>${OP.t('maps')}</span></button></div></div>`, 'dim');
    $('#pausebtn').classList.remove('on'); $('#touch').classList.remove('on');
    if (nxt) $('#rN', o).onclick = () => { click(); OP.Game.stop(); UI.startLevel(nxt[0], nxt[1], r.di); };
    $('#rR', o).onclick = () => { click(); UI.hideOverlay(); UI.startLevel(r.w, r.l, r.di); };
    $('#rM', o).onclick = () => { click(); OP.Game.stop(); if (nxt) UI.sel = { w: nxt[0], l: nxt[1] }; UI.show('maps'); };
  };
  UI.onGameOver = function (r) {
    const o = UI.overlay(`<div class="dlg panel result"><div class="bigt lose">${OP.t('game_over')}</div>
      <div class="rgrid"><div>${ico('coin', 16)}<span>${OP.t('coins_got')}</span><b>${r.coins}</b></div><div>${ico('skull', 16)}<span>${OP.t('enemies_def')}</span><b>${r.kills}</b></div></div>
      <div class="row"><button class="btn green" id="gR">${ico('restart', 16)}<span>${OP.t('retry')}</span></button><button class="btn red" id="gM">${ico('pin', 16)}<span>${OP.t('maps')}</span></button></div></div>`, 'dim');
    $('#pausebtn').classList.remove('on'); $('#touch').classList.remove('on');
    $('#gR', o).onclick = () => { click(); UI.hideOverlay(); UI.startLevel(r.w, r.l, r.di); };
    $('#gM', o).onclick = () => { click(); OP.Game.stop(); UI.show('maps'); };
  };

  /* ================= TOUCH CONTROLS ================= */
  UI.buildTouch = function () {
    const t = $('#touch');
    t.innerHTML = `<div class="pad"><button class="tb" data-act="left"><i class="tri l"></i></button><button class="tb" data-act="right"><i class="tri r"></i></button><button class="tb small" data-act="down"><i class="tri d"></i></button></div>
      <div class="acts"><button class="tb act atk" data-act="atk"><img class="px" src="${A.swordIcon('blue')}" width="34"></button><button class="tb act jmp" data-act="jump"><i class="tri u"></i></button></div>`;
    OP.Input.bindTouch(t); OP.Input.bindPad($('.pad', t));
    const pb = $('#pausebtn'); pb.innerHTML = ico('pause', 20);
    pb.onpointerdown = (e) => { e.preventDefault(); OP.Game.pause(); };
  };
})(window.OP = window.OP || {});
