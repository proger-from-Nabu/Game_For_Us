/* 99 Bricks: Wizard Academy — модуль Дуэльного клуба (Matter.js + Pointer Events) */
(function (root) {
  let ctxRef = null;
  const $ = (id) => document.getElementById(id);
  const Sound = new Proxy({}, { get: (_, k) => ctxRef.Sound[k] });
  const DB = new Proxy({}, { get: (_, k) => ctxRef.DB[k] });
  const State = new Proxy({}, {
    get: (_, k) => ctxRef.State[k],
    set: (_, k, v) => { ctxRef.State[k] = v; return true; }
  });
  const escapeHtml = (...a) => ctxRef.escapeHtml(...a);
  const showToast = (...a) => ctxRef.showToast(...a);
  const openModal = (...a) => ctxRef.openModal(...a);
  const closeModal = (...a) => ctxRef.closeModal(...a);
  const leaveCurrentRoom = (...a) => ctxRef.leaveCurrentRoom(...a);
  const clearRoomAndGame = (...a) => ctxRef.clearRoomAndGame(...a);
  const launchGameArena = (...a) => ctxRef.launchGameArena(...a);
  const switchView = (...a) => ctxRef.switchView(...a);
  const defaultTelemetry = (...a) => ctxRef.defaultTelemetry(...a);

    /* =====================================================================
       GAME 1: 99 BRICKS: WIZARD ACADEMY (AUTHENTIC PORTRAIT 400x640 + SHOP)
       ===================================================================== */
    const ACADEMY_CATALOG = {
      spells: [
        { id: 'cement', icon: '🧱', name: 'Окаменение', school: 'Строительство', desc: 'Превращает падающий блок в неподвижный камень при касании — держит даже выступы на краю крыши.', baseCost: 30, unlockPrice: 0, upgradeBase: 75, reqLevel: 1, effect: (l) => l <= 1 ? 'каменеет падающая фигура' : (l === 2 ? 'она и кладка под ней — до 3 фигур' : 'до 6 фигур вокруг посадки') },
        { id: 'vine', icon: '🌿', name: 'Плющ', school: 'Природа', desc: 'Оплетает верхние кирпичи лианами и скрепляет башню.', baseCost: 35, unlockPrice: 0, upgradeBase: 85, effect: (l) => `${2 + l} связок, дальность ${(3 + l * 0.35).toFixed(1)} бл.` },
        { id: 'lightning', icon: '⚡', name: 'Молния', school: 'Буря', desc: 'Испепеляет последний кирпич башни или падающий блок.', baseCost: 28, unlockPrice: 0, upgradeBase: 90, effect: (l) => (l > 1 ? `возвращает ${(l - 1) * 2} маны` : 'без возврата маны') },
        { id: 'balloons', icon: '🎈', name: 'Шары', school: 'Воздух', desc: 'Замедляет падение и стабилизирует укладку блоков.', baseCost: 32, unlockPrice: 90, upgradeBase: 95, effect: (l) => `замедление ${(7 + l * 2.5).toFixed(1)} с` },
        { id: 'trowel', icon: '🔨', name: 'Мастерок', school: 'Строительство', desc: 'Гасит дрожь верхних блоков и выравнивает шатающуюся башню.', baseCost: 26, unlockPrice: 140, upgradeBase: 100, reqLevel: 2, effect: (l) => `${4 + l * 2} верхних блоков, ${3 + l} с стабилизации` },
        { id: 'shield', icon: '🛡️', name: 'Купол', school: 'Защита', desc: 'Защитный купол: гасит ветер и отражает любые проклятия.', baseCost: 38, unlockPrice: 220, upgradeBase: 120, reqTrophy: 'trophy_cloudy', effect: (l) => `купол на ${5 + l * 2} с` },
      ],
      wands: [
        { id: 'apprentice', name: 'Посох ученика', desc: 'Надёжный деревянный посох с голубым кристаллом.', price: 0, color: '#38BDF8', wood: '#78350F', slots: 2, manaBonus: 0, regenMult: 1, brickMana: 0, coinMult: 1, windResist: 0, spellDiscount: 0, freeLightning: 0, iceResist: false, perk: '' },
        { id: 'emerald', name: 'Изумрудный посох', desc: 'Живой кристалл, быстро наполняющий ману.', price: 140, color: '#34D399', wood: '#065F46', slots: 3, manaBonus: 10, regenMult: 1.25, brickMana: 4, coinMult: 1, windResist: 0, spellDiscount: 0, freeLightning: 0, iceResist: false, perk: '+25% к скорости маны, +4 маны за кирпич' },
        { id: 'gold', name: 'Золотой скипетр', desc: 'Любимец казначеев Академии.', price: 220, color: '#FACC15', wood: '#92400E', slots: 3, manaBonus: 0, regenMult: 1, brickMana: 0, coinMult: 1.3, windResist: 0, spellDiscount: 0, freeLightning: 0, iceResist: false, perk: '+30% монет за забег' },
        { id: 'storm', name: 'Грозовой жезл', desc: 'Заряжен штормом: ветер ему не страшен.', price: 320, color: '#C084FC', wood: '#3B0764', slots: 3, manaBonus: 0, regenMult: 1, brickMana: 0, coinMult: 1, windResist: 0.35, spellDiscount: 0, freeLightning: 1, iceResist: false, perk: '+1 бесплатная Молния за забег, ветер слабее на 35%' },
        { id: 'crystal', name: 'Хрустальный жезл', desc: 'Огромный запас маны и четыре слота под заклинания.', price: 520, reqLevel: 4, color: '#67E8F9', wood: '#155E75', slots: 4, manaBonus: 30, regenMult: 1.15, brickMana: 2, coinMult: 1, windResist: 0.1, spellDiscount: 0, freeLightning: 0, iceResist: false, perk: '+30 к запасу маны, 4 слота' },
        { id: 'frost', name: 'Ледяной жезл', desc: 'Трофей Леди Стужи. Лёд под ним больше не скользит.', price: 0, reqTrophy: 'trophy_frost', color: '#BAE6FD', wood: '#0C4A6E', slots: 4, manaBonus: 20, regenMult: 1.2, brickMana: 2, coinMult: 1, windResist: 0, spellDiscount: 0, freeLightning: 0, iceResist: true, perk: 'Ледяные блоки не скользят, 4 слота' },
        { id: 'titan', name: 'Молот Титана', desc: 'Трофей Гор-Титана. Заклинания обходятся дешевле.', price: 0, reqTrophy: 'trophy_titan', color: '#F59E0B', wood: '#7C2D12', slots: 4, manaBonus: 20, regenMult: 1.1, brickMana: 3, coinMult: 1, windResist: 0.15, spellDiscount: 0.15, freeLightning: 0, iceResist: false, perk: '−15% к стоимости заклинаний, 4 слота' },
        { id: 'dark', name: 'Посох Тёмного Архимага', desc: 'Трофей финального босса. Вершина силы Академии.', price: 0, reqTrophy: 'trophy_archdark', color: '#A78BFA', wood: '#1E1B4B', slots: 5, manaBonus: 50, regenMult: 1.3, brickMana: 4, coinMult: 1.1, windResist: 0.5, spellDiscount: 0.1, freeLightning: 1, iceResist: true, perk: '5 слотов, +50 маны, ветер слабее на 50%, −10% к цене магии' },
      ],
      robes: [
        { id: 'green', name: 'Зелёная ученика', desc: 'Классическая мантия первокурсника Академии.', price: 0, primary: '#16A34A', stroke: '#14532D', tunic: '#F97316' },
        { id: 'blue', name: 'Синяя архимага', desc: 'Звёздная мантия хранителя небесных башен.', price: 120, primary: '#2563EB', stroke: '#1E3A8A', tunic: '#38BDF8' },
        { id: 'crimson', name: 'Алая пироманта', desc: 'Огненное облачение магистра стихий.', price: 200, primary: '#DC2626', stroke: '#7F1D1D', tunic: '#F59E0B' },
        { id: 'grandmaster', name: 'Обсидиан-Золото', desc: 'Элитная мантия Грандмастера Дуэльного Клуба.', price: 360, primary: '#181825', stroke: '#D4AF37', tunic: '#D4AF37' },
        { id: 'jester', name: 'Мантия Шута', desc: 'Трофей дуэли с Шутом Хаосом.', price: 0, reqTrophy: 'trophy_jester', primary: '#DB2777', stroke: '#831843', tunic: '#FACC15' },
      ],
      foundations: [
        { id: 'stone', name: 'Каменный базовый', desc: 'Стандартная каменная башня (ширина 100%).', price: 0, reqLevel: 1, widthMult: 1.0, friction: 0.98 },
        { id: 'fortress', name: 'Крепостной', desc: '+15% к ширине платформы (Ур. 2 или монеты).', price: 160, reqLevel: 2, widthMult: 1.15, friction: 1.05 },
        { id: 'granite', name: 'Гранитный', desc: '+25% к ширине и усиленное сцепление (Ур. 4).', price: 300, reqLevel: 4, widthMult: 1.25, friction: 1.25 },
      ],
      missionPool: [
        { id: 'h10', type: 'height', target: 10, title: 'Достигнуть высоты 10 м', rewardCoins: 55, rewardXp: 40 },
        { id: 'h18', type: 'height', target: 18, title: 'Построить башню 18 м', rewardCoins: 95, rewardXp: 70 },
        { id: 'b15', type: 'bricks', target: 15, title: 'Уложить 15 кирпичей за забег', rewardCoins: 50, rewardXp: 35 },
        { id: 'b30', type: 'bricks', target: 30, title: 'Уложить 30 кирпичей за забег', rewardCoins: 90, rewardXp: 65 },
        { id: 's1200', type: 'score', target: 1200, title: 'Набрать 1 200 очков', rewardCoins: 75, rewardXp: 55 },
        { id: 's2500', type: 'score', target: 2500, title: 'Набрать 2 500 очков', rewardCoins: 130, rewardXp: 90 },
        { id: 'sp2', type: 'casts', target: 2, title: 'Применить 2 заклинания', rewardCoins: 60, rewardXp: 45 },
        { id: 'cm2', type: 'cement', target: 2, title: 'Применить Окаменение 2 раза', rewardCoins: 65, rewardXp: 45 },
        { id: 'rb1', type: 'ruby', target: 1, title: 'Поймать Рубиновый блок', rewardCoins: 85, rewardXp: 60 },
      ]
    };

    // Прокачка: здоровье, запас маны, восстановление маны
    const ACADEMY_UPGRADES = {
      hearts: { icon: '❤️', name: 'Сердца', desc: 'Максимум жизней. Каждый упавший кирпич отнимает одно сердце.', costs: [150, 260, 420], val: (l) => 3 + l, fmt: (v) => `${v} ♥`, note: 'Применяется со следующего забега' },
      mana: { icon: '🔷', name: 'Запас маны', desc: 'Максимальный запас маны волшебника.', costs: [80, 130, 190, 260, 340], val: (l) => 100 + l * 15, fmt: (v) => `${v} ед.`, note: 'Действует сразу' },
      regen: { icon: '🌀', name: 'Восстановление маны', desc: 'Скорость самостоятельного накопления маны (кроме маны за кирпичи).', costs: [90, 140, 200, 270, 350], val: (l) => Number((0.8 + l * 0.45).toFixed(2)), fmt: (v) => `${v}/с`, note: 'Действует сразу' },
    };

    const CURSE_LABELS = {
      wind: '💨 Ветер',
      ice: '❄️ Лёд',
      giant: '🪨 Гигант',
      fast: '⏩ Ускорение',
      drain: '🌑 Утечка маны',
    };

    // Соперники Академии: у каждого свой набор проклятий, сила и трофей
    const ACADEMY_RIVALS = [
      { id: 'cloudy', name: 'Барон Грозовой', icon: '⛈️', color: '#64748B', title: 'Повелитель сквозняков', desc: 'Любит подуть в самый неподходящий момент. Неторопливый и добродушный соперник.', curses: ['wind'], difficulty: 1, lives: 4, aiSec: 6.6, fail: 0.02, score: [28, 44], curseEvery: [24, 32], reqLevel: 1, reqRival: null, reward: { coins: 120, xp: 80 }, trophy: 'trophy_cloudy', unlocks: 'Заклинание «Купол»' },
      { id: 'frost', name: 'Леди Стужа', icon: '❄️', color: '#38BDF8', title: 'Хозяйка ледяных башен', desc: 'Превращает ваши блоки в скользкий лёд. Держите Окаменение наготове.', curses: ['ice'], difficulty: 2, lives: 4, aiSec: 5.9, fail: 0.02, score: [34, 50], curseEvery: [20, 28], reqLevel: 2, reqRival: 'cloudy', reward: { coins: 180, xp: 110 }, trophy: 'trophy_frost', unlocks: 'Ледяной жезл' },
      { id: 'titan', name: 'Гор-Титан', icon: '🪨', color: '#B45309', title: 'Каменный великан', desc: 'Швыряет гигантские блоки и ускоряет падение. Силён и упрям.', curses: ['giant', 'fast'], difficulty: 3, lives: 5, aiSec: 5.3, fail: 0.022, score: [38, 56], curseEvery: [17, 24], reqLevel: 3, reqRival: 'frost', reward: { coins: 260, xp: 150 }, trophy: 'trophy_titan', unlocks: 'Молот Титана' },
      { id: 'jester', name: 'Шут Хаос', icon: '🃏', color: '#F43F5E', title: 'Король беспорядка', desc: 'Колдует всё подряд и без предупреждения: ветер, лёд, гиганты, ускорение.', curses: ['wind', 'ice', 'giant', 'fast'], difficulty: 4, lives: 5, aiSec: 4.8, fail: 0.022, score: [42, 60], curseEvery: [12, 18], reqLevel: 4, reqRival: 'titan', reward: { coins: 340, xp: 190 }, trophy: 'trophy_jester', unlocks: 'Мантия Шута' },
      { id: 'archdark', name: 'Тёмный Архимаг', icon: '🧙‍♂️', color: '#7C3AED', title: 'Финальный босс Академии', desc: 'Владеет всеми проклятиями и высасывает вашу ману. Побеждают только настоящие мастера.', curses: ['wind', 'ice', 'giant', 'fast', 'drain'], difficulty: 5, lives: 6, aiSec: 4.3, fail: 0.02, score: [48, 68], curseEvery: [9, 14], reqLevel: 6, reqRival: 'jester', reward: { coins: 500, xp: 260 }, trophy: 'trophy_archdark', unlocks: 'Посох Тёмного Архимага' },
    ];

    const ACADEMY_TROPHIES = [
      { id: 'trophy_cloudy', icon: '🪁', name: 'Флюгер Барона', desc: 'Победить Барона Грозового' },
      { id: 'trophy_frost', icon: '👑', name: 'Ледяная корона', desc: 'Победить Леди Стужу' },
      { id: 'trophy_titan', icon: '🔨', name: 'Кулак Титана', desc: 'Победить Гор-Титана' },
      { id: 'trophy_jester', icon: '🎭', name: 'Колпак Шута', desc: 'Победить Шута Хаос' },
      { id: 'trophy_archdark', icon: '🔮', name: 'Сфера Архимага', desc: 'Победить Тёмного Архимага' },
      { id: 'tower20', icon: '🗼', name: 'Двадцатка', desc: 'Построить башню высотой 20 м' },
      { id: 'tower40', icon: '🏰', name: 'Небесный шпиль', desc: 'Построить башню высотой 40 м' },
      { id: 'full99', icon: '🧱', name: 'Все 99', desc: 'Уложить все 99 кирпичей, не потеряв последнее сердце' },
      { id: 'caster', icon: '✨', name: 'Мастер заклинаний', desc: 'Применить 15 заклинаний за один забег' },
      { id: 'treasurer', icon: '🪙', name: 'Казначей', desc: 'Накопить 1000 монет' },
    ];

    const DEFAULT_SPELL_ORDER = ['cement', 'lightning', 'vine', 'balloons', 'trowel', 'shield'];

    function defaultAcademy() {
      return {
        coins: 120,
        level: 1,
        xp: 0,
        bestScore: 0,
        bestHeight: 0,
        spells: { cement: 1, vine: 1, lightning: 1, balloons: 0, trowel: 0, shield: 0 },
        ownedWands: ['apprentice'],
        equippedWand: 'apprentice',
        ownedRobes: ['green'],
        equippedRobe: 'green',
        ownedFoundations: ['stone'],
        equippedFoundation: 'stone',
        upgrades: { hearts: 0, mana: 0, regen: 0 },
        loadouts: {},
        trophies: [],
        rivalWins: {},
        selectedRival: 'cloudy',
        stats: { runs: 0, duels: 0, wins: 0, bricks: 0 },
        missions: [
          { ...ACADEMY_CATALOG.missionPool[0], progress: 0 },
          { ...ACADEMY_CATALOG.missionPool[2], progress: 0 },
          { ...ACADEMY_CATALOG.missionPool[6], progress: 0 }
        ]
      };
    }

    // Возвращает профиль Академии, дополняя старые сохранения новыми полями.
    function getAcademyProfile() {
      if (!State.user) return null;
      const base = defaultAcademy();
      const a = State.user.academy || (State.user.academy = base);
      a.spells = { ...base.spells, ...(a.spells || {}) };
      a.upgrades = { ...base.upgrades, ...(a.upgrades || {}) };
      a.loadouts = a.loadouts && typeof a.loadouts === 'object' ? a.loadouts : {};
      a.trophies = Array.isArray(a.trophies) ? a.trophies : [];
      a.rivalWins = a.rivalWins && typeof a.rivalWins === 'object' ? a.rivalWins : {};
      a.stats = { ...base.stats, ...(a.stats || {}) };
      a.selectedRival = a.selectedRival || 'cloudy';
      a.ownedWands = Array.isArray(a.ownedWands) && a.ownedWands.length ? a.ownedWands : ['apprentice'];
      if (!a.ownedWands.includes(a.equippedWand)) a.equippedWand = a.ownedWands[0];
      a.ownedRobes = Array.isArray(a.ownedRobes) && a.ownedRobes.length ? a.ownedRobes : ['green'];
      a.ownedFoundations = Array.isArray(a.ownedFoundations) && a.ownedFoundations.length ? a.ownedFoundations : ['stone'];
      if (!Array.isArray(a.missions) || a.missions.length === 0) a.missions = base.missions;
      return a;
    }

    function saveAcademyProfile() {
      if (!State.user || !State.user.academy) return;
      DB.updateDocData('users', State.user.uid, {
        academy: State.user.academy,
        updatedAt: Date.now()
      }).catch(() => {});
    }

    function getWand(prof) {
      return ACADEMY_CATALOG.wands.find((w) => w.id === prof.equippedWand) || ACADEMY_CATALOG.wands[0];
    }
    function getMaxLives(prof) {
      return ACADEMY_UPGRADES.hearts.val(prof.upgrades.hearts || 0);
    }
    function getMaxMana(prof) {
      return ACADEMY_UPGRADES.mana.val(prof.upgrades.mana || 0) + (getWand(prof).manaBonus || 0);
    }
    function getManaRegen(prof) {
      return ACADEMY_UPGRADES.regen.val(prof.upgrades.regen || 0) * (getWand(prof).regenMult || 1);
    }
    function getSpellCost(prof, spellId) {
      const sp = ACADEMY_CATALOG.spells.find((s) => s.id === spellId);
      if (!sp) return 30;
      const lv = Math.max(1, prof.spells[spellId] || 1);
      const base = Math.max(14, sp.baseCost - (lv - 1) * 3);
      return Math.max(10, Math.round(base * (1 - (getWand(prof).spellDiscount || 0))));
    }

    // Заклинания, вставленные в слоты надетого посоха (по порядку слотов).
    function getLoadout(prof) {
      const wand = getWand(prof);
      let lo = prof.loadouts[wand.id];
      if (!Array.isArray(lo)) {
        const owned = DEFAULT_SPELL_ORDER.filter((id) => (prof.spells[id] || 0) > 0);
        lo = [];
        for (let i = 0; i < wand.slots; i++) lo.push(owned[i] || null);
      }
      lo = lo.slice(0, wand.slots);
      while (lo.length < wand.slots) lo.push(null);
      const seen = new Set();
      lo = lo.map((id) => {
        if (!id || (prof.spells[id] || 0) <= 0 || seen.has(id)) return null;
        seen.add(id);
        return id;
      });
      prof.loadouts[wand.id] = lo;
      return lo;
    }

    function lockReason(prof, item) {
      if (item.reqLevel && prof.level < item.reqLevel) return `Нужен уровень ${item.reqLevel}`;
      if (item.reqTrophy && !prof.trophies.includes(item.reqTrophy)) {
        const t = ACADEMY_TROPHIES.find((x) => x.id === item.reqTrophy);
        return `Нужен трофей «${t ? t.name : '?'}»`;
      }
      return null;
    }

    function rivalLockReason(prof, rv) {
      if (rv.reqLevel && prof.level < rv.reqLevel) return `Нужен уровень ${rv.reqLevel}`;
      if (rv.reqRival && !(prof.rivalWins[rv.reqRival] > 0)) {
        const prev = ACADEMY_RIVALS.find((x) => x.id === rv.reqRival);
        return `Сначала победите: ${prev ? prev.name : '?'}`;
      }
      return null;
    }

    function getSelectedRival(prof) {
      const rv = ACADEMY_RIVALS.find((r) => r.id === prof.selectedRival);
      if (rv && !rivalLockReason(prof, rv)) return rv;
      return ACADEMY_RIVALS[0];
    }

    // Выдаёт трофей и связанные с ним награды. Возвращает список текстов о новинках.
    function grantTrophy(prof, trophyId) {
      if (prof.trophies.includes(trophyId)) return [];
      prof.trophies.push(trophyId);
      const t = ACADEMY_TROPHIES.find((x) => x.id === trophyId);
      const notes = [`${t ? t.icon : '🏆'} Трофей: ${t ? t.name : trophyId}`];
      ACADEMY_CATALOG.wands.filter((w) => w.reqTrophy === trophyId && !prof.ownedWands.includes(w.id)).forEach((w) => {
        prof.ownedWands.push(w.id);
        notes.push(`🪄 Новый посох: ${w.name}`);
      });
      ACADEMY_CATALOG.robes.filter((r) => r.reqTrophy === trophyId && !prof.ownedRobes.includes(r.id)).forEach((r) => {
        prof.ownedRobes.push(r.id);
        notes.push(`👘 Новая мантия: ${r.name}`);
      });
      ACADEMY_CATALOG.spells.filter((s) => s.reqTrophy === trophyId).forEach((s) => {
        notes.push(`📖 Доступно заклинание: ${s.name}`);
      });
      return notes;
    }

    function mountBricksGame(mount, { isOnline, isAiDuel, myRole, room, oppNick }) {
      if (typeof Matter === 'undefined') {
        mount.innerHTML = `<div class="luxury-card rounded-2xl p-8 text-center text-red-300">Не удалось загрузить физический движок Matter.js. Проверьте подключение к интернету.</div>`;
        return;
      }

      const prof = getAcademyProfile();
      const hasRival = isOnline || isAiDuel;
      const rival = isAiDuel ? getSelectedRival(prof) : null;
      const MAX_BRICKS = 99;
      const CANVAS_W = 400;
      const CANVAS_H = 640;
      const GROUND_SCREEN_Y = 560; // Pedestal top starts at Y=560 out of 640 -> 100% visible!
      const BLOCK_SIZE = 24; // 1 block = 1 meter, fits narrow 400px tower cleanly
      const BASE_PEDESTAL_W = BLOCK_SIZE * 7.5; // 180px base, grows up to 225px with Granite
      const PEDESTAL_H = 80;
      const WIND_PEAK = 0.00007; // пиковая сила порыва (раньше 0.0002 постоянно)

      // Authentic vibrant cartoon 99 Bricks tetromino palette
      const TETROMINOES = {
        I: { cells: [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0]], fill: '#06B6D4', light: '#67E8F9', dark: '#0E7490' },
        O: { cells: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], fill: '#F59E0B', light: '#FDE68A', dark: '#B45309' },
        T: { cells: [[-1, 0], [0, 0], [1, 0], [0, -1]], fill: '#9333EA', light: '#D8B4FE', dark: '#6B21A8' },
        S: { cells: [[-1, 0], [0, 0], [0, -1], [1, -1]], fill: '#10B981', light: '#6EE7B7', dark: '#047857' },
        Z: { cells: [[-1, -1], [0, -1], [0, 0], [1, 0]], fill: '#E11D48', light: '#FDA4AF', dark: '#9F1239' },
        J: { cells: [[-1, -1], [-1, 0], [0, 0], [1, 0]], fill: '#2563EB', light: '#93C5FD', dark: '#1D4ED8' },
        L: { cells: [[-1, 0], [0, 0], [1, 0], [1, -1]], fill: '#F97316', light: '#FDBA74', dark: '#C2410C' },
      };
      const SHAPE_KEYS = Object.keys(TETROMINOES);

      function getSpellManaCost(spellId) {
        return getSpellCost(prof, spellId);
      }

      // 2-Column Compact Layout: Left = Tall Portrait Canvas + Wooden HUD; Right = Spells, Rival Score, Shop & Missions
      mount.innerHTML = `
        <div class="flex flex-col lg:flex-row items-start justify-center gap-4 max-w-[980px] mx-auto">
          <!-- LEFT COLUMN: WOODEN HUD + TALL 400x640 CANVAS + TOUCH BAR -->
          <div class="w-full lg:w-auto flex flex-col items-center gap-2.5 shrink-0">
            <!-- Compact Top Wooden HUD Bar -->
            <div class="wa-wood-board rounded-2xl px-2.5 py-2 w-full max-w-[420px]">
              <span class="wa-rivet top-1.5 left-1.5"></span>
              <span class="wa-rivet top-1.5 right-1.5"></span>
              <div class="wa-parchment rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
                <!-- Hearts + Pause -->
                <div class="flex items-center gap-1.5">
                  <button id="wa-pause-btn" title="Пауза (P / Esc)" class="w-8 h-8 rounded-lg bg-[#7A4B1E] hover:bg-[#5C3614] text-amber-100 flex items-center justify-center font-bold text-sm shadow transition-colors">
                    ⏸
                  </button>
                  <div id="wa-hearts" class="flex items-center gap-0.5"></div>
                </div>

                <!-- Score, Height, Bricks -->
                <div class="flex items-center gap-2 text-[11px] font-bold">
                  <div class="text-center leading-tight bg-[#4A2A0E]/12 px-2 py-0.5 rounded-lg border border-[#7A4B1E]/25">
                    <div class="text-[9px] uppercase text-[#78350F]">Очки</div>
                    <div id="wa-score" class="font-mono text-xs text-[#9F1239]">0</div>
                  </div>
                  <div class="text-center leading-tight bg-[#4A2A0E]/12 px-2 py-0.5 rounded-lg border border-[#7A4B1E]/25">
                    <div class="text-[9px] uppercase text-[#78350F]">Высота</div>
                    <div id="wa-height" class="font-mono text-xs text-[#1E3A8A]">0.0м</div>
                  </div>
                </div>

                <!-- Next Brick Crystal Orb -->
                <div class="wa-crystal-orb w-11 h-11 rounded-full flex items-center justify-center shrink-0 overflow-hidden" title="Следующий кирпич">
                  <canvas id="wa-next-canvas" width="44" height="44"></canvas>
                </div>
              </div>
            </div>

            <!-- Tall Portrait Game Canvas (400x640, fits laptop viewport cleanly!) -->
            <div class="relative rounded-2xl overflow-hidden border-[3px] border-[#5C3614] shadow-2xl bg-[#38BDF8]">
              <div id="bricks-canvas-wrap" class="relative mx-auto">
                <canvas id="bricks-canvas" width="400" height="640"></canvas>

                <!-- Top Floating Warning Banner for Dark Wizard Modifiers -->
                <div id="wa-modifier-banner" class="hidden absolute top-2.5 left-2.5 right-2.5 z-10 pointer-events-none text-center">
                  <div id="wa-modifier-banner-inner" class="inline-block px-3.5 py-1.5 rounded-xl bg-purple-950/90 border border-purple-400/70 text-purple-100 text-xs font-bold shadow-lg"></div>
                </div>

                <!-- Pause Overlay -->
                <div id="wa-pause-overlay" class="hidden absolute inset-0 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4 text-center z-20">
                  <div class="wa-wood-board rounded-2xl p-2 w-full max-w-[300px]">
                    <div class="wa-parchment rounded-xl p-5 space-y-3">
                      <div class="text-[11px] font-bold uppercase tracking-[0.2em] text-[#78350F]">Пауза</div>
                      <h3 class="font-serif text-3xl font-extrabold text-[#3E2209]">Игра остановлена</h3>
                      <div class="space-y-2 pt-1">
                        <button id="wa-resume-btn" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider">Продолжить</button>
                        <button id="wa-pause-shop-btn" class="w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#7A4B1E] text-amber-100 hover:bg-[#5C3614] transition-colors">Магазин и Улучшения</button>
                        <button id="wa-pause-restart-btn" class="w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#4A2A0E]/15 text-[#3E2209] border border-[#7A4B1E]/40 hover:bg-[#4A2A0E]/25">Начать заново</button>
                        <button id="wa-pause-exit-btn" class="w-full py-2 rounded-xl text-xs font-semibold text-[#9F1239] hover:underline">Выйти в лобби</button>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- End Match Overlay -->
                <div id="wa-overlay" class="hidden absolute inset-0 bg-obsidian/82 backdrop-blur-sm flex items-center justify-center p-4 text-center z-20">
                  <div class="wa-wood-board rounded-2xl p-2 w-full max-w-[320px]">
                    <div class="wa-parchment rounded-xl p-5 space-y-3">
                      <div id="wa-ov-badge" class="inline-block px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-widest bg-[#9F1239] text-amber-100">Итог</div>
                      <h3 id="wa-ov-title" class="font-serif text-2xl sm:text-3xl font-extrabold text-[#3E2209]">Забег завершён!</h3>
                      <p id="wa-ov-desc" class="text-xs sm:text-sm text-[#5C3614] font-medium leading-relaxed"></p>
                      <div id="wa-ov-rewards" class="bg-[#4A2A0E]/12 border border-[#7A4B1E]/30 rounded-xl p-2.5 text-xs font-bold text-[#3E2209]"></div>
                      <div class="pt-1 flex flex-col gap-2">
                        <button id="wa-restart-btn" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider">Играть снова</button>
                        <button id="wa-end-shop-btn" class="w-full py-2 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#7A4B1E] text-amber-100 hover:bg-[#5C3614]">Магазин Академии</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Compact Tactile Controls Bar -->
            <div class="flex items-center justify-center gap-1.5 w-full max-w-[420px]">
              <button id="wa-ctrl-left" class="outline-gold-btn flex-1 h-10 rounded-xl text-base font-bold" title="Влево (← / A)">←</button>
              <button id="wa-ctrl-rotate" class="outline-gold-btn flex-1 h-10 rounded-xl text-xs font-semibold" title="Поворот (↑ / W / R)">Поворот ↻</button>
              <button id="wa-ctrl-right" class="outline-gold-btn flex-1 h-10 rounded-xl text-base font-bold" title="Вправо (→ / D)">→</button>
              <button id="wa-ctrl-down" class="outline-gold-btn flex-1 h-10 rounded-xl text-xs font-bold" title="Быстрее (↓ / S)">Вниз ↓</button>
              <button id="wa-ctrl-drop" class="gold-btn flex-1 h-10 rounded-xl text-xs uppercase font-bold" title="Сброс (Пробел)">Сброс</button>
            </div>
          </div>

          <!-- RIGHT SIDE PANEL: SCOREBOARD, SPELLS, MODIFIERS, SHOP & MISSIONS -->
          <div class="w-full lg:flex-1 space-y-3 min-w-0">
            <!-- 2-PLAYER LIVE SCOREBOARD (Online or AI Duel) -->
            ${hasRival ? `
            <div class="luxury-card rounded-2xl p-4 border-gold/35 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-[11px] uppercase tracking-[0.2em] text-gold font-semibold">Дуэль по очкам</span>
                <span id="wa-duel-lead" class="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-gold/15 text-goldlight">Ничья</span>
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div class="bg-obsidian/80 border border-emerald-400/35 rounded-xl p-2.5">
                  <div class="text-[10px] text-emerald-300 font-semibold truncate">🧙 Вы</div>
                  <div id="wa-my-score-big" class="font-mono text-lg font-bold text-ivory">0</div>
                  <div id="wa-my-sub" class="text-[10px] text-muted">0.0м • ♥♥♥</div>
                </div>
                <div class="bg-obsidian/80 border border-purple-400/35 rounded-xl p-2.5">
                  <div class="text-[10px] text-purple-300 font-semibold truncate">😈 ${escapeHtml(oppNick)}</div>
                  <div id="wa-rival-score-big" class="font-mono text-lg font-bold text-ivory">0</div>
                  <div id="wa-rival-sub" class="text-[10px] text-muted">0.0м • ♥♥♥</div>
                </div>
              </div>
              <div class="h-2 rounded-full bg-purple-950/80 overflow-hidden border border-gold/20 flex">
                <div id="wa-score-bar-me" class="h-full bg-gradient-to-r from-emerald-500 to-gold transition-all duration-300" style="width:50%"></div>
              </div>
            </div>
            ` : ''}

            <!-- SPELL CASTING PANEL (MANA + 4 LIGHT SPELLS + CURSE) -->
            <div class="luxury-card rounded-2xl p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-sky-300">✦ Мана волшебника</span>
                <span id="wa-mana-text" class="font-mono text-xs font-bold text-ivory">45 / 100</span>
              </div>
              <div class="h-2.5 rounded-full bg-obsidian border border-sky-400/30 overflow-hidden">
                <div id="wa-mana-bar" class="h-full bg-gradient-to-r from-sky-500 via-cyan-300 to-amber-300 transition-all duration-200" style="width:45%"></div>
              </div>

              <!-- Active Modifiers Strip -->
              <div id="wa-active-effects" class="flex flex-wrap gap-1.5 min-h-[22px]"></div>

              <!-- Equipped Wand Spell Slots -->
              <div id="wa-spells-grid" class="grid grid-cols-2 gap-2"></div>

              <!-- Bonus Free Charge from Mana Orb -->
              <button id="wa-held-cast" type="button" disabled class="wa-spell-btn w-full rounded-xl p-2.5 text-left text-xs font-bold text-sky-200 border-sky-400/40">🔮 Сфера: поймайте в небе для бонусного заряда [E]</button>

              ${hasRival ? `
              <button id="spell-curse" class="wa-spell-btn w-full rounded-xl p-2.5 text-left flex items-center justify-between gap-2 border-purple-400/50">
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-base shrink-0">🌪️</span>
                  <div class="leading-tight min-w-0">
                    <div class="text-xs font-bold text-purple-200 truncate">[C] Тёмное проклятие</div>
                    <div class="text-[10px] text-muted">Наслать Ветер / Лёд сопернику</div>
                  </div>
                </div>
                <span class="font-mono text-[11px] font-bold text-purple-300 shrink-0">40м</span>
              </button>
              ` : ''}
            </div>

            <!-- ACADEMY PROFILE, COINS, LEVEL, SHOP & MISSIONS -->
            <div class="luxury-card rounded-2xl p-4 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2">
                    <span id="wa-wiz-level" class="px-2 py-0.5 rounded-lg bg-gold/20 border border-gold/40 text-gold text-xs font-bold">Ур. 1</span>
                    <span id="wa-coins-display" class="font-mono text-sm font-bold text-amber-300">🪙 120</span>
                  </div>
                  <div class="w-36 h-1.5 rounded-full bg-obsidian border border-gold/20 mt-1.5 overflow-hidden">
                    <div id="wa-xp-bar" class="h-full bg-gold transition-all duration-300" style="width:0%"></div>
                  </div>
                </div>
                <button id="wa-open-shop-btn" class="gold-btn px-3.5 py-2 rounded-xl text-[11px] uppercase tracking-wider shrink-0">
                  🛍 Магазин
                </button>
              </div>

              <!-- Active Missions -->
              <div class="pt-2 border-t border-gold/15 space-y-1.5">
                <div class="text-[10px] uppercase tracking-[0.18em] text-muted font-semibold">Задания Академии</div>
                <div id="wa-missions-list" class="space-y-1.5"></div>
              </div>

              <div class="text-[10px] text-muted pt-1 border-t border-gold/10 leading-relaxed">
                <strong class="text-gold">Управление:</strong> ←/→ полушаг • ↑/R поворот • ↓ быстрее • Пробел сброс • <strong class="text-ivory">1–5</strong> заклинания посоха • <strong class="text-ivory">E</strong> заряд сферы • <strong class="text-ivory">C</strong> проклятие • <strong class="text-ivory">P / Esc</strong> пауза
              </div>
            </div>
          </div>
        </div>
      `;

      // Canvas & Engine References
      const canvas = $('bricks-canvas');
      const ctx = canvas.getContext('2d');
      const nextCanvas = $('wa-next-canvas');
      const nextCtx = nextCanvas.getContext('2d');

      let destroyed = false;
      let paused = false;
      let rafId = null;
      let engine = null;
      let pedestal = null;
      let pedestalWidth = BASE_PEDESTAL_W;
      let settledBodies = [];
      let ivyConstraints = [];
      let particles = [];
      let lightningBolts = [];
      let floatingTexts = [];
      let clouds = [];
      let birds = [];
      let stars = [];

      let activePiece = null;
      let nextShapeKey = null;
      let nextSpecialMode = 'normal'; // 'normal' | 'cement' | 'ice' | 'giant' | 'ruby'
      let nextVineArmed = false;

      // Core Game Metrics
      let lives = 3;
      let bricksLeft = MAX_BRICKS;
      let bricksPlaced = 0;
      let currentHeight = 0;
      let maxHeight = 0;
      let score = 0;
      let rubyBonus = 0;
      let stabilityBonus = 0;
      let mana = 45;
      let freeLightningLeft = 0;
      let gameStatus = 'playing'; // 'playing' | 'waiting_rival' | 'finished'
      let cameraY = 0; // 0 => pedestal top is at screen Y = 560!
      let spawnDelayTimer = 0;
      let screenShake = 0;
      let softDropHeld = false;
      let lastFrameTime = performance.now();
      let lastSyncTime = 0;
      let animClock = 0;

      // Run mission counters
      let runStats = { casts: 0, cement: 0, ruby: 0 };

      // Wizard Character & Dark Wizard Modifiers
      let wizardState = { mood: 'happy', timer: 0, castGlow: 0, x: -152, y: -95 };
      let darkWizard = { visible: 0, attackTimer: 0, y: -180 };
      let windTimer = 0;
      let windDir = 1;
      let windWarn = 0;
      let windElapsed = 0;
      let windDuration = 4;
      let windCooldown = 0;
      let shieldTimer = 0;
      let steadyTimer = 0;
      let balloonsTimer = 0;
      let fastFallTimer = 0;
      let nextModifierHeight = 4.5;
      let manaOrbs = [];
      let orbCool = 26 + Math.random() * 14;
      let heldSpellId = null;
      let hawks = [];
      let bossQueue = [];
      let bossLast = { boris: 0, roman: 0, leonid: 0, jacob: 0, sergey: 0 };
      let lastBossId = null;
      let nextBossAt = 11;
      let nextRubyAt = 20;
      let myCurseSeq = 0;
      let lastReceivedCurseSeq = 0;
      let modifierBannerTimer = 0;
      let localRound = 1;
      if (isOnline && room && room.stateJson) {
        try { localRound = JSON.parse(room.stateJson).round || 1; } catch (_) {}
      }

      // Rival State (Online or AI Duel)
      let rivalState = { score: 0, height: 0, maxHeight: 0, bricksLeft: 99, lives: rival ? rival.lives : 3, maxLives: rival ? rival.lives : 3, status: 'playing', finished: false };
      let aiTimerAcc = 0;
      let aiCurseCooldown = 14;

      function initScenery() {
        clouds = [];
        for (let i = 0; i < 12; i++) {
          clouds.push({
            x: (Math.random() - 0.5) * 520,
            y: -Math.random() * 2200 - 40,
            s: 0.55 + Math.random() * 0.7,
            speed: 7 + Math.random() * 11,
            parallax: 0.35 + Math.random() * 0.25
          });
        }
        birds = [];
        for (let i = 0; i < 4; i++) {
          birds.push({
            x: (Math.random() - 0.5) * 440,
            y: -110 - Math.random() * 380,
            dir: Math.random() < 0.5 ? 1 : -1,
            speed: 26 + Math.random() * 20,
            phase: Math.random() * Math.PI * 2
          });
        }
        stars = [];
        for (let i = 0; i < 55; i++) {
          stars.push({
            nx: Math.random(),
            ny: Math.random() * 0.85,
            r: 0.8 + Math.random() * 1.6,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      function lerpColor(hexA, hexB, t) {
        const cA = parseInt(hexA.slice(1), 16);
        const cB = parseInt(hexB.slice(1), 16);
        const r = Math.round(((cA >> 16) & 255) * (1 - t) + ((cB >> 16) & 255) * t);
        const g = Math.round(((cA >> 8) & 255) * (1 - t) + ((cB >> 8) & 255) * t);
        const b = Math.round((cA & 255) * (1 - t) + (cB & 255) * t);
        return `rgb(${r},${g},${b})`;
      }

      function getSkyColors(altMeters) {
        if (altMeters < 18) {
          const t = Math.max(0, altMeters / 18);
          return { top: lerpColor('#38BDF8', '#5B9BD5', t), mid: lerpColor('#8EE6FF', '#F9C784', t), bot: lerpColor('#D8F7FF', '#F4976C', t), starAlpha: 0 };
        } else if (altMeters < 40) {
          const t = (altMeters - 18) / 22;
          return { top: lerpColor('#5B9BD5', '#3B2667', t), mid: lerpColor('#F9C784', '#7C4D8C', t), bot: lerpColor('#F4976C', '#D67B7B', t), starAlpha: t * 0.35 };
        } else if (altMeters < 65) {
          const t = (altMeters - 40) / 25;
          return { top: lerpColor('#3B2667', '#090D24', t), mid: lerpColor('#7C4D8C', '#1A1B4B', t), bot: lerpColor('#D67B7B', '#2E2356', t), starAlpha: 0.35 + t * 0.65 };
        }
        return { top: '#070A1D', mid: '#14163D', bot: '#241B47', starAlpha: 1.0 };
      }

      function showModifierBanner(text, variant = 'curse') {
        const wrap = $('wa-modifier-banner');
        const inner = $('wa-modifier-banner-inner');
        if (!wrap || !inner) return;
        inner.textContent = text;
        inner.className = variant === 'bonus'
          ? 'inline-block px-3.5 py-1.5 rounded-xl bg-rose-950/92 border border-rose-400/80 text-rose-100 text-xs font-bold shadow-lg'
          : 'inline-block px-3.5 py-1.5 rounded-xl bg-purple-950/92 border border-purple-400/80 text-purple-100 text-xs font-bold shadow-lg';
        wrap.classList.remove('hidden');
        modifierBannerTimer = 3.2;
      }

      function addFloatingText(wx, wy, text, color = '#FEF08A') {
        floatingTexts.push({ x: wx, y: wy, text, color, life: 1.0 });
      }

      function randomShapeKey() {
        return SHAPE_KEYS[Math.floor(Math.random() * SHAPE_KEYS.length)];
      }

      function rotateCell([cx, cy], angleIndex) {
        const k = ((angleIndex % 4) + 4) % 4;
        if (k === 0) return [cx, cy];
        if (k === 1) return [-cy, cx];
        if (k === 2) return [-cx, -cy];
        return [cy, -cx];
      }

      function getPieceBlockSize(mode) {
        return mode === 'giant' ? BLOCK_SIZE * 1.4 : BLOCK_SIZE;
      }

      function getPieceWorldBlocks(x, y, shapeKey, angleIndex, mode = 'normal') {
        const shape = TETROMINOES[shapeKey];
        const sz = getPieceBlockSize(mode);
        return shape.cells.map((c) => {
          const [rx, ry] = rotateCell(c, angleIndex);
          return { x: x + rx * sz, y: y + ry * sz, size: sz };
        });
      }

      function collidesWithWorld(x, y, shapeKey, angleIndex, mode = 'normal') {
        const blocks = getPieceWorldBlocks(x, y, shapeKey, angleIndex, mode);
        const targets = [pedestal, ...settledBodies];
        for (let b = 0; b < blocks.length; b++) {
          const blk = blocks[b];
          const probe = Matter.Bodies.rectangle(blk.x, blk.y, blk.size - 0.6, blk.size - 0.6, { isStatic: true });
          for (let t = 0; t < targets.length; t++) {
            const body = targets[t];
            if (!Matter.Bounds.overlaps(probe.bounds, body.bounds)) continue;
            const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
            for (let p = 0; p < parts.length; p++) {
              const part = parts[p];
              if (!Matter.Bounds.overlaps(probe.bounds, part.bounds)) continue;
              const col = Matter.Collision.collides(probe, part);
              if (col && col.collided) return true;
            }
          }
        }
        return false;
      }

      function drawNextBubble() {
        nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
        if (!nextShapeKey) return;
        const shape = TETROMINOES[nextShapeKey];
        const size = nextSpecialMode === 'giant' ? 11.5 : 9.2;
        const cx = nextCanvas.width / 2;
        const cy = nextCanvas.height / 2 + 1;
        const fill =
          nextSpecialMode === 'ice' ? '#7DD3FC' :
          nextSpecialMode === 'cement' ? '#64748B' :
          nextSpecialMode === 'ruby' ? '#F43F5E' :
          shape.fill;
        const stroke =
          nextSpecialMode === 'ice' ? '#E0F2FE' :
          nextSpecialMode === 'cement' ? '#CBD5E1' :
          nextSpecialMode === 'ruby' ? '#FDE047' :
          '#1E1B2E';

        shape.cells.forEach(([ox, oy]) => {
          const px = cx + ox * size - size / 2;
          const py = cy + oy * size - size / 2;
          nextCtx.fillStyle = fill;
          nextCtx.strokeStyle = stroke;
          nextCtx.lineWidth = 1.3;
          nextCtx.beginPath();
          nextCtx.roundRect(px + 0.5, py + 0.5, size - 1, size - 1, 2);
          nextCtx.fill();
          nextCtx.stroke();
        });
      }

      function computeTowerTopY() {
        let topY = 0;
        for (let i = 0; i < settledBodies.length; i++) {
          const body = settledBodies[i];
          if (body.speed < 2.2 && body.bounds.min.y < topY) {
            topY = body.bounds.min.y;
          }
        }
        return topY;
      }

      function spawnParticles(wx, wy, color, count = 12, speed = 3.0) {
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const sp = (0.4 + Math.random() * 0.8) * speed;
          particles.push({
            x: wx + (Math.random() - 0.5) * 16,
            y: wy + (Math.random() - 0.5) * 16,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp - 1.1,
            life: 1.0,
            size: 2.2 + Math.random() * 3.5,
            color
          });
        }
      }

      function updateScore() {
        score = Math.round(maxHeight * 50) + bricksPlaced * 25 + stabilityBonus + rubyBonus;
      }

      function spawnNextPiece() {
        if (gameStatus !== 'playing') return;
        if (hasRival && bricksLeft <= 0) {
          finishLocalRun('bricks');
          return;
        }
        const key = nextShapeKey || randomShapeKey();
        const mode = nextSpecialMode;
        const armedVine = nextVineArmed;
        nextShapeKey = randomShapeKey();
        nextSpecialMode = 'normal';
        nextVineArmed = false;
        drawNextBubble();

        // Spawn cleanly near top of the tall 400x640 viewport (screenY ≈ 65)
        const spawnY = Math.min(cameraY - 495, computeTowerTopY() - 280);
        activePiece = {
          shapeKey: key,
          x: 0,
          y: spawnY,
          angleIndex: 0,
          mode,
          armedVine,
          fog: false,
          fogAge: 0,
          rush: false,
          hawked: false
        };
        applyBossToPiece();
      }

      function attachVineToBody(body) {
        const vineLv = Math.max(1, prof.spells.vine || 1);
        const maxLinks = 2 + vineLv;
        const maxDist = BLOCK_SIZE * (3.0 + vineLv * 0.35);
        let links = 0;
        const candidates = [...settledBodies]
          .filter((b) => b !== body)
          .sort((a, b) => Math.hypot(a.position.x - body.position.x, a.position.y - body.position.y) - Math.hypot(b.position.x - body.position.x, b.position.y - body.position.y));
        for (const other of candidates) {
          const dist = Math.hypot(other.position.x - body.position.x, other.position.y - body.position.y);
          if (dist < maxDist && links < maxLinks) {
            const c = Matter.Constraint.create({
              bodyA: body,
              bodyB: other,
              length: dist,
              stiffness: 0.28 + vineLv * 0.04,
              damping: 0.2
            });
            Matter.World.add(engine.world, c);
            ivyConstraints.push(c);
            body.hasIvy = true;
            other.hasIvy = true;
            links++;
            spawnParticles((body.position.x + other.position.x) / 2, (body.position.y + other.position.y) / 2, '#4ADE80', 8, 2.0);
          }
        }
      }

      function releaseActiveIntoPhysics() {
        if (!activePiece || gameStatus !== 'playing') return;
        const shape = TETROMINOES[activePiece.shapeKey];
        const blocks = getPieceWorldBlocks(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode);
        const mode = activePiece.mode;
        const armedVine = activePiece.armedVine;

        const parts = blocks.map((blk) =>
          Matter.Bodies.rectangle(blk.x, blk.y, blk.size - 0.8, blk.size - 0.8, {
            chamfer: { radius: 2.2 }
          })
        );

        const isIce = mode === 'ice';
        const isCement = mode === 'cement';
        const isGiant = mode === 'giant';
        const isRuby = mode === 'ruby';
        const cementLv = Math.max(1, prof.spells.cement || 1);

        const compound = Matter.Body.create({
          parts,
          friction: isIce ? (getWand(prof).iceResist ? 0.32 : 0.06) : (isCement ? 1.05 + cementLv * 0.08 : 0.92),
          frictionStatic: isIce ? (getWand(prof).iceResist ? 0.5 : 0.10) : (isCement ? 1.5 + cementLv * 0.12 : 1.35),
          restitution: activePiece && activePiece.hawked ? 0.22 : (isIce ? 0.02 : 0.01),
          density: isCement ? 0.0068 : (isGiant ? 0.0038 : 0.0026),
          frictionAir: isIce ? 0.01 : (balloonsTimer > 0 ? 0.06 : 0.028),
          slop: 0.008
        });

        compound.brickTheme = shape;
        compound.brickMode = mode;
        compound.blockSize = blocks[0].size;
        compound.hasIvy = false;

        const hawkedDrop = !!(activePiece && activePiece.hawked);
        const iceSlide = isIce ? (Math.random() < 0.5 ? -1.5 : 1.5) : 0;
        Matter.Body.setVelocity(compound, { x: iceSlide, y: hawkedDrop ? 5.2 : 0.12 });
        Matter.World.add(engine.world, compound);
        settledBodies.push(compound);
        if (isCement) spreadPetrify(compound, cementLv);

        if (armedVine) attachVineToBody(compound);

        bricksLeft = Math.max(0, bricksLeft - 1);
        bricksPlaced += 1;

        // Мана за уложенный кирпич (бонус даёт посох)
        const manaGain = 16 + (getWand(prof).brickMana || 0);
        mana = Math.min(getMaxMana(prof), mana + manaGain);

        if (Math.abs(compound.position.x) < pedestalWidth * 0.35) {
          stabilityBonus += 10;
        }
        if (isRuby) {
          rubyBonus += 300;
          prof.coins += 25;
          runStats.ruby += 1;
          addFloatingText(compound.position.x, compound.position.y - 20, '+300 очк. +25🪙', '#FDA4AF');
          spawnParticles(compound.position.x, compound.position.y, '#F43F5E', 18, 3.4);
          Sound.win();
        } else if (isCement) {
          screenShake = 4;
          spawnParticles(compound.position.x, compound.position.y + 8, '#CBD5E1', 12, 2.4);
        } else {
          spawnParticles(compound.position.x, compound.position.y + 8, shape.light, 7, 1.8);
        }

        wizardState.mood = 'cheer';
        wizardState.timer = 0.8;
        activePiece = null;
        spawnDelayTimer = 0.36;
        updateScore();
        Sound.drop();
        updateBricksHUD();
        syncBricksTelemetry(true);
      }

      function moveActiveHorizontal(dir) {
        if (!activePiece || gameStatus !== 'playing' || paused) return;
        const step = BLOCK_SIZE * 0.5; // Half-step precision
        const nextX = activePiece.x + dir * step;
        if (nextX < -165 || nextX > 165) return;
        if (!collidesWithWorld(nextX, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
          activePiece.x = nextX;
          Sound.click();
        }
      }

      function rotateActive() {
        if (!activePiece || gameStatus !== 'playing' || paused) return;
        const nextAngle = (activePiece.angleIndex + 1) % 4;
        const kicks = [0, -12, 12, -24, 24];
        for (const dx of kicks) {
          if (!collidesWithWorld(activePiece.x + dx, activePiece.y, activePiece.shapeKey, nextAngle, activePiece.mode)) {
            activePiece.x += dx;
            activePiece.angleIndex = nextAngle;
            Sound.rotate();
            return;
          }
        }
      }

      function hardDropAndRelease() {
        if (!activePiece || gameStatus !== 'playing' || paused) return;
        let y = activePiece.y;
        while (y < 40 && !collidesWithWorld(activePiece.x, y + 2, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
          y += 2;
        }
        activePiece.y = y;
        releaseActiveIntoPhysics();
      }

      // =====================================================================
      // SPELLS CASTING ([1] CEMENT, [2] VINE, [3] LIGHTNING, [4] BALLOONS, [5] CURSE)
      // =====================================================================
      function triggerWizardCast(color) {
        wizardState.mood = 'cast';
        wizardState.timer = 1.05;
        wizardState.castGlow = 1.0;
        spawnParticles(wizardState.x, wizardState.y - 16, color, 16, 3.2);
      }

      function castSlot(slotIdx) {
        if (gameStatus !== 'playing' || paused) return;
        const id = getLoadout(prof)[slotIdx];
        if (!id) {
          openAcademyShop('wands');
          return;
        }
        castSpell(id);
      }

      function castSpell(spellId, opts = {}) {
        if (gameStatus !== 'playing' || paused) return;
        const lv = prof.spells[spellId] || 0;
        if (lv <= 0) {
          openAcademyShop('spells');
          return;
        }

        const isFree = !!opts.free;
        const isFreeLightning = !isFree && spellId === 'lightning' && freeLightningLeft > 0;
        const cost = (isFree || isFreeLightning) ? 0 : getSpellManaCost(spellId);
        if (mana < cost) {
          showToast('Недостаточно маны! Укладывайте кирпичи, чтобы накопить ману.', 'info');
          return;
        }

        if (spellId === 'cement') {
          mana -= cost;
          runStats.casts++;
          runStats.cement++;
          triggerWizardCast('#CBD5E1');
          if (activePiece) {
            activePiece.mode = 'cement';
            spawnParticles(activePiece.x, activePiece.y, '#CBD5E1', 14, 2.6);
          } else {
            nextSpecialMode = 'cement';
            drawNextBubble();
          }
          Sound.rotate();
          addFloatingText(0, cameraY - 380, 'Окаменение', '#E2E8F0');
        } else if (spellId === 'vine') {
          mana -= cost;
          runStats.casts++;
          triggerWizardCast('#4ADE80');
          if (settledBodies.length >= 2) {
            const topBody = [...settledBodies].sort((a, b) => a.position.y - b.position.y)[0];
            attachVineToBody(topBody);
          }
          if (activePiece) activePiece.armedVine = true;
          else nextVineArmed = true;
          Sound.win();
          addFloatingText(0, cameraY - 360, '🌿 Плющ!', '#86EFAC');
        } else if (spellId === 'lightning') {
          if (isFreeLightning) freeLightningLeft--;
          else {
            mana -= cost;
            mana = Math.min(getMaxMana(prof), mana + (lv - 1) * 2);
          }
          runStats.casts++;
          triggerWizardCast('#38BDF8');
          if (settledBodies.length > 0 && (!activePiece || activePiece.y < cameraY - 400)) {
            const target = settledBodies[settledBodies.length - 1];
            lightningBolts.push({ x: target.position.x, y: target.position.y, life: 1.0 });
            spawnParticles(target.position.x, target.position.y, '#7DD3FC', 20, 4.0);
            removeBodyAndConstraints(target);
            addFloatingText(target.position.x, target.position.y - 20, '⚡ Удалено!', '#7DD3FC');
          } else if (activePiece) {
            lightningBolts.push({ x: activePiece.x, y: activePiece.y, life: 1.0 });
            spawnParticles(activePiece.x, activePiece.y, '#7DD3FC', 20, 4.0);
            activePiece = null;
            spawnDelayTimer = 0.15;
            addFloatingText(0, cameraY - 420, '⚡ Замена!', '#7DD3FC');
          }
          screenShake = 6;
          Sound.hit();
        } else if (spellId === 'balloons') {
          mana -= cost;
          runStats.casts++;
          triggerWizardCast('#F472B6');
          balloonsTimer = 7 + lv * 2.5;
          Sound.rotate();
          addFloatingText(0, cameraY - 360, `🎈 Замедление ${Math.round(balloonsTimer)}с!`, '#F9A8D4');
        } else if (spellId === 'trowel') {
          mana -= cost;
          runStats.casts++;
          triggerWizardCast('#FBBF24');
          const top = [...settledBodies].sort((a, b) => a.position.y - b.position.y).slice(0, 4 + lv * 2);
          top.forEach((b) => {
            Matter.Body.setVelocity(b, { x: b.velocity.x * 0.15, y: b.velocity.y * 0.15 });
            Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.1);
            spawnParticles(b.position.x, b.position.y, '#FDE68A', 4, 1.4);
          });
          steadyTimer = 3 + lv;
          Sound.rotate();
          addFloatingText(0, cameraY - 360, '🔨 Башня выровнена!', '#FDE68A');
        } else if (spellId === 'shield') {
          mana -= cost;
          runStats.casts++;
          triggerWizardCast('#7DD3FC');
          shieldTimer = 5 + lv * 2;
          windTimer = 0;
          windWarn = 0;
          Sound.win();
          showModifierBanner(`🛡️ Купол на ${Math.round(shieldTimer)} с: проклятия не пройдут`, 'bonus');
          addFloatingText(0, cameraY - 360, '🛡️ Купол!', '#7DD3FC');
        }

        updateBricksHUD();
      }

      function castDarkCurse() {
        if (gameStatus !== 'playing' || paused || !hasRival) return;
        if (mana < 40) return;
        mana -= 40;
        runStats.casts++;
        triggerWizardCast('#C084FC');
        const curses = ['wind', 'ice', 'giant', 'fast'];
        const chosen = curses[Math.floor(Math.random() * curses.length)];
        Sound.sunk();

        if (isOnline) {
          myCurseSeq += 1;
          syncBricksTelemetry(true, chosen);
          showToast(`😈 Проклятие отправлено игроку ${oppNick}!`, 'gold');
        } else if (isAiDuel) {
          const penalty = 90 + Math.floor(Math.random() * 80);
          rivalState.score = Math.max(0, rivalState.score - penalty);
          rivalState.height = Math.max(0, rivalState.height - 1.2);
          showToast(`😈 Ваше проклятие сбило башню ИИ (-${penalty} очков)!`, 'gold');
        }
        updateBricksHUD();
      }

      function applyIncomingModifier(modType, fromRival = false) {
        darkWizard.attackTimer = 3.2;
        if (modType === 'ruby') {
          nextSpecialMode = 'ruby';
          drawNextBubble();
          showModifierBanner('💎 Рубиновый блок! +300 очков и +25 монет!', 'bonus');
          Sound.invite();
          return;
        }
        if (shieldTimer > 0) {
          showModifierBanner('🛡️ Купол отразил проклятие!', 'bonus');
          Sound.win();
          return;
        }
        const who = fromRival ? `😈 ${oppNick}: ` : '😈 Тёмный Маг: ';
        if (modType === 'wind') {
          // Ветер не накладывается сам на себя и всегда сначала предупреждает.
          if (windTimer > 0 || windWarn > 0 || windCooldown > 0) {
            showModifierBanner(`${who}ветер ещё не стих`, 'curse');
            return;
          }
          Sound.loseLife();
          windDir = Math.random() < 0.5 ? 1 : -1;
          windDuration = 4;
          windWarn = 1.6;
          showModifierBanner(`${who}скоро лёгкий ветер ${windDir > 0 ? '→' : '←'}`, 'curse');
        } else if (modType === 'ice') {
          Sound.loseLife();
          nextSpecialMode = 'ice';
          drawNextBubble();
          showModifierBanner(`${who}Следующий блок — скользкий Лёд!`, 'curse');
        } else if (modType === 'giant') {
          Sound.loseLife();
          nextSpecialMode = 'giant';
          drawNextBubble();
          showModifierBanner(`${who}Гигантский блок (1.4x)!`, 'curse');
        } else if (modType === 'fast') {
          Sound.loseLife();
          fastFallTimer = 5.5;
          showModifierBanner(`${who}Ускорение падения!`, 'curse');
        } else if (modType === 'drain') {
          Sound.loseLife();
          const lost = Math.min(mana, Math.round(getMaxMana(prof) * 0.2));
          mana = Math.max(0, mana - lost);
          showModifierBanner(`${who}утечка маны (−${lost})!`, 'curse');
        }
        updateBricksHUD();
      }

      function removeBodyAndConstraints(body) {
        for (let i = ivyConstraints.length - 1; i >= 0; i--) {
          const c = ivyConstraints[i];
          if (c.bodyA === body || c.bodyB === body) {
            Matter.World.remove(engine.world, c);
            ivyConstraints.splice(i, 1);
          }
        }
        Matter.World.remove(engine.world, body);
        const idx = settledBodies.indexOf(body);
        if (idx !== -1) settledBodies.splice(idx, 1);
      }

      // =====================================================================
      // PAUSE & ACADEMY SHOP MODAL
      // =====================================================================
      function setPaused(val) {
        if (gameStatus !== 'playing') return;
        paused = val;
        $('wa-pause-overlay').classList.toggle('hidden', !paused);
        $('wa-pause-btn').textContent = paused ? '▶' : '⏸';
        if (!paused) lastFrameTime = performance.now();
      }

      function openAcademyShop(initialTab = 'spells') {
        const wasPlaying = gameStatus === 'playing' && !paused;
        if (wasPlaying) setPaused(true);

        let activeTab = (initialTab === 'robes' || initialTab === 'foundations') ? 'style' : initialTab;
        let selectedSlot = 0;
        const TABS = [
          { id: 'spells', icon: '📖', label: 'Заклинания' },
          { id: 'wands', icon: '🪄', label: 'Посохи' },
          { id: 'upgrades', icon: '⬆️', label: 'Прокачка' },
          { id: 'rivals', icon: '😈', label: 'Соперники' },
          { id: 'trophies', icon: '🏆', label: 'Трофеи' },
          { id: 'style', icon: '👘', label: 'Облик' },
        ];

        const pips = (lv, max) => Array.from({ length: max }, (_, i) =>
          `<span class="inline-block w-2.5 h-2.5 rounded-sm ${i < lv ? 'bg-gold' : 'bg-slatecard2 border border-gold/20'}"></span>`).join('');
        const chip = (txt, cls = 'text-muted') =>
          `<span class="px-2 py-0.5 rounded-md bg-obsidian border border-gold/15 text-[10px] ${cls}">${txt}</span>`;
        const buyBtn = (act, id, price, label) =>
          `<button data-act="${act}" data-id="${id}" ${prof.coins < price ? 'disabled' : ''} class="gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0 whitespace-nowrap">${label} 🪙${price}</button>`;
        const lockedTag = (txt) => `<span class="text-[11px] text-amber-300 shrink-0 text-right max-w-[130px]">🔒 ${escapeHtml(txt)}</span>`;
        const card = (inner, hi = false) => `<div class="bg-obsidian/80 border ${hi ? 'border-gold' : 'border-gold/20'} rounded-xl p-3">${inner}</div>`;

        // ---------- Заклинания ----------
        function tabSpells() {
          const loadout = getLoadout(prof);
          return `
            <p class="text-[11px] text-muted leading-relaxed">Купленные заклинания нужно вставить в слоты посоха (вкладка «Посохи»). В бой берутся только заклинания из слотов, горячие клавиши — по номеру слота.</p>
            ${ACADEMY_CATALOG.spells.map((sp) => {
              const lv = prof.spells[sp.id] || 0;
              const isMax = lv >= 5;
              const lock = lv === 0 ? lockReason(prof, sp) : null;
              const price = lv === 0 ? sp.unlockPrice : sp.upgradeBase * lv;
              const slot = loadout.indexOf(sp.id);
              const cur = lv > 0 ? sp.effect(lv) : null;
              const next = !isMax ? sp.effect(lv + 1) : null;
              let action;
              if (isMax) action = `<span class="text-xs text-emerald-300 font-bold shrink-0">МАКС</span>`;
              else if (lock) action = lockedTag(lock);
              else action = buyBtn('buy-spell', sp.id, price, lv === 0 ? 'Открыть' : 'Улучшить');
              return card(`
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2.5 min-w-0">
                    <span class="text-2xl shrink-0">${sp.icon}</span>
                    <div class="min-w-0 space-y-1">
                      <div class="text-sm font-bold text-ivory flex flex-wrap items-center gap-2">${escapeHtml(sp.name)}
                        <span class="flex gap-0.5">${pips(lv, 5)}</span></div>
                      <div class="text-[11px] text-muted leading-snug">${escapeHtml(sp.desc)}</div>
                      <div class="flex flex-wrap gap-1.5">
                        ${chip(`Школа: ${escapeHtml(sp.school)}`)}
                        ${chip(`Мана: ${getSpellCost(prof, sp.id)}`, 'text-sky-300')}
                        ${lv > 0 ? chip(slot >= 0 ? `В слоте №${slot + 1}` : 'Не в слоте', slot >= 0 ? 'text-emerald-300' : 'text-amber-300') : ''}
                      </div>
                      ${cur ? `<div class="text-[11px] text-ivory">Сейчас (Ур.${lv}): <span class="text-gold">${escapeHtml(cur)}</span></div>` : ''}
                      ${next ? `<div class="text-[11px] text-muted">${lv === 0 ? 'После открытия' : `Ур.${lv + 1}`}: ${escapeHtml(next)}</div>` : ''}
                    </div>
                  </div>
                  ${action}
                </div>`);
            }).join('')}`;
        }

        // ---------- Посохи и слоты ----------
        function tabWands() {
          const wand = getWand(prof);
          const loadout = getLoadout(prof);
          selectedSlot = Math.min(selectedSlot, wand.slots - 1);
          const owned = ACADEMY_CATALOG.spells.filter((s) => (prof.spells[s.id] || 0) > 0);
          const slotsHtml = loadout.map((id, i) => {
            const sp = id ? ACADEMY_CATALOG.spells.find((s) => s.id === id) : null;
            return `<button data-act="select-slot" data-id="${i}" class="flex-1 min-w-[78px] rounded-xl px-2 py-2 text-center border ${i === selectedSlot ? 'border-gold bg-gold/15' : 'border-gold/20 bg-obsidian'}">
              <div class="text-[10px] text-muted">Слот ${i + 1}</div>
              <div class="text-lg leading-none my-0.5">${sp ? sp.icon : '＋'}</div>
              <div class="text-[10px] ${sp ? 'text-ivory' : 'text-muted'} truncate">${sp ? escapeHtml(sp.name) : 'Пусто'}</div>
            </button>`;
          }).join('');
          const choose = owned.map((s) => {
            const at = loadout.indexOf(s.id);
            return `<button data-act="set-slot" data-id="${s.id}" class="px-2.5 py-1.5 rounded-lg text-[11px] border ${loadout[selectedSlot] === s.id ? 'border-gold bg-gold/20 text-gold' : 'border-gold/20 text-ivory hover:border-gold/60'}">${s.icon} ${escapeHtml(s.name)}${at >= 0 && at !== selectedSlot ? ` <span class="text-muted">(№${at + 1})</span>` : ''}</button>`;
          }).join('');

          const wandCards = ACADEMY_CATALOG.wands.map((w) => {
            const have = prof.ownedWands.includes(w.id);
            const eq = prof.equippedWand === w.id;
            const lock = !have ? lockReason(prof, w) : null;
            let action;
            if (eq) action = `<span class="text-xs text-gold font-bold shrink-0">Надето</span>`;
            else if (have) action = `<button data-act="equip-wand" data-id="${w.id}" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0">Надеть</button>`;
            else if (lock) action = lockedTag(lock);
            else action = buyBtn('buy-wand', w.id, w.price, 'Купить');
            return card(`
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0 space-y-1">
                  <div class="text-sm font-bold text-ivory flex items-center gap-2"><span class="w-3 h-3 rounded-full" style="background:${w.color}"></span>${escapeHtml(w.name)}</div>
                  <div class="text-[11px] text-muted leading-snug">${escapeHtml(w.desc)}</div>
                  <div class="flex flex-wrap gap-1.5">
                    ${chip(`🔮 ${w.slots} слота`, 'text-gold')}
                    ${w.manaBonus ? chip(`🔷 +${w.manaBonus} маны`, 'text-sky-300') : ''}
                    ${w.regenMult !== 1 ? chip(`🌀 ×${w.regenMult} реген`, 'text-sky-300') : ''}
                    ${w.windResist ? chip(`💨 −${Math.round(w.windResist * 100)}% ветра`, 'text-emerald-300') : ''}
                    ${w.spellDiscount ? chip(`−${Math.round(w.spellDiscount * 100)}% цена магии`, 'text-emerald-300') : ''}
                  </div>
                  ${w.perk ? `<div class="text-[11px] text-ivory">✦ ${escapeHtml(w.perk)}</div>` : ''}
                </div>
                ${action}
              </div>`, eq);
          }).join('');

          return `
            <div class="bg-obsidian/60 border border-gold/30 rounded-xl p-3 space-y-2.5">
              <div class="flex items-center justify-between">
                <div class="text-sm font-bold text-gold">Заряд посоха: ${escapeHtml(wand.name)}</div>
                <span class="text-[11px] text-muted">${wand.slots} слота</span>
              </div>
              <div class="flex gap-2 flex-wrap">${slotsHtml}</div>
              <div class="text-[11px] text-muted">Выберите заклинание для слота №${selectedSlot + 1}:</div>
              <div class="flex flex-wrap gap-1.5">${choose}
                <button data-act="clear-slot" data-id="${selectedSlot}" class="px-2.5 py-1.5 rounded-lg text-[11px] border border-gold/20 text-muted hover:text-ivory">Очистить слот</button>
              </div>
            </div>
            ${wandCards}`;
        }

        // ---------- Прокачка ----------
        function tabUpgrades() {
          const wand = getWand(prof);
          const cards = Object.entries(ACADEMY_UPGRADES).map(([key, u]) => {
            const lv = prof.upgrades[key] || 0;
            const max = u.costs.length;
            const isMax = lv >= max;
            const price = isMax ? 0 : u.costs[lv];
            return card(`
              <div class="flex items-start justify-between gap-3">
                <div class="flex items-start gap-2.5 min-w-0">
                  <span class="text-2xl shrink-0">${u.icon}</span>
                  <div class="min-w-0 space-y-1">
                    <div class="text-sm font-bold text-ivory flex items-center gap-2">${escapeHtml(u.name)} <span class="flex gap-0.5">${pips(lv, max)}</span></div>
                    <div class="text-[11px] text-muted leading-snug">${escapeHtml(u.desc)}</div>
                    <div class="text-[11px] text-ivory">Сейчас: <span class="text-gold">${u.fmt(u.val(lv))}</span>${isMax ? '' : ` → <span class="text-emerald-300">${u.fmt(u.val(lv + 1))}</span>`}</div>
                    <div class="text-[10px] text-muted">${escapeHtml(u.note)}</div>
                  </div>
                </div>
                ${isMax ? `<span class="text-xs text-emerald-300 font-bold shrink-0">МАКС</span>` : buyBtn('buy-upgrade', key, price, 'Улучшить')}
              </div>`);
          }).join('');
          return `
            <div class="bg-obsidian/60 border border-gold/30 rounded-xl p-3 grid grid-cols-3 gap-2 text-center">
              <div><div class="text-[10px] text-muted">Жизни</div><div class="font-mono text-sm font-bold text-rose-300">❤ ${getMaxLives(prof)}</div></div>
              <div><div class="text-[10px] text-muted">Запас маны</div><div class="font-mono text-sm font-bold text-sky-300">🔷 ${getMaxMana(prof)}</div></div>
              <div><div class="text-[10px] text-muted">Реген маны</div><div class="font-mono text-sm font-bold text-cyan-300">🌀 ${getManaRegen(prof).toFixed(2)}/с</div></div>
            </div>
            <div class="text-[10px] text-muted text-center">Итоговые значения уже учитывают бонусы посоха «${escapeHtml(wand.name)}».</div>
            ${cards}`;
        }

        // ---------- Соперники ----------
        function tabRivals() {
          return `
            <p class="text-[11px] text-muted leading-relaxed">Каждый соперник проклинает по-своему. Победите его в дуэли по очкам — получите награду, трофей и доступ к следующему боссу. «Дуэль с ИИ» на главной идёт против выбранного соперника.</p>
            ${ACADEMY_RIVALS.map((rv) => {
              const lock = rivalLockReason(prof, rv);
              const wins = prof.rivalWins[rv.id] || 0;
              const selected = prof.selectedRival === rv.id;
              const trophy = ACADEMY_TROPHIES.find((t) => t.id === rv.trophy);
              let action;
              if (lock) action = lockedTag(lock);
              else action = `<div class="flex flex-col gap-1.5 shrink-0">
                  <button data-act="challenge" data-id="${rv.id}" ${isOnline ? 'disabled' : ''} class="gold-btn px-3 py-1.5 rounded-lg text-xs whitespace-nowrap">Вызвать</button>
                  ${selected ? `<span class="text-[10px] text-gold text-center">Выбран</span>` : `<button data-act="pick-rival" data-id="${rv.id}" class="outline-gold-btn px-3 py-1 rounded-lg text-[10px]">Выбрать</button>`}
                </div>`;
              return card(`
                <div class="flex items-start justify-between gap-3">
                  <div class="flex items-start gap-2.5 min-w-0">
                    <span class="text-3xl shrink-0">${rv.icon}</span>
                    <div class="min-w-0 space-y-1">
                      <div class="text-sm font-bold text-ivory">${escapeHtml(rv.name)} <span class="text-[10px] text-amber-300">${'★'.repeat(rv.difficulty)}${'☆'.repeat(5 - rv.difficulty)}</span></div>
                      <div class="text-[11px] italic" style="color:${rv.color}">${escapeHtml(rv.title)}</div>
                      <div class="text-[11px] text-muted leading-snug">${escapeHtml(rv.desc)}</div>
                      <div class="flex flex-wrap gap-1.5">${rv.curses.map((c) => chip(CURSE_LABELS[c], 'text-purple-300')).join('')}${chip(`❤ ${rv.lives}`, 'text-rose-300')}</div>
                      <div class="text-[11px] text-ivory">Награда: 🪙${rv.reward.coins} • ${trophy ? trophy.icon + ' ' + escapeHtml(trophy.name) : ''} • ${escapeHtml(rv.unlocks)}</div>
                      <div class="text-[10px] ${wins > 0 ? 'text-emerald-300' : 'text-muted'}">${wins > 0 ? `Побед: ${wins}` : 'Ещё не побеждён'}</div>
                    </div>
                  </div>
                  ${action}
                </div>`, selected && !lock);
            }).join('')}
            ${isOnline ? `<div class="text-[11px] text-amber-300 text-center">Во время онлайн-дуэли вызов боссов недоступен.</div>` : ''}`;
        }

        // ---------- Трофеи ----------
        function tabTrophies() {
          const st = prof.stats;
          return `
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
              ${[['Забегов', st.runs], ['Дуэлей', st.duels], ['Побед', st.wins], ['Кирпичей', st.bricks]].map(([l, v]) => `
                <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">${l}</div><div class="font-mono text-base font-bold text-gold">${v}</div></div>`).join('')}
            </div>
            <div class="grid grid-cols-2 gap-2 text-center">
              <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">Рекорд очков</div><div class="font-mono text-base font-bold text-ivory">${prof.bestScore.toLocaleString('ru-RU')}</div></div>
              <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">Рекорд высоты</div><div class="font-mono text-base font-bold text-ivory">${prof.bestHeight} м</div></div>
            </div>
            <div class="text-xs text-muted">Собрано трофеев: ${prof.trophies.length} из ${ACADEMY_TROPHIES.length}</div>
            <div class="grid grid-cols-2 gap-2">
              ${ACADEMY_TROPHIES.map((t) => {
                const has = prof.trophies.includes(t.id);
                return `<div class="rounded-xl p-3 border ${has ? 'border-gold bg-gold/10' : 'border-gold/15 bg-obsidian/60 opacity-70'}">
                  <div class="text-2xl ${has ? '' : 'grayscale'}">${has ? t.icon : '🔒'}</div>
                  <div class="text-xs font-bold text-ivory mt-1">${escapeHtml(t.name)}</div>
                  <div class="text-[10px] text-muted leading-snug">${escapeHtml(t.desc)}</div>
                </div>`;
              }).join('')}
            </div>`;
        }

        // ---------- Облик ----------
        function tabStyle() {
          const robes = ACADEMY_CATALOG.robes.map((r) => {
            const have = prof.ownedRobes.includes(r.id);
            const eq = prof.equippedRobe === r.id;
            const lock = !have ? lockReason(prof, r) : null;
            let action;
            if (eq) action = `<span class="text-xs text-gold font-bold shrink-0">Надето</span>`;
            else if (have) action = `<button data-act="equip-robe" data-id="${r.id}" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0">Надеть</button>`;
            else if (lock) action = lockedTag(lock);
            else action = buyBtn('buy-robe', r.id, r.price, 'Купить');
            return card(`<div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-sm font-bold text-ivory flex items-center gap-2"><span class="w-3 h-3 rounded-full border border-white/40" style="background:${r.primary}"></span>${escapeHtml(r.name)}</div>
                <div class="text-[11px] text-muted">${escapeHtml(r.desc)}</div>
              </div>${action}</div>`, eq);
          }).join('');
          const found = ACADEMY_CATALOG.foundations.map((f) => {
            const have = prof.ownedFoundations.includes(f.id) || prof.level >= f.reqLevel;
            const eq = prof.equippedFoundation === f.id;
            let action;
            if (eq) action = `<span class="text-xs text-gold font-bold shrink-0">Выбран</span>`;
            else if (have) action = `<button data-act="equip-found" data-id="${f.id}" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0">Выбрать</button>`;
            else action = buyBtn('buy-found', f.id, f.price, 'Купить');
            return card(`<div class="flex items-center justify-between gap-3">
              <div class="min-w-0">
                <div class="text-sm font-bold text-ivory">${escapeHtml(f.name)}</div>
                <div class="text-[11px] text-muted">${escapeHtml(f.desc)}</div>
              </div>${action}</div>`, eq);
          }).join('');
          return `<div class="text-xs uppercase tracking-wider text-gold font-semibold">Мантии</div>${robes}
            <div class="text-xs uppercase tracking-wider text-gold font-semibold pt-1">Фундаменты</div>${found}
            <div class="text-[10px] text-muted text-center">Фундамент применяется со следующего забега, мантии — сразу.</div>`;
        }

        function afterChange(sound = 'win') {
          if (sound === 'win') Sound.win(); else Sound.click();
          saveAcademyProfile();
          renderShopModal();
          updateBricksHUD();
        }

        function handleAct(act, id) {
          if (act === 'buy-spell') {
            const sp = ACADEMY_CATALOG.spells.find((x) => x.id === id);
            const lv = prof.spells[id] || 0;
            const price = lv === 0 ? sp.unlockPrice : sp.upgradeBase * lv;
            if (!sp || lv >= 5 || prof.coins < price || (lv === 0 && lockReason(prof, sp))) return;
            prof.coins -= price;
            prof.spells[id] = lv + 1;
            if (lv === 0) {
              const lo = getLoadout(prof);
              const empty = lo.indexOf(null);
              if (empty >= 0) lo[empty] = id;
            }
            afterChange();
          } else if (act === 'select-slot') {
            selectedSlot = Number(id);
            afterChange('click');
          } else if (act === 'set-slot') {
            const lo = getLoadout(prof);
            const at = lo.indexOf(id);
            if (at >= 0) lo[at] = lo[selectedSlot];
            lo[selectedSlot] = id;
            lastSpellsHtml = '';
            afterChange('click');
          } else if (act === 'clear-slot') {
            getLoadout(prof)[Number(id)] = null;
            lastSpellsHtml = '';
            afterChange('click');
          } else if (act === 'buy-wand') {
            const w = ACADEMY_CATALOG.wands.find((x) => x.id === id);
            if (!w || prof.coins < w.price || lockReason(prof, w) || prof.ownedWands.includes(id)) return;
            prof.coins -= w.price;
            prof.ownedWands.push(id);
            prof.equippedWand = id;
            lastSpellsHtml = '';
            afterChange();
          } else if (act === 'equip-wand') {
            if (!prof.ownedWands.includes(id)) return;
            prof.equippedWand = id;
            lastSpellsHtml = '';
            afterChange('click');
          } else if (act === 'buy-upgrade') {
            const u = ACADEMY_UPGRADES[id];
            const lv = prof.upgrades[id] || 0;
            if (!u || lv >= u.costs.length || prof.coins < u.costs[lv]) return;
            prof.coins -= u.costs[lv];
            prof.upgrades[id] = lv + 1;
            afterChange();
          } else if (act === 'pick-rival') {
            const rv = ACADEMY_RIVALS.find((r) => r.id === id);
            if (!rv || rivalLockReason(prof, rv)) return;
            prof.selectedRival = id;
            afterChange('click');
          } else if (act === 'challenge') {
            const rv = ACADEMY_RIVALS.find((r) => r.id === id);
            if (!rv || rivalLockReason(prof, rv)) return;
            if (isOnline) {
              showToast('Во время онлайн-дуэли вызов боссов недоступен', 'info');
              return;
            }
            prof.selectedRival = id;
            saveAcademyProfile();
            closeModal();
            clearRoomAndGame();
            launchGameArena({ gameType: 'bricks', mode: 'ai', room: null });
          } else if (act === 'buy-robe') {
            const r = ACADEMY_CATALOG.robes.find((x) => x.id === id);
            if (!r || prof.coins < r.price || lockReason(prof, r) || prof.ownedRobes.includes(id)) return;
            prof.coins -= r.price;
            prof.ownedRobes.push(id);
            prof.equippedRobe = id;
            afterChange();
          } else if (act === 'equip-robe') {
            if (!prof.ownedRobes.includes(id)) return;
            prof.equippedRobe = id;
            afterChange('click');
          } else if (act === 'buy-found') {
            const f = ACADEMY_CATALOG.foundations.find((x) => x.id === id);
            if (!f || prof.coins < f.price || prof.ownedFoundations.includes(id)) return;
            prof.coins -= f.price;
            prof.ownedFoundations.push(id);
            prof.equippedFoundation = id;
            afterChange();
          } else if (act === 'equip-found') {
            const f = ACADEMY_CATALOG.foundations.find((x) => x.id === id);
            if (!f || !(prof.ownedFoundations.includes(id) || prof.level >= f.reqLevel)) return;
            if (!prof.ownedFoundations.includes(id)) prof.ownedFoundations.push(id);
            prof.equippedFoundation = id;
            afterChange('click');
          }
        }

        function renderShopModal() {
          const bodies = { spells: tabSpells, wands: tabWands, upgrades: tabUpgrades, rivals: tabRivals, trophies: tabTrophies, style: tabStyle };
          const xpNeed = prof.level * 100;
          openModal(`
            <div class="space-y-3">
              <div class="flex items-start justify-between gap-3">
                <div class="min-w-0">
                  <h3 class="font-serif text-2xl font-bold text-ivory">Магазин и прокачка Академии</h3>
                  <div class="text-xs text-amber-300 font-mono font-bold mt-0.5">🪙 ${prof.coins} • Уровень ${prof.level} • XP ${prof.xp}/${xpNeed}</div>
                  <div class="w-48 h-1.5 rounded-full bg-obsidian border border-gold/20 mt-1.5 overflow-hidden"><div class="h-full bg-gold" style="width:${Math.min(100, Math.round((prof.xp / xpNeed) * 100))}%"></div></div>
                </div>
                <button id="shop-close" class="text-muted hover:text-ivory text-2xl leading-none">&times;</button>
              </div>
              <div class="flex flex-wrap gap-1 p-1 rounded-xl bg-obsidian border border-gold/20">
                ${TABS.map((t) => `<button data-shop-tab="${t.id}" class="flex-1 min-w-[84px] py-1.5 rounded-lg text-[11px] font-semibold transition-all ${activeTab === t.id ? 'bg-gold text-obsidian' : 'text-muted hover:text-ivory'}">${t.icon} ${t.label}</button>`).join('')}
              </div>
              <div id="shop-body" class="space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">${(bodies[activeTab] || tabSpells)()}</div>
            </div>
          `, { wide: true });

          const bodyEl = $('shop-body');
          const prevScroll = renderShopModal.scroll || 0;
          if (renderShopModal.lastTab === activeTab) bodyEl.scrollTop = prevScroll;
          renderShopModal.lastTab = activeTab;
          bodyEl.addEventListener('scroll', () => { renderShopModal.scroll = bodyEl.scrollTop; });

          $('shop-close').onclick = () => {
            closeModal();
            updateBricksHUD();
          };
          document.querySelectorAll('[data-shop-tab]').forEach((b) => {
            b.onclick = () => { Sound.click(); activeTab = b.dataset.shopTab; renderShopModal.scroll = 0; renderShopModal(); };
          });
          document.querySelectorAll('[data-act]').forEach((b) => {
            b.onclick = () => handleAct(b.dataset.act, b.dataset.id);
          });
        }

        renderShopModal();
      }

      // =====================================================================
      // HUD, MISSIONS & END-OF-RUN REWARDS
      // =====================================================================
      let lastSpellsHtml = '';
      function renderSpellsButtons() {
        const heldBtn = $('wa-held-cast');
        if (heldBtn) {
          if (!heldSpellId) {
            heldBtn.disabled = true;
            heldBtn.textContent = '🔮 Сфера: поймайте в небе для бонусного заряда [E]';
          } else {
            const spHeld = ACADEMY_CATALOG.spells.find((s) => s.id === heldSpellId);
            heldBtn.disabled = gameStatus !== 'playing' || paused;
            heldBtn.textContent = spHeld ? `🔮 [E] ${spHeld.icon} ${spHeld.name} (ур.${prof.spells[heldSpellId] || 1}) — бесплатно!` : 'Заклинание';
          }
        }
        const grid = $('wa-spells-grid');
        if (!grid) return;
        const wand = getWand(prof);
        const loadout = getLoadout(prof);
        const slotsHtml = loadout.map((id, i) => {
          if (!id) {
            return `
              <button data-cast-slot="${i}" class="wa-spell-btn rounded-xl p-2 text-left flex items-center gap-2 opacity-80">
                <span class="w-8 h-8 rounded-lg bg-obsidian/80 border border-dashed border-gold/30 flex items-center justify-center text-base shrink-0 text-muted">＋</span>
                <div class="min-w-0 leading-tight">
                  <div class="text-[11px] font-bold text-ivory truncate">[${i + 1}] Пустой слот</div>
                  <div class="text-[10px] text-amber-300">Назначить в магазине</div>
                </div>
              </button>`;
          }
          const sp = ACADEMY_CATALOG.spells.find((s) => s.id === id);
          const lv = prof.spells[id] || 0;
          const isFree = id === 'lightning' && freeLightningLeft > 0;
          const cost = isFree ? 0 : getSpellManaCost(id);
          const disabled = gameStatus !== 'playing' || paused || mana < cost;
          return `
            <button data-cast-slot="${i}" ${disabled ? 'disabled' : ''} class="wa-spell-btn rounded-xl p-2 text-left flex items-center gap-2">
              <span class="w-8 h-8 rounded-lg bg-obsidian/80 border border-gold/30 flex items-center justify-center text-base shrink-0">${sp.icon}</span>
              <div class="min-w-0 leading-tight">
                <div class="text-[11px] font-bold text-ivory truncate">[${i + 1}] ${sp.name}</div>
                <div class="text-[10px] text-muted">${isFree ? 'Бесплатно!' : `Ур.${lv} • ${cost}м`}</div>
              </div>
            </button>`;
        }).join('');
        const html = `
          <div class="col-span-2 flex items-center justify-between text-[10px] text-muted">
            <span>🪄 ${escapeHtml(wand.name)}</span><span>${wand.slots} слот.</span>
          </div>${slotsHtml}`;
        // Не перерисовываем без изменений: иначе кнопки пересоздаются каждый кадр и клики мышью теряются.
        if (html === lastSpellsHtml) return;
        lastSpellsHtml = html;
        grid.innerHTML = html;
        grid.querySelectorAll('[data-cast-slot]').forEach((b) => {
          b.onclick = () => castSlot(Number(b.dataset.castSlot));
        });
      }

      let lastMissionsHtml = '';
      function renderMissionsPanel() {
        const el = $('wa-missions-list');
        if (!el) return;
        const html = prof.missions.map((m) => {
          const cur =
            m.type === 'height' ? Math.floor(maxHeight) :
            m.type === 'bricks' ? bricksPlaced :
            m.type === 'score' ? score :
            m.type === 'casts' ? runStats.casts :
            m.type === 'cement' ? runStats.cement :
            m.type === 'ruby' ? runStats.ruby : 0;
          const done = cur >= m.target;
          const pct = Math.min(100, Math.round((cur / m.target) * 100));
          return `
            <div class="bg-obsidian/70 border ${done ? 'border-emerald-400/50' : 'border-gold/15'} rounded-lg px-2.5 py-1.5">
              <div class="flex items-center justify-between text-[11px]">
                <span class="${done ? 'text-emerald-300 line-through' : 'text-ivory'} truncate pr-2">${escapeHtml(m.title)}</span>
                <span class="font-mono text-[10px] text-amber-300 shrink-0">+${m.rewardCoins}🪙</span>
              </div>
              <div class="h-1 rounded-full bg-slatecard2 mt-1 overflow-hidden">
                <div class="h-full ${done ? 'bg-emerald-400' : 'bg-gold'} transition-all duration-200" style="width:${pct}%"></div>
              </div>
            </div>`;
        }).join('');
        if (html === lastMissionsHtml) return;
        lastMissionsHtml = html;
        el.innerHTML = html;
      }

      let lastHeartsKey = '';
      function updateBricksHUD() {
        $('wa-score').textContent = score;
        $('wa-height').textContent = `${currentHeight.toFixed(1)}м`;

        // Hearts (cached so DOM doesn't thrash at 60 FPS)
        const maxL = getMaxLives(prof);
        const hKey = `${lives}/${maxL}`;
        if (hKey !== lastHeartsKey) {
          lastHeartsKey = hKey;
          let heartsHtml = '';
          for (let i = 0; i < maxL; i++) {
            const alive = i < lives;
            heartsHtml += `<svg class="w-4 h-4 ${alive ? 'text-[#E11D48]' : 'text-[#5C3614]/35 heart-broken'}" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
          }
          $('wa-hearts').innerHTML = heartsHtml;
        }

        // Mana
        const maxM = getMaxMana(prof);
        mana = Math.min(mana, maxM);
        $('wa-mana-text').textContent = `${Math.floor(mana)} / ${maxM}`;
        $('wa-mana-bar').style.width = `${Math.max(0, Math.min(100, (mana / maxM) * 100))}%`;
        renderSpellsButtons();

        const curseBtn = $('spell-curse');
        if (curseBtn) curseBtn.disabled = gameStatus !== 'playing' || paused || mana < 40;

        // Active Modifiers Pills
        const fx = [];
        if (windWarn > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-purple-950/90 border border-purple-400/40 text-purple-200 text-[10px] font-bold">💨 Ветер ${windDir > 0 ? '→' : '←'} через ${windWarn.toFixed(1)}с</span>`);
        if (shieldTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-sky-950/90 border border-sky-300/60 text-sky-200 text-[10px] font-bold">🛡️ Купол ${shieldTimer.toFixed(1)}с</span>`);
        if (windTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-purple-950/90 border border-purple-400/60 text-purple-200 text-[10px] font-bold">💨 Ветер ${windTimer.toFixed(1)}с</span>`);
        if (fastFallTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-400/60 text-rose-200 text-[10px] font-bold">⏩ Ускорение ${fastFallTimer.toFixed(1)}с</span>`);
        if (balloonsTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-pink-950/90 border border-pink-400/60 text-pink-200 text-[10px] font-bold">🎈 Шары ${balloonsTimer.toFixed(1)}с</span>`);
        if (activePiece?.mode === 'ice' || nextSpecialMode === 'ice') fx.push(`<span class="px-2 py-0.5 rounded-md bg-sky-950/90 border border-sky-300/60 text-sky-200 text-[10px] font-bold">❄️ Лёд</span>`);
        if (activePiece?.mode === 'giant' || nextSpecialMode === 'giant') fx.push(`<span class="px-2 py-0.5 rounded-md bg-amber-950/90 border border-amber-400/60 text-amber-200 text-[10px] font-bold">🪨 Гигант 1.4x</span>`);
        if (activePiece?.mode === 'ruby' || nextSpecialMode === 'ruby') fx.push(`<span class="px-2 py-0.5 rounded-md bg-rose-900/90 border border-amber-300/80 text-amber-100 text-[10px] font-bold">💎 Рубин</span>`);
        $('wa-active-effects').innerHTML = fx.length ? fx.join('') : `<span class="text-[10px] text-muted">Активных модификаторов нет</span>`;

        // Academy Coins, Level & Missions
        const xpNeed = prof.level * 100;
        $('wa-wiz-level').textContent = `Ур. ${prof.level}`;
        $('wa-coins-display').textContent = `🪙 ${prof.coins}`;
        $('wa-xp-bar').style.width = `${Math.min(100, Math.round((prof.xp / xpNeed) * 100))}%`;
        renderMissionsPanel();

        // 2-Player Score Comparison Bar
        if (hasRival) {
          $('wa-my-score-big').textContent = score.toLocaleString('ru-RU');
          const myH = '♥'.repeat(lives) + '♡'.repeat(Math.max(0, getMaxLives(prof) - lives));
          $('wa-my-sub').textContent = `${currentHeight.toFixed(1)}м • ${myH}`;

          $('wa-rival-score-big').textContent = rivalState.score.toLocaleString('ru-RU');
          const rLives = rivalState.lives ?? 3;
          const rH = '♥'.repeat(Math.max(0, rLives)) + '♡'.repeat(Math.max(0, Math.max(3, rivalState.maxLives || 3) - rLives));
          $('wa-rival-sub').textContent = `${(rivalState.height || 0).toFixed(1)}м • ${rH}`;

          const total = Math.max(1, score + rivalState.score);
          $('wa-score-bar-me').style.width = `${Math.max(8, Math.min(92, (score / total) * 100))}%`;
          const leadEl = $('wa-duel-lead');
          if (score > rivalState.score) {
            leadEl.textContent = `Лидируете +${score - rivalState.score}`;
            leadEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/20 text-emerald-300';
          } else if (rivalState.score > score) {
            leadEl.textContent = `Отставание -${rivalState.score - score}`;
            leadEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-lg bg-purple-500/25 text-purple-200';
          } else {
            leadEl.textContent = 'Ничья';
            leadEl.className = 'text-[11px] font-bold px-2 py-0.5 rounded-lg bg-gold/15 text-goldlight';
          }
        }
      }

      function evaluateRewardsAndFinish(wonDuel = null, summaryText = '') {
        let earnedCoins = Math.max(15, Math.floor(score / 35) + Math.floor(maxHeight * 3));
        if (wonDuel === true) earnedCoins += 80;
        let earnedXp = Math.max(15, Math.floor(score / 45));
        let completedNames = [];

        // Check completed missions & replace them
        prof.missions = prof.missions.map((m) => {
          const cur =
            m.type === 'height' ? Math.floor(maxHeight) :
            m.type === 'bricks' ? bricksPlaced :
            m.type === 'score' ? score :
            m.type === 'casts' ? runStats.casts :
            m.type === 'cement' ? runStats.cement :
            m.type === 'ruby' ? runStats.ruby : 0;
          if (cur >= m.target) {
            earnedCoins += m.rewardCoins;
            earnedXp += m.rewardXp;
            completedNames.push(m.title);
            const pool = ACADEMY_CATALOG.missionPool.filter((x) => x.id !== m.id);
            return { ...pool[Math.floor(Math.random() * pool.length)], progress: 0 };
          }
          return m;
        });

        // Бонус посоха к монетам
        const coinMult = getWand(prof).coinMult || 1;
        if (coinMult > 1) earnedCoins = Math.round(earnedCoins * coinMult);

        // Прогресс, соперники и трофеи
        const notes = [];
        prof.stats.runs += 1;
        prof.stats.bricks += bricksPlaced;
        if (hasRival) prof.stats.duels += 1;
        if (wonDuel === true) prof.stats.wins += 1;
        if (isAiDuel && rival && wonDuel === true) {
          const firstWin = !(prof.rivalWins[rival.id] > 0);
          prof.rivalWins[rival.id] = (prof.rivalWins[rival.id] || 0) + 1;
          if (firstWin) {
            earnedCoins += rival.reward.coins;
            earnedXp += rival.reward.xp;
            notes.push(`🏆 Первая победа над ${rival.name}: +${rival.reward.coins} 🪙`);
            grantTrophy(prof, rival.trophy).forEach((n) => notes.push(n));
            const nextRival = ACADEMY_RIVALS.find((r) => r.reqRival === rival.id);
            if (nextRival) notes.push(`🔓 Открыт соперник: ${nextRival.name}`);
          }
        }
        if (maxHeight >= 20) grantTrophy(prof, 'tower20').forEach((n) => notes.push(n));
        if (maxHeight >= 40) grantTrophy(prof, 'tower40').forEach((n) => notes.push(n));
        if (bricksPlaced >= MAX_BRICKS && lives > 0) grantTrophy(prof, 'full99').forEach((n) => notes.push(n));
        if (runStats.casts >= 15) grantTrophy(prof, 'caster').forEach((n) => notes.push(n));
        if (prof.coins + earnedCoins >= 1000) grantTrophy(prof, 'treasurer').forEach((n) => notes.push(n));

        prof.coins += earnedCoins;
        prof.xp += earnedXp;
        while (prof.xp >= prof.level * 100) {
          prof.xp -= prof.level * 100;
          prof.level += 1;
          showToast(`✨ Новый уровень Волшебника: Уровень ${prof.level}!`, 'gold');
          if (prof.level >= 2 && !(prof.spells.cement > 0)) {
            prof.spells.cement = 1;
            notes.push('🔓 Окаменение открыто. Синяя сфера может его принести.');
          }
        }
        if (score > prof.bestScore) prof.bestScore = score;
        if (maxHeight > prof.bestHeight) prof.bestHeight = Number(maxHeight.toFixed(1));
        saveAcademyProfile();

        $('wa-ov-badge').textContent = wonDuel === true ? 'Победа в дуэли!' : (wonDuel === false ? 'Дуэль завершена' : 'Итог забега');
        $('wa-ov-title').textContent = wonDuel === true ? 'Вы победили!' : (wonDuel === false ? 'Соперник набрал больше' : `Счёт: ${score.toLocaleString('ru-RU')}`);
        $('wa-ov-desc').textContent = summaryText;
        $('wa-ov-rewards').innerHTML = `
          <div>Награда: <span class="text-[#9F1239]">+${earnedCoins} 🪙</span> • <span class="text-[#1D4ED8]">+${earnedXp} XP</span></div>
          ${completedNames.length ? `<div class="text-[11px] text-[#047857] mt-1">Выполнено заданий: ${completedNames.length}</div>` : ''}
          ${notes.map((n) => `<div class="text-[11px] text-[#9F1239] mt-1">${escapeHtml(n)}</div>`).join('')}
        `;
        $('wa-overlay').classList.remove('hidden');
        updateBricksHUD();
      }

      function aiBrickStep(rv) {
        rivalState.bricksLeft = Math.max(0, rivalState.bricksLeft - 1);
        if (Math.random() < rv.fail) {
          rivalState.lives = Math.max(0, rivalState.lives - 1);
          rivalState.height = Math.max(0, rivalState.height - 1.1);
        } else {
          rivalState.height += 0.55 + Math.random() * 0.45;
          if (rivalState.height > rivalState.maxHeight) rivalState.maxHeight = rivalState.height;
          rivalState.score += rv.score[0] + Math.floor(Math.random() * (rv.score[1] - rv.score[0] + 1));
        }
      }

      // Когда вы закончили забег, соперник-ИИ честно «доигрывает» оставшиеся кирпичи.
      function simulateRivalRemainder() {
        const rv = rival || ACADEMY_RIVALS[0];
        let guard = 0;
        while (rivalState.bricksLeft > 0 && rivalState.lives > 0 && guard++ < 150) aiBrickStep(rv);
        rivalState.finished = true;
      }

      function finishLocalRun(reason) {
        if (gameStatus !== 'playing') return;
        activePiece = null;
        updateScore();

        if (isOnline && !rivalState.finished) {
          gameStatus = 'waiting_rival';
          syncBricksTelemetry(true);
          $('wa-ov-badge').textContent = 'Ваш забег окончен';
          $('wa-ov-title').textContent = `Ваш счёт: ${score}`;
          $('wa-ov-desc').textContent = `Ожидаем завершения башни игрока ${oppNick} (у него сейчас ${rivalState.score} очков)...`;
          $('wa-ov-rewards').textContent = 'Итог дуэли определится по наибольшему количеству очков.';
          $('wa-overlay').classList.remove('hidden');
          return;
        }

        gameStatus = 'finished';
        syncBricksTelemetry(true);

        if (hasRival) {
          if (isAiDuel) simulateRivalRemainder();
          const won = score >= rivalState.score;
          if (won) Sound.win(); else Sound.loseLife();
          evaluateRewardsAndFinish(won, `Ваш счёт: ${score} очков (${maxHeight.toFixed(1)} м) против ${rivalState.score} очков у ${oppNick}.`);
        } else {
          if (reason === 'bricks') Sound.win(); else Sound.loseLife();
          evaluateRewardsAndFinish(null, `Макс. высота: ${maxHeight.toFixed(1)} м • Уложено кирпичей: ${bricksPlaced} из ${MAX_BRICKS}.`);
        }
      }

      function syncBricksTelemetry(force = false, curseType = null) {
        if (!isOnline || !State.activeRoomCode) return;
        const now = performance.now();
        if (!force && now - lastSyncTime < 550) return;
        lastSyncTime = now;
        const field = myRole === 'host' ? 'hostTelemetry' : 'guestTelemetry';
        const payload = JSON.stringify({
          score,
          height: Number(currentHeight.toFixed(1)),
          maxHeight: Number(maxHeight.toFixed(1)),
          bricksLeft,
          lives,
          status: gameStatus,
          finished: gameStatus !== 'playing',
          curseSeq: myCurseSeq,
          curseType
        });
        DB.updateDocData('rooms', State.activeRoomCode, { [field]: payload, updatedAt: Date.now() }).catch(() => {});
      }

      function applyOpponentTelemetry(r) {
        if (!isOnline || !r) return;
        if (r.stateJson) {
          try {
            const st = JSON.parse(r.stateJson);
            if (st.round && st.round > localRound) {
              localRound = st.round;
              lastReceivedCurseSeq = 0;
              myCurseSeq = 0;
              resetBricksSession();
              showToast('Новый раунд дуэли начат!', 'gold');
              return;
            }
          } catch (_) {}
        }
        const oppField = myRole === 'host' ? r.guestTelemetry : r.hostTelemetry;
        if (!oppField) return;
        try {
          const opp = JSON.parse(oppField);
          rivalState = { ...rivalState, ...opp };

          if (opp.curseSeq && opp.curseSeq > lastReceivedCurseSeq) {
            lastReceivedCurseSeq = opp.curseSeq;
            if (gameStatus === 'playing') {
              applyIncomingModifier(opp.curseType || 'ice', true);
            }
          }

          if (gameStatus === 'waiting_rival' && rivalState.finished) {
            gameStatus = 'finished';
            const won = score >= rivalState.score;
            if (won) Sound.win(); else Sound.loseLife();
            evaluateRewardsAndFinish(won, `Финальный счёт: Вы ${score} — ${rivalState.score} ${oppNick}.`);
          } else {
            updateBricksHUD();
          }
        } catch (_) {}
      }

      if (isOnline) {
        State.onRoomUpdate = applyOpponentTelemetry;
        applyOpponentTelemetry(room);
      }

      function resetBricksSession() {
        if (engine) {
          Matter.World.clear(engine.world, false);
          Matter.Engine.clear(engine);
        }
        engine = Matter.Engine.create({
          gravity: { x: 0, y: 0.92 },
          positionIterations: 12,
          velocityIterations: 10,
          constraintIterations: 4
        });

        const foundCfg = ACADEMY_CATALOG.foundations.find((f) => f.id === prof.equippedFoundation) || ACADEMY_CATALOG.foundations[0];
        pedestalWidth = Math.round(BASE_PEDESTAL_W * foundCfg.widthMult);

        // Pedestal top is at world y = 0 -> rendered at screen Y = 560!
        pedestal = Matter.Bodies.rectangle(0, PEDESTAL_H / 2, pedestalWidth, PEDESTAL_H, {
          isStatic: true,
          friction: foundCfg.friction,
          frictionStatic: 1.3,
          restitution: 0.01
        });
        Matter.World.add(engine.world, pedestal);

        settledBodies = [];
        ivyConstraints = [];
        particles = [];
        lightningBolts = [];
        floatingTexts = [];
        activePiece = null;
        nextShapeKey = randomShapeKey();
        nextSpecialMode = 'normal';
        nextVineArmed = false;

        lives = getMaxLives(prof);
        bricksLeft = MAX_BRICKS;
        bricksPlaced = 0;
        currentHeight = 0;
        maxHeight = 0;
        score = 0;
        rubyBonus = 0;
        stabilityBonus = 0;
        mana = Math.round(getMaxMana(prof) * 0.45);
        freeLightningLeft = getWand(prof).freeLightning || 0;
        runStats = { casts: 0, cement: 0, ruby: 0 };
        gameStatus = 'playing';
        paused = false;
        cameraY = 0;
        spawnDelayTimer = 0.25;
        screenShake = 0;
        windTimer = 0;
        windWarn = 0;
        windElapsed = 0;
        windCooldown = 0;
        shieldTimer = 0;
        steadyTimer = 0;
        balloonsTimer = 0;
        fastFallTimer = 0;
        nextModifierHeight = 4.5;
        manaOrbs = [];
        orbCool = 26 + Math.random() * 14;
        heldSpellId = null;
        hawks = [];
        bossQueue = [];
        nextBossAt = 11;
        nextRubyAt = 20;
        wizardState = { mood: 'happy', timer: 0, castGlow: 0, x: -152, y: -95 };
        darkWizard = { visible: 0, attackTimer: 0, y: -180 };
        rivalState = { score: 0, height: 0, maxHeight: 0, bricksLeft: 99, lives: rival ? rival.lives : 3, maxLives: rival ? rival.lives : 3, status: 'playing', finished: false };
        aiTimerAcc = 0;
        aiCurseCooldown = rival ? rival.curseEvery[0] : 14;

        $('wa-overlay').classList.add('hidden');
        $('wa-pause-overlay').classList.add('hidden');
        $('wa-pause-btn').textContent = '⏸';
        $('wa-modifier-banner').classList.add('hidden');
        drawNextBubble();
        updateBricksHUD();
        syncBricksTelemetry(true);
      }

      function stepSimulation(dt) {
        if (paused) return;
        const clampedDt = Math.min(dt, 0.033);
        animClock += clampedDt;

        if (modifierBannerTimer > 0) {
          modifierBannerTimer -= clampedDt;
          if (modifierBannerTimer <= 0) $('wa-modifier-banner').classList.add('hidden');
        }
        if (balloonsTimer > 0) balloonsTimer = Math.max(0, balloonsTimer - clampedDt);
        if (fastFallTimer > 0) fastFallTimer = Math.max(0, fastFallTimer - clampedDt);

        // Ветер срабатывает только от проклятий боссов/соперников (без скрытых порывов, дёргающих фигуру)
        if (windCooldown > 0) windCooldown = Math.max(0, windCooldown - clampedDt);
        if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - clampedDt);
        if (windWarn > 0) {
          windWarn = Math.max(0, windWarn - clampedDt);
          if (windWarn === 0) {
            windTimer = windDuration;
            windElapsed = 0;
          }
        }
        if (windTimer > 0) {
          windElapsed += clampedDt;
          windTimer = Math.max(0, windTimer - clampedDt);
          const env = Math.sin(Math.PI * Math.min(1, windElapsed / windDuration));
          const resist = 1 - Math.min(0.8, getWand(prof).windResist || 0);
          const topLimit = computeTowerTopY() + BLOCK_SIZE * 6;
          for (let i = 0; i < settledBodies.length; i++) {
            const b = settledBodies[i];
            if (b.position.y < -BLOCK_SIZE && b.position.y < topLimit && !b.hasIvy && b.brickMode !== 'cement') {
              Matter.Body.applyForce(b, b.position, { x: windDir * WIND_PEAK * env * resist * b.mass, y: 0 });
            }
          }
          if (windTimer === 0) windCooldown = 10;
        }
        if (steadyTimer > 0) {
          steadyTimer = Math.max(0, steadyTimer - clampedDt);
          for (let i = 0; i < settledBodies.length; i++) {
            const b = settledBodies[i];
            if (b.position.y < -BLOCK_SIZE) Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.88);
          }
        }
        // Самостоятельное восстановление маны + редкие сферы с разными траекториями (скорость прежняя)
        if (gameStatus === 'playing') {
          mana = Math.min(getMaxMana(prof), mana + getManaRegen(prof) * clampedDt);
          orbCool -= clampedDt;
          if (orbCool <= 0 && manaOrbs.length < 1) {
            const left = Math.random() < 0.5;
            const kind = ['sine', 'arc', 'diag'][Math.floor(Math.random() * 3)];
            const baseY = 85 + Math.random() * 145;
            manaOrbs.push({
              x: left ? -28 : CANVAS_W + 28,
              y: baseY,
              baseY,
              vx: (left ? 1 : -1) * (CANVAS_W / 3.7),
              kind,
              t: 0,
              amp: 28 + Math.random() * 32,
              freq: 1.8 + Math.random() * 1.4,
              phase: Math.random() * Math.PI * 2,
              slope: (Math.random() < 0.5 ? 1 : -1) * (18 + Math.random() * 24),
              r: 18
            });
            orbCool = 35 + Math.random() * 20;
          }
          for (let i = 0; i < manaOrbs.length; i++) {
            const o = manaOrbs[i];
            o.t += clampedDt;
            o.x += o.vx * clampedDt;
            if (o.kind === 'sine') {
              o.y = o.baseY + Math.sin(o.t * o.freq + o.phase) * o.amp;
            } else if (o.kind === 'arc') {
              const p = Math.max(0, Math.min(1, o.x / CANVAS_W));
              o.y = o.baseY - Math.sin(p * Math.PI) * (o.amp + 22);
            } else {
              o.y = Math.max(54, Math.min(300, o.baseY + o.t * o.slope));
            }
          }
          manaOrbs = manaOrbs.filter((o) => o.x > -48 && o.x < CANVAS_W + 48);
        }

        const stepMs = (clampedDt * 1000) / 2;
        Matter.Engine.update(engine, stepMs);
        Matter.Engine.update(engine, stepMs);

        // Micro-damping & wobble check
        let maxTiltSpeed = 0;
        for (let i = 0; i < settledBodies.length; i++) {
          const b = settledBodies[i];
          if (Math.abs(b.angularVelocity) > maxTiltSpeed) maxTiltSpeed = Math.abs(b.angularVelocity);
          if (b.speed < 0.09 && Math.abs(b.angularVelocity) < 0.008) {
            Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.85);
          }
          if (b.brickMode !== 'ice' && !b.isStatic && b.speed < 0.14 && Math.abs(b.angularVelocity) < 0.015) {
            Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.8);
          }
        }
        if (maxTiltSpeed > 0.075 && wizardState.timer <= 0) {
          wizardState.mood = 'shock';
          wizardState.timer = 0.4;
        }

        // Fallen bricks detection
        for (let i = settledBodies.length - 1; i >= 0; i--) {
          const b = settledBodies[i];
          if (b.position.y > 160) {
            spawnParticles(b.position.x, 60, '#F43F5E', 14, 3.4);
            removeBodyAndConstraints(b);
            if (gameStatus === 'playing') {
              lives = Math.max(0, lives - 1);
              screenShake = 9;
              wizardState.mood = 'shock';
              wizardState.timer = 1.2;
              Sound.loseLife();
              showToast(`Кирпич упал! Осталось жизней: ${lives}`, 'error');
              updateBricksHUD();
              syncBricksTelemetry(true);
              if (lives <= 0) finishLocalRun('lives');
            }
          }
        }

        // Measure current stable tower height
        let stableTopY = 0;
        for (let i = 0; i < settledBodies.length; i++) {
          const b = settledBodies[i];
          if (b.speed < 0.9 && b.bounds.min.y < stableTopY) {
            stableTopY = b.bounds.min.y;
          }
        }
        currentHeight = Math.max(0, -stableTopY / BLOCK_SIZE);
        if (currentHeight > maxHeight) maxHeight = currentHeight;
        updateScore();

        if (gameStatus === 'playing' && maxHeight >= nextRubyAt) {
          nextRubyAt = maxHeight + 22;
          if (Math.random() < 0.45) applyIncomingModifier('ruby', false);
        }
        if (gameStatus === 'playing') maybeNamedBoss();

        // AI Rival Simulation (score competition) — сила и проклятия зависят от выбранного соперника
        if (isAiDuel && gameStatus === 'playing') {
          const rv = rival || ACADEMY_RIVALS[0];
          aiTimerAcc += clampedDt;
          if (aiTimerAcc >= rv.aiSec && rivalState.bricksLeft > 0 && rivalState.lives > 0) {
            aiTimerAcc = 0;
            aiBrickStep(rv);
          }
          aiCurseCooldown -= clampedDt;
          if (aiCurseCooldown <= 0) {
            aiCurseCooldown = rv.curseEvery[0] + Math.random() * (rv.curseEvery[1] - rv.curseEvery[0]);
            applyIncomingModifier(rv.curses[Math.floor(Math.random() * rv.curses.length)], true);
          }
        }

        // Spawn next brick
        if (!activePiece && gameStatus === 'playing') {
          spawnDelayTimer -= clampedDt;
          if (spawnDelayTimer <= 0) spawnNextPiece();
        }

        // Active piece descent (generous reaction speed on tall 400x640 screen!)
        if (activePiece && gameStatus === 'playing') {
          if (activePiece.fog) activePiece.fogAge += clampedDt;
          stepHawks(clampedDt);
          let baseSpeed = 52;
          if (fastFallTimer > 0 || activePiece.rush) baseSpeed = 96;
          if (activePiece.hawked) baseSpeed = 130;
          if (balloonsTimer > 0 && !activePiece.rush && !activePiece.hawked) baseSpeed = 30;
          const fallSpeed = softDropHeld ? 245 : baseSpeed;
          const dy = fallSpeed * clampedDt;
          if (collidesWithWorld(activePiece.x, activePiece.y + dy, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
            let fineY = activePiece.y;
            while (fineY < activePiece.y + dy && !collidesWithWorld(activePiece.x, fineY + 1.5, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
              fineY += 1.5;
            }
            activePiece.y = fineY;
            releaseActiveIntoPhysics();
          } else {
            activePiece.y += dy;
            if (activePiece.y > 40) releaseActiveIntoPhysics();
          }
        }

        // Camera keeps pedestal 100% visible at start (cameraY = 0 -> screenY = 560) and climbs smoothly
        const topY = computeTowerTopY();
        const desiredCamY = Math.min(0, topY + 230);
        cameraY += (desiredCamY - cameraY) * Math.min(1, clampedDt * 4.2);

        // Wizard & Dark Wizard motion (wizard flies to opposite side of falling brick like original)
        const desiredWizX = activePiece ? (activePiece.x < -25 ? 148 : (activePiece.x > 25 ? -148 : wizardState.x)) : -148;
        wizardState.x += (desiredWizX - wizardState.x) * Math.min(1, clampedDt * 3.2);
        wizardState.y += ((cameraY - 120) - wizardState.y) * Math.min(1, clampedDt * 3.5);
        if (wizardState.timer > 0) {
          wizardState.timer -= clampedDt;
          if (wizardState.timer <= 0) wizardState.mood = 'happy';
        }
        if (wizardState.castGlow > 0) wizardState.castGlow = Math.max(0, wizardState.castGlow - clampedDt * 1.4);

        darkWizard.y += ((cameraY - 210) - darkWizard.y) * Math.min(1, clampedDt * 3.0);
        if (darkWizard.attackTimer > 0) darkWizard.attackTimer -= clampedDt;
        const targetVis = darkWizard.attackTimer > 0 ? 1 : 0;
        darkWizard.visible += (targetVis - darkWizard.visible) * Math.min(1, clampedDt * 3.5);

        clouds.forEach((c) => { c.x += c.speed * clampedDt; if (c.x > 280) c.x = -280; });
        birds.forEach((b) => { b.x += b.dir * b.speed * clampedDt; b.phase += clampedDt * 9; if (b.x > 250) b.dir = -1; if (b.x < -250) b.dir = 1; });

        if (screenShake > 0) screenShake = Math.max(0, screenShake - clampedDt * 28);
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.life -= clampedDt * 1.5;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = lightningBolts.length - 1; i >= 0; i--) {
          lightningBolts[i].life -= clampedDt * 2.8;
          if (lightningBolts[i].life <= 0) lightningBolts.splice(i, 1);
        }
        for (let i = floatingTexts.length - 1; i >= 0; i--) {
          const ft = floatingTexts[i];
          ft.y -= 28 * clampedDt;
          ft.life -= clampedDt * 0.9;
          if (ft.life <= 0) floatingTexts.splice(i, 1);
        }

        updateBricksHUD();
        syncBricksTelemetry(false);
      }

      // =====================================================================
      // CANVAS RENDERING (CRISP 400x640 PORTRAIT WIZARD ACADEMY ART)
      // =====================================================================
      function drawFluffyCloud(x, y, s, dark = false) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.fillStyle = dark ? '#27273B' : 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(-22, 4, 14, 0, Math.PI * 2);
        ctx.arc(-6, -6, 19, 0, Math.PI * 2);
        ctx.arc(14, -3, 16, 0, Math.PI * 2);
        ctx.arc(26, 5, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawBlueBird(x, y, dir, phase) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir * 0.85, 0.85);
        const flap = Math.sin(phase) * 6;
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#0C4A6E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.moveTo(7, -1); ctx.lineTo(13, 1.5); ctx.lineTo(7, 3.2); ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(-3, 1 + flap * 0.45, 5.5, 3, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(4.5, -2, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawApprenticeWizard() {
        const robe = ACADEMY_CATALOG.robes.find((r) => r.id === prof.equippedRobe) || ACADEMY_CATALOG.robes[0];
        const wand = ACADEMY_CATALOG.wands.find((w) => w.id === prof.equippedWand) || ACADEMY_CATALOG.wands[0];
        const bob = Math.sin(animClock * 3.2) * 6;
        const wx = wizardState.x;
        const wy = wizardState.y + bob;
        const facing = wx > 0 ? -1 : 1;

        // Quest brick counter cloud bubble above wizard ONLY if a 'bricks' quest is active
        const brickMission = prof.missions.find((m) => m.type === 'bricks' && bricksPlaced < m.target);
        if (brickMission) {
          ctx.save();
          ctx.translate(wx, wy - 44);
          ctx.fillStyle = 'rgba(255,255,255,0.95)';
          ctx.strokeStyle = '#38BDF8';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(-24, -12, 48, 22, 11);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 11px Inter, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${bricksPlaced}/${brickMission.target}`, 0, -1);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(wx, wy);
        ctx.scale(0.84 * facing, 0.84);

        drawFluffyCloud(0, 24, 0.88, false);

        // Equipped Wand
        const staffAngle = wizardState.mood === 'cast' ? -0.4 : (wizardState.mood === 'cheer' ? -0.2 : -0.06);
        ctx.save();
        ctx.translate(16, 4);
        ctx.rotate(staffAngle);
        ctx.strokeStyle = wand.wood;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 16);
        ctx.quadraticCurveTo(3, -5, 1, -26);
        ctx.stroke();
        if (wizardState.castGlow > 0.05) {
          ctx.fillStyle = wand.color;
          ctx.globalAlpha = wizardState.castGlow * 0.45;
          ctx.beginPath();
          ctx.arc(1, -30, 14 + wizardState.castGlow * 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = wand.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(1, -30, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Tunic
        ctx.fillStyle = robe.tunic;
        ctx.strokeStyle = '#1E1B2E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-15, 4, 30, 18, 7);
        ctx.fill();
        ctx.stroke();

        // Equipped Robe Hood
        ctx.fillStyle = robe.primary;
        ctx.strokeStyle = robe.stroke;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -4, 18, Math.PI * 0.9, Math.PI * 2.1);
        ctx.lineTo(17, 10);
        ctx.quadraticCurveTo(0, 14, -17, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Face
        ctx.fillStyle = '#FDBA8C';
        ctx.beginPath();
        ctx.ellipse(2, -4, 11.5, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E1B2E';
        ctx.beginPath();
        ctx.arc(-2, -6, 1.9, 0, Math.PI * 2);
        ctx.arc(6.5, -6, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#9F1239';
        if (wizardState.mood === 'shock') {
          ctx.beginPath(); ctx.arc(2.2, 1.2, 3.8, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.beginPath(); ctx.arc(2.2, -0.5, 5.5, 0, Math.PI); ctx.fill();
        }
        ctx.restore();
      }

      function drawDarkWizard() {
        if (darkWizard.visible < 0.02) return;
        const bob = Math.sin(animClock * 4.4) * 5;
        const rx = 148 + (1 - darkWizard.visible) * 120;
        const ry = darkWizard.y + bob;
        ctx.save();
        ctx.translate(rx, ry);
        ctx.scale(0.82, 0.82);
        drawFluffyCloud(0, 22, 0.85, true);
        ctx.fillStyle = '#F43F5E';
        ctx.beginPath();
        ctx.ellipse(-5, -26, 4.5, 12, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4338CA';
        ctx.strokeStyle = '#1E1B4B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -3, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FDBA8C';
        ctx.beginPath();
        ctx.ellipse(-2, -4, 10, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#1E1B2E';
        ctx.beginPath();
        ctx.arc(-5, -6, 1.8, 0, Math.PI * 2);
        ctx.arc(2, -6, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      function drawStonePedestal() {
        const pw = pedestalWidth;
        const ph = PEDESTAL_H;

        const stoneGrad = ctx.createLinearGradient(0, 0, 0, ph + 80);
        stoneGrad.addColorStop(0, '#78869B');
        stoneGrad.addColorStop(0.3, '#475569');
        stoneGrad.addColorStop(1, '#1E293B');
        ctx.fillStyle = stoneGrad;
        ctx.strokeStyle = '#1E1B2E';
        ctx.lineWidth = 2.4;

        ctx.beginPath();
        ctx.roundRect(-pw / 2, 0, pw, ph, [6, 6, 0, 0]);
        ctx.fill();
        ctx.stroke();

        // Masonry joints
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1.3;
        for (let row = 1; row <= 3; row++) {
          ctx.beginPath();
          ctx.moveTo(-pw / 2 + 2, row * 20);
          ctx.lineTo(pw / 2 - 2, row * 20);
          ctx.stroke();
        }
        for (let x = -pw / 2 + 28; x < pw / 2; x += 32) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, ph);
          ctx.stroke();
        }

        // Medieval arched tower door
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-18, ph);
        ctx.lineTo(-18, 42);
        ctx.arc(0, 42, 18, Math.PI, 0);
        ctx.lineTo(18, ph);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Lush green moss on top stone ledge
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-pw / 2 + 3, 0, pw - 6, 4.5);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(-pw / 2 + 6, 0.5, pw - 12, 2);
      }

      function drawStylizedBrickPart(x, y, angle, size, theme, mode, hasIvy) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        const s = size - 1.2;

        if (mode === 'ice') {
          ctx.fillStyle = 'rgba(125, 211, 252, 0.85)';
          ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.5); ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath(); ctx.moveTo(-s / 2 + 3, -s / 2 + 3); ctx.lineTo(s / 2 - 5, -s / 2 + 3); ctx.lineTo(-s / 2 + 3, s / 2 - 5); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#E0F2FE'; ctx.lineWidth = 1.6; ctx.strokeRect(-s / 2 + 1, -s / 2 + 1, s - 2, s - 2);
        } else if (mode === 'cement') {
          ctx.fillStyle = '#64748B';
          ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 2.5); ctx.fill();
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 4);
          ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 1.8; ctx.strokeRect(-s / 2, -s / 2, s, s);
        } else if (mode === 'ruby') {
          ctx.fillStyle = '#E11D48';
          ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 4); ctx.fill();
          ctx.fillStyle = '#FDA4AF';
          ctx.beginPath(); ctx.moveTo(0, -s / 3); ctx.lineTo(s / 3, 0); ctx.lineTo(0, s / 3); ctx.lineTo(-s / 3, 0); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 1.8; ctx.strokeRect(-s / 2 + 0.5, -s / 2 + 0.5, s - 1, s - 1);
        } else {
          ctx.fillStyle = theme.fill;
          ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.5); ctx.fill();
          ctx.fillStyle = theme.light;
          ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 4);
          ctx.fillStyle = theme.dark;
          ctx.fillRect(-s / 2 + 2, s / 2 - 5, s - 4, 3);
          ctx.strokeStyle = '#1E1B2E'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.5); ctx.stroke();
        }

        if (hasIvy) {
          ctx.strokeStyle = '#22C55E';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(-s / 2 + 2, s / 2 - 3);
          ctx.quadraticCurveTo(0, 0, s / 2 - 2, -s / 2 + 3);
          ctx.stroke();
        }
        ctx.restore();
      }

      const NAMED_BOSSES = {
        boris: { name: 'Большой Борис', line: 'раздувает фигуру и возвращает наверх', trick: 'giant' },
        roman: { name: 'Резвый Роман', line: 'ускоряет падение', trick: 'fast' },
        leonid: { name: 'Скрытный Леонид', line: 'гасит фигуру, след остаётся', trick: 'fog' },
        jacob: { name: 'Ястреб Якоб', line: 'спускает птиц', trick: 'birds' },
        sergey: { name: 'Ледяной Сергей', line: 'замораживает фигуры, они скользят', trick: 'ice' }
      };

      function maybeNamedBoss() {
        if (bossQueue.length || hawks.length) return;
        if (maxHeight < nextBossAt) return;
        const ids = ['boris', 'roman', 'leonid', 'jacob', 'sergey'].filter((id) => id !== lastBossId);
        const id = ids[Math.floor(Math.random() * ids.length)];
        lastBossId = id;
        const prev = bossLast[id] || 0;
        let n = prev === 0 ? (id === 'jacob' && Math.random() < 0.5 ? 3 : 2) : Math.min(5, prev + (Math.random() < 0.55 ? 1 : 0));
        if (n < 2) n = 2;
        bossLast[id] = n;
        const meta = NAMED_BOSSES[id];
        if (id === 'jacob') bossQueue.push({ trick: 'birds', n });
        else for (let i = 0; i < n; i++) bossQueue.push({ trick: meta.trick, n: 1 });
        darkWizard.attackTimer = 3.4;
        showModifierBanner(`${meta.name} · ${n}: ${meta.line}`, 'curse');
        const gap = Math.max(8, 16 - maxHeight * 0.1);
        nextBossAt = maxHeight + gap;
        if (activePiece) applyBossToPiece();
      }

      function applyBossToPiece() {
        if (!activePiece || !bossQueue.length) return;
        const job = bossQueue.shift();
        if (!job) return;
        if (job.trick === 'birds') {
          launchHawks(job.n || 2);
          return;
        }
        if (job.trick === 'giant') {
          activePiece.mode = 'giant';
          activePiece.y = Math.min(activePiece.y, cameraY - 500);
          let guard = 0;
          while (guard < 12 && collidesWithWorld(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
            activePiece.y -= BLOCK_SIZE * 0.6;
            guard++;
          }
          addFloatingText(activePiece.x, activePiece.y, 'Глыба!', '#FDE68A');
        } else if (job.trick === 'fast') {
          activePiece.rush = true;
          addFloatingText(activePiece.x, activePiece.y, 'Быстрее!', '#FDBA74');
        } else if (job.trick === 'fog') {
          activePiece.fog = true;
          activePiece.fogAge = 0;
          addFloatingText(activePiece.x, activePiece.y, 'Туман', '#E2E8F0');
        } else if (job.trick === 'ice') {
          activePiece.mode = 'ice';
          addFloatingText(activePiece.x, activePiece.y, 'Лёд', '#BAE6FD');
        }
      }

      function launchHawks(n) {
        const y = (activePiece ? activePiece.y : cameraY - 200) - 40;
        for (let i = 0; i < n; i++) {
          const left = i % 2 === 0;
          hawks.push({ x: left ? -210 : 210, y: y - i * 18, vx: left ? 70 : -70, vy: 10 });
        }
      }

      function stepHawks(dt) {
        if (!activePiece) {
          hawks = [];
          return;
        }
        const next = [];
        for (let i = 0; i < hawks.length; i++) {
          const h = hawks[i];
          const dx = activePiece.x - h.x;
          const dy = activePiece.y - h.y;
          const d = Math.hypot(dx, dy) || 1;
          h.vx = (dx / d) * 150;
          h.vy = (dy / d) * 150;
          if (d < BLOCK_SIZE * 1.15) {
            activePiece.hawked = true;
            activePiece.rush = true;
            screenShake = 7;
            showModifierBanner('Птица сбила фигуру — она падает и чуть отскочит', 'curse');
            continue;
          }
          h.x += h.vx * dt;
          h.y += h.vy * dt;
          if (Math.abs(h.x) < 520) next.push(h);
        }
        hawks = next;
      }

      function spreadPetrify(origin, level) {
        origin.brickMode = 'cement';
        Matter.Body.setVelocity(origin, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(origin, 0);
        Matter.Body.setStatic(origin, true);
        const want = level <= 1 ? 0 : level === 2 ? 2 : 5;
        const near = settledBodies
          .filter((b) => b !== origin && !b.isStatic)
          .map((b) => ({
            b,
            d: Math.hypot(b.position.x - origin.position.x, b.position.y - origin.position.y) + (b.position.y < origin.position.y ? 50 : 0)
          }))
          .sort((a, b) => a.d - b.d)
          .slice(0, want);
        near.forEach((item) => {
          item.b.brickMode = 'cement';
          Matter.Body.setStatic(item.b, true);
        });
      }

      function castHeldFromOrb() {
        if (!heldSpellId || gameStatus !== 'playing' || paused) return;
        const id = heldSpellId;
        heldSpellId = null;
        castSpell(id, { free: true });
        updateBricksHUD();
      }

      function drawHawks() {
        hawks.forEach((h) => {
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.scale(h.vx < 0 ? -1 : 1, 1);
          ctx.fillStyle = '#1E1B2E';
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-10, -6);
          ctx.lineTo(-4, 0);
          ctx.lineTo(-10, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
      }

      function drawManaOrbs() {
        manaOrbs.forEach((o) => {
          const pulse = 1 + Math.sin(animClock * 6) * 0.06;
          const r = o.r * pulse;
          const g = ctx.createRadialGradient(o.x - r * 0.3, o.y - r * 0.35, 2, o.x, o.y, r);
          g.addColorStop(0, '#F0FDFF');
          g.addColorStop(0.45, '#38BDF8');
          g.addColorStop(1, '#0369A1');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#E0F2FE';
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }

      function renderBricksCanvas() {
        ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
        const altMeters = Math.max(0, -cameraY / BLOCK_SIZE);
        const sky = getSkyColors(altMeters);

        // 1. Dynamic Sky Gradient
        const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
        skyGrad.addColorStop(0, sky.top);
        skyGrad.addColorStop(0.58, sky.mid);
        skyGrad.addColorStop(1, sky.bot);
        ctx.fillStyle = skyGrad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

        // 2. Rotating Sunbeams or Stars
        if (sky.starAlpha < 0.6) {
          ctx.save();
          ctx.translate(CANVAS_W / 2, 70);
          ctx.rotate(animClock * 0.035);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.09 * (1 - sky.starAlpha)})`;
          for (let i = 0; i < 10; i++) {
            ctx.rotate((Math.PI * 2) / 10);
            ctx.beginPath();
            ctx.moveTo(0, 0); ctx.lineTo(-22, CANVAS_H * 1.2); ctx.lineTo(22, CANVAS_H * 1.2); ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }
        if (sky.starAlpha > 0.02) {
          stars.forEach((st) => {
            const tw = 0.55 + 0.45 * Math.sin(animClock * 2.5 + st.phase);
            ctx.fillStyle = `rgba(255, 250, 220, ${sky.starAlpha * tw})`;
            ctx.beginPath();
            ctx.arc(st.nx * CANVAS_W, st.ny * CANVAS_H, st.r, 0, Math.PI * 2);
            ctx.fill();
          });
        }

        // 3. Parallax Turquoise Mountains
        const mShift = Math.max(0, -cameraY * 0.25);
        const mBaseY = CANVAS_H + mShift + 10;
        const drawPeak = (px, w, h, cL, cR) => {
          ctx.fillStyle = cL;
          ctx.beginPath(); ctx.moveTo(px, mBaseY - h); ctx.lineTo(px - w / 2, mBaseY); ctx.lineTo(px, mBaseY); ctx.closePath(); ctx.fill();
          ctx.fillStyle = cR;
          ctx.beginPath(); ctx.moveTo(px, mBaseY - h); ctx.lineTo(px + w / 2, mBaseY); ctx.lineTo(px, mBaseY); ctx.closePath(); ctx.fill();
        };
        drawPeak(65, 200, 170, '#4A8E9C', '#2E5E6E');
        drawPeak(210, 230, 195, '#59A5B2', '#336C7B');
        drawPeak(345, 210, 180, '#3E9A84', '#266E5E');

        // Enter World Space: world (0, 0) maps to (200, 560) when cameraY = 0!
        ctx.save();
        const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
        const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
        ctx.translate(CANVAS_W / 2 + shakeX, GROUND_SCREEN_Y - cameraY + shakeY);

        // 4. Clouds & Birds
        clouds.forEach((c) => drawFluffyCloud(c.x, c.y + cameraY * (1 - c.parallax), c.s, false));
        birds.forEach((b) => drawBlueBird(b.x, b.y, b.dir, b.phase));

        // 5. Altitude Markers (every 5m)
        ctx.font = 'bold 10px Inter, sans-serif';
        for (let m = 5; m <= 100; m += 5) {
          const y = -m * BLOCK_SIZE;
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 1;
          ctx.setLineDash([4, 6]);
          ctx.beginPath(); ctx.moveTo(-195, y); ctx.lineTo(195, y); ctx.stroke();
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.textAlign = 'left';
          ctx.fillText(`${m}м`, -190, y - 4);
        }
        ctx.setLineDash([]);

        // 6. Stone Wizard Tower Pedestal (100% visible at bottom!)
        drawStonePedestal();

        // 7. Ivy Vines
        if (ivyConstraints.length > 0) {
          ctx.strokeStyle = '#22C55E';
          ctx.lineWidth = 2.8;
          ivyConstraints.forEach((c) => {
            if (!c.bodyA || !c.bodyB) return;
            ctx.beginPath();
            ctx.moveTo(c.bodyA.position.x, c.bodyA.position.y);
            ctx.lineTo(c.bodyB.position.x, c.bodyB.position.y);
            ctx.stroke();
          });
        }

        // 8. Settled Physical Bricks
        for (let i = 0; i < settledBodies.length; i++) {
          const body = settledBodies[i];
          const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
          for (let p = 0; p < parts.length; p++) {
            const part = parts[p];
            drawStylizedBrickPart(part.position.x, part.position.y, body.angle, body.blockSize || BLOCK_SIZE, body.brickTheme, body.brickMode, body.hasIvy);
          }
        }

        // 9. Active Controlled Tetromino + Translucent Vertical Aiming Guides + Balloons
        if (activePiece) {
          const theme = TETROMINOES[activePiece.shapeKey];
          const blocks = getPieceWorldBlocks(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode);
          const sz = blocks[0].size;
          const minX = Math.min(...blocks.map((b) => b.x)) - sz / 2;
          const maxX = Math.max(...blocks.map((b) => b.x)) + sz / 2;
          const maxY = Math.max(...blocks.map((b) => b.y)) + sz / 2;
          const minY = Math.min(...blocks.map((b) => b.y)) - sz / 2;

          ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(minX, maxY, maxX - minX, Math.max(0, 0 - maxY));
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 5]);
          ctx.beginPath();
          ctx.moveTo(minX, maxY); ctx.lineTo(minX, 0);
          ctx.moveTo(maxX, maxY); ctx.lineTo(maxX, 0);
          ctx.stroke();
          ctx.setLineDash([]);

          // Draw magical balloons above piece when Balloons spell is active!
          if (balloonsTimer > 0) {
            [[-14, '#F472B6'], [0, '#38BDF8'], [14, '#FACC15']].forEach(([ox, col]) => {
              const bx = activePiece.x + ox;
              const by = minY - 22 + Math.sin(animClock * 5 + ox) * 3;
              ctx.strokeStyle = '#FFFFFF';
              ctx.lineWidth = 1.2;
              ctx.beginPath(); ctx.moveTo(activePiece.x + ox * 0.4, minY); ctx.lineTo(bx, by + 7); ctx.stroke();
              ctx.fillStyle = col;
              ctx.beginPath(); ctx.ellipse(bx, by, 7, 9, 0, 0, Math.PI * 2); ctx.fill();
            });
          }


          const fogAlpha = activePiece.fog ? Math.max(0.05, 0.9 - activePiece.fogAge * 0.55) * (0.35 + 0.65 * Math.abs(Math.sin(animClock * 7))) : 1;
          ctx.save();
          ctx.globalAlpha = fogAlpha;
          blocks.forEach((blk) => {
            drawStylizedBrickPart(blk.x, blk.y, 0, blk.size, theme, activePiece.mode, activePiece.armedVine);
          });
          ctx.restore();
        }

        // 10. Animated Wizards
        drawApprenticeWizard();
        drawDarkWizard();

        // 11. Ветер: слабое предупреждение, затем плавные полосы; купол защиты
        if (windTimer > 0 || windWarn > 0) {
          const envV = windTimer > 0 ? Math.sin(Math.PI * Math.min(1, windElapsed / windDuration)) : 0.15;
          ctx.strokeStyle = `rgba(255,255,255,${(0.1 + 0.45 * envV).toFixed(2)})`;
          ctx.lineWidth = 1.3 + envV * 0.7;
          for (let i = 0; i < 7; i++) {
            const wy = cameraY - 480 + i * 72;
            const wx = (((animClock * 260 * windDir + i * 70) % 440) + 440) % 440 - 220;
            ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx + 44 * windDir, wy); ctx.stroke();
          }
        }
        if (shieldTimer > 0) {
          const topShield = computeTowerTopY();
          ctx.save();
          ctx.globalAlpha = Math.min(0.55, 0.2 + shieldTimer * 0.06);
          ctx.strokeStyle = '#7DD3FC';
          ctx.fillStyle = 'rgba(125,211,252,0.12)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, topShield + 40, 150, 130, 0, Math.PI, 0);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // 12. Lightning Bolts & Particles & Floating Texts
        lightningBolts.forEach((bolt) => {
          ctx.strokeStyle = `rgba(186, 230, 253, ${bolt.life})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(bolt.x + 12, bolt.y - 240);
          ctx.lineTo(bolt.x - 14, bolt.y - 140);
          ctx.lineTo(bolt.x + 10, bolt.y - 70);
          ctx.lineTo(bolt.x, bolt.y);
          ctx.stroke();
        });
        particles.forEach((p) => {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        });
        ctx.globalAlpha = 1;

        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.textAlign = 'center';
        floatingTexts.forEach((ft) => {
          ctx.globalAlpha = Math.max(0, ft.life);
          ctx.fillStyle = '#0F172A';
          ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
          ctx.fillStyle = ft.color;
          ctx.fillText(ft.text, ft.x, ft.y);
        });
        ctx.globalAlpha = 1;
        drawHawks();
        ctx.restore();
        drawManaOrbs();
      }

      function loop(now) {
        if (destroyed) return;
        const dt = Math.max(0.001, (now - lastFrameTime) / 1000);
        lastFrameTime = now;
        stepSimulation(dt);
        renderBricksCanvas();
        rafId = requestAnimationFrame(loop);
      }

      // Keyboard Controls (including P / Esc for Pause & 1–5 for Spells)
      const onKeyDown = (e) => {
        if (destroyed || State.currentView !== 'game') return;
        const tag = document.activeElement?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;

        if (e.key === 'Escape' || e.key === 'p' || e.key === 'P' || e.key === 'з' || e.key === 'З') {
          if (document.querySelector('dialog[open]')) {
            closeModal();
            return;
          }
          e.preventDefault();
          Sound.click();
          setPaused(!paused);
          return;
        }
        if (paused) return;

        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar'].includes(e.key) || e.code === 'Space') {
          e.preventDefault();
        }
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') {
          moveActiveHorizontal(-1);
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') {
          moveActiveHorizontal(1);
        } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === 'ц' || e.key === 'Ц' || e.key === 'r' || e.key === 'R' || e.key === 'к' || e.key === 'К') {
          rotateActive();
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'ы' || e.key === 'Ы') {
          softDropHeld = true;
        } else if (e.key === ' ' || e.code === 'Space') {
          hardDropAndRelease();
        } else if (e.key >= '1' && e.key <= '5') {
          castSlot(Number(e.key) - 1);
        } else if (e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У' || e.key === 'Enter') {
          castHeldFromOrb();
        } else if ((e.key === 'c' || e.key === 'C' || e.key === 'с' || e.key === 'С') && hasRival) {
          castDarkCurse();
        }
      };

      const onKeyUp = (e) => {
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S' || e.key === 'ы' || e.key === 'Ы') {
          softDropHeld = false;
        }
      };

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      // Wire UI Buttons
      $('wa-pause-btn').onclick = () => { Sound.click(); setPaused(!paused); };
      $('wa-resume-btn').onclick = () => { Sound.click(); setPaused(false); };
      $('wa-pause-shop-btn').onclick = () => { Sound.click(); openAcademyShop('spells'); };
      async function requestRematchOrReset() {
        Sound.click();
        if (isOnline && State.activeRoomCode) {
          await DB.transact('rooms', State.activeRoomCode, (cur) => {
            if (!cur) return {};
            let st = { targetHeight: 25, maxBricks: 99, winner: null, round: 1 };
            try { st = { ...st, ...JSON.parse(cur.stateJson || '{}') }; } catch (_) {}
            st.round = (st.round || 1) + 1;
            st.winner = null;
            return {
              write: {
                stateJson: JSON.stringify(st),
                hostTelemetry: defaultTelemetry(),
                guestTelemetry: defaultTelemetry(),
                updatedAt: Date.now()
              }
            };
          });
        } else {
          resetBricksSession();
        }
      }
      $('wa-pause-restart-btn').onclick = () => requestRematchOrReset();
      $('wa-pause-exit-btn').onclick = async () => { Sound.click(); await leaveCurrentRoom(); switchView('games'); };
      $('wa-open-shop-btn').onclick = () => { Sound.click(); openAcademyShop('spells'); };
      $('wa-end-shop-btn').onclick = () => { Sound.click(); openAcademyShop('spells'); };
      $('wa-restart-btn').onclick = () => requestRematchOrReset();

      const curseBtn = $('spell-curse');
      if (curseBtn) curseBtn.onclick = castDarkCurse;
      const heldBtn = $('wa-held-cast');
      if (heldBtn) heldBtn.onclick = () => castHeldFromOrb();
      let ptrGesture = null;
      canvas.addEventListener('pointerdown', (ev) => {
        if (ev.isPrimary === false) return;
        const rect = canvas.getBoundingClientRect();
        const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
        const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
        const idx = manaOrbs.findIndex((o) => Math.hypot(o.x - x, o.y - y) <= o.r + 20);
        if (idx >= 0) {
          ev.preventDefault();
          manaOrbs.splice(idx, 1);
          mana = Math.min(getMaxMana(prof), mana + 25);
          const pool = getLoadout(prof).filter(Boolean);
          if (pool.length) {
            heldSpellId = pool[Math.floor(Math.random() * pool.length)];
            const sp = ACADEMY_CATALOG.spells.find((s) => s.id === heldSpellId);
            showModifierBanner(`🔮 Сфера: +25 маны и бесплатный заряд «${sp ? sp.name : 'заклинания'}» [E]`, 'bonus');
          } else {
            showModifierBanner('🔮 Сфера маны: +25 маны!', 'bonus');
          }
          Sound.invite();
          updateBricksHUD();
          return;
        }
        if (gameStatus !== 'playing' || paused) return;
        ev.preventDefault();
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
        ptrGesture = {
          id: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          lastStepX: ev.clientX,
          movedX: false,
          dropped: false,
          ts: performance.now()
        };
      });
      canvas.addEventListener('pointermove', (ev) => {
        if (!ptrGesture || ev.pointerId !== ptrGesture.id || paused || gameStatus !== 'playing') return;
        const dxStep = ev.clientX - ptrGesture.lastStepX;
        const stepPx = 18;
        if (Math.abs(dxStep) >= stepPx) {
          const steps = Math.trunc(dxStep / stepPx);
          const dir = steps > 0 ? 1 : -1;
          for (let i = 0; i < Math.abs(steps); i++) moveActiveHorizontal(dir);
          ptrGesture.lastStepX += steps * stepPx;
          ptrGesture.movedX = true;
        }
        const totalDy = ev.clientY - ptrGesture.startY;
        const totalDx = Math.abs(ev.clientX - ptrGesture.startX);
        if (!ptrGesture.dropped && totalDy > 52 && totalDy > totalDx * 1.4) {
          ptrGesture.dropped = true;
          hardDropAndRelease();
        }
      });
      const finishPtr = (ev) => {
        if (!ptrGesture || ev.pointerId !== ptrGesture.id) return;
        const g = ptrGesture;
        ptrGesture = null;
        try { canvas.releasePointerCapture(ev.pointerId); } catch (_) {}
        if (!g.movedX && !g.dropped) {
          const dist = Math.hypot(ev.clientX - g.startX, ev.clientY - g.startY);
          if (dist < 12 && performance.now() - g.ts < 280) rotateActive();
        }
      };
      canvas.addEventListener('pointerup', finishPtr);
      canvas.addEventListener('pointercancel', finishPtr);

      $('wa-ctrl-left').onclick = () => moveActiveHorizontal(-1);
      $('wa-ctrl-right').onclick = () => moveActiveHorizontal(1);
      $('wa-ctrl-rotate').onclick = () => rotateActive();
      $('wa-ctrl-drop').onclick = () => hardDropAndRelease();

      const downBtn = $('wa-ctrl-down');
      const startSoft = (e) => { e.preventDefault(); softDropHeld = true; };
      const stopSoft = () => { softDropHeld = false; };
      downBtn.addEventListener('pointerdown', startSoft);
      downBtn.addEventListener('pointerup', stopSoft);
      downBtn.addEventListener('pointercancel', stopSoft);
      downBtn.addEventListener('pointerleave', stopSoft);

      initScenery();
      resetBricksSession();
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(loop);

      State.activeGameCleanup = () => {
        destroyed = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        if (engine) {
          Matter.World.clear(engine.world, false);
          Matter.Engine.clear(engine);
          engine = null;
        }
      };
    }


  root.DuelBricks = {
    init(appCtx) { ctxRef = appCtx; },
    mount(mountEl, opts) { return mountBricksGame(mountEl, opts); },
    getAcademyProfile,
    getSelectedRival,
  };
})(window);
