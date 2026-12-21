/* OUTPOST: PIXEL QUEST - static game data & translations */
(function (OP) {
  'use strict';

  /* ---------- WORLDS ---------- */
  OP.WORLDS = [
    { id: 'forest', lv: 0, key: 'w_forest', boss: 'slimeking', fluid: 'water', hp: 14, bpm: 128, scale: 'major', root: 57,
      enemies: ['slime', 'mushroom', 'bat', 'skeleton', 'armored'], weather: 'leaves',
      sky: ['#3d9bea', '#7cc8f7', '#c6ebff'], tint: '#ffffff' },
    { id: 'snow', lv: 0, key: 'w_snow', boss: 'frostgolem', fluid: 'icewater', hp: 18, bpm: 104, scale: 'minorpent', root: 55,
      enemies: ['slime', 'skeleton', 'bat', 'armored', 'mushroom'], weather: 'snow',
      sky: ['#6f9fe0', '#a9c9f0', '#e8f3ff'], tint: '#e6f2ff' },
    { id: 'desert', lv: 0, key: 'w_desert', boss: 'pharaoh', fluid: 'quicksand', hp: 22, bpm: 118, scale: 'phrygian', root: 52,
      enemies: ['mushroom', 'skeleton', 'bat', 'slime', 'armored'], weather: 'sand',
      sky: ['#ff8c42', '#ffc16a', '#ffe9b0'], tint: '#fff0d0' },
    { id: 'lava', lv: 0, key: 'w_lava', boss: 'lavadrake', fluid: 'lava', hp: 26, bpm: 150, scale: 'minor', root: 50,
      enemies: ['slime', 'mushroom', 'armored', 'skeleton', 'bat'], weather: 'embers',
      sky: ['#26080f', '#7a1d12', '#e8561a'], tint: '#ffd9c0' },
    { id: 'sky', lv: 0, key: 'w_sky', boss: 'stormroc', fluid: 'void', hp: 30, bpm: 124, scale: 'lydian', root: 60,
      enemies: ['bat', 'slime', 'armored', 'mushroom', 'skeleton'], weather: 'wind',
      sky: ['#4aa8ff', '#8fd3ff', '#e2f6ff'], tint: '#ffffff' },
    { id: 'castle', lv: 0, key: 'w_castle', boss: 'dreadknight', fluid: 'poison', hp: 36, bpm: 112, scale: 'harmonic', root: 49,
      enemies: ['skeleton', 'armored', 'bat', 'mushroom', 'slime'], weather: 'dust',
      sky: ['#120a24', '#2e1b52', '#5a3a8c'], tint: '#d8ccff' }    ,
    { id: 'crystal', lv: 0, key: 'w_crystal', base: 5, hue: -85, sat: 1.15, lum: .04, boss: 'frostgolem', bossHue: 125, bossName: 'Crystal Colossus', fluid: 'poison', hp: 40, bpm: 116, scale: 'minorpent', root: 53,
      enemies: ['bat', 'slime', 'skeleton', 'armored', 'mushroom'], weather: 'wind',
      sky: ['#08182b', '#123a52', '#1f6a78'], tint: '#d0fff4', enemyHue: 150 },
    { id: 'swamp', lv: 0, key: 'w_swamp', base: 0, hue: 28, sat: .7, lum: -.2, boss: 'slimeking', bossHue: 150, bossName: 'Bog Tyrant', fluid: 'poison', hp: 44, bpm: 110, scale: 'phrygian', root: 45,
      enemies: ['mushroom', 'slime', 'bat', 'skeleton', 'armored'], weather: 'leaves',
      sky: ['#243a2a', '#4a6a3a', '#a8b868'], tint: '#d8e8b0', enemyHue: 60 },
    { id: 'ruins', lv: 0, key: 'w_ruins', base: 2, hue: -62, sat: 1, lum: -.02, boss: 'pharaoh', bossHue: 150, bossName: 'Sun Sovereign', fluid: 'quicksand', hp: 50, bpm: 132, scale: 'harmonic', root: 52,
      enemies: ['skeleton', 'mushroom', 'bat', 'armored', 'slime'], weather: 'sand',
      sky: ['#5a2a6a', '#c8508a', '#ffb070'], tint: '#ffd0e0', enemyHue: -60 },
    { id: 'moon', lv: 0, key: 'w_moon', base: 1, hue: 205, sat: .55, lum: -.12, boss: 'dreadknight', bossHue: 210, bossName: 'Moon Wraith', fluid: 'icewater', hp: 56, bpm: 100, scale: 'lydian', root: 56,
      enemies: ['bat', 'skeleton', 'slime', 'armored', 'mushroom'], weather: 'wind',
      sky: ['#0b0b2e', '#2a2a6a', '#6a5aa8'], tint: '#e4dcff', enemyHue: 200 }
  ];
  OP.WORLDS.forEach((w, i) => { w.lv = 10 * (i + 1); }); // map k has 10*k levels

  /* ---------- DIFFICULTY ---------- */
  OP.DIFFS = [
    { id: 'easy', key: 'easy', desc: 'easy_d', hp: 0.7, dmg: 1, spd: 0.85, dens: 0.7, trap: 0.5, hearts: 6, lives: 5, coin: 1, bossHp: 0.8, atk: 1.0 },
    { id: 'normal', key: 'normal', desc: 'normal_d', hp: 1, dmg: 1, spd: 1, dens: 1, trap: 1, hearts: 5, lives: 4, coin: 1.25, bossHp: 1, atk: 1.0 },
    { id: 'hard', key: 'hard', desc: 'hard_d', hp: 1.5, dmg: 2, spd: 1.15, dens: 1.3, trap: 1.4, hearts: 4, lives: 3, coin: 1.5, bossHp: 1.4, atk: 1.2 },
    { id: 'nightmare', key: 'nightmare', desc: 'nightmare_d', hp: 2, dmg: 2, spd: 1.3, dens: 1.6, trap: 1.9, hearts: 3, lives: 2, coin: 2.5, bossHp: 1.9, atk: 1.45 }
  ];

  /* ---------- CHARACTERS / SKINS / SWORDS ---------- */
  OP.CHARS = [
    { id: 'rowan', price: 0, hair: 'spiky', speed: 1.0, jump: 1.0, hp: 0, dmg: 1.0, atk: 1.0, hairCol: ['#7a3b1c', '#a85a2a', '#d98a4a'] },
    { id: 'mira', price: 500, hair: 'pony', speed: 1.15, jump: 1.05, hp: -1, dmg: 0.9, atk: 1.3, hairCol: ['#2b2f6b', '#4a52b0', '#7f88e8'] },
    { id: 'brom', price: 800, hair: 'helm', speed: 0.88, jump: 0.95, hp: 2, dmg: 1.4, atk: 0.85, hairCol: ['#8a909f', '#b9c0cf', '#e8edf7'] },
    { id: 'zeph', price: 1200, hair: 'ninja', speed: 1.1, jump: 1.15, hp: 0, dmg: 1.1, atk: 1.1, hairCol: ['#8f9bb8', '#c5cee6', '#ffffff'] }
  ];
  OP.SKINS = [
    { id: 'classic', price: 0, armor: ['#3f6fd8', '#2b4aa0', '#7fa6ff'], trim: '#ffd23f', scarf: ['#e0322f', '#a31f26'] },
    { id: 'crimson', price: 200, armor: ['#c8333a', '#8f1f2c', '#ff7a7a'], trim: '#ffd23f', scarf: ['#f2f2f2', '#b8c0cf'] },
    { id: 'emerald', price: 300, armor: ['#2fb05a', '#1d7a3e', '#7af0a0'], trim: '#f0f0a0', scarf: ['#ffcf3f', '#c28a1c'] },
    { id: 'frost', price: 400, armor: ['#7fd4f0', '#3f8fc0', '#e6fbff'], trim: '#ffffff', scarf: ['#2b5fd8', '#1d3f9f'] },
    { id: 'shadow', price: 500, armor: ['#3a3452', '#221e33', '#7a6fa8'], trim: '#b05cff', scarf: ['#b05cff', '#6f2fb0'] },
    { id: 'golden', price: 800, armor: ['#f2b92c', '#b57a14', '#fff09a'], trim: '#ffffff', scarf: ['#d8262f', '#8f1420'] }
  ];
  OP.SWORDS = [
    { id: 'blue', price: 0, dmg: 1.0, reach: 0, spd: 1.0, col: ['#e8fbff', '#6fd8ff', '#2b8fe0'], glow: '#58c8ff' },
    { id: 'ice', price: 250, dmg: 1.0, reach: 4, spd: 1.1, col: ['#ffffff', '#b9ecff', '#7ab8e8'], glow: '#bdf0ff' },
    { id: 'flame', price: 400, dmg: 1.5, reach: 0, spd: 1.0, col: ['#fff3b0', '#ff9a2f', '#e0402a'], glow: '#ff8a2a' },
    { id: 'emerald', price: 600, dmg: 1.5, reach: 6, spd: 1.1, col: ['#eaffe8', '#6fe86f', '#2a9a4a'], glow: '#6fff8a' },
    { id: 'golden', price: 900, dmg: 2.0, reach: 4, spd: 1.0, col: ['#fffbe0', '#ffd23f', '#c88a14'], glow: '#ffd23f' },
    { id: 'void', price: 1500, dmg: 2.5, reach: 8, spd: 1.2, col: ['#f3e0ff', '#b05cff', '#5a1f9f'], glow: '#b05cff' }
  ];
  OP.POWERS = [
    { id: 'speed', price: 80, dur: 1500 },
    { id: 'shield', price: 120, dur: 0 },
    { id: 'magnet', price: 100, dur: 1800 },
    { id: 'double', price: 150, dur: 2400 }
  ];
  OP.LIFEPACKS = [
    { id: 'l1', n: 1, price: 100 },
    { id: 'l3', n: 3, price: 270 },
    { id: 'l5', n: 5, price: 400 }
  ];
  OP.HEARTUPS = [300, 500, 800]; // permanent max-heart upgrades (up to +3)
  OP.COINPACKS = [
    { id: 'c1', gems: 3, coins: 200 },
    { id: 'c2', gems: 10, coins: 800 },
    { id: 'c3', gems: 25, coins: 2500 }
  ];

  /* ---------- TRANSLATIONS ---------- */
  const T = {
    en: {
      lang_name: 'English', play: 'PLAY', continue: 'CONTINUE', store: 'STORE', character: 'CHARACTER', maps: 'MAPS', settings: 'SETTINGS',
      achievements: 'ACHIEVEMENTS', exit: 'EXIT', back: 'Back', start: 'Start', select_diff: 'Select Difficulty', select_map: 'Select Map',
      easy: 'Easy', normal: 'Normal', hard: 'Hard', nightmare: 'Nightmare', easy_d: 'For Beginners', normal_d: 'Balanced Challenge',
      hard_d: 'For Experts', nightmare_d: 'Only The Brave',
      w_forest: 'Green Forest', w_snow: 'Snow Kingdom', w_desert: 'Desert Land', w_lava: 'Lava Kingdom', w_sky: 'Sky Islands', w_castle: 'Dark Castle', w_crystal: 'Crystal Caves', w_swamp: 'Haunted Swamp', w_ruins: 'Sunset Ruins', w_moon: 'Moonlit Shrine',
      boss: 'BOSS', level: 'Level', locked: 'Locked', music: 'Music', sfx: 'Sound Effects', graphics: 'Graphics', low: 'Low', medium: 'Medium', high: 'High',
      language: 'Language', layout: 'Control Layout', layout_right: 'Right-handed', layout_left: 'Left-handed', btn_size: 'Button Size',
      small: 'Small', large: 'Large', dj: 'Double Jump', fullscreen: 'Fullscreen', touch: 'Touch Controls', auto: 'Auto', on: 'On', off: 'Off',
      reset: 'Reset Progress', reset_q: 'Erase ALL progress, coins and purchases? This cannot be undone.', yes: 'Yes', no: 'No', done: 'Reset complete',
      skins: 'Skins', swords: 'Swords', powerups: 'Power-ups', lives: 'Lives', coins: 'Coins', characters: 'Characters', hearts: 'Hearts',
      buy: 'Buy', owned: 'Owned', equip: 'Equip', equipped: 'Equipped', need_coins: 'Not enough coins!', need_gems: 'Not enough gems!', bought: 'Purchased!',
      s_classic: 'Classic Blue', s_crimson: 'Crimson Guard', s_emerald: 'Emerald Ranger', s_frost: 'Frost Knight', s_shadow: 'Shadow Armor', s_golden: 'Golden Hero',
      sw_blue: 'Azure Blade', sw_ice: 'Frostbrand', sw_flame: 'Flamebringer', sw_emerald: 'Emerald Edge', sw_golden: 'Sunforged', sw_void: 'Voidreaver',
      c_rowan: 'Rowan', c_mira: 'Mira', c_brom: 'Brom', c_zeph: 'Zeph',
      c_rowan_d: 'Balanced young knight', c_mira_d: 'Swift duelist, fast strikes', c_brom_d: 'Heavy guardian, tough', c_zeph_d: 'Agile ninja, soaring jumps',
      p_speed: 'Speed Boost', p_shield: 'Shield', p_magnet: 'Coin Magnet', p_double: 'Double Coins',
      p_speed_d: 'Run faster for a while', p_shield_d: 'Blocks 2 hits', p_magnet_d: 'Pulls coins to you', p_double_d: 'Coins worth 2x',
      heart_up: 'Heart Container', heart_up_d: '+1 max heart, permanent', life_n: '%n Extra Lives', life_d: 'Start levels with more lives',
      coinpack_d: 'Convert gems to coins', stat_speed: 'Speed', stat_jump: 'Jump', stat_health: 'Health', stat_power: 'Power', stat_atk: 'Attack',
      boosts: 'Boosts', paused: 'PAUSED', resume: 'Resume', restart: 'Restart', quit_map: 'Quit to Map', level_complete: 'LEVEL COMPLETE!',
      game_over: 'GAME OVER', retry: 'Retry', next: 'Next Level', replay: 'Replay', coins_got: 'Coins', enemies_def: 'Enemies', secrets_f: 'Secrets',
      time: 'Time', bonus: 'Bonus', new_best: 'New best!', checkpoint: 'CHECKPOINT!', secret_found: 'SECRET FOUND!', chest_open: 'TREASURE!',
      boss_defeated: 'BOSS DEFEATED!', tagline: 'RUN • SLASH • CONQUER', welcome: 'Your Adventure Awaits!', thanks: 'Thanks for playing!',
      thanks2: 'You can close this tab now. Your progress is saved on this device.', to_title: 'Back to Title', exit_q: 'Leave the game?',
      ach_unlocked: 'Achievement unlocked!', reward: 'Reward', rotate: 'Rotate your device to landscape', 'level_locked': 'Complete the previous level first',
      world_locked: 'Beat the previous world first', new_game: 'No saved game yet', fall: 'Watch your step!', stars: 'Stars',
      hint_kbd: 'Arrows/WASD move · Space jump · J attack · P pause', no_stomp: 'Armored! Use your sword!', lives_left: 'Lives',
      mult_hp: 'Enemy HP', mult_dmg: 'Damage', mult_spd: 'Speed', mult_hearts: 'Hearts', coin_bonus: 'Coin bonus',
      a_first: 'First Steps', a_five: 'Adventurer', a_all: 'Conqueror', a_coins100: 'Pocket Change', a_coins1000: 'Treasure Hunter',
      a_kills25: 'Monster Slayer', a_kills250: 'Legend of Blades', a_boss1: 'Boss Breaker', a_boss6: 'Kingslayer', a_chest5: 'Chest Collector',
      a_secret3: 'Secret Seeker', a_djump: 'Sky Walker', a_flawless: 'Untouchable', a_stars30: 'Star Collector', a_shop: 'Shopaholic', a_nightmare: 'Nightmare Survivor',
      st_levels: 'Complete %n levels', st_coins: 'Collect %n coins', st_kills: 'Defeat %n enemies', st_bosses: 'Defeat %n bosses', st_chests: 'Open %n chests',
      st_secrets: 'Find %n secret rooms', st_dj: 'Double jump %n times', st_noDamage: 'Finish a level without taking damage', st_stars: 'Earn %n stars',
      st_buys: 'Buy %n items in the store', st_nightmare: 'Beat a level on Nightmare'
    },
    es: {
      lang_name: 'Español', play: 'JUGAR', continue: 'CONTINUAR', store: 'TIENDA', character: 'PERSONAJE', maps: 'MAPAS', settings: 'AJUSTES',
      achievements: 'LOGROS', exit: 'SALIR', back: 'Atrás', start: 'Iniciar', select_diff: 'Elige dificultad', select_map: 'Elige mapa',
      easy: 'Fácil', normal: 'Normal', hard: 'Difícil', nightmare: 'Pesadilla', easy_d: 'Para principiantes', normal_d: 'Desafío equilibrado', hard_d: 'Para expertos', nightmare_d: 'Solo valientes',
      w_forest: 'Bosque Verde', w_snow: 'Reino de Nieve', w_desert: 'Tierra del Desierto', w_lava: 'Reino de Lava', w_sky: 'Islas del Cielo', w_castle: 'Castillo Oscuro', w_crystal: 'Cuevas de Cristal', w_swamp: 'Pantano Encantado', w_ruins: 'Ruinas del Ocaso', w_moon: 'Santuario Lunar',
      boss: 'JEFE', level: 'Nivel', locked: 'Bloqueado', music: 'Música', sfx: 'Efectos de sonido', graphics: 'Gráficos', low: 'Bajo', medium: 'Medio', high: 'Alto',
      language: 'Idioma', layout: 'Disposición', layout_right: 'Diestro', layout_left: 'Zurdo', btn_size: 'Tamaño de botones', small: 'Pequeño', large: 'Grande',
      dj: 'Doble salto', fullscreen: 'Pantalla completa', touch: 'Controles táctiles', auto: 'Auto', on: 'Sí', off: 'No', reset: 'Borrar progreso',
      reset_q: '¿Borrar TODO el progreso, monedas y compras? No se puede deshacer.', yes: 'Sí', no: 'No', done: 'Progreso borrado',
      skins: 'Aspectos', swords: 'Espadas', powerups: 'Mejoras', lives: 'Vidas', coins: 'Monedas', characters: 'Personajes', hearts: 'Corazones',
      buy: 'Comprar', owned: 'Tuyo', equip: 'Equipar', equipped: 'Equipado', need_coins: '¡Monedas insuficientes!', need_gems: '¡Gemas insuficientes!', bought: '¡Comprado!',
      p_speed: 'Velocidad', p_shield: 'Escudo', p_magnet: 'Imán de monedas', p_double: 'Monedas dobles', boosts: 'Mejoras',
      paused: 'PAUSA', resume: 'Continuar', restart: 'Reiniciar', quit_map: 'Salir al mapa', level_complete: '¡NIVEL COMPLETADO!', game_over: 'FIN DEL JUEGO',
      retry: 'Reintentar', next: 'Siguiente nivel', replay: 'Repetir', coins_got: 'Monedas', enemies_def: 'Enemigos', secrets_f: 'Secretos', time: 'Tiempo',
      checkpoint: '¡PUNTO DE CONTROL!', secret_found: '¡SECRETO!', chest_open: '¡TESORO!', boss_defeated: '¡JEFE DERROTADO!', tagline: 'CORRE • CORTA • CONQUISTA',
      welcome: '¡Tu aventura te espera!', thanks: '¡Gracias por jugar!', thanks2: 'Ya puedes cerrar esta pestaña. Tu progreso está guardado.', to_title: 'Volver al título',
      exit_q: '¿Salir del juego?', rotate: 'Gira tu dispositivo a horizontal', stars: 'Estrellas', ach_unlocked: '¡Logro desbloqueado!'
    },
    fr: {
      lang_name: 'Français', play: 'JOUER', continue: 'CONTINUER', store: 'BOUTIQUE', character: 'PERSONNAGE', maps: 'CARTES', settings: 'RÉGLAGES',
      achievements: 'SUCCÈS', exit: 'QUITTER', back: 'Retour', start: 'Démarrer', select_diff: 'Choisir la difficulté', select_map: 'Choisir la carte',
      easy: 'Facile', normal: 'Normal', hard: 'Difficile', nightmare: 'Cauchemar', easy_d: 'Pour débutants', normal_d: 'Défi équilibré', hard_d: 'Pour experts', nightmare_d: 'Les braves seulement',
      w_forest: 'Forêt Verte', w_snow: 'Royaume de Neige', w_desert: 'Terre du Désert', w_lava: 'Royaume de Lave', w_sky: 'Îles du Ciel', w_castle: 'Château Sombre', w_crystal: 'Grottes de Cristal', w_swamp: 'Marais Hanté', w_ruins: 'Ruines du Couchant', w_moon: 'Sanctuaire Lunaire',
      boss: 'BOSS', level: 'Niveau', locked: 'Verrouillé', music: 'Musique', sfx: 'Effets sonores', graphics: 'Graphismes', low: 'Bas', medium: 'Moyen', high: 'Élevé',
      language: 'Langue', layout: 'Disposition', layout_right: 'Droitier', layout_left: 'Gaucher', btn_size: 'Taille des boutons', small: 'Petit', large: 'Grand',
      dj: 'Double saut', fullscreen: 'Plein écran', touch: 'Commandes tactiles', auto: 'Auto', on: 'Oui', off: 'Non', reset: 'Réinitialiser', reset_q: 'Effacer TOUTE la progression ? Irréversible.',
      yes: 'Oui', no: 'Non', done: 'Progression effacée', skins: 'Apparences', swords: 'Épées', powerups: 'Bonus', lives: 'Vies', coins: 'Pièces', characters: 'Personnages', hearts: 'Cœurs',
      buy: 'Acheter', owned: 'Possédé', equip: 'Équiper', equipped: 'Équipé', need_coins: 'Pas assez de pièces !', need_gems: 'Pas assez de gemmes !', bought: 'Acheté !',
      p_speed: 'Vitesse', p_shield: 'Bouclier', p_magnet: 'Aimant', p_double: 'Pièces x2', boosts: 'Bonus', paused: 'PAUSE', resume: 'Reprendre', restart: 'Recommencer',
      quit_map: 'Retour à la carte', level_complete: 'NIVEAU TERMINÉ !', game_over: 'PARTIE TERMINÉE', retry: 'Réessayer', next: 'Niveau suivant', replay: 'Rejouer',
      coins_got: 'Pièces', enemies_def: 'Ennemis', secrets_f: 'Secrets', time: 'Temps', checkpoint: 'POINT DE CONTRÔLE !', secret_found: 'SECRET !', chest_open: 'TRÉSOR !',
      boss_defeated: 'BOSS VAINCU !', tagline: 'COURS • FRAPPE • CONQUIERS', welcome: 'Ton aventure t\'attend !', thanks: 'Merci d\'avoir joué !',
      thanks2: 'Tu peux fermer cet onglet. Ta progression est sauvegardée.', to_title: 'Retour au titre', exit_q: 'Quitter le jeu ?', rotate: 'Tournez votre appareil en paysage', stars: 'Étoiles', ach_unlocked: 'Succès débloqué !'
    },
    hi: {
      lang_name: 'हिन्दी', play: 'खेलें', continue: 'जारी रखें', store: 'दुकान', character: 'किरदार', maps: 'नक्शे', settings: 'सेटिंग्स',
      achievements: 'उपलब्धियाँ', exit: 'बाहर', back: 'वापस', start: 'शुरू', select_diff: 'कठिनाई चुनें', select_map: 'नक्शा चुनें',
      easy: 'आसान', normal: 'सामान्य', hard: 'कठिन', nightmare: 'दुःस्वप्न', easy_d: 'शुरुआती के लिए', normal_d: 'संतुलित चुनौती', hard_d: 'माहिर के लिए', nightmare_d: 'सिर्फ़ बहादुरों के लिए',
      w_forest: 'हरा जंगल', w_snow: 'बर्फ़ीला राज्य', w_desert: 'रेगिस्तान', w_lava: 'लावा राज्य', w_sky: 'आकाश द्वीप', w_castle: 'अंधेरा क़िला', w_crystal: 'क्रिस्टल गुफाएँ', w_swamp: 'भुतहा दलदल', w_ruins: 'सूर्यास्त खंडहर', w_moon: 'चाँदनी मंदिर',
      boss: 'बॉस', level: 'लेवल', locked: 'बंद', music: 'संगीत', sfx: 'ध्वनि प्रभाव', graphics: 'ग्राफ़िक्स', low: 'कम', medium: 'मध्यम', high: 'उच्च',
      language: 'भाषा', layout: 'कंट्रोल लेआउट', layout_right: 'दायाँ हाथ', layout_left: 'बायाँ हाथ', btn_size: 'बटन आकार', small: 'छोटा', large: 'बड़ा',
      dj: 'डबल जंप', fullscreen: 'फ़ुलस्क्रीन', touch: 'टच कंट्रोल', auto: 'ऑटो', on: 'चालू', off: 'बंद', reset: 'प्रगति रीसेट', reset_q: 'सारी प्रगति, सिक्के और खरीदारी मिटा दें? यह वापस नहीं होगा।',
      yes: 'हाँ', no: 'नहीं', done: 'रीसेट हो गया', skins: 'स्किन', swords: 'तलवारें', powerups: 'पावर-अप', lives: 'जीवन', coins: 'सिक्के', characters: 'किरदार', hearts: 'दिल',
      buy: 'खरीदें', owned: 'मिल गया', equip: 'पहनें', equipped: 'पहना है', need_coins: 'सिक्के कम हैं!', need_gems: 'रत्न कम हैं!', bought: 'खरीद लिया!',
      p_speed: 'स्पीड बूस्ट', p_shield: 'ढाल', p_magnet: 'सिक्का चुंबक', p_double: 'दोगुने सिक्के', boosts: 'बूस्ट', paused: 'रुका हुआ', resume: 'जारी रखें', restart: 'फिर शुरू',
      quit_map: 'नक्शे पर जाएँ', level_complete: 'लेवल पूरा!', game_over: 'खेल समाप्त', retry: 'दोबारा', next: 'अगला लेवल', replay: 'फिर खेलें',
      coins_got: 'सिक्के', enemies_def: 'दुश्मन', secrets_f: 'रहस्य', time: 'समय', checkpoint: 'चेकपॉइंट!', secret_found: 'रहस्य मिला!', chest_open: 'ख़ज़ाना!',
      boss_defeated: 'बॉस हारा!', tagline: 'दौड़ो • वार करो • जीतो', welcome: 'आपका रोमांच इंतज़ार कर रहा है!', thanks: 'खेलने के लिए धन्यवाद!',
      thanks2: 'अब आप यह टैब बंद कर सकते हैं। आपकी प्रगति सुरक्षित है।', to_title: 'शीर्षक पर वापस', exit_q: 'खेल छोड़ें?', rotate: 'डिवाइस को लैंडस्केप में घुमाएँ', stars: 'सितारे', ach_unlocked: 'उपलब्धि मिली!'
    }
  };
  OP.LANGS = ['en', 'es', 'fr', 'hi'];
  OP.t = function (k, n) {
    const lang = (OP.Save.data && OP.Save.data.settings.lang) || 'en';
    let s = (T[lang] && T[lang][k]);
    if (s === undefined) s = T.en[k];
    if (s === undefined) return k;
    return n !== undefined ? s.replace('%n', n) : s;
  };
  OP.hasLatin = () => (OP.Save.data.settings.lang !== 'hi');
})(window.OP = window.OP || {});
