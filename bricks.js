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
      { id: 'lightning', icon: '⚡', name: 'Молния', school: 'Основология', desc: 'Убирает неудачно поставленную фигуру с башни (или падающую). Без уровней прокачки.', manaCost: 1, unlockPrice: 0, maxLevel: 1, upgradeCosts: [], reqLesson: 1, effect: () => 'уничтожает 1 фигуру (без улучшений)' },
      { id: 'cement', icon: '🧱', name: 'Окаменение', school: 'Гравитрюки', desc: 'Превращает падающую фигуру и соседние блоки в неподвижный камень при касании.', manaCost: 1, unlockPrice: 0, maxLevel: 4, upgradeCosts: [140, 260, 420], reqLesson: 2, effect: (l) => l <= 1 ? 'каменеет 1 фигура' : (l === 2 ? 'каменеют до 3 фигур' : (l === 3 ? 'каменеют до 7 фигур' : 'каменеет ВСЯ башня!')) },
      { id: 'gold', icon: '🪙', name: 'Золотая фигура', school: 'Эконометрия', desc: 'Превращает падающую фигуру в драгоценную (снимает лёд!). Чем выше уровень, тем дороже камень.', manaCost: 1, unlockPrice: 0, maxLevel: 3, upgradeCosts: [160, 320], reqLesson: 3, effect: (l) => l <= 1 ? 'Золото (+50 🪙)' : (l === 2 ? 'Изумруд зелёный (+90 🪙)' : 'Сапфир красный (+140 🪙, +100 очк.)') },
      { id: 'platform', icon: '🏰', name: 'Лакомый кусочек', school: 'Архитектация', desc: 'Создаёт в воздухе неподвижную платформу-опору, чтобы продолжить стройку при сильном крене.', manaCost: 1, unlockPrice: 0, maxLevel: 3, upgradeCosts: [150, 290], reqLesson: 4, effect: (l) => l <= 1 ? 'короткая опора (2 бл.)' : (l === 2 ? 'длинная платформа (5 бл.)' : 'замковая крыша с башенкой (5.5 бл.)') },
      { id: 'transform', icon: '🔮', name: 'Трансформация', school: 'Оккультизм', desc: 'Меняет форму и размер фигуры: супер-мелкая, большая, окаменевшая, обычная другая или драгоценная (по уровню «Золотой фигуры»).', manaCost: 1, unlockPrice: 0, maxLevel: 4, upgradeCosts: [150, 270, 410], reqLesson: 5, effect: (l) => l <= 1 ? 'шанс удачи 45%' : (l === 2 ? 'шанс удачи 62%' : (l === 3 ? 'шанс удачи 78%' : 'шанс удачи 92%')) },
    ],
    wands: [
      { id: 'apprentice', name: 'Посох ученика', desc: 'Надёжный деревянный посох с голубым кристаллом.', price: 0, color: '#38BDF8', wood: '#78350F', slots: 3, manaBonus: 0, orbRateMult: 1, coinMult: 1, windResist: 0, freeLightning: 0, iceResist: false, perk: '' },
      { id: 'emerald', name: 'Изумрудный посох', desc: 'Живой кристалл, притягивающий сферы маны в небе.', price: 140, color: '#34D399', wood: '#065F46', slots: 3, manaBonus: 1, orbRateMult: 1.25, coinMult: 1, windResist: 0, freeLightning: 0, iceResist: false, perk: '+1 к макс. мане, сферы маны чаще на 25%' },
      { id: 'gold', name: 'Золотой скипетр', desc: 'Любимец казначеев Академии.', price: 220, color: '#FACC15', wood: '#92400E', slots: 3, manaBonus: 0, orbRateMult: 1, coinMult: 1.3, windResist: 0, freeLightning: 0, iceResist: false, perk: '+30% монет за забег' },
      { id: 'storm', name: 'Грозовой жезл', desc: 'Заряжен штормом: ветер ему не страшен.', price: 320, color: '#C084FC', wood: '#3B0764', slots: 3, manaBonus: 0, orbRateMult: 1, coinMult: 1, windResist: 0.4, freeLightning: 1, iceResist: false, perk: '+1 бесплатная Молния за забег, ветер слабее на 40%' },
      { id: 'crystal', name: 'Хрустальный жезл', desc: 'Дополнительный запас маны и четыре слота под заклинания.', price: 520, reqLevel: 4, color: '#67E8F9', wood: '#155E75', slots: 4, manaBonus: 2, orbRateMult: 1.15, coinMult: 1, windResist: 0.15, freeLightning: 0, iceResist: false, perk: '+2 к макс. мане, 4 слота' },
      { id: 'frost', name: 'Ледяной жезл', desc: 'Трофей Снежного Леонида. Лёд под ним почти не скользит.', price: 0, reqTrophy: 'trophy_frost', color: '#BAE6FD', wood: '#0C4A6E', slots: 4, manaBonus: 1, orbRateMult: 1.15, coinMult: 1, windResist: 0, freeLightning: 0, iceResist: true, perk: 'Ледяные блоки почти не скользят, 4 слота' },
      { id: 'titan', name: 'Молот Титана', desc: 'Трофей Гор-Титана. Усиленный запас маны и 4 слота.', price: 0, reqTrophy: 'trophy_titan', color: '#F59E0B', wood: '#7C2D12', slots: 4, manaBonus: 2, orbRateMult: 1.1, coinMult: 1.1, windResist: 0.2, freeLightning: 0, iceResist: false, perk: '+2 к макс. мане, ветер слабее на 20%, 4 слота' },
      { id: 'dark', name: 'Посох Тёмного Архимага', desc: 'Трофей финального босса. Вершина силы Академии.', price: 0, reqTrophy: 'trophy_archdark', color: '#A78BFA', wood: '#1E1B4B', slots: 5, manaBonus: 3, orbRateMult: 1.3, coinMult: 1.15, windResist: 0.5, freeLightning: 1, iceResist: true, perk: '5 слотов, +3 к макс. мане, ветер −50%, защита ото льда' },
    ],
    robes: [
      { id: 'green', name: 'Зелёная ученика', desc: 'Классическая мантия первокурсника Академии.', price: 0, primary: '#16A34A', stroke: '#14532D', tunic: '#F97316' },
      { id: 'blue', name: 'Синяя архимага', desc: 'Звёздная мантия хранителя небесных башен.', price: 120, primary: '#2563EB', stroke: '#1E3A8A', tunic: '#38BDF8' },
      { id: 'crimson', name: 'Алая пироманта', desc: 'Огненное облачение магистра стихий.', price: 200, primary: '#DC2626', stroke: '#7F1D1D', tunic: '#F59E0B' },
      { id: 'grandmaster', name: 'Обсидиан-Золото', desc: 'Элитная мантия Грандмастера Дуэльного Клуба.', price: 360, primary: '#181825', stroke: '#D4AF37', tunic: '#D4AF37' },
      { id: 'jester', name: 'Мантия Шута', desc: 'Трофей дуэли с Шутом Хаосом.', price: 0, reqTrophy: 'trophy_jester', primary: '#DB2777', stroke: '#831843', tunic: '#FACC15' },
    ],
    hats: [
      { id: 'none', name: 'Без шляпы', desc: 'Классический капюшон мантии.', price: 0, color: '#64748B', band: '#94A3B8', style: 'none' },
      { id: 'cone', name: 'Колпак ученика', desc: 'Остроконечная шляпа волшебника с золотой лентой.', price: 70, color: '#4338CA', band: '#FACC15', style: 'cone' },
      { id: 'star', name: 'Звёздный колпак', desc: 'Глубокий синий колпак, усыпанный звёздами.', price: 140, color: '#1E3A8A', band: '#38BDF8', style: 'star' },
      { id: 'tophat', name: 'Цилиндр фокусника', desc: 'Элегантный тёмный цилиндр с алой лентой.', price: 180, color: '#18181B', band: '#E11D48', style: 'tophat' },
      { id: 'crown', name: 'Золотая корона', desc: 'Корона мастера небесных башен.', price: 240, color: '#FACC15', band: '#F59E0B', style: 'crown' },
    ],
    foundations: [
      { id: 'stone', name: 'Каменный базовый', desc: 'Стандартная каменная башня (ширина 100%).', price: 0, reqLevel: 1, widthMult: 1.0, friction: 0.98 },
      { id: 'fortress', name: 'Крепостной', desc: '+15% к ширине платформы (Ур. 2 или монеты).', price: 160, reqLevel: 2, widthMult: 1.15, friction: 1.05 },
      { id: 'granite', name: 'Гранитный', desc: '+25% к ширине и усиленное сцепление (Ур. 4).', price: 300, reqLevel: 4, widthMult: 1.25, friction: 1.25 },
    ],
    missionPool: [
      { id: 'h300', type: 'height', target: 300, title: 'Достигнуть рубежа 300 м', rewardCoins: 75, rewardXp: 55 },
      { id: 'h600', type: 'height', target: 600, title: 'Построить башню 600 м', rewardCoins: 130, rewardXp: 90 },
      { id: 'b12', type: 'bricks', target: 12, title: 'Уложить 12 кирпичей за забег', rewardCoins: 50, rewardXp: 35 },
      { id: 'b25', type: 'bricks', target: 25, title: 'Уложить 25 кирпичей за забег', rewardCoins: 90, rewardXp: 65 },
      { id: 's1500', type: 'score', target: 1500, title: 'Набрать 1 500 очков', rewardCoins: 75, rewardXp: 55 },
      { id: 's3500', type: 'score', target: 3500, title: 'Набрать 3 500 очков', rewardCoins: 140, rewardXp: 95 },
      { id: 'sp2', type: 'casts', target: 2, title: 'Применить 2 заклинания', rewardCoins: 60, rewardXp: 45 },
      { id: 'cm2', type: 'cement', target: 2, title: 'Применить Окаменение 2 раза', rewardCoins: 65, rewardXp: 45 },
      { id: 'rb1', type: 'ruby', target: 1, title: 'Поймать Рубиновый блок', rewardCoins: 85, rewardXp: 60 },
    ]
  };

  // Прокачка: флаги-жизни (3 → 5), макс. мана (5 → +8 по +1 за покупку), сферы маны
  const ACADEMY_UPGRADES = {
    hearts: {
      icon: '🚩',
      name: 'Флаги (жизни)',
      desc: 'Максимум флагов слева. При потере фигуры уходит 1 флаг; на новом рубеже высоты 1 флаг восстанавливается.',
      costs: [180, 340],
      val: (l) => 3 + Math.min(2, l),
      fmt: (v) => `${v} 🚩`,
      note: 'До 5 флагов (применяется со следующего забега)'
    },
    mana: {
      icon: '🔷',
      name: 'Запас маны',
      desc: 'Максимум зарядов маны в фиолетовом ромбе. На старте даётся 3 маны, база — 5, можно докупить до +8 (по +1 за покупку).',
      costs: [80, 120, 170, 230, 300, 380, 470, 580],
      val: (l) => 5 + Math.min(8, l),
      fmt: (v) => `${v} ✦`,
      note: 'Действует сразу'
    },
    orbLuck: {
      icon: '🔮',
      name: 'Сферы маны',
      desc: 'Увеличивает частоту появления летающих сфер маны в небе (+1 мана при нажатии).',
      costs: [90, 140, 200, 270, 350],
      val: (l) => Number((1 + Math.min(5, l) * 0.14).toFixed(2)),
      fmt: (v) => `×${v}`,
      note: 'Действует сразу'
    },
  };

  const CURSE_LABELS = {
    wind: '💨 Ветер',
    ice: '❄️ Лёд',
    giant: '🪨 Гигант',
    fast: '⏩ Ускорение',
    drain: '🌑 Утечка маны',
  };

  // Соперники Академии для режима «Дуэль с ИИ»
  const ACADEMY_RIVALS = [
    { id: 'cloudy', name: 'Барон Грозовой', icon: '⛈️', color: '#64748B', title: 'Повелитель ветров', desc: 'Вызывает лёгкие порывы ветра. Неторопливый и добродушный соперник.', curses: ['wind'], difficulty: 1, lives: 3, aiSec: 6.6, fail: 0.02, score: [45, 75], curseEvery: [26, 36], reqLevel: 1, reqRival: null, reward: { coins: 120, xp: 80 }, trophy: 'trophy_cloudy', unlocks: 'Заклинание «Купол»' },
    { id: 'frost', name: 'Снежный Леонид', icon: '❄️', color: '#38BDF8', title: 'Мастер ледяной кладки', desc: 'Превращает фигуры в ледяные — они слегка скользят, особенно друг по другу.', curses: ['ice'], difficulty: 2, lives: 4, aiSec: 5.9, fail: 0.02, score: [55, 85], curseEvery: [22, 30], reqLevel: 2, reqRival: 'cloudy', reward: { coins: 180, xp: 110 }, trophy: 'trophy_frost', unlocks: 'Ледяной жезл' },
    { id: 'titan', name: 'Гор-Титан', icon: '🪨', color: '#B45309', title: 'Каменный великан', desc: 'Швыряет гигантские блоки и ускоряет падение. Силён и упрям.', curses: ['giant', 'fast'], difficulty: 3, lives: 4, aiSec: 5.3, fail: 0.022, score: [65, 95], curseEvery: [19, 26], reqLevel: 3, reqRival: 'frost', reward: { coins: 260, xp: 150 }, trophy: 'trophy_titan', unlocks: 'Молот Титана' },
    { id: 'jester', name: 'Шут Хаос', icon: '🃏', color: '#F43F5E', title: 'Король беспорядка', desc: 'Колдует всё подряд: ветер, лёд, гиганты, ускорение.', curses: ['wind', 'ice', 'giant', 'fast'], difficulty: 4, lives: 5, aiSec: 4.8, fail: 0.022, score: [75, 110], curseEvery: [14, 21], reqLevel: 4, reqRival: 'titan', reward: { coins: 340, xp: 190 }, trophy: 'trophy_jester', unlocks: 'Мантия Шута' },
    { id: 'archdark', name: 'Тёмный Архимаг', icon: '🧙‍♂️', color: '#7C3AED', title: 'Финальный босс Академии', desc: 'Владеет всеми проклятиями и отнимает вашу ману. Побеждают настоящие мастера.', curses: ['wind', 'ice', 'giant', 'fast', 'drain'], difficulty: 5, lives: 5, aiSec: 4.3, fail: 0.02, score: [85, 125], curseEvery: [11, 17], reqLevel: 6, reqRival: 'jester', reward: { coins: 500, xp: 260 }, trophy: 'trophy_archdark', unlocks: 'Посох Тёмного Архимага' },
  ];

  const ACADEMY_TROPHIES = [
    { id: 'trophy_cloudy', icon: '🪁', name: 'Флюгер Барона', desc: 'Победить Барона Грозового' },
    { id: 'trophy_frost', icon: '❄️', name: 'Ледяная корона', desc: 'Победить Снежного Леонида' },
    { id: 'trophy_titan', icon: '🔨', name: 'Кулак Титана', desc: 'Победить Гор-Титана' },
    { id: 'trophy_jester', icon: '🎭', name: 'Колпак Шута', desc: 'Победить Шута Хаос' },
    { id: 'trophy_archdark', icon: '🔮', name: 'Сфера Архимага', desc: 'Победить Тёмного Архимага' },
    { id: 'tower300', icon: '🗼', name: 'Первый рубеж', desc: 'Достигнуть высоты 300 м' },
    { id: 'tower1000', icon: '🏰', name: 'Небесный шпиль', desc: 'Достигнуть высоты 1000 м' },
    { id: 'full99', icon: '🧱', name: 'Мастер кладки', desc: 'Уложить 50 кирпичей за один забег' },
    { id: 'caster', icon: '✨', name: 'Мастер заклинаний', desc: 'Применить 10 заклинаний за один забег' },
    { id: 'treasurer', icon: '🪙', name: 'Казначей', desc: 'Накопить 1000 монет' },
    { id: 'diploma_1', icon: '🎓', name: 'Магистр Основологии', desc: 'Собрать все 6 звёзд в Уроке 1 «Основология»' },
    { id: 'diploma_2', icon: '🎓', name: 'Магистр Гравитрюков', desc: 'Собрать все 7 звёзд в Уроке 2 «Гравитрюки»' },
    { id: 'diploma_3', icon: '🎓', name: 'Магистр Эконометрии', desc: 'Собрать все 9 звёзд в Уроке 3 «Эконометрия»' },
    { id: 'diploma_4', icon: '🎓', name: 'Магистр Архитектации', desc: 'Собрать все 10 звёзд в Уроке 4 «Архитектация»' },
    { id: 'diploma_5', icon: '🎓', name: 'Выпускник Академии', desc: 'Собрать все 10 звёзд в Уроке 5 «Оккультизм»' },
    { id: 'diploma_6', icon: '🏅', name: '5+ Магистр Основологии', desc: 'Собрать все 5 звёзд в Уроке 6 «Магистр — Основология»' },
    { id: 'diploma_7', icon: '🏅', name: '5+ Магистр Гравитрюков', desc: 'Собрать все 5 звёзд в Уроке 7 «Магистр — Гравитрюки»' },
    { id: 'grand_master_7', icon: '👑', name: 'Великий Маг-Магистр', desc: 'Пройти все 7 уроков Академии 99 Bricks' },
  ];

  // Кампания Академии: все 7 уроков доступны полностью (1–5 базовый курс + 6–7 Магистр на 5+)
  const ACADEMY_LESSONS = [
    { id: 1, name: 'Основология', title: 'Магистр Основологии', ready: true, desc: 'Основы строительства башни, флаги-жизни, мана, заклинание Молния и встреча с Большим Борисом.', rewardCoins: 250, rewardXp: 150, trophy: 'diploma_1' },
    { id: 2, name: 'Гравитрюки', title: 'Магистр Гравитрюков', ready: true, desc: 'Окаменение через летающие сферы, защита от боссов молнией, башня без вращения и шляпа волшебника.', rewardCoins: 400, rewardXp: 200, trophy: 'diploma_2' },
    { id: 3, name: 'Эконометрия', title: 'Магистр Эконометрии', ready: true, desc: 'Заклинание «Золотая фигура», превращение льда в золото, заработок монет и испытания на точность.', rewardCoins: 600, rewardXp: 280, trophy: 'diploma_3' },
    { id: 4, name: 'Архитектация', title: 'Магистр Архитектации', ready: true, desc: 'Заклинание «Лакомый кусочек» (воздушная опора), снимок башни 📷, высота без маны и уровень башни 4.', rewardCoins: 800, rewardXp: 350, trophy: 'diploma_4' },
    { id: 5, name: 'Оккультизм', title: 'Выпускник Академии', ready: true, desc: 'Заклинание «Трансформация», 4 разных заклинания, сбивание птиц, уровень башни 5 и 1000 м!', rewardCoins: 1000, rewardXp: 450, trophy: 'diploma_5' },
    { id: 6, name: 'Магистр — Основология (5+)', title: '5+ Магистр Основологии', ready: true, desc: 'Экзамен на 5+: макс. заклинание, 500 м без вращения, 175 фигур и уровень башни 6!', rewardCoins: 5000, rewardXp: 600, trophy: 'diploma_6' },
    { id: 7, name: 'Магистр — Гравитрюки (5+)', title: '5+ Магистр Гравитрюков', ready: true, desc: 'Экзамен на 5+: 20 фигур Резвого Романа, 1250 м, 5 окаменений, 199 фигур и 300 м без вращения и маны!', rewardCoins: 7500, rewardXp: 900, trophy: 'diploma_7' },
  ];

  // 6 звёзд диплома Урока 1 «Основология» (одновременно отображаются до 3 активных заданий)
  const LESSON1_TASKS = [
    { id: 'l1_towers3', title: 'Построй не менее 3 башен (≥ 5 фигур)', target: 3, rewardCoins: 60, rewardXp: 40 },
    { id: 'l1_no_drop_lv2', title: 'Достигни уровня башни 2 (300м), не уронив ни одной фигуры', target: 300, rewardCoins: 90, rewardXp: 60 },
    { id: 'l1_height400', title: 'Достигни высоты в 400 метров', target: 400, rewardCoins: 85, rewardXp: 55 },
    { id: 'l1_stack15', title: 'Поставь 15 фигур в башню до уровня 2 (до 300м)', target: 15, rewardCoins: 95, rewardXp: 65 },
    { id: 'l1_max_spell', title: 'Примени заклинание, улучшенное до максимума (Ур. 3)', target: 1, rewardCoins: 110, rewardXp: 70 },
    { id: 'l1_height600', title: 'Достигни высоты 600м (Уровень башни 3)', target: 600, rewardCoins: 130, rewardXp: 90 },
  ];

  // 7 звёзд диплома Урока 2 «Гравитрюки» (по прохождению №2)
  const LESSON2_TASKS = [
    { id: 'l2_boss1', title: 'Справься с 1 проклятием завистливого колдуна', target: 1, rewardCoins: 75, rewardXp: 50 },
    { id: 'l2_cement5', title: 'Примени «Окаменение» не менее 5 раз', target: 5, rewardCoins: 90, rewardXp: 60 },
    { id: 'l2_bricks30', title: 'Построй башню из 30 фигур за один забег', target: 30, rewardCoins: 100, rewardXp: 65 },
    { id: 'l2_stack8', title: 'Поставь 8 фигур подряд без падений до 300м', target: 8, rewardCoins: 95, rewardXp: 65 },
    { id: 'l2_norotate250', title: 'Достигни высоты 250м, не вращая фигуры', target: 250, rewardCoins: 120, rewardXp: 80 },
    { id: 'l2_buy_hat', title: 'Купи в магазине шляпу и надень её', target: 1, rewardCoins: 80, rewardXp: 55 },
    { id: 'l2_height500', title: 'Достигни высоты 500 метров', target: 500, rewardCoins: 140, rewardXp: 95 },
  ];

  // 9 звёзд диплома Урока 3 «Эконометрия» (по прохождению №3)
  const LESSON3_TASKS = [
    { id: 'l3_upgraded_spell', title: 'Примени заклинание, улучшенное до Ур. 2 или выше', target: 1, rewardCoins: 80, rewardXp: 55 },
    { id: 'l3_coins3000', title: 'Заработай на этом уроке 3 000 монет', target: 3000, rewardCoins: 180, rewardXp: 110 },
    { id: 'l3_ice_to_gold', title: 'Преврати 1 ледяную фигуру в золотую', target: 1, rewardCoins: 95, rewardXp: 65 },
    { id: 'l3_coins250_lv1', title: 'Заработай 250 монет до уровня башни 2 (до 300м)', target: 250, rewardCoins: 100, rewardXp: 70 },
    { id: 'l3_coins500_run', title: 'Заработай 500 монет на одной башне', target: 500, rewardCoins: 120, rewardXp: 80 },
    { id: 'l3_nodrop400', title: 'Достигни высоты 400м, не уронив ни одной фигуры', target: 400, rewardCoins: 130, rewardXp: 85 },
    { id: 'l3_gold2', title: 'Построй башню с помощью 2 золотых фигур', target: 2, rewardCoins: 100, rewardXp: 65 },
    { id: 'l3_norotate300', title: 'Достигни высоты 300м, не вращая фигуры', target: 300, rewardCoins: 140, rewardXp: 90 },
    { id: 'l3_gold5', title: 'Построй башню с помощью 5 золотых фигур', target: 5, rewardCoins: 160, rewardXp: 100 },
  ];

  // 10 звёзд диплома Урока 4 «Архитектация» (по прохождению №4)
  const LESSON4_TASKS = [
    { id: 'l4_bricks75', title: 'Построй башню из 75 фигур за один забег', target: 75, rewardCoins: 150, rewardXp: 95 },
    { id: 'l4_height3000', title: 'Построй башни общей высотой 3 000 м на этом уроке', target: 3000, rewardCoins: 180, rewardXp: 115 },
    { id: 'l4_photo', title: 'Нажми значок фотоаппарата 📷 и сделай снимок башни', target: 1, rewardCoins: 70, rewardXp: 45 },
    { id: 'l4_nomana350', title: 'Достигни 350 м, не используя ману', target: 350, rewardCoins: 135, rewardXp: 85 },
    { id: 'l4_tower_lv4', title: 'Достигни уровня башни 4 (1 000 м)', target: 4, rewardCoins: 190, rewardXp: 120 },
    { id: 'l4_platform2', title: 'Используй «Лакомый кусочек» 2 раза на одной башне', target: 2, rewardCoins: 110, rewardXp: 70 },
    { id: 'l4_coins750', title: 'Заработай 750 монет на одной башне', target: 750, rewardCoins: 145, rewardXp: 90 },
    { id: 'l4_height750', title: 'Достигни высоты 750 метров', target: 750, rewardCoins: 150, rewardXp: 95 },
    { id: 'l4_bosses4', title: 'Справься с 4 проклятиями колдунов на одной башне', target: 4, rewardCoins: 165, rewardXp: 105 },
    { id: 'l4_platform5', title: 'Используй «Лакомый кусочек» 5 раз на одной башне', target: 5, rewardCoins: 175, rewardXp: 110 },
  ];

  // 10 звёзд диплома Урока 5 «Оккультизм» (по прохождению №5)
  const LESSON5_TASKS = [
    { id: 'l5_spells4', title: 'Примени 4 различных заклинания на одной башне', target: 4, rewardCoins: 125, rewardXp: 80 },
    { id: 'l5_stack50', title: 'Поставь 50 фигур друг на друга до уровня 2 (до 300 м)', target: 50, rewardCoins: 165, rewardXp: 105 },
    { id: 'l5_height4000', title: 'Построй башни общей высотой 4 000 м на этом уроке', target: 4000, rewardCoins: 210, rewardXp: 135 },
    { id: 'l5_tower_lv5', title: 'Достигни уровня башни 5 (1 250 м)', target: 5, rewardCoins: 240, rewardXp: 150 },
    { id: 'l5_transform2', title: 'Примени «Трансформацию» к 2 фигурам на одной башне', target: 2, rewardCoins: 120, rewardXp: 80 },
    { id: 'l5_norotate450', title: 'Достигни 450 м, не вращая фигуры', target: 450, rewardCoins: 190, rewardXp: 120 },
    { id: 'l5_birds3', title: 'Сбей 3 птиц на одной башне (тап по пролетающим птицам)', target: 3, rewardCoins: 115, rewardXp: 75 },
    { id: 'l5_nomana500', title: 'Достигни 500 м, не используя ману', target: 500, rewardCoins: 185, rewardXp: 120 },
    { id: 'l5_nodrop550', title: 'Достигни 550 м, не уронив ни одной фигуры', target: 550, rewardCoins: 200, rewardXp: 130 },
    { id: 'l5_height1000', title: 'Достигни высоты 1 000 метров за один забег', target: 1000, rewardCoins: 220, rewardXp: 140 },
  ];

  // 5 звёзд диплома 5+ Урока 6 «Магистр — Основология» (по прохождению №6)
  const LESSON6_TASKS = [
    { id: 'l6_max_spell', title: 'Примени заклинание, улучшенное до максимума (Ур. 3)', target: 1, rewardCoins: 180, rewardXp: 110 },
    { id: 'l6_norotate500', title: 'Достигни 500 м, не вращая фигуры', target: 500, rewardCoins: 300, rewardXp: 180 },
    { id: 'l6_coins1500', title: 'Заработай 1 500 монет на одной башне', target: 1500, rewardCoins: 320, rewardXp: 190 },
    { id: 'l6_bricks175', title: 'Построй башню из 175 фигур за один забег', target: 175, rewardCoins: 420, rewardXp: 240 },
    { id: 'l6_tower_lv6', title: 'Достигни уровня башни 6 (1 500 м)', target: 6, rewardCoins: 480, rewardXp: 280 },
  ];

  // 5 звёзд диплома 5+ Урока 7 «Магистр — Гравитрюки» (по прохождению №7)
  const LESSON7_TASKS = [
    { id: 'l7_roman20', title: 'Справься с 20 скоростными фигурами Резвого Романа на одной башне', target: 20, rewardCoins: 420, rewardXp: 250 },
    { id: 'l7_height1250', title: 'Достигни высоты в 1 250 метров за один забег', target: 1250, rewardCoins: 400, rewardXp: 240 },
    { id: 'l7_cement5_run', title: 'Примени «Окаменение» не менее 5 раз на одной башне', target: 5, rewardCoins: 280, rewardXp: 170 },
    { id: 'l7_lv2_norot_nomana', title: 'Достигни уровня башни 2 (300 м), не вращая фигуры и не используя ману', target: 300, rewardCoins: 360, rewardXp: 210 },
    { id: 'l7_bricks199', title: 'Построй башню из 199 фигур за один забег', target: 199, rewardCoins: 550, rewardXp: 320 },
  ];

  function getLessonTasks(lessonId) {
    if (lessonId === 7) return LESSON7_TASKS;
    if (lessonId === 6) return LESSON6_TASKS;
    if (lessonId === 5) return LESSON5_TASKS;
    if (lessonId === 4) return LESSON4_TASKS;
    if (lessonId === 3) return LESSON3_TASKS;
    if (lessonId === 2) return LESSON2_TASKS;
    return LESSON1_TASKS;
  }

  const MAX_SPELL_LEVEL = 4;
  const DEFAULT_SPELL_ORDER = ['lightning', 'cement', 'gold', 'platform', 'transform'];

  function defaultAcademy() {
    return {
      coins: 120,
      level: 1,
      xp: 0,
      bestScore: 0,
      bestHeight: 0,
      spells: { lightning: 1, cement: 0, gold: 0, platform: 0, transform: 0 },
      ownedWands: ['apprentice'],
      equippedWand: 'apprentice',
      ownedRobes: ['green'],
      equippedRobe: 'green',
      ownedHats: ['none'],
      equippedHat: 'none',
      ownedFoundations: ['stone'],
      equippedFoundation: 'stone',
      upgrades: { hearts: 0, mana: 0, orbLuck: 0 },
      loadouts: {},
      trophies: [],
      rivalWins: {},
      selectedRival: 'cloudy',
      stats: { runs: 0, duels: 0, wins: 0, bricks: 0 },
      campaign: {
        currentLesson: 1,
        completedLessons: [],
        tutorialDone: false,
        manaIntroDone: false,
        lesson2IntroDone: false,
        lesson2BossTipDone: false,
        lesson1Done: [],
        lesson1Towers: 0,
        lesson2Done: [],
        lesson2Cement: 0,
        lesson2Bosses: 0,
        lesson3IntroDone: false,
        lesson3Done: [],
        lesson3Coins: 0,
        lesson3IceToGold: 0,
        lesson4IntroDone: false,
        lesson4Done: [],
        lesson4Height: 0,
        lesson4Photo: false,
        lesson5IntroDone: false,
        lesson5Done: [],
        lesson5Height: 0,
        lesson6IntroDone: false,
        lesson6Done: [],
        lesson7IntroDone: false,
        lesson7Done: []
      },
      missions: [
        { ...ACADEMY_CATALOG.missionPool[0], progress: 0 },
        { ...ACADEMY_CATALOG.missionPool[2], progress: 0 },
        { ...ACADEMY_CATALOG.missionPool[6], progress: 0 }
      ]
    };
  }

  // Возвращает профиль Академии, аккуратно мигрируя старые сохранения.
  function getAcademyProfile() {
    if (!State.user) return null;
    const base = defaultAcademy();
    const a = State.user.academy || (State.user.academy = base);
    const rawSp = a.spells || {};
    a.spells = {
      lightning: 1,
      cement: Math.min(4, Math.max(0, Number(rawSp.cement) || 0)),
      gold: Math.min(3, Math.max(0, Number(rawSp.gold) || 0)),
      platform: Math.min(3, Math.max(0, Number(rawSp.platform) || 0)),
      transform: Math.min(4, Math.max(0, Number(rawSp.transform) || 0)),
    };
    const up = { ...base.upgrades, ...(a.upgrades || {}) };
    if (up.regen && !up.orbLuck) up.orbLuck = Math.min(5, up.regen);
    up.hearts = Math.min(2, Math.max(0, up.hearts || 0));
    up.mana = Math.min(8, Math.max(0, up.mana || 0));
    up.orbLuck = Math.min(5, Math.max(0, up.orbLuck || 0));
    a.upgrades = up;
    a.loadouts = a.loadouts && typeof a.loadouts === 'object' ? a.loadouts : {};
    a.trophies = Array.isArray(a.trophies) ? a.trophies : [];
    a.rivalWins = a.rivalWins && typeof a.rivalWins === 'object' ? a.rivalWins : {};
    a.stats = { ...base.stats, ...(a.stats || {}) };
    const cp = { ...base.campaign, ...(a.campaign || {}) };
    cp.completedLessons = Array.isArray(cp.completedLessons) ? cp.completedLessons : [];
    cp.lesson1Done = Array.isArray(cp.lesson1Done) ? cp.lesson1Done : [];
    cp.lesson1Towers = Math.max(0, Number(cp.lesson1Towers) || 0);
    cp.lesson2Done = Array.isArray(cp.lesson2Done) ? cp.lesson2Done : [];
    cp.lesson2Cement = Math.max(0, Number(cp.lesson2Cement) || 0);
    cp.lesson2Bosses = Math.max(0, Number(cp.lesson2Bosses) || 0);
    cp.lesson3Done = Array.isArray(cp.lesson3Done) ? cp.lesson3Done : [];
    cp.lesson3Coins = Math.max(0, Number(cp.lesson3Coins) || 0);
    cp.lesson3IceToGold = Math.max(0, Number(cp.lesson3IceToGold) || 0);
    cp.lesson4Done = Array.isArray(cp.lesson4Done) ? cp.lesson4Done : [];
    cp.lesson4Height = Math.max(0, Number(cp.lesson4Height) || 0);
    cp.lesson4Photo = !!cp.lesson4Photo;
    cp.lesson5Done = Array.isArray(cp.lesson5Done) ? cp.lesson5Done : [];
    cp.lesson5Height = Math.max(0, Number(cp.lesson5Height) || 0);
    cp.lesson6Done = Array.isArray(cp.lesson6Done) ? cp.lesson6Done : [];
    cp.lesson7Done = Array.isArray(cp.lesson7Done) ? cp.lesson7Done : [];
    cp.currentLesson = Math.max(1, Math.min(7, Number(cp.currentLesson) || 1));
    a.campaign = cp;
    a.selectedRival = a.selectedRival || 'cloudy';
    a.ownedWands = Array.isArray(a.ownedWands) && a.ownedWands.length ? a.ownedWands : ['apprentice'];
    if (!a.ownedWands.includes(a.equippedWand)) a.equippedWand = a.ownedWands[0];
    a.ownedRobes = Array.isArray(a.ownedRobes) && a.ownedRobes.length ? a.ownedRobes : ['green'];
    a.ownedHats = Array.isArray(a.ownedHats) && a.ownedHats.length ? a.ownedHats : ['none'];
    if (!a.ownedHats.includes(a.equippedHat)) a.equippedHat = 'none';
    a.ownedFoundations = Array.isArray(a.ownedFoundations) && a.ownedFoundations.length ? a.ownedFoundations : ['stone'];
    if (!Array.isArray(a.missions) || a.missions.length === 0) {
      a.missions = base.missions;
    } else {
      a.missions = a.missions.map((m) => {
        if (m.type === 'height' && m.target < 100) return { ...ACADEMY_CATALOG.missionPool[0], progress: 0 };
        return m;
      });
    }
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
  function getSpellCfg(id) {
    return ACADEMY_CATALOG.spells.find((s) => s.id === id) || ACADEMY_CATALOG.spells[0];
  }
  function getSpellMaxLv(id) {
    const sp = getSpellCfg(id);
    return sp ? (sp.maxLevel || 3) : 3;
  }
  function isLessonUnlocked(prof, lessonId) {
    if (lessonId <= 1) return true;
    const cp = prof.campaign || {};
    const comp = Array.isArray(cp.completedLessons) ? cp.completedLessons : [];
    if (lessonId <= 5) return comp.includes(lessonId - 1);
    if (lessonId === 6) return comp.includes(5) || comp.includes(1);
    if (lessonId === 7) return comp.includes(5) || comp.includes(2);
    return false;
  }
  function getGemMetaByGoldLv(goldLv) {
    if (goldLv >= 3) return { mode: 'sapphire', label: 'Сапфир', coins: 140, bonusScore: 100, color: '#EF4444' };
    if (goldLv === 2) return { mode: 'emerald', label: 'Изумруд', coins: 90, bonusScore: 40, color: '#22C55E' };
    return { mode: 'gold', label: 'Золото', coins: 50, bonusScore: 0, color: '#FACC15' };
  }
  function getMaxLives(prof) {
    return ACADEMY_UPGRADES.hearts.val(prof.upgrades.hearts || 0);
  }
  function getMaxMana(prof) {
    return ACADEMY_UPGRADES.mana.val(prof.upgrades.mana || 0) + (getWand(prof).manaBonus || 0);
  }
  function getOrbRateMult(prof) {
    return ACADEMY_UPGRADES.orbLuck.val(prof.upgrades.orbLuck || 0) * (getWand(prof).orbRateMult || 1);
  }
  function getSpellCost(prof, spellId) {
    const sp = ACADEMY_CATALOG.spells.find((s) => s.id === spellId);
    return sp ? (sp.manaCost || 1) : 1;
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
    if ((prof.spells.platform || 0) > 0 && !lo.includes('platform')) {
      const emptyIdx = lo.indexOf(null);
      if (emptyIdx >= 0) lo[emptyIdx] = 'platform';
    }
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

  function milestoneForLevel(lv) {
    if (lv <= 1) return 300;
    if (lv === 2) return 600;
    if (lv === 3) return 1000;
    return 1000 + (lv - 3) * 250;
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
    const GROUND_SCREEN_Y = 560;
    const BLOCK_SIZE = 24;
    const METERS_PER_BLOCK = 20; // 15 блоков = 300 м, как в оригинале 99 Bricks
    const BASE_PEDESTAL_W = BLOCK_SIZE * 7.5;
    const PEDESTAL_H = 80;
    const AMBIENT_DRIFT_MAX = 0; // в обычном забеге ветер НЕ сдвигает фигуры и НЕ сталкивает башню
    const CURSE_DRIFT_SPEED = 4.5; // еле заметный снос только падающей фигуры при проклятии «Ветер» в дуэли

    const TETROMINOES = {
      I: { cells: [[-1.5, 0], [-0.5, 0], [0.5, 0], [1.5, 0]], fill: '#A855F7', light: '#E9D5FF', dark: '#7E22CE' },
      O: { cells: [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]], fill: '#84CC16', light: '#D9F99D', dark: '#4D7C0F' },
      T: { cells: [[-1, 0], [0, 0], [1, 0], [0, -1]], fill: '#22D3EE', light: '#A5F3FC', dark: '#0E7490' },
      S: { cells: [[-1, 0], [0, 0], [0, -1], [1, -1]], fill: '#F97316', light: '#FED7AA', dark: '#C2410C' },
      Z: { cells: [[-1, -1], [0, -1], [0, 0], [1, 0]], fill: '#E11D48', light: '#FDA4AF', dark: '#9F1239' },
      J: { cells: [[-1, -1], [-1, 0], [0, 0], [1, 0]], fill: '#EC4899', light: '#FBCFE8', dark: '#BE185D' },
      L: { cells: [[-1, 0], [0, 0], [1, 0], [1, -1]], fill: '#EAB308', light: '#FEF08A', dark: '#A16207' },
    };
    const SHAPE_KEYS = Object.keys(TETROMINOES);

    mount.innerHTML = `
      <div class="flex flex-col lg:flex-row items-start justify-center gap-4 max-w-[980px] mx-auto">
        <!-- LEFT COLUMN: TALL 400x640 CANVAS (WITH IN-CANVAS FLAGS, MANA DIAMOND & SPELLS) + TOUCH BAR -->
        <div class="w-full lg:w-auto flex flex-col items-center gap-2.5 shrink-0">
          <!-- Compact Top Wooden HUD Bar -->
          <div class="wa-wood-board rounded-2xl px-2.5 py-2 w-full max-w-[420px]">
            <span class="wa-rivet top-1.5 left-1.5"></span>
            <span class="wa-rivet top-1.5 right-1.5"></span>
            <div class="wa-parchment rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <button id="wa-pause-btn" type="button" title="Пауза (P / Esc)" class="w-8 h-8 rounded-lg bg-[#7A4B1E] hover:bg-[#5C3614] text-amber-100 flex items-center justify-center font-bold text-sm shadow transition-colors">
                  ⏸
                </button>
                <button id="wa-photo-btn" type="button" title="Снимок башни (PNG)" class="w-8 h-8 rounded-lg bg-[#7A4B1E] hover:bg-[#5C3614] text-amber-100 flex items-center justify-center text-sm shadow transition-colors">
                  📷
                </button>
                <div class="leading-tight">
                  <div class="text-[9px] uppercase text-[#78350F] font-bold">Высота / Рубеж</div>
                  <div class="font-mono text-xs font-extrabold text-[#1E3A8A]"><span id="wa-height">0м</span> <span class="text-[#78350F]/70">/</span> <span id="wa-milestone-hud" class="text-[#047857]">300м</span></div>
                </div>
              </div>

              <div class="flex items-center gap-2 text-[11px] font-bold">
                <div class="text-center leading-tight bg-[#4A2A0E]/12 px-2 py-0.5 rounded-lg border border-[#7A4B1E]/25">
                  <div class="text-[9px] uppercase text-[#78350F]">Очки</div>
                  <div id="wa-score" class="font-mono text-xs text-[#9F1239]">0</div>
                </div>
                <div class="text-center leading-tight bg-[#4A2A0E]/12 px-2 py-0.5 rounded-lg border border-[#7A4B1E]/25">
                  <div class="text-[9px] uppercase text-[#78350F]">Монеты</div>
                  <div id="wa-run-coins" class="font-mono text-xs text-[#B45309]">🪙 0</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Tall Portrait Game Canvas (400x640) -->
          <div class="relative rounded-2xl overflow-hidden border-[3px] border-[#5C3614] shadow-2xl bg-[#38BDF8]">
            <div id="bricks-canvas-wrap" class="relative mx-auto">
              <canvas id="bricks-canvas" width="400" height="640"></canvas>

              <!-- Top Floating Warning Banner for Bosses / Milestones -->
              <div id="wa-modifier-banner" class="hidden absolute top-2.5 left-12 right-12 z-10 pointer-events-none text-center">
                <div id="wa-modifier-banner-inner" class="inline-block px-3 py-1.5 rounded-xl bg-purple-950/92 border border-purple-400/70 text-purple-100 text-xs font-bold shadow-lg"></div>
              </div>

              <!-- Mentor Lesson 1 Tutorial / Tip Overlay (Non-blocking bottom parchment strip) -->
              <div id="wa-mentor-box" class="hidden absolute bottom-2.5 left-2.5 right-2.5 z-15">
                <div class="wa-wood-board rounded-xl p-1">
                  <div class="wa-parchment rounded-lg px-3 py-2 flex items-center justify-between gap-2 text-left">
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="text-xl shrink-0">🧙‍♂️</span>
                      <div class="min-w-0 leading-tight">
                        <div id="wa-mentor-title" class="text-[10px] font-extrabold uppercase tracking-wider text-[#9F1239]">Урок 1: Основология</div>
                        <div id="wa-mentor-text" class="text-[11px] font-semibold text-[#3E2209] leading-snug"></div>
                      </div>
                    </div>
                    <button id="wa-mentor-skip" type="button" class="px-2 py-1 rounded-lg bg-[#7A4B1E] text-amber-100 text-[10px] font-bold shrink-0 hover:bg-[#5C3614]">Ок</button>
                  </div>
                </div>
              </div>

              <!-- Pause Overlay -->
              <div id="wa-pause-overlay" class="hidden absolute inset-0 bg-obsidian/80 backdrop-blur-sm flex items-center justify-center p-4 text-center z-20">
                <div class="wa-wood-board rounded-2xl p-2 w-full max-w-[300px]">
                  <div class="wa-parchment rounded-xl p-5 space-y-3">
                    <div class="text-[11px] font-bold uppercase tracking-[0.2em] text-[#78350F]">Пауза</div>
                    <h3 class="font-serif text-3xl font-extrabold text-[#3E2209]">Игра остановлена</h3>
                    <div class="space-y-2 pt-1">
                      <button id="wa-resume-btn" type="button" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider">Продолжить</button>
                      <button id="wa-pause-shop-btn" type="button" class="w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#7A4B1E] text-amber-100 hover:bg-[#5C3614] transition-colors">Магазин и Улучшения</button>
                      <button id="wa-pause-restart-btn" type="button" class="w-full py-2.5 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#4A2A0E]/15 text-[#3E2209] border border-[#7A4B1E]/40 hover:bg-[#4A2A0E]/25">Начать заново</button>
                      <button id="wa-pause-exit-btn" type="button" class="w-full py-2 rounded-xl text-xs font-semibold text-[#9F1239] hover:underline">Выйти в лобби</button>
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
                      <button id="wa-restart-btn" type="button" class="gold-btn w-full py-2.5 rounded-xl text-xs uppercase tracking-wider">Играть снова</button>
                      <div class="grid grid-cols-2 gap-1.5">
                        <button id="wa-end-photo-btn" type="button" class="py-2 rounded-xl text-xs font-bold bg-[#4A2A0E]/15 text-[#3E2209] border border-[#7A4B1E]/40 hover:bg-[#4A2A0E]/25">📷 Снимок</button>
                        <button id="wa-end-shop-btn" type="button" class="py-2 rounded-xl text-xs uppercase tracking-wider font-bold bg-[#7A4B1E] text-amber-100 hover:bg-[#5C3614]">Магазин</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Compact Tactile Controls Bar (No instant teleport — smooth 2.5x–2.8x acceleration) -->
          <div class="flex items-center justify-center gap-1.5 w-full max-w-[420px]">
            <button id="wa-ctrl-left" type="button" class="outline-gold-btn flex-1 h-10 rounded-xl text-base font-bold" title="Влево (← / A)">←</button>
            <button id="wa-ctrl-rotate" type="button" class="outline-gold-btn flex-1 h-10 rounded-xl text-xs font-semibold" title="Поворот (↑ / W / R)">Поворот ↻</button>
            <button id="wa-ctrl-right" type="button" class="outline-gold-btn flex-1 h-10 rounded-xl text-base font-bold" title="Вправо (→ / D)">→</button>
            <button id="wa-ctrl-down" type="button" class="gold-btn flex-[1.3] h-10 rounded-xl text-xs font-bold" title="Ускорить падение (↓ / S / Пробел)">Ускорить ⇊</button>
          </div>
        </div>

        <!-- RIGHT SIDE PANEL: SCOREBOARD, MANA & SPELLS, SHOP & MISSIONS -->
        <div class="w-full lg:flex-1 space-y-3 min-w-0">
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
                <div id="wa-my-sub" class="text-[10px] text-muted">0м • 🚩🚩🚩</div>
              </div>
              <div class="bg-obsidian/80 border border-purple-400/35 rounded-xl p-2.5">
                <div class="text-[10px] text-purple-300 font-semibold truncate">😈 ${escapeHtml(oppNick)}</div>
                <div id="wa-rival-score-big" class="font-mono text-lg font-bold text-ivory">0</div>
                <div id="wa-rival-sub" class="text-[10px] text-muted">0м • 🚩🚩🚩</div>
              </div>
            </div>
            <div class="h-2 rounded-full bg-purple-950/80 overflow-hidden border border-gold/20 flex">
              <div id="wa-score-bar-me" class="h-full bg-gradient-to-r from-emerald-500 to-gold transition-all duration-300" style="width:50%"></div>
            </div>
          </div>
          ` : ''}

          <!-- SPELL CASTING PANEL (INTEGER MANA + WAND SLOTS + CURSE) -->
          <div class="luxury-card rounded-2xl p-4 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold uppercase tracking-wider text-purple-300">✦ Мана волшебника</span>
              <span id="wa-mana-text" class="font-mono text-sm font-extrabold text-ivory">3 / 5</span>
            </div>
            <div id="wa-mana-pips" class="flex flex-wrap gap-1.5"></div>

            <!-- Active Modifiers Strip -->
            <div id="wa-active-effects" class="flex flex-wrap gap-1.5 min-h-[22px]"></div>

            <!-- Boss Lightning Banish Button (Appears Only When a Boss Arrives) -->
            <button id="btn-zap-boss" type="button" class="hidden wa-spell-btn w-full rounded-xl p-2.5 text-left flex items-center justify-between gap-2 border-amber-400/75 bg-gradient-to-r from-amber-950/90 via-slate-900 to-purple-950/90">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-lg bg-amber-400/20 border border-amber-300/70 flex items-center justify-center text-base shrink-0">⚡😈</span>
                <div class="leading-tight min-w-0">
                  <div id="btn-zap-boss-title" class="text-xs font-bold text-amber-200 truncate">[B] Молния по боссу!</div>
                  <div class="text-[10px] text-amber-100/80">Поджарить босса и отменить его пакости</div>
                </div>
              </div>
              <span class="font-mono text-[11px] font-bold text-amber-300 shrink-0">1 ✦</span>
            </button>

            <!-- Equipped Wand Spell Slots -->
            <div id="wa-spells-grid" class="grid grid-cols-2 gap-2"></div>

            <div class="text-[11px] text-muted leading-snug">
              Доступно <strong class="text-ivory">1 активное заклинание</strong> (клавиша <strong class="text-ivory">1 / E</strong> или ромб справа). Чтобы <strong class="text-purple-300">сменить заклинание</strong> и пополнить ману — ловите летающие сферы в небе!
            </div>

            ${hasRival ? `
            <button id="spell-curse" type="button" class="wa-spell-btn w-full rounded-xl p-2.5 text-left flex items-center justify-between gap-2 border-purple-400/50">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="w-8 h-8 rounded-lg bg-purple-500/20 border border-purple-400/50 flex items-center justify-center text-base shrink-0">🌪️</span>
                <div class="leading-tight min-w-0">
                  <div class="text-xs font-bold text-purple-200 truncate">[C] Тёмное проклятие</div>
                  <div class="text-[10px] text-muted">Наслать Ветер / Лёд сопернику</div>
                </div>
              </div>
              <span class="font-mono text-[11px] font-bold text-purple-300 shrink-0">2 ✦</span>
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
              <button id="wa-open-shop-btn" type="button" class="gold-btn px-3.5 py-2 rounded-xl text-[11px] uppercase tracking-wider shrink-0">
                🛍 Магазин
              </button>
            </div>

            <div class="pt-2 border-t border-gold/15 space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <div id="wa-lesson-heading" class="text-[10px] uppercase tracking-[0.16em] text-gold font-bold">🎓 Урок 1: Основология</div>
                <button id="wa-open-lessons-btn" type="button" class="text-[10px] text-amber-300 hover:underline font-semibold">Диплом и 7 уроков →</button>
              </div>
              <div id="wa-lesson-stars" class="flex items-center justify-between text-[11px] bg-obsidian/70 border border-gold/20 rounded-lg px-2.5 py-1.5"></div>
              <div id="wa-missions-list" class="space-y-1.5"></div>
            </div>

            <div class="text-[10px] text-muted pt-1 border-t border-gold/10 leading-relaxed">
              <strong class="text-gold">Управление:</strong> ←/→ (или свайп) • ↑/R/тап поворот • ↓/Пробел быстрое ускорение • <strong class="text-ivory">1 / E</strong> заклинание • <strong class="text-amber-300">B</strong> молния по боссу • <strong class="text-ivory">P / Esc</strong> пауза
            </div>
          </div>
        </div>
      </div>
    `;

    const canvas = $('bricks-canvas');
    const ctx = canvas.getContext('2d');

    let destroyed = false;
    let paused = false;
    let rafId = null;
    let engine = null;
    let pedestal = null;
    let pedestalWidth = BASE_PEDESTAL_W;
    let settledBodies = [];
    let floatingPlatforms = [];
    let ivyConstraints = [];
    let particles = [];
    let lightningBolts = [];
    let floatingTexts = [];
    let clouds = [];
    let birds = [];
    let stars = [];
    let snowflakes = [];
    let windSpecks = [];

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
    let towerLevel = 1;
    let nextMilestone = 300;
    let tierBannerText = '';
    let tierBannerSub = '';
    let tierBannerTimer = 0;
    let score = 0;
    let runCoins = 0;
    let rubyBonus = 0;
    let stabilityBonus = 0;
    let mana = 3;
    let freeLightningLeft = 0;
    let currentSpellId = 'platform';
    let gameStatus = 'playing'; // 'playing' | 'waiting_rival' | 'finished'
    let cameraY = 0;
    let spawnDelayTimer = 0;
    let screenShake = 0;
    let softDropHeld = false;
    let lastFrameTime = performance.now();
    let lastSyncTime = 0;
    let animClock = 0;

    let photoFlashTimer = 0;
    let runStats = { casts: 0, manaSpent: 0, cement: 0, ruby: 0, drops: 0, bricksBeforeLv2: 0, castMaxSpell: false, castUpgradedSpell: false, reachedLv2NoDrop: false, rotated: false, bossesHandled: 0, romanPieces: 0, goldPlaced: 0, iceToGold: 0, coinsBeforeLv2: 0, platformsUsed: 0, transforms: 0, birdsHit: 0, photoTaken: false, usedSpells: new Set() };
    let mentorStep = 0; // 0=off, 1..5=L1, 6..7=L2, 8=L3, 9=L4, 10=L5, 11=L6(5+), 12=L7(5+)
    let mentorAutoTimer = 0;
    let firstBossOfRun = true;

    // Wizards, Wind, Bosses & Orbs
    let wizardState = { mood: 'happy', timer: 0, castGlow: 0, x: 148, y: -115 };
    let activeBoss = {
      id: null,
      state: 'idle', // 'idle' | 'waiting' | 'casting' | 'leaving' | 'charred'
      visible: 0,
      delayTimer: 0,
      lingerTimer: 0,
      x: -260,
      y: -195,
      vx: 0,
      vy: 0,
      rot: 0,
      charTimer: 0,
      castFlash: 0
    };
    let windTimer = 0;
    let windDir = 1;
    let windWarn = 0;
    let windElapsed = 0;
    let windDuration = 3.6;
    let windCooldown = 0;
    let windIsCurse = false;
    let ambientBreezeIn = 18;
    let shieldTimer = 0;
    let steadyTimer = 0;
    let balloonsTimer = 0;
    let fastFallTimer = 0;
    let snowTimer = 0;
    let manaOrbs = [];
    let orbCool = 26;
    let hawks = [];
    let bossQueue = [];
    let bossAppearCount = 0;
    let bossLast = { boris: 0, roman: 0, leonid: 0 };
    let lastBossId = null;
    let nextBossAt = 215;
    let canvasBossZapHit = null;
    let bossScreenBox = null;
    let nextRubyAt = 340;
    let myCurseSeq = 0;
    let lastReceivedCurseSeq = 0;
    let modifierBannerTimer = 0;
    let localRound = 1;
    if (isOnline && room && room.stateJson) {
      try { localRound = JSON.parse(room.stateJson).round || 1; } catch (_) {}
    }

    let rivalState = { score: 0, height: 0, maxHeight: 0, bricksLeft: 99, lives: rival ? rival.lives : 3, maxLives: rival ? rival.lives : 3, status: 'playing', finished: false };
    let aiTimerAcc = 0;
    let aiCurseCooldown = 16;

    // On-canvas clickable spell diamond hitboxes
    let canvasSpellHits = [];

    function initScenery() {
      clouds = [];
      for (let i = 0; i < 12; i++) {
        clouds.push({
          x: (Math.random() - 0.5) * 520,
          y: -Math.random() * 2600 - 40,
          s: 0.55 + Math.random() * 0.7,
          speed: 7 + Math.random() * 10,
          parallax: 0.35 + Math.random() * 0.25
        });
      }
      birds = [];
      for (let i = 0; i < 4; i++) {
        birds.push({
          x: (Math.random() - 0.5) * 440,
          y: -110 - Math.random() * 380,
          dir: Math.random() < 0.5 ? 1 : -1,
          speed: 24 + Math.random() * 18,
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
      snowflakes = [];
      for (let i = 0; i < 38; i++) {
        snowflakes.push({
          x: Math.random() * CANVAS_W,
          y: Math.random() * CANVAS_H,
          r: 2 + Math.random() * 3,
          vy: 28 + Math.random() * 34,
          phase: Math.random() * Math.PI * 2
        });
      }
      windSpecks = [];
      for (let i = 0; i < 12; i++) {
        windSpecks.push({
          x: Math.random() * CANVAS_W,
          y: 70 + Math.random() * (CANVAS_H - 140),
          r: 1.5 + Math.random() * 1.6,
          spd: 42 + Math.random() * 38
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
      if (altMeters < 300) {
        const t = Math.max(0, altMeters / 300);
        return { top: lerpColor('#60C8F5', '#7BE3B8', t), mid: lerpColor('#A7E4FC', '#B6F5B8', t), bot: lerpColor('#D8F6FF', '#DDF7C8', t), starAlpha: 0 };
      } else if (altMeters < 600) {
        const t = (altMeters - 300) / 300;
        return { top: lerpColor('#7BE3B8', '#F2E58B', t), mid: lerpColor('#B6F5B8', '#F8D488', t), bot: lerpColor('#DDF7C8', '#F4AE7C', t), starAlpha: 0 };
      } else if (altMeters < 1000) {
        const t = (altMeters - 600) / 400;
        return { top: lerpColor('#F2E58B', '#4B3078', t), mid: lerpColor('#F8D488', '#83549A', t), bot: lerpColor('#F4AE7C', '#D47F84', t), starAlpha: t * 0.45 };
      } else if (altMeters < 1500) {
        const t = (altMeters - 1000) / 500;
        return { top: lerpColor('#4B3078', '#090D24', t), mid: lerpColor('#83549A', '#1A1B4B', t), bot: lerpColor('#D47F84', '#2E2356', t), starAlpha: 0.45 + t * 0.55 };
      }
      return { top: '#070A1D', mid: '#14163D', bot: '#241B47', starAlpha: 1.0 };
    }

    function showModifierBanner(text, variant = 'curse') {
      const wrap = $('wa-modifier-banner');
      const inner = $('wa-modifier-banner-inner');
      if (!wrap || !inner) return;
      inner.textContent = text;
      inner.className = variant === 'bonus'
        ? 'inline-block px-3 py-1.5 rounded-xl bg-emerald-950/92 border border-emerald-400/80 text-emerald-100 text-xs font-bold shadow-lg'
        : 'inline-block px-3 py-1.5 rounded-xl bg-purple-950/92 border border-purple-400/80 text-purple-100 text-xs font-bold shadow-lg';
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
      if (mode === 'giant' || mode === 'giant_cement') return BLOCK_SIZE * 1.35;
      if (mode === 'tiny' || mode === 'tiny_cement') return BLOCK_SIZE * 0.68;
      return BLOCK_SIZE;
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
      const targets = [pedestal, ...floatingPlatforms.map((fp) => fp.body), ...settledBodies];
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
      score = Math.round(maxHeight * 3) + bricksPlaced * 25 + stabilityBonus + rubyBonus;
    }

    function addRunCoins(amount) {
      const add = Math.max(0, Math.round(amount || 0));
      if (!add) return;
      runCoins += add;
      if (towerLevel === 1 && currentHeight < 300) runStats.coinsBeforeLv2 += add;
      if (!hasRival && getActiveLessonId() === 3) {
        prof.campaign.lesson3Coins = (prof.campaign.lesson3Coins || 0) + add;
      }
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

      const spawnY = Math.min(cameraY - 465, computeTowerTopY() - 260);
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
        hawked: false,
        fastDrop: false,
        lifting: false,
        liftTargetY: spawnY,
        pendingSpell: null,
        pendingSpellLv: 1,
        hoverPause: 0
      };
      if (activeBoss.state === 'casting' && bossQueue.length > 0) applyBossToPiece();
    }

    function attachVineToBody(body) {
      const vineLv = Math.min(MAX_SPELL_LEVEL, Math.max(1, prof.spells.vine || 1));
      const maxLinks = 1 + vineLv * 2;
      const maxDist = BLOCK_SIZE * (2.8 + vineLv * 0.6);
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
          chamfer: { radius: 2.0 }
        })
      );

      const isIce = mode === 'ice';
      const isCement = mode === 'cement' || mode === 'giant_cement' || mode === 'tiny_cement';
      const isGold = mode === 'gold' || mode === 'emerald' || mode === 'sapphire';
      const isGiant = mode === 'giant' || mode === 'giant_cement';
      const isRuby = mode === 'ruby';
      const cementLv = Math.max(1, prof.spells.cement || 1);
      const goldLv = Math.min(MAX_SPELL_LEVEL, Math.max(1, activePiece.goldLv || prof.spells.gold || 1));
      const iceResist = !!getWand(prof).iceResist;

      const compound = Matter.Body.create({
        parts,
        friction: isIce ? (iceResist ? 0.55 : 0.16) : (isCement ? 1.15 : (isGold ? 1.0 : 0.94)),
        frictionStatic: isIce ? (iceResist ? 0.72 : 0.22) : (isCement ? 1.6 : (isGold ? 1.45 : 1.4)),
        restitution: activePiece.hawked ? 0.16 : 0.01,
        density: isCement ? 0.0068 : (isGold ? 0.0042 : (isGiant ? 0.0038 : 0.0026)),
        frictionAir: isIce ? 0.012 : (balloonsTimer > 0 ? 0.055 : 0.028),
        slop: 0.008
      });

      compound.brickTheme = shape;
      compound.brickMode = mode;
      compound.blockSize = blocks[0].size;
      compound.hasIvy = false;
      compound.petrifiedTier = false;

      // Никаких резких боковых рывков на спавне — ледяные фигуры скользят естественно (особенно друг по другу)
      const hawkedDrop = !!activePiece.hawked;
      Matter.Body.setVelocity(compound, { x: 0, y: hawkedDrop ? 2.8 : 0.12 });
      Matter.World.add(engine.world, compound);
      settledBodies.push(compound);

      if (isCement) spreadPetrify(compound, cementLv);
      if (armedVine) attachVineToBody(compound);

      bricksLeft = Math.max(0, bricksLeft - 1);
      bricksPlaced += 1;
      if (activePiece.rush || fastFallTimer > 0) runStats.romanPieces += 1;
      if (towerLevel === 1 && currentHeight < 300) runStats.bricksBeforeLv2 += 1;
      const coinStep = Math.max(1, Math.round(5 * (getWand(prof).coinMult || 1)));
      addRunCoins(coinStep);

      if (Math.abs(compound.position.x) < pedestalWidth * 0.35) {
        stabilityBonus += 10;
      }
      if (isGold) {
        const gmLv = mode === 'sapphire' ? 3 : (mode === 'emerald' ? 2 : 1);
        const gm = getGemMetaByGoldLv(gmLv);
        const goldCoins = Math.round(gm.coins * (getWand(prof).coinMult || 1));
        addRunCoins(goldCoins);
        if (gm.bonusScore > 0) rubyBonus += gm.bonusScore;
        runStats.goldPlaced += 1;
        addFloatingText(compound.position.x, compound.position.y - 20, gm.bonusScore > 0 ? `+${goldCoins}🪙 +${gm.bonusScore} очк. ${gm.label}!` : `+${goldCoins}🪙 ${gm.label}!`, gm.color);
        spawnParticles(compound.position.x, compound.position.y, gm.color, 18, 3.4);
        Sound.win();
      } else if (isRuby) {
        rubyBonus += 300;
        addRunCoins(25);
        runStats.ruby += 1;
        addFloatingText(compound.position.x, compound.position.y - 20, '+300 очк. +25🪙', '#FDA4AF');
        spawnParticles(compound.position.x, compound.position.y, '#F43F5E', 18, 3.4);
        Sound.win();
      } else if (isCement) {
        screenShake = 4;
        spawnParticles(compound.position.x, compound.position.y + 8, '#CBD5E1', 12, 2.4);
      } else {
        addFloatingText(compound.position.x, compound.position.y - 12, `+${coinStep}🪙`, '#FDE047');
        spawnParticles(compound.position.x, compound.position.y + 8, shape.light, 7, 1.8);
      }
      checkLesson1ProgressLive();

      wizardState.mood = 'cheer';
      wizardState.timer = 0.7;
      activePiece = null;
      spawnDelayTimer = 0.34;
      updateScore();
      Sound.drop();
      updateBricksHUD();
      syncBricksTelemetry(true);
    }

    function moveActiveHorizontal(dir) {
      if (!activePiece || gameStatus !== 'playing' || paused) return;
      const step = BLOCK_SIZE * 0.5;
      const nextX = activePiece.x + dir * step;
      if (nextX < -165 || nextX > 165) return;
      if (!collidesWithWorld(nextX, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
        activePiece.x = nextX;
        Sound.click();
        if (mentorStep === 1) advanceMentorStep(2);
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
          runStats.rotated = true;
          Sound.rotate();
          if (mentorStep === 2) advanceMentorStep(3);
          return;
        }
      }
    }

    function triggerFastFall() {
      if (!activePiece || activePiece.lifting || gameStatus !== 'playing' || paused) return;
      activePiece.fastDrop = true;
      activePiece.hoverPause = 0;
      Sound.click();
      if (mentorStep === 3) advanceMentorStep(4);
    }

    // =====================================================================
    // SPELLS CASTING (1 MANA EACH; CURSE = 2 MANA)
    // =====================================================================
    function triggerWizardCast(color) {
      wizardState.mood = 'cast';
      wizardState.timer = 1.05;
      wizardState.castGlow = 1.0;
      spawnParticles(wizardState.x, wizardState.y - 16, color, 16, 3.2);
    }

    function getUnlockedSpellPool() {
      const owned = DEFAULT_SPELL_ORDER.filter((id) => (prof.spells[id] || 0) > 0);
      return owned.length ? owned : ['platform'];
    }

    function pickNextRandomSpell(excludeId = null) {
      const pool = getUnlockedSpellPool();
      if (pool.length <= 1) return pool[0];
      const candidates = excludeId ? pool.filter((id) => id !== excludeId) : pool;
      return candidates[Math.floor(Math.random() * candidates.length)];
    }

    function castActiveSpell() {
      if (gameStatus !== 'playing' || paused) return;
      if (!currentSpellId || (prof.spells[currentSpellId] || 0) <= 0) {
        currentSpellId = pickNextRandomSpell(null);
      }
      castSpell(currentSpellId);
    }

    function executeSpellEffect(spellId, lv) {
      if (spellId === 'cement') {
        runStats.cement++;
        if (!hasRival && prof.campaign.currentLesson === 2) {
          prof.campaign.lesson2Cement = (prof.campaign.lesson2Cement || 0) + 1;
          saveAcademyProfile();
        }
        if (mentorStep === 6) dismissMentor();
        triggerWizardCast('#CBD5E1');
        if (activePiece) {
          activePiece.mode = 'cement';
          spawnParticles(activePiece.x, activePiece.y, '#CBD5E1', 16, 2.8);
        } else {
          nextSpecialMode = 'cement';
        }
        Sound.rotate();
        addFloatingText(0, cameraY - 360, '🧱 Окаменение!', '#E2E8F0');
      } else if (spellId === 'gold') {
        if (mentorStep === 8) dismissMentor();
        triggerWizardCast('#FACC15');
        if (activePiece) {
          const wasIce = activePiece.mode === 'ice';
          const gm = getGemMetaByGoldLv(lv);
          activePiece.mode = gm.mode;
          activePiece.goldLv = lv;
          spawnParticles(activePiece.x, activePiece.y, gm.color, 18, 3.0);
          if (wasIce) {
            runStats.iceToGold += 1;
            if (!hasRival && getActiveLessonId() === 3) {
              prof.campaign.lesson3IceToGold = (prof.campaign.lesson3IceToGold || 0) + 1;
              saveAcademyProfile();
            }
            addFloatingText(activePiece.x, activePiece.y - 16, `🪙 Лёд → ${gm.label}!`, gm.color);
            showModifierBanner(`🪙 Ледяная фигура превращена в ${gm.label.toLowerCase()}!`, 'bonus');
          } else {
            addFloatingText(0, cameraY - 360, `🪙 ${gm.label}!`, gm.color);
          }
        } else {
          nextSpecialMode = 'gold';
          addFloatingText(0, cameraY - 360, '🪙 Следующая — золотая!', '#FDE047');
        }
        Sound.win();
      } else if (spellId === 'vine') {
        triggerWizardCast('#4ADE80');
        if (settledBodies.length >= 2) {
          const topBody = [...settledBodies].sort((a, b) => a.position.y - b.position.y)[0];
          attachVineToBody(topBody);
        }
        if (activePiece) {
          activePiece.armedVine = true;
          spawnParticles(activePiece.x, activePiece.y, '#4ADE80', 14, 2.5);
        } else {
          nextVineArmed = true;
        }
        Sound.win();
        addFloatingText(0, cameraY - 360, '🌿 Плющ!', '#86EFAC');
      } else if (spellId === 'transform') {
        runStats.transforms += 1;
        if (mentorStep === 10) dismissMentor();
        triggerWizardCast('#C084FC');
        if (!activePiece) spawnNextPiece();
        if (activePiece) {
          const otherShapes = SHAPE_KEYS.filter((k) => k !== activePiece.shapeKey);
          const newShape = otherShapes[Math.floor(Math.random() * otherShapes.length)];
          activePiece.shapeKey = newShape;
          activePiece.angleIndex = 0;
          const luckChance = lv <= 1 ? 0.45 : (lv === 2 ? 0.62 : (lv === 3 ? 0.78 : 0.92));
          const isLucky = Math.random() < luckChance;
          const gLv = Math.max(1, prof.spells.gold || 1);
          const gm = getGemMetaByGoldLv(gLv);
          if (isLucky) {
            const roll = Math.random();
            if (roll < 0.22) {
              activePiece.mode = 'tiny';
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Супер-мелкая!', '#A5F3FC');
              showModifierBanner('🔮 Трансформация: супер-мелкая фигура!', 'bonus');
            } else if (roll < 0.44) {
              activePiece.mode = 'giant_cement';
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Большой камень!', '#E2E8F0');
              showModifierBanner('🔮 Трансформация: большая окаменевшая фигура!', 'bonus');
            } else if (roll < 0.64) {
              activePiece.mode = gm.mode;
              activePiece.goldLv = gLv;
              addFloatingText(activePiece.x, activePiece.y - 16, `🔮 ${gm.label}!`, gm.color);
              showModifierBanner(`🔮 Трансформация: фигура стала драгоценной (${gm.label})!`, 'bonus');
            } else if (roll < 0.84) {
              activePiece.mode = 'cement';
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Окаменение!', '#CBD5E1');
              showModifierBanner('🔮 Трансформация: окаменевшая фигура!', 'bonus');
            } else {
              activePiece.mode = 'normal';
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Новая форма!', '#E9D5FF');
              showModifierBanner('🔮 Трансформация: фигура сменила форму!', 'bonus');
            }
            Sound.win();
          } else {
            const badRoll = Math.random();
            if (badRoll < 0.38) {
              activePiece.mode = 'ice';
              snowTimer = Math.max(snowTimer, 5);
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Ой, лёд!', '#BAE6FD');
              showModifierBanner('🔮 Трансформация: фигура превратилась в лёд!', 'curse');
            } else if (badRoll < 0.72) {
              activePiece.mode = 'giant';
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Ой, гигант!', '#FDE68A');
              showModifierBanner('🔮 Трансформация: фигура стала гигантской!', 'curse');
            } else {
              activePiece.mode = 'normal';
              activePiece.rush = true;
              addFloatingText(activePiece.x, activePiece.y - 16, '🔮 Ой, ускорение!', '#FDA4AF');
              showModifierBanner('🔮 Трансформация: фигура ускорилась!', 'curse');
            }
            Sound.loseLife();
          }
          let guard = 0;
          while (guard < 12 && collidesWithWorld(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
            activePiece.y -= BLOCK_SIZE * 0.6;
            guard++;
          }
          spawnParticles(activePiece.x, activePiece.y, '#C084FC', 20, 3.4);
        }
      } else if (spellId === 'platform') {
        runStats.platformsUsed += 1;
        if (mentorStep === 9) dismissMentor();
        triggerWizardCast('#4ADE80');
        spawnFloatingPlatform(lv);
        Sound.win();
      } else if (spellId === 'lightning') {
        triggerWizardCast('#38BDF8');
        const removable = [...settledBodies].filter((b) => !b.petrifiedTier);
        if (removable.length > 0) {
          // Убираем последнюю неудачно поставленную фигуру с башни (падающая уже вверху и даёт время!)
          const target = removable[removable.length - 1];
          lightningBolts.push({ x: target.position.x, y: target.position.y, life: 1.0, color: '#E0F2FE' });
          spawnParticles(target.position.x, target.position.y, '#7DD3FC', 20, 4.0);
          removeBodyAndConstraints(target);
          addFloatingText(target.position.x, target.position.y - 20, '⚡ Убрано с башни!', '#7DD3FC');
        } else if (activePiece) {
          lightningBolts.push({ x: activePiece.x, y: activePiece.y, life: 1.0, color: '#E0F2FE' });
          spawnParticles(activePiece.x, activePiece.y, '#7DD3FC', 20, 4.0);
          activePiece = null;
          spawnDelayTimer = 0.16;
          addFloatingText(0, cameraY - 400, '⚡ Новая фигура!', '#7DD3FC');
        }
        screenShake = 5;
        Sound.hit();
      } else if (spellId === 'balloons') {
        triggerWizardCast('#F472B6');
        balloonsTimer = 8 + lv * 3;
        Sound.rotate();
        addFloatingText(0, cameraY - 360, `🎈 Замедление ${Math.round(balloonsTimer)}с!`, '#F9A8D4');
      } else if (spellId === 'trowel') {
        triggerWizardCast('#FBBF24');
        const top = [...settledBodies].filter((b) => !b.isStatic).sort((a, b) => a.position.y - b.position.y).slice(0, 5 + lv * 3);
        top.forEach((b) => {
          Matter.Body.setVelocity(b, { x: b.velocity.x * 0.12, y: b.velocity.y * 0.12 });
          Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.08);
          spawnParticles(b.position.x, b.position.y, '#FDE68A', 4, 1.4);
        });
        steadyTimer = 4 + lv * 2;
        Sound.rotate();
        addFloatingText(0, cameraY - 360, '🔨 Башня выровнена!', '#FDE68A');
      } else if (spellId === 'shield') {
        triggerWizardCast('#7DD3FC');
        shieldTimer = 7 + lv * 3;
        windTimer = 0;
        windWarn = 0;
        Sound.win();
        showModifierBanner(`🛡️ Купол на ${Math.round(shieldTimer)} с: ветер и проклятия не пройдут`, 'bonus');
        addFloatingText(0, cameraY - 360, '🛡️ Купол!', '#7DD3FC');
      }
      if (runStats.usedSpells) runStats.usedSpells.add(spellId);
      if (lv >= 2) runStats.castUpgradedSpell = true;
      if (lv >= MAX_SPELL_LEVEL) runStats.castMaxSpell = true;
      if (mentorStep === 5) dismissMentor();
      checkLesson1ProgressLive();
      updateBricksHUD();
    }

    function castSpell(spellId) {
      if (gameStatus !== 'playing' || paused) return;
      if (activePiece && activePiece.lifting) return;
      const lv = Math.min(MAX_SPELL_LEVEL, prof.spells[spellId] || 0);
      if (lv <= 0) {
        openAcademyShop('spells');
        return;
      }

      const isFreeLightning = spellId === 'lightning' && freeLightningLeft > 0;
      const cost = isFreeLightning ? 0 : getSpellCost(prof, spellId);
      if (mana < cost) {
        showToast('Нет маны! Поймайте сферу в небе или достигните следующего рубежа.', 'info');
        return;
      }

      // Списание маны (у Молнии с Ур. 2–3 есть шанс сохранить ману)
      if (spellId === 'lightning') {
        const keepManaChance = lv <= 1 ? 0 : (lv === 2 ? 0.25 : 0.45);
        if (isFreeLightning) freeLightningLeft--;
        else if (Math.random() >= keepManaChance) mana -= cost;
        else addFloatingText(wizardState.x, wizardState.y - 34, '✦ Мана сохранена!', '#C084FC');
      } else {
        mana -= cost;
      }
      runStats.casts++;
      runStats.manaSpent++;

      // Сначала фигура взлетает в самый верх, и только там применяется заклинание (чтобы было больше времени среагировать)
      const topSpawnY = Math.min(cameraY - 465, computeTowerTopY() - 260);
      softDropHeld = false;
      if (activePiece) {
        activePiece.fastDrop = false;
        activePiece.rush = false;
        if (activePiece.y > topSpawnY + 12) {
          activePiece.lifting = true;
          activePiece.liftTargetY = topSpawnY;
          activePiece.pendingSpell = spellId;
          activePiece.pendingSpellLv = lv;
          wizardState.mood = 'cast';
          wizardState.timer = 0.9;
          wizardState.castGlow = 1.0;
          Sound.rotate();
          spawnParticles(activePiece.x, activePiece.y, '#E9D5FF', 10, 2.2);
          updateBricksHUD();
          return;
        }
        activePiece.y = topSpawnY;
        activePiece.hoverPause = 0.35;
      } else {
        spawnNextPiece();
        if (activePiece) activePiece.hoverPause = 0.35;
      }

      executeSpellEffect(spellId, lv);
    }

    function spawnFloatingPlatform(level) {
      const lv = Math.min(3, Math.max(1, level || 1));
      // Ур. 1: 2 блока (48px), Ур. 2: в 2.5 раза длиннее (120px = 5 бл.), Ур. 3: широкая замковая крыша с башенкой (132px)
      const w = lv === 1 ? BLOCK_SIZE * 2 : (lv === 2 ? BLOCK_SIZE * 5 : Math.round(BLOCK_SIZE * 5.5));
      const h = 20;

      const topY = computeTowerTopY();
      const baseY = Math.min(-BLOCK_SIZE * 4.5, topY - BLOCK_SIZE * 1.4);
      const minX = -176 + w / 2;
      const maxX = 176 - w / 2;

      let leftWeight = 0;
      let rightWeight = 0;
      for (let i = 0; i < settledBodies.length; i++) {
        const b = settledBodies[i];
        if (b.position.y < topY + BLOCK_SIZE * 8) {
          if (b.position.x < 0) leftWeight++;
          else rightWeight++;
        }
      }
      const preferSide = leftWeight <= rightWeight ? -1 : 1;
      const xCandidates = [
        preferSide * Math.min(Math.abs(maxX), lv === 1 ? 82 : 62),
        -preferSide * Math.min(Math.abs(maxX), lv === 1 ? 82 : 62),
        0
      ].map((x) => Math.max(minX, Math.min(maxX, Math.round(x))));

      const overlapsAny = (cx, cy) => {
        const probe = Matter.Bodies.rectangle(cx, cy, w + 8, h + 12, { isStatic: true });
        const checkList = [pedestal, ...floatingPlatforms.map((fp) => fp.body), ...settledBodies];
        for (let i = 0; i < checkList.length; i++) {
          if (Matter.Bounds.overlaps(probe.bounds, checkList[i].bounds)) return true;
        }
        if (activePiece) {
          const apBlocks = getPieceWorldBlocks(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode);
          for (let i = 0; i < apBlocks.length; i++) {
            const blk = apBlocks[i];
            if (Math.abs(blk.x - cx) < (w + blk.size) * 0.55 && Math.abs(blk.y - cy) < (h + blk.size) * 0.65) return true;
          }
        }
        return false;
      };

      let chosenX = xCandidates[0];
      let chosenY = baseY;
      let placed = false;
      for (let stepY = 0; stepY < 10 && !placed; stepY++) {
        const cy = baseY - stepY * (BLOCK_SIZE * 1.15);
        for (let xi = 0; xi < xCandidates.length; xi++) {
          const cx = xCandidates[xi];
          if (!overlapsAny(cx, cy)) {
            chosenX = cx;
            chosenY = cy;
            placed = true;
            break;
          }
        }
      }

      const body = Matter.Bodies.rectangle(chosenX, chosenY, w, h, {
        isStatic: true,
        friction: 1.08,
        frictionStatic: 1.55,
        restitution: 0.01
      });
      Matter.World.add(engine.world, body);
      const spireSide = chosenX <= 0 ? -1 : 1;
      floatingPlatforms.push({ body, x: chosenX, y: chosenY, w, h, level: lv, spireSide, pop: 0 });

      spawnParticles(chosenX, chosenY, '#FFFFFF', 14, 2.8);
      spawnParticles(chosenX, chosenY - 4, '#86EFAC', 10, 2.4);
      const label = lv === 1 ? '🏰 Лакомый кусочек!' : (lv === 2 ? '🏰 Большая платформа!' : '🏰 Замковая крыша!');
      addFloatingText(chosenX, chosenY - 22, label, '#86EFAC');
      showModifierBanner(`${label} Появилась опора в воздухе`, 'bonus');
    }

    function isBossZapAvailable() {
      return activeBoss.state === 'waiting' || activeBoss.state === 'casting';
    }

    function zapBossWithLightning() {
      if (gameStatus !== 'playing' || paused) return;
      if (!isBossZapAvailable()) return;

      const isFree = freeLightningLeft > 0;
      const cost = isFree ? 0 : 1;
      if (mana < cost) {
        showToast('Нет маны для удара молнией по боссу!', 'info');
        return;
      }

      const lv = Math.min(MAX_SPELL_LEVEL, Math.max(1, prof.spells.lightning || 1));
      const keepManaChance = lv <= 1 ? 0 : (lv === 2 ? 0.25 : 0.45);
      if (isFree) freeLightningLeft--;
      else if (Math.random() >= keepManaChance) mana -= cost;
      else addFloatingText(wizardState.x, wizardState.y - 34, '✦ Мана сохранена!', '#C084FC');

      runStats.casts++;
      runStats.manaSpent++;
      if (runStats.usedSpells) runStats.usedSpells.add('boss_zap');
      triggerWizardCast('#FACC15');

      const bx = activeBoss.x;
      const by = activeBoss.y;
      lightningBolts.push({ x: bx, y: by, life: 1.0, color: '#FEF08A', thick: true });
      lightningBolts.push({ x: bx - 10, y: by - 4, life: 0.85, color: '#7DD3FC', thick: false });

      // Облако чёрного пепла, копоти и редких искр от удара молнии
      spawnParticles(bx, by, '#0F172A', 22, 4.2);
      spawnParticles(bx, by, '#374151', 14, 3.4);
      spawnParticles(bx, by, '#F97316', 8, 3.6);
      spawnParticles(bx, by, '#FEF08A', 8, 4.5);

      const meta = NAMED_BOSSES[activeBoss.id] || NAMED_BOSSES.roman;
      bossQueue = [];
      fastFallTimer = 0;
      snowTimer = 0;
      activeBoss.state = 'charred';
      activeBoss.charTimer = 1.45;
      activeBoss.vx = -165;
      activeBoss.vy = -85;
      activeBoss.rot = 0;
      activeBoss.delayTimer = 0;
      activeBoss.lingerTimer = 0;

      runStats.bossesHandled += 1;
      if (!hasRival && prof.campaign.currentLesson === 2) {
        prof.campaign.lesson2Bosses = (prof.campaign.lesson2Bosses || 0) + 1;
        saveAcademyProfile();
      }
      if (mentorStep === 7) dismissMentor();
      addRunCoins(25);
      screenShake = 9;
      Sound.hit();
      Sound.sunk();
      addFloatingText(bx, by - 26, '⚡ Поджарен! +25🪙', '#FDE047');
      showModifierBanner(`⚡ ${meta.name} сбит молнией и улетел в пепле! +25 🪙`, 'bonus');
      checkLesson1ProgressLive();
      updateBricksHUD();
    }

    function castDarkCurse() {
      if (gameStatus !== 'playing' || paused || !hasRival) return;
      if (mana < 2) return;
      mana -= 2;
      runStats.casts++;
      runStats.manaSpent++;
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
        rivalState.height = Math.max(0, rivalState.height - 25);
        showToast(`😈 Ваше проклятие сбило башню ИИ (-${penalty} очков)!`, 'gold');
      }
      updateBricksHUD();
    }

    function applyIncomingModifier(modType, fromRival = false) {
      if (modType === 'ruby') {
        nextSpecialMode = 'ruby';
        showModifierBanner('💎 Рубиновый блок! +300 очков и +25 монет!', 'bonus');
        Sound.invite();
        return;
      }
      if (shieldTimer > 0) {
        showModifierBanner('🛡️ Купол отразил проклятие!', 'bonus');
        Sound.win();
        return;
      }
      const who = fromRival ? `😈 ${oppNick}: ` : '😈 Босс: ';
      if (modType === 'wind') {
        if (windTimer > 0 || windWarn > 0 || windCooldown > 0) return;
        Sound.loseLife();
        windDir = Math.random() < 0.5 ? 1 : -1;
        windDuration = 3.8;
        windWarn = 1.4;
        windIsCurse = true;
        showModifierBanner(`${who}лёгкий порыв ветра ${windDir > 0 ? '→' : '←'}`, 'curse');
      } else if (modType === 'ice') {
        if (activeBoss.state === 'idle') {
          activeBoss.id = 'leonid';
          activeBoss.state = 'casting';
          activeBoss.lingerTimer = 3.2;
          activeBoss.visible = 0.2;
          activeBoss.x = -142;
        }
        snowTimer = 9;
        Sound.loseLife();
        nextSpecialMode = 'ice';
        showModifierBanner(`${who}Снежный Леонид — ледяная фигура!`, 'curse');
      } else if (modType === 'giant') {
        if (activeBoss.state === 'idle') {
          activeBoss.id = 'boris';
          activeBoss.state = 'casting';
          activeBoss.lingerTimer = 3.2;
          activeBoss.visible = 0.2;
          activeBoss.x = -142;
        }
        Sound.loseLife();
        nextSpecialMode = 'giant';
        showModifierBanner(`${who}Большой Борис — гигантский блок!`, 'curse');
      } else if (modType === 'fast') {
        if (activeBoss.state === 'idle') {
          activeBoss.id = 'roman';
          activeBoss.state = 'casting';
          activeBoss.lingerTimer = 3.2;
          activeBoss.visible = 0.2;
          activeBoss.x = -142;
        }
        Sound.loseLife();
        fastFallTimer = 6.0;
        showModifierBanner(`${who}Резвый Роман ускоряет фигуры!`, 'curse');
      } else if (modType === 'drain') {
        Sound.loseLife();
        if (mana > 0) {
          mana = Math.max(0, mana - 1);
          showModifierBanner(`${who}утечка маны (−1 ✦)!`, 'curse');
        }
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

    // Окаменение ВСЕЙ башни при достижении нового рубежа высоты (300, 600, 1000, 1250, 1500...)
    function triggerMilestonePetrification(reachedM) {
      for (let i = 0; i < settledBodies.length; i++) {
        const b = settledBodies[i];
        Matter.Body.setVelocity(b, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(b, 0);
        Matter.Body.setStatic(b, true);
        b.petrifiedTier = true;
        spawnParticles(b.position.x, b.position.y, '#E2E8F0', 3, 1.5);
      }

      towerLevel += 1;
      nextMilestone = milestoneForLevel(towerLevel);

      const bonusCoins = Math.round(100 * (getWand(prof).coinMult || 1));
      addRunCoins(bonusCoins);

      const maxL = getMaxLives(prof);
      let restoredFlag = false;
      if (lives < maxL) {
        lives += 1;
        restoredFlag = true;
      }

      const maxM = getMaxMana(prof);
      if (mana < maxM) mana += 1;

      tierBannerText = `Уровень башни ${towerLevel}! (${reachedM}м)`;
      tierBannerSub = restoredFlag
        ? `Кладка окаменела • +${bonusCoins}🪙 • +1 флаг 🚩`
        : `Кладка окаменела • +${bonusCoins}🪙`;
      tierBannerTimer = 3.6;

      if (reachedM >= 300 && runStats.drops === 0) runStats.reachedLv2NoDrop = true;
      showModifierBanner(`🏰 Рубеж ${reachedM}м! Вся башня окаменела${restoredFlag ? ' • +1 флаг!' : ''}`, 'bonus');
      Sound.win();
      checkLesson1ProgressLive();
      updateBricksHUD();
    }

    // =====================================================================
    // CAMPAIGN LESSONS 1–5 («ОСНОВОЛОГИЯ» .. «ОККУЛЬТИЗМ») + СНИМОК БАШНИ
    // =====================================================================
    function takeTowerSnapshot() {
      Sound.click();
      photoFlashTimer = 0.35;
      runStats.photoTaken = true;
      prof.campaign.lesson4Photo = true;
      saveAcademyProfile();
      checkLesson1ProgressLive();
      updateBricksHUD();
      try {
        renderBricksCanvas();
        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `99bricks-tower-${Math.round(maxHeight)}m.png`;
          document.body.appendChild(a);
          a.click();
          a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        }, 'image/png');
      } catch (_) {}
      Sound.win();
      showToast('📸 Снимок башни сохранён!', 'gold');
    }

    function getActiveLessonId() {
      const c = Number(prof.campaign.currentLesson) || 1;
      return Math.max(1, Math.min(7, c));
    }

    function getLessonDoneList(lessonId) {
      if (lessonId === 7) return prof.campaign.lesson7Done;
      if (lessonId === 6) return prof.campaign.lesson6Done;
      if (lessonId === 5) return prof.campaign.lesson5Done;
      if (lessonId === 4) return prof.campaign.lesson4Done;
      if (lessonId === 3) return prof.campaign.lesson3Done;
      if (lessonId === 2) return prof.campaign.lesson2Done;
      return prof.campaign.lesson1Done;
    }

    function renderMentorBox() {
      const box = $('wa-mentor-box');
      const titleEl = $('wa-mentor-title');
      const textEl = $('wa-mentor-text');
      const btnEl = $('wa-mentor-skip');
      if (!box || !titleEl || !textEl) return;
      if (mentorStep === 0 || hasRival || gameStatus !== 'playing') {
        box.classList.add('hidden');
        return;
      }
      box.classList.remove('hidden');
      if (mentorStep === 1) {
        titleEl.textContent = 'Урок 1: Основология • Шаг 1 из 3';
        textEl.textContent = 'Двигай фигуру влево и вправо (←/→ или свайпом по экрану).';
        if (btnEl) btnEl.textContent = 'Пропустить';
      } else if (mentorStep === 2) {
        titleEl.textContent = 'Урок 1: Основология • Шаг 2 из 3';
        textEl.textContent = 'Отлично! Теперь поверни фигуру (↑ / R или тап по экрану).';
        if (btnEl) btnEl.textContent = 'Пропустить';
      } else if (mentorStep === 3) {
        titleEl.textContent = 'Урок 1: Основология • Шаг 3 из 3';
        textEl.textContent = 'Чудесно! Ускорь падение фигуры (↓ / Пробел или кнопка «Ускорить»).';
        if (btnEl) btnEl.textContent = 'Пропустить';
      } else if (mentorStep === 4) {
        titleEl.textContent = 'Урок 1: Основология • Флаги';
        textEl.textContent = 'Ставь фигуры выше! У тебя 3 флага — уронишь 3 фигуры, прощайся с башней.';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 5) {
        titleEl.textContent = 'Урок 1: Мана и Молния';
        textEl.textContent = 'На старте 3 маны. Жми заклинание (1 / E) или лови сферы в небе, чтобы менять заклинания и пополнять ману!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 6) {
        titleEl.textContent = 'Урок 2: Гравитрюки • Окаменение';
        textEl.textContent = 'Взгляни на волшебную сферу в небе! Поймай её, чтобы получить «Окаменение» — оно намертво закрепляет падающую фигуру!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 7) {
        titleEl.textContent = 'Урок 2: Гравитрюки • Защита от босса';
        textEl.textContent = 'Надоели пакости завистливых магов? Нажми кнопку ⚡ с силуэтом босса (или клавишу B) — за 1 ману он улетит в пепле!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 8) {
        titleEl.textContent = 'Урок 3: Эконометрия • Золотая фигура';
        textEl.textContent = 'Пора добывать золото! Поймай сферу в небе, чтобы получить «Золотую фигуру» — она приносит много монет и снимает лёд!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 9) {
        titleEl.textContent = 'Урок 4: Архитектация • Лакомый кусочек';
        textEl.textContent = 'Подбери волшебную сферу в небе, чтобы получить «Лакомый кусочек» — в воздухе появится опора для продолжения башни!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 10) {
        titleEl.textContent = 'Урок 5: Оккультизм • Трансформация';
        textEl.textContent = 'Последнее заклинание! Поймай сферу в небе и испытай «Трансформацию» — она меняет форму фигуры с непредсказуемым эффектом!';
        if (btnEl) btnEl.textContent = 'Понятно!';
      } else if (mentorStep === 11) {
        titleEl.textContent = 'Урок 6: Магистр — Основология (5+)';
        textEl.textContent = 'Экзамен на 5+! Прокачай заклинание до Ур. 3 в магазине и испытай себя на высоте до Уровня башни 6 (награда 5 000 🪙)!';
        if (btnEl) btnEl.textContent = 'Вперёд!';
      } else if (mentorStep === 12) {
        titleEl.textContent = 'Урок 7: Магистр — Гравитрюки (5+)';
        textEl.textContent = 'Финальный экзамен на 5+! Справься с 20 скоростными фигурами Резвого Романа и построй башню из 199 фигур (награда 7 500 🪙)!';
        if (btnEl) btnEl.textContent = 'Вперёд!';
      }
    }

    function advanceMentorStep(nextStep) {
      mentorStep = nextStep;
      if (nextStep === 4) {
        prof.campaign.tutorialDone = true;
        saveAcademyProfile();
        mentorAutoTimer = 5.5;
      } else if (nextStep === 5) {
        mentorAutoTimer = 7.5;
      } else if (nextStep === 6) {
        mentorAutoTimer = 9.0;
      } else if (nextStep === 7) {
        mentorAutoTimer = 7.0;
      } else if (nextStep === 8 || nextStep === 9 || nextStep === 10 || nextStep === 11 || nextStep === 12) {
        mentorAutoTimer = 10.0;
      } else {
        mentorAutoTimer = 0;
      }
      renderMentorBox();
    }

    function dismissMentor() {
      if (mentorStep >= 1 && mentorStep <= 4) prof.campaign.tutorialDone = true;
      if (mentorStep === 5) prof.campaign.manaIntroDone = true;
      if (mentorStep === 6) prof.campaign.lesson2IntroDone = true;
      if (mentorStep === 7) prof.campaign.lesson2BossTipDone = true;
      if (mentorStep === 8) prof.campaign.lesson3IntroDone = true;
      if (mentorStep === 9) prof.campaign.lesson4IntroDone = true;
      if (mentorStep === 10) prof.campaign.lesson5IntroDone = true;
      if (mentorStep === 11) prof.campaign.lesson6IntroDone = true;
      if (mentorStep === 12) prof.campaign.lesson7IntroDone = true;
      mentorStep = 0;
      mentorAutoTimer = 0;
      saveAcademyProfile();
      renderMentorBox();
    }

    function getLessonTaskCur(lessonId, taskId) {
      const cp = prof.campaign;
      const doneList = getLessonDoneList(lessonId);
      const tasks = getLessonTasks(lessonId);
      if (doneList.includes(taskId)) {
        const t = tasks.find((x) => x.id === taskId);
        return t ? t.target : 1;
      }
      if (lessonId === 1) {
        if (taskId === 'l1_towers3') return Math.min(3, cp.lesson1Towers + (bricksPlaced >= 5 ? 1 : 0));
        if (taskId === 'l1_no_drop_lv2') return runStats.reachedLv2NoDrop ? 300 : (runStats.drops === 0 ? Math.min(299, Math.floor(currentHeight)) : 0);
        if (taskId === 'l1_height400') return Math.floor(maxHeight);
        if (taskId === 'l1_stack15') return runStats.bricksBeforeLv2;
        if (taskId === 'l1_max_spell') return runStats.castMaxSpell ? 1 : 0;
        if (taskId === 'l1_height600') return Math.floor(maxHeight);
      } else if (lessonId === 2) {
        if (taskId === 'l2_boss1') return Math.min(1, Math.max(cp.lesson2Bosses || 0, runStats.bossesHandled));
        if (taskId === 'l2_cement5') return Math.min(5, cp.lesson2Cement || 0);
        if (taskId === 'l2_bricks30') return Math.min(30, bricksPlaced);
        if (taskId === 'l2_stack8') return runStats.drops === 0 ? Math.min(8, runStats.bricksBeforeLv2) : 0;
        if (taskId === 'l2_norotate250') return !runStats.rotated ? Math.min(250, Math.floor(maxHeight)) : 0;
        if (taskId === 'l2_buy_hat') return (prof.equippedHat && prof.equippedHat !== 'none' && prof.ownedHats.some((h) => h !== 'none')) ? 1 : 0;
        if (taskId === 'l2_height500') return Math.min(500, Math.floor(maxHeight));
      } else if (lessonId === 3) {
        if (taskId === 'l3_upgraded_spell') return runStats.castUpgradedSpell ? 1 : 0;
        if (taskId === 'l3_coins3000') return Math.min(3000, cp.lesson3Coins || 0);
        if (taskId === 'l3_ice_to_gold') return Math.min(1, Math.max(cp.lesson3IceToGold || 0, runStats.iceToGold));
        if (taskId === 'l3_coins250_lv1') return Math.min(250, runStats.coinsBeforeLv2);
        if (taskId === 'l3_coins500_run') return Math.min(500, runCoins);
        if (taskId === 'l3_nodrop400') return runStats.drops === 0 ? Math.min(400, Math.floor(maxHeight)) : 0;
        if (taskId === 'l3_gold2') return Math.min(2, runStats.goldPlaced);
        if (taskId === 'l3_norotate300') return !runStats.rotated ? Math.min(300, Math.floor(maxHeight)) : 0;
        if (taskId === 'l3_gold5') return Math.min(5, runStats.goldPlaced);
      } else if (lessonId === 4) {
        if (taskId === 'l4_bricks75') return Math.min(75, bricksPlaced);
        if (taskId === 'l4_height3000') return Math.min(3000, (cp.lesson4Height || 0) + Math.floor(maxHeight));
        if (taskId === 'l4_photo') return (cp.lesson4Photo || runStats.photoTaken) ? 1 : 0;
        if (taskId === 'l4_nomana350') return runStats.manaSpent === 0 ? Math.min(350, Math.floor(maxHeight)) : 0;
        if (taskId === 'l4_tower_lv4') return Math.min(4, towerLevel);
        if (taskId === 'l4_platform2') return Math.min(2, runStats.platformsUsed);
        if (taskId === 'l4_coins750') return Math.min(750, runCoins);
        if (taskId === 'l4_height750') return Math.min(750, Math.floor(maxHeight));
        if (taskId === 'l4_bosses4') return Math.min(4, runStats.bossesHandled);
        if (taskId === 'l4_platform5') return Math.min(5, runStats.platformsUsed);
      } else if (lessonId === 5) {
        if (taskId === 'l5_spells4') return Math.min(4, runStats.usedSpells ? runStats.usedSpells.size : 0);
        if (taskId === 'l5_stack50') return Math.min(50, runStats.bricksBeforeLv2);
        if (taskId === 'l5_height4000') return Math.min(4000, (cp.lesson5Height || 0) + Math.floor(maxHeight));
        if (taskId === 'l5_tower_lv5') return Math.min(5, towerLevel);
        if (taskId === 'l5_transform2') return Math.min(2, runStats.transforms);
        if (taskId === 'l5_norotate450') return !runStats.rotated ? Math.min(450, Math.floor(maxHeight)) : 0;
        if (taskId === 'l5_birds3') return Math.min(3, runStats.birdsHit);
        if (taskId === 'l5_nomana500') return runStats.manaSpent === 0 ? Math.min(500, Math.floor(maxHeight)) : 0;
        if (taskId === 'l5_nodrop550') return runStats.drops === 0 ? Math.min(550, Math.floor(maxHeight)) : 0;
        if (taskId === 'l5_height1000') return Math.min(1000, Math.floor(maxHeight));
      } else if (lessonId === 6) {
        if (taskId === 'l6_max_spell') return runStats.castMaxSpell ? 1 : 0;
        if (taskId === 'l6_norotate500') return !runStats.rotated ? Math.min(500, Math.floor(maxHeight)) : 0;
        if (taskId === 'l6_coins1500') return Math.min(1500, runCoins);
        if (taskId === 'l6_bricks175') return Math.min(175, bricksPlaced);
        if (taskId === 'l6_tower_lv6') return Math.min(6, towerLevel);
      } else if (lessonId === 7) {
        if (taskId === 'l7_roman20') return Math.min(20, runStats.romanPieces);
        if (taskId === 'l7_height1250') return Math.min(1250, Math.floor(maxHeight));
        if (taskId === 'l7_cement5_run') return Math.min(5, runStats.cement);
        if (taskId === 'l7_lv2_norot_nomana') return (!runStats.rotated && runStats.manaSpent === 0) ? (towerLevel >= 2 ? 300 : Math.min(299, Math.floor(maxHeight))) : 0;
        if (taskId === 'l7_bricks199') return Math.min(199, bricksPlaced);
      }
      return 0;
    }

    function awardLessonStar(lessonId, task) {
      const cp = prof.campaign;
      const doneList = getLessonDoneList(lessonId);
      const tasks = getLessonTasks(lessonId);
      const meta = ACADEMY_LESSONS.find((l) => l.id === lessonId) || ACADEMY_LESSONS[0];
      if (doneList.includes(task.id)) return false;

      doneList.push(task.id);
      addRunCoins(task.rewardCoins);
      prof.xp += task.rewardXp;
      Sound.win();
      addFloatingText(0, cameraY - 380, `⭐ Звезда: +${task.rewardCoins}🪙!`, '#FDE047');
      showModifierBanner(`⭐ Урок ${lessonId} «${meta.name}»: ${task.title}! (+${task.rewardCoins}🪙)`, 'bonus');

      // Проверяем получение полного диплома за урок
      if (doneList.length >= tasks.length && !cp.completedLessons.includes(lessonId)) {
        cp.completedLessons.push(lessonId);
        runCoins += meta.rewardCoins;
        prof.xp += meta.rewardXp;
        if (meta.trophy) grantTrophy(prof, meta.trophy);
        if (lessonId === 1) {
          cp.currentLesson = 2;
          if (!prof.spells.cement) prof.spells.cement = 1;
          tierBannerText = '🎓 Магистр Основологии!';
          tierBannerSub = `Все 6 звёзд • +${meta.rewardCoins}🪙 • Открыты Урок 2, Окаменение и Резвый Роман!`;
          showToast('🎓 Урок 1 пройден! Открыта башня Урока 2 «Гравитрюки» и заклинание Окаменение!', 'gold');
        } else if (lessonId === 2) {
          cp.currentLesson = 3;
          if (!prof.spells.gold) prof.spells.gold = 1;
          tierBannerText = '🎓 Магистр Гравитрюков!';
          tierBannerSub = `Все 7 звёзд • +${meta.rewardCoins}🪙 • Открыты Урок 3, Золотая фигура и Ледяной Леонид!`;
          showToast('🎓 Урок 2 пройден! Открыта башня Урока 3 «Эконометрия» и Золотая фигура!', 'gold');
        } else if (lessonId === 3) {
          cp.currentLesson = 4;
          if (!prof.spells.platform) prof.spells.platform = 1;
          tierBannerText = '🎓 Магистр Эконометрии!';
          tierBannerSub = `Все 9 звёзд • +${meta.rewardCoins}🪙 • Открыты Урок 4, Лакомый кусочек и Скрытный Сергей!`;
          showToast('🎓 Урок 3 пройден! Открыта башня Урока 4 «Архитектация» и Лакомый кусочек!', 'gold');
        } else if (lessonId === 4) {
          cp.currentLesson = 5;
          if (!prof.spells.transform) prof.spells.transform = 1;
          tierBannerText = '🎓 Магистр Архитектации!';
          tierBannerSub = `Все 10 звёзд • +${meta.rewardCoins}🪙 • Открыты Урок 5, Трансформация и Яков Ястреб!`;
          showToast('🎓 Урок 4 пройден! Открыта башня Урока 5 «Оккультизм» и Трансформация!', 'gold');
        } else if (lessonId === 5) {
          cp.currentLesson = 6;
          tierBannerText = '🎓 Выпускник Академии!';
          tierBannerSub = `Все 10 звёзд собраны • +${meta.rewardCoins}🪙 • Открыт Урок 6: Магистр — Основология (5+)!`;
          showToast('🎓 Выпуск из Академии! Открыты экзамены Магистра на оценку 5+!', 'gold');
        } else if (lessonId === 6) {
          cp.currentLesson = 7;
          tierBannerText = '🏅 5+ Магистр Основологии!';
          tierBannerSub = `Урок полностью усвоен • +${meta.rewardCoins}🪙 • Открыт Урок 7: Магистр — Гравитрюки (5+)!`;
          showToast('🏅 Оценка 5+! Магистр Основологии получен (+5 000 🪙)!', 'gold');
        } else if (lessonId === 7) {
          tierBannerText = '🏅 5+ Магистр Гравитрюков!';
          tierBannerSub = `Урок полностью усвоен • +${meta.rewardCoins}🪙`;
          showToast('🏅 Оценка 5+! Магистр Гравитрюков получен (+7 500 🪙)!', 'gold');
        }
        if ([1, 2, 3, 4, 5, 6, 7].every((id) => cp.completedLessons.includes(id)) && !prof.trophies.includes('grand_master_7')) {
          runCoins += 2500;
          grantTrophy(prof, 'grand_master_7');
          tierBannerText = '👑 Великий Маг-Магистр!';
          tierBannerSub = 'Все 7 уроков Академии пройдены на 5+ • Особая награда +2 500 🪙!';
          showToast('👑 Поздравляем! Все 7 уроков пройдены — особая награда Великого Мага-Магистра!', 'gold');
        }
        tierBannerTimer = 4.6;
      }
      saveAcademyProfile();
      lastMissionsHtml = '';
      return true;
    }

    function checkLesson1ProgressLive() {
      if (hasRival) return;
      const cp = prof.campaign;
      const lid = getActiveLessonId();
      if (cp.completedLessons.includes(lid)) return;
      const tasks = getLessonTasks(lid);
      const doneList = getLessonDoneList(lid);
      for (let i = 0; i < tasks.length; i++) {
        const t = tasks[i];
        if (t.id === 'l1_towers3' || doneList.includes(t.id)) continue;
        if (getLessonTaskCur(lid, t.id) >= t.target) {
          awardLessonStar(lid, t);
        }
      }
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
        { id: 'lessons', icon: '🎓', label: 'Уроки (7/7)' },
        { id: 'spells', icon: '📖', label: 'Заклинания' },
        { id: 'wands', icon: '🪄', label: 'Посохи' },
        { id: 'upgrades', icon: '⬆️', label: 'Прокачка' },
        { id: 'rivals', icon: '😈', label: 'Соперники' },
        { id: 'trophies', icon: '🏆', label: 'Трофеи' },
        { id: 'style', icon: '👘', label: 'Облик' },
      ];

      const pips = (lv, max) => Array.from({ length: max }, (_, i) =>
        `<span class="inline-block w-2 h-2 rounded-sm ${i < lv ? 'bg-gold' : 'bg-slatecard2 border border-gold/20'}"></span>`).join('');
      const chip = (txt, cls = 'text-muted') =>
        `<span class="px-2 py-0.5 rounded-md bg-obsidian border border-gold/15 text-[10px] ${cls}">${txt}</span>`;
      const buyBtn = (act, id, price, label) =>
        `<button data-act="${act}" data-id="${id}" ${prof.coins < price ? 'disabled' : ''} class="gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0 whitespace-nowrap">${label} 🪙${price}</button>`;
      const lockedTag = (txt) => `<span class="text-[11px] text-amber-300 shrink-0 text-right max-w-[130px]">🔒 ${escapeHtml(txt)}</span>`;
      const card = (inner, hi = false) => `<div class="bg-obsidian/80 border ${hi ? 'border-gold' : 'border-gold/20'} rounded-xl p-3">${inner}</div>`;

      function tabLessons() {
        const cp = prof.campaign;
        const activeId = getActiveLessonId();
        const activeMeta = ACADEMY_LESSONS.find((l) => l.id === activeId) || ACADEMY_LESSONS[0];
        const activeTasks = getLessonTasks(activeId);
        const activeDone = getLessonDoneList(activeId);
        const stars = activeDone.length;
        const total = activeTasks.length;
        const isComp = cp.completedLessons.includes(activeId);
        const starsStrip = Array.from({ length: total }, (_, i) => i < stars ? '⭐' : '☆').join(' ');

        const tasksHtml = activeTasks.map((t) => {
          const done = activeDone.includes(t.id);
          const cur = done ? t.target : getLessonTaskCur(activeId, t.id);
          const pct = Math.min(100, Math.round((cur / t.target) * 100));
          return `
            <div class="bg-obsidian/80 border ${done ? 'border-emerald-400/50' : 'border-gold/20'} rounded-xl px-3 py-2">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="${done ? 'text-emerald-300 line-through' : 'text-ivory'} font-medium">${done ? '⭐' : '☆'} ${escapeHtml(t.title)}</span>
                <span class="font-mono text-[10px] ${done ? 'text-emerald-300' : 'text-amber-300'} shrink-0">${done ? 'Готово' : `${cur}/${t.target} • +${t.rewardCoins}🪙`}</span>
              </div>
              <div class="h-1 rounded-full bg-slatecard2 mt-1.5 overflow-hidden">
                <div class="h-full ${done ? 'bg-emerald-400' : 'bg-gold'}" style="width:${pct}%"></div>
              </div>
            </div>`;
        }).join('');

        const lessonsList = ACADEMY_LESSONS.map((les) => {
          const done = cp.completedLessons.includes(les.id);
          const isSelected = les.id === activeId;
          const lTasks = les.ready ? getLessonTasks(les.id) : [];
          const lDone = les.ready ? getLessonDoneList(les.id).length : 0;
          let action;
          const unlocked = isLessonUnlocked(prof, les.id);
          if (!les.ready) {
            action = `<span class="text-[11px] text-muted shrink-0">🔒 Скоро</span>`;
          } else if (!unlocked) {
            action = `<span class="text-[11px] text-amber-300 shrink-0 text-right max-w-[130px]">🔒 Заполни диплом Урока ${les.id <= 5 ? les.id - 1 : 5}</span>`;
          } else if (isSelected) {
            action = `<div class="text-right shrink-0 space-y-0.5">
              <div class="text-[11px] font-bold ${done ? 'text-emerald-300' : 'text-gold'}">${done ? '🎓 Пройден' : 'Активный'}</div>
              <div class="text-[10px] text-amber-300 font-mono">${lDone}/${lTasks.length} ⭐</div>
            </div>`;
          } else {
            action = `<div class="flex flex-col items-end gap-1 shrink-0">
              <button data-act="select-lesson" data-id="${les.id}" class="gold-btn px-3 py-1 rounded-lg text-[11px] font-bold">${done ? 'Повторить' : 'Выбрать'}</button>
              <span class="text-[10px] text-amber-300 font-mono">${lDone}/${lTasks.length} ⭐</span>
            </div>`;
          }
          return card(`
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0 space-y-0.5">
                <div class="text-sm font-bold text-ivory">Урок ${les.id}: ${escapeHtml(les.name)}</div>
                <div class="text-[11px] text-muted leading-snug">${escapeHtml(les.desc)}</div>
                ${les.ready ? `<div class="text-[11px] text-amber-300 pt-0.5">Диплом «${escapeHtml(les.title)}» • Награда: +${les.rewardCoins} 🪙</div>` : ''}
              </div>
              ${action}
            </div>`, isSelected || done);
        }).join('');

        return `
          <div class="bg-obsidian/70 border border-gold/40 rounded-xl p-3.5 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <div class="text-sm font-bold text-gold">🎓 Диплом Урока ${activeId}: «${escapeHtml(activeMeta.name)}»</div>
              <span class="text-xs font-bold ${isComp ? 'text-emerald-300' : 'text-amber-300'}">${isComp ? escapeHtml(activeMeta.title) + '!' : `${stars} / ${total} звёзд`}</span>
            </div>
            <div class="text-base tracking-widest text-amber-300">${starsStrip}</div>
            <div class="space-y-1.5 pt-1">${tasksHtml}</div>
          </div>
          <div class="text-xs uppercase tracking-wider text-gold font-semibold pt-1">Все 7 уроков Академии</div>
          <div class="space-y-2">${lessonsList}</div>`;
      }

      function tabSpells() {
        const loadout = getLoadout(prof);
        return `
          <p class="text-[11px] text-muted leading-relaxed">Каждое заклинание тратит 1 ману. В бою доступно 1 активное заклинание — все открытые здесь заклинания попадают в летающие сферы и меняются при их подборе!</p>
          ${ACADEMY_CATALOG.spells.map((sp) => {
            const lv = prof.spells[sp.id] || 0;
            const maxLv = sp.maxLevel || 1;
            const isMax = lv >= maxLv;
            const lessonLocked = sp.reqLesson && !isLessonUnlocked(prof, sp.reqLesson);
            const lock = lv === 0 && lessonLocked ? `Откроется в Уроке ${sp.reqLesson}` : null;
            const price = lv === 0 ? (sp.unlockPrice || 0) : ((sp.upgradeCosts && sp.upgradeCosts[lv - 1]) || 999);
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
                      <span class="flex gap-0.5">${pips(lv, maxLv)}</span></div>
                    <div class="text-[11px] text-muted leading-snug">${escapeHtml(sp.desc)}</div>
                    <div class="flex flex-wrap gap-1.5">
                      ${chip(`Школа: ${escapeHtml(sp.school)}`)}
                      ${chip(`Цена: 1 ✦ мана`, 'text-purple-300')}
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
                  ${w.manaBonus ? chip(`✦ +${w.manaBonus} маны`, 'text-purple-300') : ''}
                  ${w.orbRateMult !== 1 ? chip(`🔮 ×${w.orbRateMult} сферы`, 'text-sky-300') : ''}
                  ${w.windResist ? chip(`💨 −${Math.round(w.windResist * 100)}% ветра`, 'text-emerald-300') : ''}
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
                  <div class="text-sm font-bold text-ivory flex flex-wrap items-center gap-2">${escapeHtml(u.name)} <span class="flex gap-0.5">${pips(lv, max)}</span></div>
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
            <div><div class="text-[10px] text-muted">Флаги</div><div class="font-mono text-sm font-bold text-rose-300">🚩 ${getMaxLives(prof)}</div></div>
            <div><div class="text-[10px] text-muted">Макс. мана</div><div class="font-mono text-sm font-bold text-purple-300">✦ ${getMaxMana(prof)}</div></div>
            <div><div class="text-[10px] text-muted">Сферы маны</div><div class="font-mono text-sm font-bold text-sky-300">×${getOrbRateMult(prof).toFixed(2)}</div></div>
          </div>
          <div class="text-[10px] text-muted text-center">Итоговые значения учитывают бонусы посоха «${escapeHtml(wand.name)}».</div>
          ${cards}`;
      }

      function tabRivals() {
        return `
          <p class="text-[11px] text-muted leading-relaxed">Каждый соперник проклинает по-своему. Победите его в дуэли по очкам — получите награду, трофей и доступ к следующему боссу.</p>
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
                    <div class="flex flex-wrap gap-1.5">${rv.curses.map((c) => chip(CURSE_LABELS[c], 'text-purple-300')).join('')}${chip(`🚩 ${rv.lives}`, 'text-rose-300')}</div>
                    <div class="text-[11px] text-ivory">Награда: 🪙${rv.reward.coins} • ${trophy ? trophy.icon + ' ' + escapeHtml(trophy.name) : ''} • ${escapeHtml(rv.unlocks)}</div>
                    <div class="text-[10px] ${wins > 0 ? 'text-emerald-300' : 'text-muted'}">${wins > 0 ? `Побед: ${wins}` : 'Ещё не побеждён'}</div>
                  </div>
                </div>
                ${action}
              </div>`, selected && !lock);
          }).join('')}
          ${isOnline ? `<div class="text-[11px] text-amber-300 text-center">Во время онлайн-дуэли вызов боссов недоступен.</div>` : ''}`;
      }

      function tabTrophies() {
        const st = prof.stats;
        return `
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            ${[['Забегов', st.runs], ['Дуэлей', st.duels], ['Побед', st.wins], ['Кирпичей', st.bricks]].map(([l, v]) => `
              <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">${l}</div><div class="font-mono text-base font-bold text-gold">${v}</div></div>`).join('')}
          </div>
          <div class="grid grid-cols-2 gap-2 text-center">
            <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">Рекорд очков</div><div class="font-mono text-base font-bold text-ivory">${prof.bestScore.toLocaleString('ru-RU')}</div></div>
            <div class="bg-obsidian/70 border border-gold/20 rounded-xl p-2"><div class="text-[10px] text-muted">Рекорд высоты</div><div class="font-mono text-base font-bold text-ivory">${Math.round(prof.bestHeight)} м</div></div>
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
        const hats = ACADEMY_CATALOG.hats.map((h) => {
          const have = prof.ownedHats.includes(h.id);
          const eq = prof.equippedHat === h.id;
          let action;
          if (eq) action = `<span class="text-xs text-gold font-bold shrink-0">Надето</span>`;
          else if (have) action = `<button data-act="equip-hat" data-id="${h.id}" class="outline-gold-btn px-3 py-1.5 rounded-lg text-xs shrink-0">Надеть</button>`;
          else action = buyBtn('buy-hat', h.id, h.price, 'Купить');
          return card(`<div class="flex items-center justify-between gap-3">
            <div class="min-w-0">
              <div class="text-sm font-bold text-ivory flex items-center gap-2"><span class="w-3 h-3 rounded-full border border-white/40" style="background:${h.color}"></span>🎩 ${escapeHtml(h.name)}</div>
              <div class="text-[11px] text-muted">${escapeHtml(h.desc)}</div>
            </div>${action}</div>`, eq);
        }).join('');
        return `<div class="text-xs uppercase tracking-wider text-gold font-semibold">Шляпы волшебника</div>${hats}
          <div class="text-xs uppercase tracking-wider text-gold font-semibold pt-1">Мантии</div>${robes}
          <div class="text-xs uppercase tracking-wider text-gold font-semibold pt-1">Фундаменты</div>${found}
          <div class="text-[10px] text-muted text-center">Шляпы и мантии надеваются сразу, фундамент — со следующего забега.</div>`;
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
          if (!sp) return;
          const lv = prof.spells[id] || 0;
          const maxLv = sp.maxLevel || 1;
          const price = lv === 0 ? (sp.unlockPrice || 0) : ((sp.upgradeCosts && sp.upgradeCosts[lv - 1]) || 999);
          if (lv >= maxLv || prof.coins < price || (lv === 0 && sp.reqLesson && !isLessonUnlocked(prof, sp.reqLesson))) return;
          prof.coins -= price;
          prof.spells[id] = lv + 1;
          if (lv === 0) {
            const lo = getLoadout(prof);
            const empty = lo.indexOf(null);
            if (empty >= 0) lo[empty] = id;
          }
          lastSpellsHtml = '';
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
        } else if (act === 'select-lesson') {
          const lid = Number(id);
          const les = ACADEMY_LESSONS.find((l) => l.id === lid && l.ready);
          if (!les || !isLessonUnlocked(prof, lid)) {
            showToast('Сначала заполните диплом предыдущего урока звёздами!', 'info');
            return;
          }
          prof.campaign.currentLesson = lid;
          lastMissionsHtml = '';
          if (lid === 2 && !prof.campaign.lesson2IntroDone && gameStatus === 'playing') {
            orbCool = 0.6;
            advanceMentorStep(6);
          } else if (lid === 3 && !prof.campaign.lesson3IntroDone && gameStatus === 'playing') {
            orbCool = 0.6;
            advanceMentorStep(8);
          } else if (lid === 4 && !prof.campaign.lesson4IntroDone && gameStatus === 'playing') {
            orbCool = 0.6;
            advanceMentorStep(9);
          } else if (lid === 5 && !prof.campaign.lesson5IntroDone && gameStatus === 'playing') {
            orbCool = 0.6;
            advanceMentorStep(10);
          } else if (lid === 6 && !prof.campaign.lesson6IntroDone && gameStatus === 'playing') {
            advanceMentorStep(11);
          } else if (lid === 7 && !prof.campaign.lesson7IntroDone && gameStatus === 'playing') {
            advanceMentorStep(12);
          }
          showToast(`Выбран Урок ${lid}: «${les.name}»`, 'gold');
          afterChange('click');
        } else if (act === 'buy-hat') {
          const h = ACADEMY_CATALOG.hats.find((x) => x.id === id);
          if (!h || prof.coins < h.price || prof.ownedHats.includes(id)) return;
          prof.coins -= h.price;
          prof.ownedHats.push(id);
          prof.equippedHat = id;
          checkLesson1ProgressLive();
          afterChange();
        } else if (act === 'equip-hat') {
          if (!prof.ownedHats.includes(id)) return;
          prof.equippedHat = id;
          checkLesson1ProgressLive();
          afterChange('click');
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
        const bodies = { lessons: tabLessons, spells: tabSpells, wands: tabWands, upgrades: tabUpgrades, rivals: tabRivals, trophies: tabTrophies, style: tabStyle };
        const xpNeed = prof.level * 100;
        openModal(`
          <div class="space-y-3">
            <div class="flex items-start justify-between gap-3">
              <div class="min-w-0">
                <h3 class="font-serif text-2xl font-bold text-ivory">Магазин и прокачка Академии</h3>
                <div class="text-xs text-amber-300 font-mono font-bold mt-0.5">🪙 ${prof.coins} • Уровень ${prof.level} • XP ${prof.xp}/${xpNeed}</div>
                <div class="w-48 h-1.5 rounded-full bg-obsidian border border-gold/20 mt-1.5 overflow-hidden"><div class="h-full bg-gold" style="width:${Math.min(100, Math.round((prof.xp / xpNeed) * 100))}%"></div></div>
              </div>
              <button id="shop-close" type="button" class="text-muted hover:text-ivory text-2xl leading-none">&times;</button>
            </div>
            <div class="flex flex-wrap gap-1 p-1 rounded-xl bg-obsidian border border-gold/20">
              ${TABS.map((t) => `<button data-shop-tab="${t.id}" type="button" class="flex-1 min-w-[84px] py-1.5 rounded-lg text-[11px] font-semibold transition-all ${activeTab === t.id ? 'bg-gold text-obsidian' : 'text-muted hover:text-ivory'}">${t.icon} ${t.label}</button>`).join('')}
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
      const grid = $('wa-spells-grid');
      if (!grid) return;
      const wand = getWand(prof);
      const pool = getUnlockedSpellPool();
      if (!currentSpellId || !pool.includes(currentSpellId)) {
        currentSpellId = pool[0];
      }
      const sp = ACADEMY_CATALOG.spells.find((s) => s.id === currentSpellId) || ACADEMY_CATALOG.spells[0];
      const lv = Math.min(MAX_SPELL_LEVEL, Math.max(1, prof.spells[sp.id] || 1));
      const isFree = sp.id === 'lightning' && freeLightningLeft > 0;
      const cost = isFree ? 0 : getSpellCost(prof, sp.id);
      const liftingNow = !!(activePiece && activePiece.lifting);
      const disabled = gameStatus !== 'playing' || paused || liftingNow || mana < cost;

      const othersHtml = pool.filter((id) => id !== sp.id).map((id) => {
        const o = ACADEMY_CATALOG.spells.find((x) => x.id === id);
        return o ? `<span class="px-1.5 py-0.5 rounded bg-obsidian/70 border border-gold/15 text-[10px] text-muted">${o.icon} ${escapeHtml(o.name)}</span>` : '';
      }).join('');

      const html = `
        <div class="col-span-2 flex items-center justify-between text-[10px] text-muted">
          <span>🪄 ${escapeHtml(wand.name)}</span><span>Сфера меняет заклинание 🔮</span>
        </div>
        <button id="btn-active-spell" type="button" ${disabled ? 'disabled' : ''} class="col-span-2 wa-spell-btn rounded-xl p-3 text-left flex items-center justify-between gap-2.5 border-gold/60">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="w-10 h-10 rounded-xl bg-obsidian/85 border border-gold/45 flex items-center justify-center text-xl shrink-0">${sp.icon}</span>
            <div class="min-w-0 leading-tight">
              <div class="text-xs sm:text-sm font-bold text-ivory truncate">[1 / E] ${escapeHtml(sp.name)}</div>
              <div class="text-[10px] text-goldlight truncate">${escapeHtml(sp.effect(lv))}</div>
            </div>
          </div>
          <span class="font-mono text-xs font-bold text-purple-300 shrink-0">${isFree ? 'Беспл.' : `Ур.${lv} • ${cost} ✦`}</span>
        </button>
        ${othersHtml ? `<div class="col-span-2 flex flex-wrap items-center gap-1 pt-0.5"><span class="text-[10px] text-muted mr-1">В сферах:</span>${othersHtml}</div>` : ''}`;
      if (html === lastSpellsHtml) return;
      lastSpellsHtml = html;
      grid.innerHTML = html;
      const btn = $('btn-active-spell');
      if (btn) btn.onclick = () => castActiveSpell();
    }

    let lastMissionsHtml = '';
    function renderMissionsPanel() {
      const el = $('wa-missions-list');
      const starsEl = $('wa-lesson-stars');
      const headEl = $('wa-lesson-heading');
      if (!el) return;

      const cp = prof.campaign;
      const lid = getActiveLessonId();
      const lMeta = ACADEMY_LESSONS.find((l) => l.id === lid) || ACADEMY_LESSONS[0];
      const lTasks = getLessonTasks(lid);
      const lDone = getLessonDoneList(lid);
      const lComplete = cp.completedLessons.includes(lid);
      const lStars = lDone.length;
      const lTotal = lTasks.length;

      if (headEl) {
        headEl.textContent = lComplete
          ? `🎓 ${lMeta.title} (${lid}/7)`
          : `🎓 Урок ${lid}: ${lMeta.name} (${lid}/7)`;
      }
      if (starsEl) {
        const starIcons = Array.from({ length: lTotal }, (_, i) => i < lStars ? '⭐' : '☆').join('');
        starsEl.innerHTML = lComplete
          ? `<span class="text-emerald-300 font-semibold">Диплом получен!</span><span class="text-amber-300 tracking-wider">${starIcons}</span>`
          : `<span class="text-muted">Звёзды урока: <strong class="text-ivory">${lStars}/${lTotal}</strong></span><span class="text-amber-300 tracking-wider">${starIcons}</span>`;
      }

      let html = '';
      if (!hasRival && !lComplete) {
        // Показываем 3 ближайших незавершённых задания текущего урока (как в оригинале!)
        const activeTasks = lTasks.filter((t) => !lDone.includes(t.id)).slice(0, 3);
        html = activeTasks.map((t) => {
          const cur = getLessonTaskCur(lid, t.id);
          const done = cur >= t.target;
          const pct = Math.min(100, Math.round((cur / t.target) * 100));
          return `
            <div class="bg-obsidian/70 border ${done ? 'border-emerald-400/50' : 'border-gold/15'} rounded-lg px-2.5 py-1.5">
              <div class="flex items-center justify-between gap-2 text-[11px]">
                <span class="${done ? 'text-emerald-300 line-through' : 'text-ivory'} leading-tight">${escapeHtml(t.title)}</span>
                <span class="font-mono text-[10px] text-amber-300 shrink-0">${cur}/${t.target}</span>
              </div>
              <div class="h-1 rounded-full bg-slatecard2 mt-1 overflow-hidden">
                <div class="h-full ${done ? 'bg-emerald-400' : 'bg-gold'} transition-all duration-200" style="width:${pct}%"></div>
              </div>
            </div>`;
        }).join('');
      } else {
        html = prof.missions.map((m) => {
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
      }
      if (html === lastMissionsHtml) return;
      lastMissionsHtml = html;
      el.innerHTML = html;
    }

    let lastManaKey = '';
    function updateBricksHUD() {
      $('wa-score').textContent = score;
      $('wa-height').textContent = `${Math.round(currentHeight)}м`;
      $('wa-milestone-hud').textContent = `${nextMilestone}м`;
      $('wa-run-coins').textContent = `🪙 ${runCoins}`;

      const maxM = getMaxMana(prof);
      mana = Math.max(0, Math.min(Math.round(mana), maxM));
      $('wa-mana-text').textContent = `${mana} / ${maxM}`;
      const mKey = `${mana}/${maxM}`;
      if (mKey !== lastManaKey) {
        lastManaKey = mKey;
        let pipsHtml = '';
        for (let i = 0; i < maxM; i++) {
          pipsHtml += `<span class="w-4 h-4 rounded-sm rotate-45 border ${i < mana ? 'bg-purple-500 border-amber-300 shadow-[0_0_8px_rgba(168,85,247,0.65)]' : 'bg-obsidian/80 border-purple-400/25'}"></span>`;
        }
        $('wa-mana-pips').innerHTML = pipsHtml;
      }

      renderSpellsButtons();

      const zapBtn = $('btn-zap-boss');
      if (zapBtn) {
        const showZap = isBossZapAvailable();
        zapBtn.classList.toggle('hidden', !showZap);
        if (showZap) {
          const meta = NAMED_BOSSES[activeBoss.id] || NAMED_BOSSES.roman;
          const zTitle = $('btn-zap-boss-title');
          if (zTitle) {
            const left = bossQueue.length;
            const waitTag = activeBoss.state === 'waiting' ? ` • ждёт ${Math.ceil(activeBoss.delayTimer)}с` : (left > 0 ? ` • ост. ${left}` : '');
            zTitle.textContent = `[B] Молния по боссу: ${meta.name}${waitTag}`;
          }
          zapBtn.disabled = gameStatus !== 'playing' || paused || (freeLightningLeft <= 0 && mana < 1);
        }
      }

      const curseBtn = $('spell-curse');
      if (curseBtn) curseBtn.disabled = gameStatus !== 'playing' || paused || mana < 2;

      const fx = [];
      if (shieldTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-sky-950/90 border border-sky-300/60 text-sky-200 text-[10px] font-bold">🛡️ Купол ${shieldTimer.toFixed(1)}с</span>`);
      if (windTimer > 0 && windIsCurse) fx.push(`<span class="px-2 py-0.5 rounded-md bg-purple-950/90 border border-purple-400/60 text-purple-200 text-[10px] font-bold">💨 Ветер ${windDir > 0 ? '→' : '←'}</span>`);
      if (fastFallTimer > 0 || activePiece?.rush) fx.push(`<span class="px-2 py-0.5 rounded-md bg-rose-950/90 border border-rose-400/60 text-rose-200 text-[10px] font-bold">⏩ Резвый Роман</span>`);
      if (balloonsTimer > 0) fx.push(`<span class="px-2 py-0.5 rounded-md bg-pink-950/90 border border-pink-400/60 text-pink-200 text-[10px] font-bold">🎈 Шары ${balloonsTimer.toFixed(1)}с</span>`);
      if (snowTimer > 0 || activePiece?.mode === 'ice' || nextSpecialMode === 'ice') fx.push(`<span class="px-2 py-0.5 rounded-md bg-sky-950/90 border border-sky-300/60 text-sky-200 text-[10px] font-bold">❄️ Снежный Леонид</span>`);
      if (activePiece?.mode === 'giant' || nextSpecialMode === 'giant') fx.push(`<span class="px-2 py-0.5 rounded-md bg-amber-950/90 border border-amber-400/60 text-amber-200 text-[10px] font-bold">🪨 Гигант</span>`);
      if (activePiece?.mode === 'gold' || nextSpecialMode === 'gold') fx.push(`<span class="px-2 py-0.5 rounded-md bg-amber-900/90 border border-yellow-300/80 text-yellow-100 text-[10px] font-bold">🪙 Золотая фигура</span>`);
      if (activePiece?.mode === 'ruby' || nextSpecialMode === 'ruby') fx.push(`<span class="px-2 py-0.5 rounded-md bg-rose-900/90 border border-amber-300/80 text-amber-100 text-[10px] font-bold">💎 Рубин</span>`);
      $('wa-active-effects').innerHTML = fx.length ? fx.join('') : `<span class="text-[10px] text-muted">Активных эффектов нет</span>`;

      const xpNeed = prof.level * 100;
      $('wa-wiz-level').textContent = `Ур. ${prof.level}`;
      $('wa-coins-display').textContent = `🪙 ${prof.coins}`;
      $('wa-xp-bar').style.width = `${Math.min(100, Math.round((prof.xp / xpNeed) * 100))}%`;
      renderMissionsPanel();

      if (hasRival) {
        $('wa-my-score-big').textContent = score.toLocaleString('ru-RU');
        const myH = '🚩'.repeat(lives) + '·'.repeat(Math.max(0, getMaxLives(prof) - lives));
        $('wa-my-sub').textContent = `${Math.round(currentHeight)}м • ${myH}`;

        $('wa-rival-score-big').textContent = rivalState.score.toLocaleString('ru-RU');
        const rLives = rivalState.lives ?? 3;
        const rH = '🚩'.repeat(Math.max(0, rLives)) + '·'.repeat(Math.max(0, Math.max(3, rivalState.maxLives || 3) - rLives));
        $('wa-rival-sub').textContent = `${Math.round(rivalState.height || 0)}м • ${rH}`;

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
      let earnedCoins = Math.max(15, runCoins + Math.floor(maxHeight / 10));
      if (wonDuel === true) earnedCoins += 80;
      let earnedXp = Math.max(15, Math.floor(score / 40));
      let completedNames = [];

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

      const notes = [];
      if (!hasRival && getActiveLessonId() === 1 && bricksPlaced >= 5 && !prof.campaign.lesson1Done.includes('l1_towers3')) {
        prof.campaign.lesson1Towers = Math.min(3, (prof.campaign.lesson1Towers || 0) + 1);
        const tTow = LESSON1_TASKS.find((x) => x.id === 'l1_towers3');
        if (tTow && prof.campaign.lesson1Towers >= tTow.target) {
          if (awardLessonStar(1, tTow)) {
            notes.push(`⭐ Звезда Основологии: ${tTow.title}`);
          }
        }
      }
      checkLesson1ProgressLive();
      if (prof.campaign.completedLessons.includes(1) && !prof.trophies.includes('diploma_1')) {
        grantTrophy(prof, 'diploma_1').forEach((n) => notes.push(n));
      }
      if (prof.campaign.completedLessons.includes(2) && !prof.trophies.includes('diploma_2')) {
        grantTrophy(prof, 'diploma_2').forEach((n) => notes.push(n));
      }
      if (!hasRival && getActiveLessonId() === 4 && maxHeight > 0) {
        prof.campaign.lesson4Height = (prof.campaign.lesson4Height || 0) + Math.floor(maxHeight);
      }
      if (!hasRival && getActiveLessonId() === 5 && maxHeight > 0) {
        prof.campaign.lesson5Height = (prof.campaign.lesson5Height || 0) + Math.floor(maxHeight);
      }
      if (prof.campaign.completedLessons.includes(3) && !prof.trophies.includes('diploma_3')) {
        grantTrophy(prof, 'diploma_3').forEach((n) => notes.push(n));
      }
      if (prof.campaign.completedLessons.includes(4) && !prof.trophies.includes('diploma_4')) {
        grantTrophy(prof, 'diploma_4').forEach((n) => notes.push(n));
      }
      if (prof.campaign.completedLessons.includes(5) && !prof.trophies.includes('diploma_5')) {
        grantTrophy(prof, 'diploma_5').forEach((n) => notes.push(n));
      }
      if (prof.campaign.completedLessons.includes(6) && !prof.trophies.includes('diploma_6')) {
        grantTrophy(prof, 'diploma_6').forEach((n) => notes.push(n));
      }
      if (prof.campaign.completedLessons.includes(7) && !prof.trophies.includes('diploma_7')) {
        grantTrophy(prof, 'diploma_7').forEach((n) => notes.push(n));
      }
      if ([1, 2, 3, 4, 5, 6, 7].every((id) => prof.campaign.completedLessons.includes(id)) && !prof.trophies.includes('grand_master_7')) {
        earnedCoins += 2500;
        grantTrophy(prof, 'grand_master_7').forEach((n) => notes.push(n));
      }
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
      if (maxHeight >= 300) grantTrophy(prof, 'tower300').forEach((n) => notes.push(n));
      if (maxHeight >= 1000) grantTrophy(prof, 'tower1000').forEach((n) => notes.push(n));
      if (bricksPlaced >= 50) grantTrophy(prof, 'full99').forEach((n) => notes.push(n));
      if (runStats.casts >= 10) grantTrophy(prof, 'caster').forEach((n) => notes.push(n));
      if (prof.coins + earnedCoins >= 1000) grantTrophy(prof, 'treasurer').forEach((n) => notes.push(n));

      prof.coins += earnedCoins;
      prof.xp += earnedXp;
      while (prof.xp >= prof.level * 100) {
        prof.xp -= prof.level * 100;
        prof.level += 1;
        showToast(`✨ Новый уровень Волшебника: Уровень ${prof.level}!`, 'gold');
      }
      if (score > prof.bestScore) prof.bestScore = score;
      if (maxHeight > prof.bestHeight) prof.bestHeight = Math.round(maxHeight);
      saveAcademyProfile();

      $('wa-ov-badge').textContent = wonDuel === true ? 'Победа в дуэли!' : (wonDuel === false ? 'Дуэль завершена' : 'Итог забега');
      $('wa-ov-title').textContent = wonDuel === true ? 'Вы победили!' : (wonDuel === false ? 'Соперник набрал больше' : `Высота: ${Math.round(maxHeight)}м`);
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
        rivalState.height = Math.max(0, rivalState.height - 22);
      } else {
        rivalState.height += 14 + Math.random() * 14;
        if (rivalState.height > rivalState.maxHeight) rivalState.maxHeight = rivalState.height;
        rivalState.score += rv.score[0] + Math.floor(Math.random() * (rv.score[1] - rv.score[0] + 1));
      }
    }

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
        evaluateRewardsAndFinish(won, `Ваш счёт: ${score} очков (${Math.round(maxHeight)} м) против ${rivalState.score} очков у ${oppNick}.`);
      } else {
        if (reason === 'bricks') Sound.win(); else Sound.loseLife();
        evaluateRewardsAndFinish(null, `Макс. высота: ${Math.round(maxHeight)} м • Уровень башни: ${towerLevel} • Уложено кирпичей: ${bricksPlaced}.`);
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
        height: Math.round(currentHeight),
        maxHeight: Math.round(maxHeight),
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
        positionIterations: 14,
        velocityIterations: 12,
        constraintIterations: 4
      });

      // Ледяные фигуры особенно заметно скользят именно друг по другу (ice-on-ice)
      const iceSlipHandler = (event) => {
        if (getWand(prof).iceResist) return;
        const pairs = event.pairs;
        for (let i = 0; i < pairs.length; i++) {
          const pair = pairs[i];
          const a = pair.bodyA.parent || pair.bodyA;
          const b = pair.bodyB.parent || pair.bodyB;
          if (a.brickMode === 'ice' && b.brickMode === 'ice') {
            pair.friction = 0.05;
            pair.frictionStatic = 0.07;
          }
        }
      };
      Matter.Events.on(engine, 'collisionStart', iceSlipHandler);
      Matter.Events.on(engine, 'collisionActive', iceSlipHandler);

      const foundCfg = ACADEMY_CATALOG.foundations.find((f) => f.id === prof.equippedFoundation) || ACADEMY_CATALOG.foundations[0];
      pedestalWidth = Math.round(BASE_PEDESTAL_W * foundCfg.widthMult);

      pedestal = Matter.Bodies.rectangle(0, PEDESTAL_H / 2, pedestalWidth, PEDESTAL_H, {
        isStatic: true,
        friction: foundCfg.friction,
        frictionStatic: 1.35,
        restitution: 0.01
      });
      Matter.World.add(engine.world, pedestal);

      settledBodies = [];
      floatingPlatforms = [];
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
      towerLevel = 1;
      nextMilestone = milestoneForLevel(1);
      tierBannerText = '';
      tierBannerSub = '';
      tierBannerTimer = 0;
      score = 0;
      runCoins = 0;
      rubyBonus = 0;
      stabilityBonus = 0;
      mana = Math.min(getMaxMana(prof), 3); // На старте всегда 3 маны
      freeLightningLeft = getWand(prof).freeLightning || 0;
      runStats = { casts: 0, manaSpent: 0, cement: 0, ruby: 0, drops: 0, bricksBeforeLv2: 0, castMaxSpell: false, castUpgradedSpell: false, reachedLv2NoDrop: false, rotated: false, bossesHandled: 0, romanPieces: 0, goldPlaced: 0, iceToGold: 0, coinsBeforeLv2: 0, platformsUsed: 0, transforms: 0, birdsHit: 0, photoTaken: false, usedSpells: new Set() };
      firstBossOfRun = true;
      mentorAutoTimer = 0;
      const lidNow = getActiveLessonId();
      if (!hasRival && lidNow === 1 && !prof.campaign.tutorialDone) {
        mentorStep = 1;
      } else if (!hasRival && lidNow === 1 && prof.campaign.tutorialDone && !prof.campaign.manaIntroDone) {
        mentorStep = 5;
        mentorAutoTimer = 8.0;
      } else if (!hasRival && lidNow === 2 && !prof.campaign.lesson2IntroDone) {
        mentorStep = 6;
        mentorAutoTimer = 10.0;
      } else if (!hasRival && lidNow === 3 && !prof.campaign.lesson3IntroDone) {
        mentorStep = 8;
        mentorAutoTimer = 10.0;
      } else if (!hasRival && lidNow === 4 && !prof.campaign.lesson4IntroDone) {
        mentorStep = 9;
        mentorAutoTimer = 10.0;
      } else if (!hasRival && lidNow === 5 && !prof.campaign.lesson5IntroDone) {
        mentorStep = 10;
        mentorAutoTimer = 10.0;
      } else if (!hasRival && lidNow === 6 && !prof.campaign.lesson6IntroDone) {
        mentorStep = 11;
        mentorAutoTimer = 10.0;
      } else if (!hasRival && lidNow === 7 && !prof.campaign.lesson7IntroDone) {
        mentorStep = 12;
        mentorAutoTimer = 10.0;
      } else {
        mentorStep = 0;
      }
      gameStatus = 'playing';
      paused = false;
      cameraY = 0;
      spawnDelayTimer = 0.25;
      screenShake = 0;
      windTimer = 0;
      windWarn = 0;
      windElapsed = 0;
      windCooldown = 0;
      windIsCurse = false;
      ambientBreezeIn = 18;
      shieldTimer = 0;
      steadyTimer = 0;
      balloonsTimer = 0;
      fastFallTimer = 0;
      snowTimer = 0;
      manaOrbs = [];
      currentSpellId = (mentorStep === 5 || mentorStep === 6 || mentorStep === 8 || mentorStep === 9 || mentorStep === 10) ? 'lightning' : pickNextRandomSpell(null);
      orbCool = (mentorStep === 6 || mentorStep === 8 || mentorStep === 9 || mentorStep === 10) ? 1.2 : ((8 + Math.random() * 5) / getOrbRateMult(prof));
      hawks = [];
      bossQueue = [];
      bossAppearCount = 0;
      bossLast = { boris: 0, roman: 0, leonid: 0 };
      lastBossId = null;
      nextBossAt = 200 + Math.floor(Math.random() * 51);
      nextRubyAt = 340;
      wizardState = { mood: 'happy', timer: 0, castGlow: 0, x: 148, y: -115 };
      activeBoss = { id: null, state: 'idle', visible: 0, delayTimer: 0, lingerTimer: 0, x: -260, y: -195, vx: 0, vy: 0, rot: 0, charTimer: 0, castFlash: 0 };
      canvasBossZapHit = null;
      bossScreenBox = null;
      rivalState = { score: 0, height: 0, maxHeight: 0, bricksLeft: 99, lives: rival ? rival.lives : 3, maxLives: rival ? rival.lives : 3, status: 'playing', finished: false };
      aiTimerAcc = 0;
      aiCurseCooldown = rival ? rival.curseEvery[0] : 16;

      $('wa-overlay').classList.add('hidden');
      $('wa-pause-overlay').classList.add('hidden');
      $('wa-pause-btn').textContent = '⏸';
      $('wa-modifier-banner').classList.add('hidden');
      renderMentorBox();
      lastMissionsHtml = '';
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
      if (tierBannerTimer > 0) tierBannerTimer = Math.max(0, tierBannerTimer - clampedDt);
      if (balloonsTimer > 0) balloonsTimer = Math.max(0, balloonsTimer - clampedDt);
      if (fastFallTimer > 0) fastFallTimer = Math.max(0, fastFallTimer - clampedDt);
      if (snowTimer > 0) snowTimer = Math.max(0, snowTimer - clampedDt);

      // Автозакрытие поясняющей реплики наставника
      if (mentorAutoTimer > 0) {
        mentorAutoTimer -= clampedDt;
        if (mentorAutoTimer <= 0) dismissMentor();
      }

      // Ветер полностью безопасен для башни: стоящие блоки НИКОГДА не сдуваются!
      // В обычном режиме ветра нет вообще; только проклятие «Ветер» в дуэли даёт еле заметный снос падающей фигуры.
      if (windCooldown > 0) windCooldown = Math.max(0, windCooldown - clampedDt);
      if (shieldTimer > 0) shieldTimer = Math.max(0, shieldTimer - clampedDt);

      if (windWarn > 0) {
        windWarn = Math.max(0, windWarn - clampedDt);
        if (windWarn === 0) {
          windTimer = windDuration;
          windElapsed = 0;
        }
      }
      let activeWindDrift = 0;
      if (windTimer > 0) {
        windElapsed += clampedDt;
        windTimer = Math.max(0, windTimer - clampedDt);
        const env = Math.sin(Math.PI * Math.min(1, windElapsed / windDuration));
        const resist = 1 - Math.min(0.85, getWand(prof).windResist || 0);
        const driftMag = windIsCurse ? CURSE_DRIFT_SPEED : AMBIENT_DRIFT_MAX;
        activeWindDrift = windDir * driftMag * env * resist;
        if (windTimer === 0) {
          windIsCurse = false;
          windCooldown = 16;
        }
      }

      if (steadyTimer > 0) {
        steadyTimer = Math.max(0, steadyTimer - clampedDt);
        for (let i = 0; i < settledBodies.length; i++) {
          const b = settledBodies[i];
          if (!b.isStatic && b.position.y < -BLOCK_SIZE) {
            Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.86);
          }
        }
      }

      // Редкие летающие сферы маны (+1 мана при нажатии)
      if (gameStatus === 'playing') {
        orbCool -= clampedDt;
        if (orbCool <= 0 && manaOrbs.length < 1) {
          const left = Math.random() < 0.5;
          const kind = ['sine', 'arc', 'diag'][Math.floor(Math.random() * 3)];
          const baseY = 120 + Math.random() * 165;
          manaOrbs.push({
            x: left ? -26 : CANVAS_W + 26,
            y: baseY,
            baseY,
            vx: (left ? 1 : -1) * 92,
            kind,
            t: 0,
            amp: 26 + Math.random() * 28,
            freq: 1.7 + Math.random() * 1.2,
            phase: Math.random() * Math.PI * 2,
            slope: (Math.random() < 0.5 ? 1 : -1) * (16 + Math.random() * 20),
            r: 17
          });
          orbCool = (14 + Math.random() * 8) / getOrbRateMult(prof);
        }
        for (let i = 0; i < manaOrbs.length; i++) {
          const o = manaOrbs[i];
          o.t += clampedDt;
          o.x += o.vx * clampedDt;
          if (o.kind === 'sine') {
            o.y = o.baseY + Math.sin(o.t * o.freq + o.phase) * o.amp;
          } else if (o.kind === 'arc') {
            const p = Math.max(0, Math.min(1, o.x / CANVAS_W));
            o.y = o.baseY - Math.sin(p * Math.PI) * (o.amp + 20);
          } else {
            o.y = Math.max(95, Math.min(340, o.baseY + o.t * o.slope));
          }
        }
        manaOrbs = manaOrbs.filter((o) => o.x > -48 && o.x < CANVAS_W + 48);
      }

      const stepMs = (clampedDt * 1000) / 2;
      Matter.Engine.update(engine, stepMs);
      Matter.Engine.update(engine, stepMs);

      let maxTiltSpeed = 0;
      for (let i = 0; i < settledBodies.length; i++) {
        const b = settledBodies[i];
        if (Math.abs(b.angularVelocity) > maxTiltSpeed) maxTiltSpeed = Math.abs(b.angularVelocity);
        if (!b.isStatic && b.brickMode !== 'ice' && b.speed < 0.35 && Math.abs(b.angle) < 0.14) {
          Matter.Body.setVelocity(b, { x: b.velocity.x * 0.72, y: b.velocity.y });
          Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.7);
        } else if (!b.isStatic && b.speed < 0.1 && Math.abs(b.angularVelocity) < 0.01) {
          Matter.Body.setAngularVelocity(b, b.angularVelocity * 0.82);
        }
      }
      if (maxTiltSpeed > 0.075 && wizardState.timer <= 0) {
        wizardState.mood = 'shock';
        wizardState.timer = 0.4;
      }

      // Падение кирпича за край — минус 1 флаг
      for (let i = settledBodies.length - 1; i >= 0; i--) {
        const b = settledBodies[i];
        if (b.position.y > 160) {
          spawnParticles(b.position.x, 60, '#F43F5E', 14, 3.4);
          removeBodyAndConstraints(b);
          if (gameStatus === 'playing') {
            runStats.drops += 1;
            lives = Math.max(0, lives - 1);
            screenShake = 8;
            wizardState.mood = 'shock';
            wizardState.timer = 1.1;
            Sound.loseLife();
            showToast(`Фигура упала! Осталось флагов: ${lives}`, 'error');
            updateBricksHUD();
            syncBricksTelemetry(true);
            if (lives <= 0) finishLocalRun('lives');
          }
        }
      }

      // Высота стабильной кладки в метрах (1 блок = 20м)
      let stableTopY = 0;
      for (let i = 0; i < settledBodies.length; i++) {
        const b = settledBodies[i];
        if ((b.isStatic || b.speed < 1.1) && b.bounds.min.y < stableTopY) {
          stableTopY = b.bounds.min.y;
        }
      }
      currentHeight = Math.max(0, (-stableTopY / BLOCK_SIZE) * METERS_PER_BLOCK);
      if (currentHeight > maxHeight) {
        maxHeight = currentHeight;
        checkLesson1ProgressLive();
      }
      updateScore();

      // Проверка достижения нового рубежа (300, 600, 1000, 1250, 1500...)
      if (gameStatus === 'playing' && currentHeight >= nextMilestone) {
        triggerMilestonePetrification(nextMilestone);
      }

      if (gameStatus === 'playing' && maxHeight >= nextRubyAt) {
        nextRubyAt = maxHeight + 360;
        if (Math.random() < 0.45) applyIncomingModifier('ruby', false);
      }
      if (gameStatus === 'playing') maybeNamedBoss();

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

      if (!activePiece && gameStatus === 'playing') {
        spawnDelayTimer -= clampedDt;
        if (spawnDelayTimer <= 0) spawnNextPiece();
      }

      // Плавное падение, подъём фигуры в самый верх при заклинании и отзывчивое ускорение
      if (activePiece && gameStatus === 'playing') {
        if (activePiece.lifting) {
          // Фигура стремительно взлетает в самый верх и только там применяется заклинание!
          activePiece.y -= 760 * clampedDt;
          if (Math.random() < 0.7) {
            spawnParticles(activePiece.x, activePiece.y + 12, '#E9D5FF', 2, 1.4);
          }
          if (activePiece.y <= activePiece.liftTargetY) {
            activePiece.y = activePiece.liftTargetY;
            activePiece.lifting = false;
            activePiece.hoverPause = 0.36;
            const pendingId = activePiece.pendingSpell;
            const pendingLv = activePiece.pendingSpellLv || 1;
            activePiece.pendingSpell = null;
            if (pendingId) executeSpellEffect(pendingId, pendingLv);
          }
        } else {
          if (activePiece.fog) activePiece.fogAge += clampedDt;
          stepHawks(clampedDt);

          // Еле заметный снос падающей фигуры от ветра на высоте (не двигает стоящие блоки)
          if (activeWindDrift !== 0 && !activePiece.hoverPause) {
            const driftX = activePiece.x + activeWindDrift * clampedDt;
            if (driftX >= -165 && driftX <= 165 && !collidesWithWorld(driftX, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
              activePiece.x = driftX;
            }
          }

          if (activePiece.hoverPause > 0) {
            activePiece.hoverPause = Math.max(0, activePiece.hoverPause - clampedDt);
          } else {
            let baseSpeed = 52;
            if (fastFallTimer > 0 || activePiece.rush) baseSpeed = 112; // Резвый Роман ускоряет фигуры
            if (activePiece.hawked) baseSpeed = 135;
            if (balloonsTimer > 0 && !activePiece.rush && !activePiece.hawked) baseSpeed = 30;
            let fallSpeed = baseSpeed;
            if (softDropHeld || activePiece.fastDrop) {
              fallSpeed = Math.max(baseSpeed * 2.4, 290); // быстрый плавный спуск (~5.5× от базы)
            }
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
        }
      }

      const topY = computeTowerTopY();
      const desiredCamY = Math.min(0, topY + 230);
      cameraY += (desiredCamY - cameraY) * Math.min(1, clampedDt * 4.2);

      // Волшебник перелетает на противоположную от фигуры сторону
      const desiredWizX = activePiece ? (activePiece.x < -20 ? 146 : (activePiece.x > 20 ? -146 : wizardState.x)) : 146;
      wizardState.x += (desiredWizX - wizardState.x) * Math.min(1, clampedDt * 3.0);
      wizardState.y += ((cameraY - 125) - wizardState.y) * Math.min(1, clampedDt * 3.5);
      if (wizardState.timer > 0) {
        wizardState.timer -= clampedDt;
        if (wizardState.timer <= 0) wizardState.mood = 'happy';
      }
      if (wizardState.castGlow > 0) wizardState.castGlow = Math.max(0, wizardState.castGlow - clampedDt * 1.4);

      for (let i = 0; i < floatingPlatforms.length; i++) {
        if (floatingPlatforms[i].pop < 1) {
          floatingPlatforms[i].pop = Math.min(1, floatingPlatforms[i].pop + clampedDt * 4.5);
        }
      }

      if (activeBoss.castFlash > 0) activeBoss.castFlash = Math.max(0, activeBoss.castFlash - clampedDt * 2.2);
      if (activeBoss.state === 'waiting') {
        activeBoss.visible = Math.min(1, activeBoss.visible + clampedDt * 2.8);
        activeBoss.x = -142 - (1 - activeBoss.visible) * 120;
        activeBoss.y += ((cameraY - 210) - activeBoss.y) * Math.min(1, clampedDt * 3.2);
        activeBoss.delayTimer -= clampedDt;
        if (activeBoss.delayTimer <= 0) {
          activeBoss.state = 'casting';
          if (activePiece && !activePiece.bossHit && activePiece.y < computeTowerTopY() - BLOCK_SIZE * 2) {
            applyBossToPiece();
          }
        }
      } else if (activeBoss.state === 'casting') {
        activeBoss.visible = Math.min(1, activeBoss.visible + clampedDt * 3.2);
        activeBoss.x = -142 - (1 - activeBoss.visible) * 120;
        activeBoss.y += ((cameraY - 210) - activeBoss.y) * Math.min(1, clampedDt * 3.2);
        if (bossQueue.length === 0) {
          activeBoss.lingerTimer -= clampedDt;
          if (activeBoss.lingerTimer <= 0) {
            activeBoss.state = 'leaving';
            runStats.bossesHandled += 1;
            if (!hasRival && prof.campaign.currentLesson === 2) {
              prof.campaign.lesson2Bosses = (prof.campaign.lesson2Bosses || 0) + 1;
              saveAcademyProfile();
            }
            checkLesson1ProgressLive();
          }
        }
      } else if (activeBoss.state === 'leaving') {
        activeBoss.visible = Math.max(0, activeBoss.visible - clampedDt * 2.4);
        activeBoss.x = -142 - (1 - activeBoss.visible) * 130;
        activeBoss.y += ((cameraY - 220) - activeBoss.y) * Math.min(1, clampedDt * 2.5);
        if (activeBoss.visible <= 0.01) {
          activeBoss.state = 'idle';
          activeBoss.id = null;
        }
      } else if (activeBoss.state === 'charred') {
        // Обгоревший в пепле босс улетает, крутясь, и оставляет чёрный шлейф пепла и дыма
        activeBoss.charTimer -= clampedDt;
        activeBoss.x += activeBoss.vx * clampedDt;
        activeBoss.y += activeBoss.vy * clampedDt;
        activeBoss.vy += 170 * clampedDt;
        activeBoss.rot -= 6.5 * clampedDt;
        if (Math.random() < 0.75) {
          particles.push({
            x: activeBoss.x + (Math.random() - 0.5) * 18,
            y: activeBoss.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.6 - Math.random() * 1.2,
            life: 0.9,
            size: 3 + Math.random() * 4.5,
            color: Math.random() < 0.18 ? '#F97316' : (Math.random() < 0.5 ? '#111827' : '#374151')
          });
        }
        if (activeBoss.charTimer <= 0 || activeBoss.x < -290) {
          activeBoss.state = 'idle';
          activeBoss.visible = 0;
          activeBoss.id = null;
        }
      } else {
        activeBoss.visible = 0;
      }

      clouds.forEach((c) => { c.x += c.speed * clampedDt; if (c.x > 280) c.x = -280; });
      if (photoFlashTimer > 0) photoFlashTimer = Math.max(0, photoFlashTimer - clampedDt);
      birds.forEach((b) => {
        b.x += b.dir * b.speed * clampedDt;
        b.phase += clampedDt * 9;
        if (b.x > 250) { b.dir = -1; b.y = cameraY - 110 - Math.random() * 320; }
        if (b.x < -250) { b.dir = 1; b.y = cameraY - 110 - Math.random() * 320; }
        if (b.y > cameraY + 30 || b.y < cameraY - 520) {
          b.y = cameraY - 120 - Math.random() * 300;
        }
      });

      if (snowTimer > 0) {
        snowflakes.forEach((sf) => {
          sf.y += sf.vy * clampedDt;
          sf.x += Math.sin(animClock * 2 + sf.phase) * 18 * clampedDt;
          if (sf.y > CANVAS_H + 8) { sf.y = -8; sf.x = Math.random() * CANVAS_W; }
        });
      }
      if (currentHeight >= 350 || windTimer > 0) {
        const wDir = windTimer > 0 ? windDir : 1;
        const wBoost = windTimer > 0 ? 1.8 : 0.7;
        windSpecks.forEach((sp) => {
          sp.x += wDir * sp.spd * wBoost * clampedDt;
          if (sp.x > CANVAS_W + 10) sp.x = -10;
          if (sp.x < -10) sp.x = CANVAS_W + 10;
        });
      }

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
    // BOSSES (АКТИВНЫ 3 БОССА: РЕЗВЫЙ РОМАН, БОЛЬШОЙ БОРИС, СНЕЖНЫЙ ЛЕОНИД)
    // Невидимый Сергей и Ястреб Яков будут добавлены в следующем обновлении
    // =====================================================================
    const ACTIVE_BOSS_IDS = ['boris', 'roman', 'leonid', 'sergey', 'yakov'];
    const NAMED_BOSSES = {
      boris: { name: 'Большой Борис', line: 'увеличивает падающие фигуры', trick: 'giant', hood: '#16A34A', robe: '#14532D', staff: 'fork', badge: '🪨' },
      roman: { name: 'Резвый Роман', line: 'ускоряет движение фигур', trick: 'fast', hood: '#65A30D', robe: '#3F6212', staff: 'wood', badge: '⏩' },
      leonid: { name: 'Ледяной Леонид', line: 'делает фигуры ледяными', trick: 'ice', hood: '#3B82F6', robe: '#1D4ED8', staff: 'candy', badge: '❄️' },
      sergey: { name: 'Скрытный Сергей', line: 'прячет падающие фигуры в тумане', trick: 'fog', hood: '#6D28D9', robe: '#4C1D95', staff: 'wood', badge: '👻' },
      yakov: { name: 'Яков Ястреб', line: 'натравливает птиц на фигуры', trick: 'hawk', hood: '#B45309', robe: '#78350F', staff: 'fork', badge: '🦅' }
    };
    function getBossPoolForLesson(lid) {
      if (lid <= 1) return ['boris'];
      if (lid === 2) return ['boris', 'roman'];
      if (lid === 3) return ['boris', 'roman', 'leonid'];
      if (lid === 4) return ['boris', 'roman', 'leonid', 'sergey'];
      return ['boris', 'roman', 'leonid', 'sergey', 'yakov'];
    }

    function maybeNamedBoss() {
      if (activeBoss.state !== 'idle' || bossQueue.length > 0) return;
      if (maxHeight < nextBossAt) return;

      // В Уроке 1 первым прилетает Большой Борис, в Уроке 3 — Снежный Леонид, в Уроке 7 (для задания на 20 фигур) чаще прилетает Резвый Роман
      const curLid = getActiveLessonId();
      const forceBorisFirst = !hasRival && curLid === 1 && firstBossOfRun && !prof.campaign.completedLessons.includes(1);
      const forceLeonidFirst = !hasRival && curLid === 3 && firstBossOfRun && !prof.campaign.lesson3Done.includes('l3_ice_to_gold');
      const preferRomanL7 = !hasRival && curLid === 7 && !prof.campaign.lesson7Done.includes('l7_roman20') && (firstBossOfRun || Math.random() < 0.72);
      firstBossOfRun = false;
      const bossPool = getBossPoolForLesson(curLid);
      const id = forceBorisFirst ? 'boris' : (forceLeonidFirst ? 'leonid' : (preferRomanL7 ? 'roman' : bossPool[Math.floor(Math.random() * bossPool.length)]));
      lastBossId = id;
      bossAppearCount += 1;

      // Сначала 1–2 пакости, с каждым новым появлением всё больше (в Уроке 7 у Резвого Романа серии по 5–8 ускоренных фигур)
      const minTricks = (preferRomanL7 && id === 'roman') ? 5 : Math.min(5, bossAppearCount);
      const maxTricks = (preferRomanL7 && id === 'roman') ? 8 : Math.min(6, bossAppearCount + 1);
      const tricksCount = Math.min(maxTricks, minTricks + Math.floor(Math.random() * (maxTricks - minTricks + 1)));
      bossLast[id] = tricksCount;

      const meta = NAMED_BOSSES[id];
      activeBoss.id = id;
      activeBoss.state = 'waiting';
      activeBoss.visible = 0.05;
      activeBoss.delayTimer = 3.2; // Босс сначала вылетает и чуть ждёт (~3.2с), давая шанс сбить его молнией
      activeBoss.lingerTimer = 2.0;
      activeBoss.x = -260;
      activeBoss.y = cameraY - 210;
      activeBoss.vx = 0;
      activeBoss.vy = 0;
      activeBoss.rot = 0;
      activeBoss.castFlash = 0;

      for (let i = 0; i < tricksCount; i++) bossQueue.push({ trick: meta.trick, n: 1 });
      const word = tricksCount === 1 ? 'пакость' : (tricksCount <= 4 ? 'пакости' : 'пакостей');
      const bossIntro = forceBorisFirst
        ? `😈 Большой Борис: «Думаешь, построишь башню выше моей? Никогда!» (${tricksCount} ${word})`
        : forceLeonidFirst
        ? `😈 Снежный Леонид: «Никто не построит высокую башню, если фигуры изо льда!» (${tricksCount} ${word})`
        : `😈 ${meta.name} (${tricksCount} ${word}): ${meta.line}!`;
      showModifierBanner(bossIntro, 'curse');
      Sound.loseLife();
      if (!hasRival && prof.campaign.currentLesson === 2 && !prof.campaign.lesson2BossTipDone && mentorStep === 0) {
        advanceMentorStep(7);
      }

      nextBossAt = maxHeight + 200 + Math.floor(Math.random() * 51);
    }

    function applyBossToPiece() {
      if (!activePiece || !bossQueue.length || activeBoss.state !== 'casting') return;
      const job = bossQueue.shift();
      if (!job) return;
      activePiece.bossHit = true;
      activeBoss.lingerTimer = 2.2;
      activeBoss.castFlash = 1.0;

      if (shieldTimer > 0) {
        showModifierBanner('🛡️ Купол отразил атаку босса!', 'bonus');
        return;
      }
      if (job.trick === 'giant') {
        activePiece.mode = 'giant';
        lightningBolts.push({ x: activePiece.x, y: activePiece.y, life: 0.9, color: '#FEF08A' });
        activePiece.y = Math.min(activePiece.y, cameraY - 470);
        let guard = 0;
        while (guard < 12 && collidesWithWorld(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode)) {
          activePiece.y -= BLOCK_SIZE * 0.6;
          guard++;
        }
        addFloatingText(activePiece.x, activePiece.y, '🪨 Большой Борис!', '#FDE68A');
      } else if (job.trick === 'fast') {
        activePiece.rush = true;
        addFloatingText(activePiece.x, activePiece.y, '⏩ Резвый Роман!', '#FDBA74');
      } else if (job.trick === 'ice') {
        activePiece.mode = 'ice';
        snowTimer = Math.max(snowTimer, 9);
        addFloatingText(activePiece.x, activePiece.y, '❄️ Снежный Леонид!', '#BAE6FD');
      } else if (job.trick === 'fog') {
        activePiece.fog = true;
        activePiece.fogAge = 0;
        addFloatingText(activePiece.x, activePiece.y, '👻 Скрытный Сергей!', '#DDD6FE');
      } else if (job.trick === 'hawk') {
        launchHawks(1);
        addFloatingText(activePiece.x, activePiece.y, '🦅 Яков Ястреб!', '#FDE68A');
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
        h.vx = (dx / d) * 145;
        h.vy = (dy / d) * 145;
        if (d < BLOCK_SIZE * 1.15) {
          activePiece.hawked = true;
          activePiece.rush = true;
          screenShake = 6;
          showModifierBanner('🦅 Птица задела фигуру!', 'curse');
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
      if (level >= 4) {
        // Уровень 4: каменеет ВСЯ башня!
        settledBodies.forEach((b) => {
          if (b === origin || b.isStatic) return;
          b.brickMode = 'cement';
          Matter.Body.setVelocity(b, { x: 0, y: 0 });
          Matter.Body.setAngularVelocity(b, 0);
          Matter.Body.setStatic(b, true);
        });
        return;
      }
      // Ур.1 -> 1 (только сама фигура), Ур.2 -> 3 (+2 соседа), Ур.3 -> 7 (+6 соседей)
      const want = level <= 1 ? 0 : (level === 2 ? 2 : 6);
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
        Matter.Body.setVelocity(item.b, { x: 0, y: 0 });
        Matter.Body.setAngularVelocity(item.b, 0);
        Matter.Body.setStatic(item.b, true);
      });
    }

    // =====================================================================
    // CANVAS RENDERING (AUTHENTIC 99 BRICKS ART + ON-CANVAS FLAGS & DIAMONDS)
    // =====================================================================
    function drawFluffyCloud(x, y, s, dark = false) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(s, s);
      ctx.fillStyle = dark ? '#1E2235' : 'rgba(255,255,255,0.92)';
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

      ctx.fillStyle = robe.tunic;
      ctx.strokeStyle = '#1E1B2E';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-15, 4, 30, 18, 7);
      ctx.fill();
      ctx.stroke();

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

      // Надетый головной убор (шляпа волшебника из магазина)
      const hat = ACADEMY_CATALOG.hats.find((h) => h.id === prof.equippedHat);
      if (hat && hat.style !== 'none') {
        ctx.save();
        ctx.translate(0, -17);
        if (hat.style === 'cone' || hat.style === 'star') {
          ctx.fillStyle = hat.color;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 2, 19, 4.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-12, 1);
          ctx.quadraticCurveTo(-2, -16, 4, -25);
          ctx.quadraticCurveTo(8, -12, 12, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = hat.band;
          ctx.fillRect(-10, -3.5, 20, 3.5);
          if (hat.style === 'star') {
            ctx.fillStyle = '#FEF08A';
            ctx.beginPath(); ctx.arc(1, -11, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(-4, -7, 1.4, 0, Math.PI * 2); ctx.fill();
          }
        } else if (hat.style === 'tophat') {
          ctx.fillStyle = hat.color;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 2, 18, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(-11, -18, 22, 20, 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = hat.band;
          ctx.fillRect(-11, -4, 22, 4);
        } else if (hat.style === 'crown') {
          ctx.fillStyle = hat.color;
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-12, 2);
          ctx.lineTo(-14, -12);
          ctx.lineTo(-5, -5);
          ctx.lineTo(0, -15);
          ctx.lineTo(5, -5);
          ctx.lineTo(14, -12);
          ctx.lineTo(12, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#E11D48';
          ctx.beginPath(); ctx.arc(0, -4, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    function drawBossWizard() {
      bossScreenBox = null;
      if (activeBoss.state === 'idle' || (activeBoss.state !== 'charred' && activeBoss.visible < 0.02)) return;
      const meta = NAMED_BOSSES[activeBoss.id] || NAMED_BOSSES.roman;
      const isCharred = activeBoss.state === 'charred';
      const bob = isCharred ? 0 : Math.sin(animClock * 4.0) * 5;
      const bx = activeBoss.x;
      const by = activeBoss.y + bob;

      if (isBossZapAvailable()) {
        bossScreenBox = { x: CANVAS_W / 2 + bx, y: GROUND_SCREEN_Y - cameraY + by, r: 34 };
      }

      ctx.save();
      ctx.translate(bx, by);
      if (isCharred) ctx.rotate(activeBoss.rot);
      const scale = meta.trick === 'giant' ? 0.94 : 0.84;
      ctx.scale(scale, scale);

      drawFluffyCloud(0, 22, 0.94, true);

      // Посох босса (у Леонида — полосатая трость, у Большого Бориса — вилка/трезубец)
      ctx.save();
      ctx.translate(17, 2);
      ctx.rotate(activeBoss.castFlash > 0.1 ? 0.28 : 0.08);
      if (isCharred) {
        ctx.strokeStyle = '#111827';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 14); ctx.lineTo(2, -22); ctx.stroke();
      } else if (meta.staff === 'candy') {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 4.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(0, -18);
        ctx.arc(5, -18, 5, Math.PI, 0);
        ctx.stroke();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(0, -18);
        ctx.arc(5, -18, 5, Math.PI, 0);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (meta.staff === 'fork') {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 3.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 14); ctx.lineTo(0, -18);
        ctx.moveTo(-6, -18); ctx.lineTo(6, -18);
        ctx.moveTo(-6, -18); ctx.lineTo(-6, -27);
        ctx.moveTo(0, -18); ctx.lineTo(0, -28);
        ctx.moveTo(6, -18); ctx.lineTo(6, -27);
        ctx.stroke();
      } else {
        ctx.strokeStyle = '#92400E';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 14);
        ctx.lineTo(2, -24);
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(2, -27, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Капюшон / тело (после удара молнией — обугленный чёрный в пепле!)
      ctx.fillStyle = isCharred ? '#111827' : meta.hood;
      ctx.strokeStyle = isCharred ? '#030712' : meta.robe;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -3, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isCharred) {
        ctx.fillStyle = '#374151';
        ctx.beginPath();
        ctx.arc(-6, -9, 4, 0, Math.PI * 2);
        ctx.arc(8, 3, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = isCharred ? '#1F2937' : '#FDBA8C';
      ctx.beginPath();
      ctx.ellipse(3, -4, 10, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isCharred) {
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-2, -8); ctx.lineTo(2, -4); ctx.moveTo(2, -8); ctx.lineTo(-2, -4);
        ctx.moveTo(5, -8); ctx.lineTo(9, -4); ctx.moveTo(9, -8); ctx.lineTo(5, -4);
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath(); ctx.arc(3.5, 1.5, 2.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = '#1E1B2E';
        ctx.beginPath();
        ctx.arc(0, -6, 1.8, 0, Math.PI * 2);
        ctx.arc(6.5, -6, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#1E1B2E';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-2, -10); ctx.lineTo(2.5, -8.5);
        ctx.moveTo(8.5, -10); ctx.lineTo(4.5, -8.5);
        ctx.stroke();
      }

      if (!isCharred && (activeBoss.state === 'waiting' || bossQueue.length > 0)) {
        ctx.save();
        ctx.translate(0, -30);
        ctx.fillStyle = activeBoss.state === 'waiting' ? 'rgba(250, 204, 21, 0.94)' : 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = activeBoss.state === 'waiting' ? '#78350F' : '#F43F5E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-20, -9, 40, 17, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = activeBoss.state === 'waiting' ? '#1E1B2E' : '#FDE047';
        ctx.font = 'bold 10px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(activeBoss.state === 'waiting' ? '⚡...' : `×${bossQueue.length}`, 0, -0.5);
        ctx.restore();
      }

      ctx.restore();
    }

    // Отрисовка парящих платформ заклинания «Лакомый кусочек» (Ур. 1, Ур. 2, Ур. 3 крыша)
    function drawFloatingPlatforms() {
      for (let i = 0; i < floatingPlatforms.length; i++) {
        const fp = floatingPlatforms[i];
        const s = 0.25 + 0.75 * fp.pop;
        ctx.save();
        ctx.translate(fp.x, fp.y);
        ctx.scale(s, s);

        const hw = fp.w / 2;
        const hh = fp.h / 2;

        if (fp.level === 3) {
          // Уровень 3: Замковая крыша-терраса с башенкой и шпилем с наружного края
          const side = fp.spireSide || -1;
          const tx = side * (hw + 12);
          ctx.fillStyle = '#9A8892';
          ctx.strokeStyle = '#1E1B2E';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(tx - 11, -24, 22, 34, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(tx - 4, -14, 8, 10);
          ctx.strokeStyle = '#E2E8F0';
          ctx.lineWidth = 1;
          ctx.strokeRect(tx - 4, -14, 8, 10);
          ctx.fillStyle = '#B91C1C';
          ctx.strokeStyle = '#450A0A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(tx - 15, -24);
          ctx.lineTo(tx, -46);
          ctx.lineTo(tx + 15, -24);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = '#78350F';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(tx, -46); ctx.lineTo(tx, -56); ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.beginPath(); ctx.moveTo(tx, -56); ctx.lineTo(tx + 9, -52.5); ctx.lineTo(tx, -49); ctx.closePath(); ctx.fill();

          ctx.fillStyle = '#574B56';
          ctx.strokeStyle = '#1E1B2E';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-hw + 8, hh);
          ctx.lineTo(hw - 8, hh);
          ctx.lineTo(hw - 20, hh + 12);
          ctx.lineTo(-hw + 20, hh + 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (fp.level === 2) {
          ctx.fillStyle = '#78350F';
          ctx.strokeStyle = '#27170A';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-hw + 12, hh, 12, 7);
          ctx.strokeRect(-hw + 12, hh, 12, 7);
          ctx.fillRect(hw - 24, hh, 12, 7);
          ctx.strokeRect(hw - 24, hh, 12, 7);
        }

        const g = ctx.createLinearGradient(0, -hh, 0, hh);
        g.addColorStop(0, '#B09FA8');
        g.addColorStop(1, '#5F515E');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#1E1B2E';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, fp.w, fp.h, [4, 4, 3, 3]);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-hw + 2, 2); ctx.lineTo(hw - 2, 2);
        for (let sx = -hw + 24; sx < hw - 8; sx += 24) {
          ctx.moveTo(sx, -hh + 6); ctx.lineTo(sx, hh);
        }
        ctx.stroke();

        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-hw + 1.5, -hh + 1, fp.w - 3, 5.5);
        ctx.fillStyle = '#86EFAC';
        ctx.fillRect(-hw + 4, -hh + 1.5, fp.w - 8, 2);

        ctx.restore();
      }
    }

    function drawStonePedestal() {
      const pw = pedestalWidth;
      const ph = PEDESTAL_H;

      const stoneGrad = ctx.createLinearGradient(0, 0, 0, ph + 80);
      stoneGrad.addColorStop(0, '#9A8892');
      stoneGrad.addColorStop(0.35, '#6B5C6A');
      stoneGrad.addColorStop(1, '#372E3A');
      ctx.fillStyle = stoneGrad;
      ctx.strokeStyle = '#1E1B2E';
      ctx.lineWidth = 2.4;

      ctx.beginPath();
      ctx.roundRect(-pw / 2, 0, pw, ph, [5, 5, 0, 0]);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
      ctx.lineWidth = 1.2;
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

      // Дверь домика
      ctx.fillStyle = '#854D27';
      ctx.strokeStyle = '#2B180A';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(8, ph);
      ctx.lineTo(8, 42);
      ctx.arc(24, 42, 16, Math.PI, 0);
      ctx.lineTo(40, ph);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Окошко
      ctx.fillStyle = '#581C87';
      ctx.fillRect(-44, 34, 24, 20);
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1.4;
      ctx.strokeRect(-44, 34, 24, 20);

      // Зелёная крыша-площадка
      ctx.fillStyle = '#22C55E';
      ctx.fillRect(-pw / 2 + 2, 0, pw - 4, 6);
      ctx.fillStyle = '#86EFAC';
      ctx.fillRect(-pw / 2 + 5, 1, pw - 10, 2);
    }

    function drawStylizedBrickPart(x, y, angle, size, theme, mode, hasIvy, petrifiedTier) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      const s = size - 1.0;

      if (petrifiedTier) {
        // Окаменевшие ярусы башни — светло-каменная палитра с лёгким оттенком исходного блока
        ctx.fillStyle = '#D6D3CD';
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 2.5); ctx.fill();
        ctx.fillStyle = theme.light;
        ctx.globalAlpha = 0.25;
        ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, s - 4);
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#F5F5F4';
        ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 3);
        ctx.strokeStyle = '#44403C';
        ctx.lineWidth = 1.7;
        ctx.strokeRect(-s / 2, -s / 2, s, s);
      } else if (mode === 'ice') {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.5); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.beginPath(); ctx.moveTo(-s / 2 + 3, -s / 2 + 3); ctx.lineTo(s / 2 - 5, -s / 2 + 3); ctx.lineTo(-s / 2 + 3, s / 2 - 5); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0284C7'; ctx.lineWidth = 1.6; ctx.strokeRect(-s / 2 + 0.8, -s / 2 + 0.8, s - 1.6, s - 1.6);
      } else if (mode === 'cement' || mode === 'giant_cement' || mode === 'tiny_cement') {
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 2.5); ctx.fill();
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(-s / 2 + 2, -s / 2 + 2, s - 4, 4);
        ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 1.8; ctx.strokeRect(-s / 2, -s / 2, s, s);
      } else if (mode === 'gold' || mode === 'emerald' || mode === 'sapphire') {
        const cTop = mode === 'emerald' ? '#BBF7D0' : (mode === 'sapphire' ? '#FECACA' : '#FEF08A');
        const cMid = mode === 'emerald' ? '#22C55E' : (mode === 'sapphire' ? '#EF4444' : '#FACC15');
        const cBot = mode === 'emerald' ? '#15803D' : (mode === 'sapphire' ? '#991B1B' : '#B45309');
        const cStr = mode === 'emerald' ? '#052E16' : (mode === 'sapphire' ? '#450A0A' : '#78350F');
        const gg = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
        gg.addColorStop(0, cTop);
        gg.addColorStop(0.48, cMid);
        gg.addColorStop(1, cBot);
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.5); ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillRect(-s / 2 + 2.5, -s / 2 + 2, s - 5, 3.5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(-s / 4, -s / 2 + 2);
        ctx.lineTo(s / 6, -s / 2 + 2);
        ctx.lineTo(-s / 2 + 2, s / 6);
        ctx.lineTo(-s / 2 + 2, -s / 4);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = cStr;
        ctx.lineWidth = 1.9;
        ctx.strokeRect(-s / 2 + 0.5, -s / 2 + 0.5, s - 1, s - 1);
      } else if (mode === 'ruby') {
        ctx.fillStyle = '#E11D48';
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 4); ctx.fill();
        ctx.fillStyle = '#FDA4AF';
        ctx.beginPath(); ctx.moveTo(0, -s / 3); ctx.lineTo(s / 3, 0); ctx.lineTo(0, s / 3); ctx.lineTo(-s / 3, 0); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 1.8; ctx.strokeRect(-s / 2 + 0.5, -s / 2 + 0.5, s - 1, s - 1);
      } else {
        const bg = ctx.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
        bg.addColorStop(0, theme.light);
        bg.addColorStop(0.28, theme.fill);
        bg.addColorStop(1, theme.dark);
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.42)';
        ctx.fillRect(-s / 2 + 2.2, -s / 2 + 2, s - 4.4, 3.6);
        ctx.fillStyle = 'rgba(0,0,0,0.16)';
        ctx.fillRect(-s / 2 + 2, s / 2 - 4.2, s - 4, 2.6);
        ctx.strokeStyle = '#1E1B2E'; ctx.lineWidth = 1.9;
        ctx.beginPath(); ctx.roundRect(-s / 2, -s / 2, s, s, 3.2); ctx.stroke();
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
        const pulse = 1 + Math.sin(animClock * 6) * 0.08;
        const r = o.r * pulse;
        ctx.save();
        ctx.fillStyle = 'rgba(168, 85, 247, 0.28)';
        ctx.beginPath();
        ctx.arc(o.x, o.y, r + 7, 0, Math.PI * 2);
        ctx.fill();

        const g = ctx.createRadialGradient(o.x - r * 0.3, o.y - r * 0.35, 2, o.x, o.y, r);
        g.addColorStop(0, '#FDF4FF');
        g.addColorStop(0.45, '#A855F7');
        g.addColorStop(1, '#3B0764');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FDE047';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✦', o.x, o.y + 0.5);
        ctx.restore();
      });
    }

    // Отрисовка аутентичного HUD прямо на холсте (как в видео: флаги слева, ромб фигуры, фиолетовый ромб маны и ромбы заклинаний)
    function drawOnCanvasHUD() {
      // 1. Слева вверху — ромб следующей фигуры
      const nx = 44, ny = 56, nr = 24;
      ctx.save();
      ctx.translate(nx, ny);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#C98A55';
      ctx.strokeStyle = '#5C3614';
      ctx.lineWidth = 2.5;
      ctx.fillRect(-nr, -nr, nr * 2, nr * 2);
      ctx.strokeRect(-nr, -nr, nr * 2, nr * 2);
      ctx.restore();

      if (nextShapeKey) {
        const sh = TETROMINOES[nextShapeKey];
        const sz = nextSpecialMode === 'giant' ? 9.5 : 8.2;
        const fill =
          nextSpecialMode === 'ice' ? '#BAE6FD' :
          nextSpecialMode === 'cement' ? '#94A3B8' :
          nextSpecialMode === 'gold' ? '#FACC15' :
          nextSpecialMode === 'ruby' ? '#F43F5E' :
          sh.fill;
        sh.cells.forEach(([ox, oy]) => {
          ctx.fillStyle = fill;
          ctx.strokeStyle = '#1E1B2E';
          ctx.lineWidth = 1.2;
          ctx.fillRect(nx + ox * sz - sz / 2, ny + oy * sz - sz / 2, sz - 0.8, sz - 0.8);
          ctx.strokeRect(nx + ox * sz - sz / 2, ny + oy * sz - sz / 2, sz - 0.8, sz - 0.8);
        });
      }

      // 2. Справа вверху — фиолетовый ромб маны с целым числом
      const mx = CANVAS_W - 44, my = 56, mr = 24;
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(Math.PI / 4);
      const mg = ctx.createLinearGradient(-mr, -mr, mr, mr);
      mg.addColorStop(0, '#A855F7');
      mg.addColorStop(1, '#581C87');
      ctx.fillStyle = mg;
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.6;
      ctx.fillRect(-mr, -mr, mr * 2, mr * 2);
      ctx.strokeRect(-mr, -mr, mr * 2, mr * 2);
      ctx.restore();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 19px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(mana), mx, my + 1);

      // 3. ОДИН ромб активного заклинания справа под маной (меняется при подборе летающей сферы!)
      canvasSpellHits = [];
      const activeSp = ACADEMY_CATALOG.spells.find((s) => s.id === currentSpellId) || ACADEMY_CATALOG.spells[0];
      if (activeSp) {
        const sx = CANVAS_W - 36;
        const sy = 126;
        const sr = 20;
        const isFree = activeSp.id === 'lightning' && freeLightningLeft > 0;
        const ready = gameStatus === 'playing' && !paused && !(activePiece && activePiece.lifting) && (isFree || mana >= getSpellCost(prof, activeSp.id));
        canvasSpellHits.push({ idx: 0, x: sx, y: sy, r: 26 });

        ctx.save();
        ctx.globalAlpha = ready ? 0.98 : 0.42;
        ctx.translate(sx, sy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = ready ? '#F8FAFC' : '#334155';
        ctx.strokeStyle = ready ? '#D97706' : '#475569';
        ctx.lineWidth = 2.4;
        ctx.fillRect(-sr, -sr, sr * 2, sr * 2);
        ctx.strokeRect(-sr, -sr, sr * 2, sr * 2);
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = ready ? 1 : 0.45;
        ctx.font = '18px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(activeSp.icon, sx, sy + 1);
        ctx.restore();
      }

      // 3B. Кнопка-ромб «Молния по боссу» (силуэт босса + молния) появляется справа, пока на экране босс!
      canvasBossZapHit = null;
      if (isBossZapAvailable()) {
        const zx = CANVAS_W - 36;
        const zy = 184;
        const zr = 19;
        const zapReady = gameStatus === 'playing' && !paused && (freeLightningLeft > 0 || mana >= 1);
        const pulse = zapReady ? 1 + Math.sin(animClock * 7) * 0.06 : 1;
        canvasBossZapHit = { x: zx, y: zy, r: 26 };

        ctx.save();
        ctx.translate(zx, zy);
        ctx.scale(pulse, pulse);
        ctx.globalAlpha = zapReady ? 0.98 : 0.45;
        ctx.rotate(Math.PI / 4);
        const zg = ctx.createLinearGradient(-zr, -zr, zr, zr);
        zg.addColorStop(0, zapReady ? '#FEF3C7' : '#334155');
        zg.addColorStop(1, zapReady ? '#F59E0B' : '#1E293B');
        ctx.fillStyle = zg;
        ctx.strokeStyle = zapReady ? '#7C2D12' : '#475569';
        ctx.lineWidth = 2.4;
        ctx.fillRect(-zr, -zr, zr * 2, zr * 2);
        ctx.strokeRect(-zr, -zr, zr * 2, zr * 2);
        ctx.restore();

        // Векторный силуэт человечка-босса + молния поверх
        ctx.save();
        ctx.translate(zx, zy);
        ctx.globalAlpha = zapReady ? 1 : 0.5;
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.arc(-4, -3, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-11, 10);
        ctx.quadraticCurveTo(-4, 1, 3, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#38BDF8';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(7, -12);
        ctx.lineTo(1, -2);
        ctx.lineTo(6, -2);
        ctx.lineTo(0, 10);
        ctx.lineTo(11, -3);
        ctx.lineTo(6, -3);
        ctx.lineTo(11, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // 4. Значок тёмной магии слева, пока активен босс
      if (activeBoss.state !== 'idle' && activeBoss.state !== 'charred' && activeBoss.visible > 0.2) {
        const meta = NAMED_BOSSES[activeBoss.id] || NAMED_BOSSES.roman;
        const dx = 36, dy = 126, dr = 17;
        ctx.save();
        ctx.globalAlpha = activeBoss.visible * 0.95;
        ctx.translate(dx, dy);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = activeBoss.state === 'waiting' ? '#FACC15' : '#38BDF8';
        ctx.lineWidth = 2;
        ctx.fillRect(-dr, -dr, dr * 2, dr * 2);
        ctx.strokeRect(-dr, -dr, dr * 2, dr * 2);
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = activeBoss.visible;
        ctx.font = '15px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(meta.badge || '💀', dx, dy + 1);
        ctx.restore();
      }

      // 5. Деревянные флаги-жизни на левом краю экрана (3..5 штук)
      const maxL = getMaxLives(prof);
      const startFlagY = CANVAS_H - 46 - (maxL - 1) * 44;
      for (let i = 0; i < lives; i++) {
        const fy = startFlagY + i * 44;
        ctx.save();
        // Древко
        ctx.fillStyle = '#92400E';
        ctx.fillRect(0, fy - 16, 42, 4);
        ctx.strokeStyle = '#3E2209';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(0, fy - 16, 42, 4);
        // Вымпел-флажок
        ctx.fillStyle = '#EAB308';
        ctx.strokeStyle = '#451A03';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(4, fy - 12);
        ctx.lineTo(36, fy - 12);
        ctx.lineTo(36, fy + 6);
        ctx.lineTo(20, fy + 16);
        ctx.lineTo(4, fy + 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Сердечко на флажке
        ctx.fillStyle = '#E11D48';
        ctx.beginPath();
        ctx.moveTo(20, fy + 7);
        ctx.bezierCurveTo(11, fy + 1, 11, fy - 7, 16, fy - 7);
        ctx.bezierCurveTo(18.5, fy - 7, 20, fy - 4.5, 20, fy - 4.5);
        ctx.bezierCurveTo(20, fy - 4.5, 21.5, fy - 7, 24, fy - 7);
        ctx.bezierCurveTo(29, fy - 7, 29, fy + 1, 20, fy + 7);
        ctx.fill();
        ctx.restore();
      }

      // 6. Праздничная надпись при пересечении рубежа (Tower Level UP!)
      if (tierBannerTimer > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, tierBannerTimer);
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(38, 175, CANVAS_W - 76, 66, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 20px "Cormorant Garamond", Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tierBannerText, CANVAS_W / 2, 198);
        ctx.fillStyle = '#F8FAFC';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText(tierBannerSub, CANVAS_W / 2, 222);
        ctx.restore();
      }
    }

    function renderBricksCanvas() {
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      const altMeters = Math.max(0, (-cameraY / BLOCK_SIZE) * METERS_PER_BLOCK);
      const sky = getSkyColors(altMeters);

      // 1. Динамическое небо
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, sky.top);
      skyGrad.addColorStop(0.58, sky.mid);
      skyGrad.addColorStop(1, sky.bot);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // 2. Звёзды на большой высоте
      if (sky.starAlpha > 0.02) {
        stars.forEach((st) => {
          const tw = 0.55 + 0.45 * Math.sin(animClock * 2.5 + st.phase);
          ctx.fillStyle = `rgba(255, 250, 220, ${sky.starAlpha * tw})`;
          ctx.beginPath();
          ctx.arc(st.nx * CANVAS_W, st.ny * CANVAS_H, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      // 3. Радуга и горы внизу (параллакс)
      const mShift = Math.max(0, -cameraY * 0.28);
      const mBaseY = CANVAS_H + mShift + 10;
      if (mShift < 320) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - mShift / 320) * 0.55;
        ['#F43F5E', '#F97316', '#FACC15', '#22C55E', '#38BDF8', '#A855F7'].forEach((col, i) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(20, mBaseY - 40, 170 - i * 7, Math.PI * 1.15, Math.PI * 1.9);
          ctx.stroke();
        });
        ctx.restore();
      }
      const drawPeak = (px, w, h, cL, cR) => {
        ctx.fillStyle = cL;
        ctx.beginPath(); ctx.moveTo(px, mBaseY - h); ctx.lineTo(px - w / 2, mBaseY); ctx.lineTo(px, mBaseY); ctx.closePath(); ctx.fill();
        ctx.fillStyle = cR;
        ctx.beginPath(); ctx.moveTo(px, mBaseY - h); ctx.lineTo(px + w / 2, mBaseY); ctx.lineTo(px, mBaseY); ctx.closePath(); ctx.fill();
      };
      drawPeak(65, 200, 170, '#4A8E9C', '#2E5E6E');
      drawPeak(210, 230, 195, '#59A5B2', '#336C7B');
      drawPeak(345, 210, 180, '#3E9A84', '#266E5E');

      // Вход в мировые координаты
      ctx.save();
      const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
      const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
      ctx.translate(CANVAS_W / 2 + shakeX, GROUND_SCREEN_Y - cameraY + shakeY);

      // 4. Облака и птички
      clouds.forEach((c) => drawFluffyCloud(c.x, c.y + cameraY * (1 - c.parallax), c.s, false));
      birds.forEach((b) => drawBlueBird(b.x, b.y, b.dir, b.phase));

      // 5. Белая ромбовидная линия следующего рубежа (300м, 600м, 1000м, 1250м...)
      const mileY = -(nextMilestone / METERS_PER_BLOCK) * BLOCK_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (let rx = -192; rx <= 192; rx += 16) {
        ctx.beginPath();
        ctx.moveTo(rx, mileY - 5);
        ctx.lineTo(rx + 5, mileY);
        ctx.lineTo(rx, mileY + 5);
        ctx.lineTo(rx - 5, mileY);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
      ctx.font = 'bold 10px Inter, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(`Рубеж ${nextMilestone}м`, -190, mileY - 9);
      ctx.restore();

      // 6. Домик-фундамент и парящие платформы («Лакомый кусочек»)
      drawStonePedestal();
      drawFloatingPlatforms();

      // 7. Лианы плюща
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

      // 8. Поставленные физические кирпичи
      for (let i = 0; i < settledBodies.length; i++) {
        const body = settledBodies[i];
        const parts = body.parts.length > 1 ? body.parts.slice(1) : [body];
        for (let p = 0; p < parts.length; p++) {
          const part = parts[p];
          drawStylizedBrickPart(part.position.x, part.position.y, body.angle, body.blockSize || BLOCK_SIZE, body.brickTheme, body.brickMode, body.hasIvy, body.petrifiedTier);
        }
      }

      // 9. Падающая фигура + чистый вертикальный луч-направляющая (без прыгающей тени!)
      if (activePiece) {
        const theme = TETROMINOES[activePiece.shapeKey];
        const blocks = getPieceWorldBlocks(activePiece.x, activePiece.y, activePiece.shapeKey, activePiece.angleIndex, activePiece.mode);
        const sz = blocks[0].size;
        const minX = Math.min(...blocks.map((b) => b.x)) - sz / 2;
        const maxX = Math.max(...blocks.map((b) => b.x)) + sz / 2;
        const maxY = Math.max(...blocks.map((b) => b.y)) + sz / 2;
        const minY = Math.min(...blocks.map((b) => b.y)) - sz / 2;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.fillRect(minX, maxY, maxX - minX, Math.max(0, 0 - maxY));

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

        const fogAlpha = activePiece.fog ? Math.max(0.08, 0.9 - activePiece.fogAge * 0.52) * (0.35 + 0.65 * Math.abs(Math.sin(animClock * 7))) : 1;
        ctx.save();
        ctx.globalAlpha = fogAlpha;
        blocks.forEach((blk) => {
          drawStylizedBrickPart(blk.x, blk.y, 0, blk.size, theme, activePiece.mode, activePiece.armedVine, false);
        });
        ctx.restore();
      }

      // 10. Волшебник и Босс
      drawApprenticeWizard();
      drawBossWizard();

      // 11. Купол защиты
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

      // 12. Молнии, частицы, всплывающий текст, птицы
      lightningBolts.forEach((bolt) => {
        ctx.save();
        ctx.globalAlpha = Math.max(0, bolt.life);
        ctx.strokeStyle = bolt.color || '#E0F2FE';
        ctx.lineWidth = bolt.thick ? 5.5 : 3.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(bolt.x + 16, bolt.y - 250);
        ctx.lineTo(bolt.x - 16, bolt.y - 150);
        ctx.lineTo(bolt.x + 12, bolt.y - 75);
        ctx.lineTo(bolt.x, bolt.y);
        ctx.stroke();
        ctx.restore();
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

      // Экранные слои: снег (Снежный Леонид), лёгкие пылинки ветра, сферы маны и HUD
      if (snowTimer > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        snowflakes.forEach((sf) => {
          ctx.beginPath();
          ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
      if (currentHeight >= 350 || windTimer > 0) {
        ctx.save();
        ctx.fillStyle = windTimer > 0 ? 'rgba(255,255,255,0.48)' : 'rgba(15,23,42,0.18)';
        windSpecks.forEach((sp) => {
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }
      drawManaOrbs();
      drawOnCanvasHUD();
      if (photoFlashTimer > 0) {
        ctx.save();
        ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.85, photoFlashTimer * 2.4)})`;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
        ctx.restore();
      }
    }

    function loop(now) {
      if (destroyed) return;
      const dt = Math.max(0.001, (now - lastFrameTime) / 1000);
      lastFrameTime = now;
      stepSimulation(dt);
      renderBricksCanvas();
      rafId = requestAnimationFrame(loop);
    }

    // Клавиатура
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
        if (mentorStep === 3) advanceMentorStep(4);
      } else if (e.key === ' ' || e.code === 'Space') {
        triggerFastFall();
      } else if (e.key === '1' || e.key === 'e' || e.key === 'E' || e.key === 'у' || e.key === 'У') {
        castActiveSpell();
      } else if (e.key === 'b' || e.key === 'B' || e.key === 'и' || e.key === 'И') {
        if (isBossZapAvailable()) zapBossWithLightning();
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

    // Кнопки UI
    $('wa-pause-btn').onclick = () => { Sound.click(); setPaused(!paused); };
    const photoBtn = $('wa-photo-btn');
    if (photoBtn) photoBtn.onclick = () => takeTowerSnapshot();
    const endPhotoBtn = $('wa-end-photo-btn');
    if (endPhotoBtn) endPhotoBtn.onclick = () => takeTowerSnapshot();
    $('wa-resume-btn').onclick = () => { Sound.click(); setPaused(false); };
    $('wa-pause-shop-btn').onclick = () => { Sound.click(); openAcademyShop('spells'); };

    async function requestRematchOrReset() {
      Sound.click();
      if (isOnline && State.activeRoomCode) {
        await DB.transact('rooms', State.activeRoomCode, (cur) => {
          if (!cur) return {};
          let st = { targetHeight: 300, maxBricks: 99, winner: null, round: 1 };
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
    const lessonsBtn = $('wa-open-lessons-btn');
    if (lessonsBtn) lessonsBtn.onclick = () => { Sound.click(); openAcademyShop('lessons'); };
    const mentorSkipBtn = $('wa-mentor-skip');
    if (mentorSkipBtn) mentorSkipBtn.onclick = () => { Sound.click(); dismissMentor(); };
    $('wa-end-shop-btn').onclick = () => { Sound.click(); openAcademyShop('spells'); };
    $('wa-restart-btn').onclick = () => requestRematchOrReset();

    const zapBossBtn = $('btn-zap-boss');
    if (zapBossBtn) zapBossBtn.onclick = zapBossWithLightning;
    const curseBtn = $('spell-curse');
    if (curseBtn) curseBtn.onclick = castDarkCurse;

    // Pointer Events на Canvas: сферы маны + ромбы заклинаний + свайпы влево/вправо/вниз + тап поворот
    let ptrGesture = null;
    canvas.addEventListener('pointerdown', (ev) => {
      if (ev.isPrimary === false) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;

      // 1. Клик по летающей сфере: +1 мана (или +20 монет) И смена доступного заклинания!
      const orbIdx = manaOrbs.findIndex((o) => Math.hypot(o.x - x, o.y - y) <= o.r + 24);
      if (orbIdx >= 0) {
        ev.preventDefault();
        const o = manaOrbs[orbIdx];
        manaOrbs.splice(orbIdx, 1);
        const maxM = getMaxMana(prof);
        const prevSpell = currentSpellId;
        if (mentorStep === 6) {
          currentSpellId = 'cement';
          prof.campaign.lesson2IntroDone = true;
          saveAcademyProfile();
        } else if (mentorStep === 8) {
          currentSpellId = 'gold';
          prof.campaign.lesson3IntroDone = true;
          saveAcademyProfile();
        } else if (mentorStep === 9) {
          currentSpellId = 'platform';
          prof.campaign.lesson4IntroDone = true;
          saveAcademyProfile();
        } else if (mentorStep === 10) {
          currentSpellId = 'transform';
          prof.campaign.lesson5IntroDone = true;
          saveAcademyProfile();
        } else {
          currentSpellId = pickNextRandomSpell(prevSpell);
        }
        const newSp = ACADEMY_CATALOG.spells.find((s) => s.id === currentSpellId);
        const spTag = newSp ? `${newSp.icon} ${newSp.name}` : '';
        if (mana < maxM) {
          mana += 1;
          showModifierBanner(`🔮 +1 ✦ мана • Новое заклинание: ${spTag}`, 'bonus');
          addFloatingText(o.x - CANVAS_W / 2, cameraY - (GROUND_SCREEN_Y - o.y), `+1 ✦ ${newSp ? newSp.icon : ''}`, '#E9D5FF');
        } else {
          addRunCoins(20);
          checkLesson1ProgressLive();
          showModifierBanner(`🔮 +20 🪙 • Новое заклинание: ${spTag}`, 'bonus');
          addFloatingText(o.x - CANVAS_W / 2, cameraY - (GROUND_SCREEN_Y - o.y), `+20 🪙 ${newSp ? newSp.icon : ''}`, '#FDE047');
        }
        lastSpellsHtml = '';
        Sound.invite();
        updateBricksHUD();
        return;
      }

      // 2. Клик по кнопке «Молния по боссу» (или прямо по самому боссу)
      if (canvasBossZapHit && Math.hypot(canvasBossZapHit.x - x, canvasBossZapHit.y - y) <= canvasBossZapHit.r) {
        ev.preventDefault();
        zapBossWithLightning();
        return;
      }
      if (bossScreenBox && Math.hypot(bossScreenBox.x - x, bossScreenBox.y - y) <= bossScreenBox.r) {
        ev.preventDefault();
        zapBossWithLightning();
        return;
      }

      // 3. Клик по ромбу активного заклинания на правом краю Canvas
      const spHit = canvasSpellHits.find((h) => Math.hypot(h.x - x, h.y - y) <= h.r);
      if (spHit) {
        ev.preventDefault();
        castActiveSpell();
        return;
      }

      // 4. Клик по пролетающей в небе птице — сбиваем её (для задания Урока 5 +10 🪙)
      if (gameStatus === 'playing' && !paused) {
        const birdHit = birds.find((b) => {
          const sx = CANVAS_W / 2 + b.x;
          const sy = GROUND_SCREEN_Y - cameraY + b.y;
          return Math.hypot(sx - x, sy - y) <= 28;
        });
        if (birdHit) {
          ev.preventDefault();
          spawnParticles(birdHit.x, birdHit.y, '#38BDF8', 12, 3.2);
          spawnParticles(birdHit.x, birdHit.y, '#FFFFFF', 8, 2.4);
          addFloatingText(birdHit.x, birdHit.y - 14, '🐦 Сбита! +10🪙', '#BAE6FD');
          birdHit.x = birdHit.dir > 0 ? -245 : 245;
          birdHit.y = cameraY - 120 - Math.random() * 300;
          runStats.birdsHit += 1;
          addRunCoins(10);
          Sound.hit();
          checkLesson1ProgressLive();
          updateBricksHUD();
          return;
        }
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
        accelerated: false,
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
      if (!ptrGesture.accelerated && totalDy > 48 && totalDy > totalDx * 1.35) {
        ptrGesture.accelerated = true;
        triggerFastFall();
      }
    });

    const finishPtr = (ev) => {
      if (!ptrGesture || ev.pointerId !== ptrGesture.id) return;
      const g = ptrGesture;
      ptrGesture = null;
      try { canvas.releasePointerCapture(ev.pointerId); } catch (_) {}
      if (!g.movedX && !g.accelerated) {
        const dist = Math.hypot(ev.clientX - g.startX, ev.clientY - g.startY);
        if (dist < 12 && performance.now() - g.ts < 280) rotateActive();
      }
    };
    canvas.addEventListener('pointerup', finishPtr);
    canvas.addEventListener('pointercancel', finishPtr);

    $('wa-ctrl-left').onclick = () => moveActiveHorizontal(-1);
    $('wa-ctrl-right').onclick = () => moveActiveHorizontal(1);
    $('wa-ctrl-rotate').onclick = () => rotateActive();

    const downBtn = $('wa-ctrl-down');
    const startSoft = (e) => { e.preventDefault(); softDropHeld = true; if (mentorStep === 3) advanceMentorStep(4); };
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
