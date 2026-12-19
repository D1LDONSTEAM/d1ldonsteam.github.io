/* ==========================================================
   D1LDONS TEAM — data.js
   Единый файл данных и конфигурации сайта.
   Чтобы выключить режим паузы, поменяйте PAUSE_MODE на false.
   ========================================================== */
window.D1L_DATA = {
  PAUSE_MODE: true,

  STEAM_WORKER_URL: 'https://dst-steam-status.grivital8.workers.dev',
  REFRESH_MS: 60000,
  FETCH_TIMEOUT_MS: 8000,

  site: {
    name: 'D1LDONS TEAM',
    shortName: 'D1LDONS',
    discipline: 'Counter-Strike 2',
    season: 'Premier S4 · FACEIT S8',
    logo: 'image.png',
    contactUrl: 'https://t.me/DLST_Esport',
    credits: 'Hell7staf & От4Им'
  },

  hero: {
    subtitle: 'Любительская CS2-команда из России: четыре игрока, Premier и FACEIT',
    active: {
      badge: 'Сезон активен',
      note: 'Основной состав в сборе. Тренировки, Premier S4 и FACEIT S8.'
    },
    paused: {
      badge: 'Состав на паузе',
      note: 'CS2 временно не в приоритете — кто в Доте, кто где. Состав вернётся, когда будет настроение.'
    }
  },

  about: {
    eyebrow: 'Команда и цифры',
    title: 'Статистика и команда',
    lead: 'Любительская CS2-команда из России. Играем через ранний контроль карты и плотную защиту закрытых позиций.',
    pillars: [
      { title: 'Игровой стиль', desc: 'Раннее давление и дисциплина на разменах' },
      { title: 'Командная химия', desc: 'Четвёрка, которая понимает друг друга с полуслова' },
      { title: 'Контроль карт', desc: 'Чёткие роли и работа в закрытых позициях' },
      { title: 'Клатчи и концовки', desc: 'Хладнокровие и расчёт в решающих раундах' }
    ],
    goalCard: {
      label: 'Основная цель',
      value: '2026',
      text: 'Не закрыться до следующего понедельника'
    },
    highlights: {
      active: [
        { label: 'Региональные турниры', value: '3', desc: 'Отборочные и открытые локальные турниры сезона' },
        { label: 'Командная работа', value: '100%', desc: 'Синхронизация состава, роли на картах и командные коллы' }
      ],
      paused: [
        { label: 'Турниры · в планах', value: '3', desc: 'Три региональных турнира в планах. Пока они в планах и остаются.' },
        { label: 'Командная работа · на паузе', value: 'ZZZ', desc: 'Синхронизация состава временно отключена. Роли помним, собраться не можем.' }
      ]
    }
  },

  stats: {
    premier: {
      id: 'premier',
      tabLabel: 'CS2 Premier · S4',
      noteActive: 'CS2 Premier, Сезон 4 — показатели всего основного состава',
      notePaused: 'Цифры честные, но набраны в те времена, когда мы ещё играли вместе. CS2 Premier, Сезон 4, основной состав.',
      metrics: [
        { value: 51, decimals: 0, suffix: '%', label: 'Средний Win rate' },
        { value: 0.98, decimals: 2, suffix: '', label: 'Средний K/D' },
        { value: 647, decimals: 0, suffix: '', label: 'Матчей сыграно' },
        { value: 10063, decimals: 0, grouped: true, suffix: '', label: 'Средний пик рейтинга' }
      ]
    },
    faceit: {
      id: 'faceit',
      tabLabel: 'FACEIT · S8',
      noteActive: 'FACEIT, Сезон 8 — среднее по Hell7Staf и От4Им',
      notePaused: 'Тоже из прошлой жизни. FACEIT, Сезон 8 — среднее по Hell7Staf и От4Им.',
      metrics: [
        { value: 65.5, decimals: 1, suffix: '%', label: 'Средний Win rate' },
        { value: 1.04, decimals: 2, suffix: '', label: 'Средний K/D' },
        { value: 87, decimals: 0, suffix: '', label: 'Матчей сыграно' },
        { value: 76.5, decimals: 1, suffix: '', label: 'Средний ADR' }
      ]
    }
  },

  replay2026: {
    eyebrow: 'FACEIT Replay · 2026',
    title: 'Итоги года на FACEIT',
    lead: 'Карточки #FACEITREPLAY за 2026 год — подтверждённые итоги игроков состава'
  },

  /* Связь с Cloudflare Worker идёт по SteamID64 (поле id) */
  players: [
    {
      id: '76561199788032731',
      nick: 'Kiporiss',
      role: 'AWPer',
      quote: 'Главная огневая мощь и точные выстрелы из AWP',
      steam: 'https://steamcommunity.com/profiles/76561199788032731',
      premier: { rating: '11 750', ratingNum: 11750, wr: '55.4%', kd: '1.09', hs: '35.5%' },
      faceit: null,
      replay2026: {
        handle: 'mr_kipo111',
        role: 'AWPer',
        archetype: 'The Controlled Fencer',
        endElo: 995,
        endLevel: 4,
        peakElo: 1032,
        peakLevel: 4,
        eloGained: 36,
        hours: 32,
        matches: 52,
        winRate: '46.2%',
        highestRating: '1.67',
        greenRatings: 13,
        greenStreak: 2
      },
      cfg: {
        sens: '1.28 (Zoom 0.50)',
        dpi: '1200',
        res: '1920×1080',
        maps: null,
        crosshair: 'cl_crosshairstyle 4; cl_crosshairsize 1.5; cl_crosshairgap 4; cl_crosshairthickness 0.1; cl_crosshairdot 0; cl_crosshair_drawoutline 1; cl_crosshaircolor_r 255; cl_crosshaircolor_g 0; cl_crosshaircolor_b 0; cl_crosshairalpha 0'
      },
      weapons: ['AWP']
    },
    {
      id: '76561199508602143',
      nick: 'Hell7Staf',
      role: 'Rifler',
      quote: 'Мастер энтри-фрагов и контроля спрея',
      steam: 'https://steamcommunity.com/profiles/76561199508602143',
      premier: { rating: '6 444', ratingNum: 6444, wr: '50.7%', kd: '0.97', hs: '42%' },
      faceit: { rating: '913', ratingNum: 913, wr: '63%', kd: '1.05', hs: '41%' },
      replay2026: {
        handle: 'hell7staf',
        role: 'Rifler',
        archetype: 'The Cunning Decoy',
        endElo: 913,
        endLevel: 4,
        peakElo: 931,
        peakLevel: 4,
        eloGained: 65,
        hours: 17,
        matches: 27,
        winRate: '59.3%',
        highestRating: '1.53',
        greenRatings: 6,
        greenStreak: 3
      },
      cfg: {
        sens: '3.12 (Zoom 1.05)',
        dpi: '1600',
        res: '1920×1080',
        maps: null,
        crosshair: 'cl_crosshairstyle 4; cl_crosshairsize 1.46; cl_crosshairgap 2; cl_crosshairthickness 0.1; cl_crosshairdot 1; cl_crosshair_drawoutline 0; cl_crosshaircolor_r 0; cl_crosshaircolor_g 255; cl_crosshaircolor_b 0; cl_crosshairalpha 221; cl_crosshair_recoil 1'
      },
      weapons: ['AK-47', 'M4A1-S']
    },
    {
      id: '76561199205058140',
      nick: 'От4Им',
      role: 'Капитан · IGL',
      quote: 'Тактический мозг и координатор команды',
      steam: 'https://steamcommunity.com/id/DST_Ot4Im',
      premier: { rating: '12 451', ratingNum: 12451, wr: '48%', kd: '0.93', hs: '46.2%' },
      faceit: { rating: '1 182', ratingNum: 1182, wr: '68%', kd: '1.03', hs: '46%' },
      replay2026: {
        handle: 'Ot4Um_Z',
        role: 'Support',
        archetype: 'The Shadowy Sidekick',
        endElo: 1182,
        endLevel: 5,
        peakElo: 1185,
        peakLevel: 5,
        eloGained: 124,
        hours: 16,
        matches: 26,
        winRate: '61.5%',
        highestRating: '1.74',
        greenRatings: 4,
        greenStreak: 2
      },
      cfg: {
        sens: '2.52 (Zoom 1.0)',
        dpi: null,
        res: '4:3',
        maps: null,
        crosshair: 'cl_crosshairstyle 4; cl_crosshairsize 2; cl_crosshairgap 4; cl_crosshairthickness 0.5; cl_crosshair_drawoutline 1; cl_crosshaircolor_r 255; cl_crosshaircolor_g 0; cl_crosshaircolor_b 0'
      },
      weapons: ['AK-47', 'M4A4', 'AWP']
    },
    {
      id: '76561199169413562',
      nick: 'Саня чекунец',
      role: 'Anchor',
      quote: 'Главный якорь команды',
      steam: 'https://steamcommunity.com/profiles/76561199169413562',
      premier: { rating: '9 605', ratingNum: 9605, wr: '50.5%', kd: '0.92', hs: '39.2%' },
      faceit: null,
      replay2026: null,
      cfg: { sens: null, dpi: '800', res: '1920×1080', maps: null, crosshair: null },
      weapons: ['NEGEV', '(AK-47)', '(AWP)', '(M4A1-S)']
    }
  ],

  /* Чтобы добавить скриншот: type: 'image', src: 'file.jpg', poster: 'file.jpg' */
  gallery: [
    {
      type: 'video',
      src: 'video_1.mp4',
      poster: 'clip1-poster.jpg',
      moment: 'Triple Kill',
      player: 'От4Им',
      title: 'От4Им — AWP Triple Kill',
      meta: 'Inferno · 2026',
      tag: 'AWP'
    },
    {
      type: 'video',
      src: 'video_2.mp4',
      poster: 'clip2-poster.jpg',
      moment: 'Quadro Kill',
      player: 'Kiporiss',
      title: 'Kiporiss — Quadro Kill',
      meta: 'Dust II · 2026',
      tag: 'Clutch'
    },
    {
      type: 'video',
      src: 'video_3.mp4',
      poster: 'clip3-poster.jpg',
      moment: 'Ace',
      player: 'Hell7Staf',
      title: 'Hell7Staf — Ace',
      meta: 'Anubis · 2026',
      tag: 'Ace'
    }
  ],

  goals: {
    titleActive: 'Планы команды',
    titlePaused: 'Планы на паузе',
    active: [
      {
        num: '01',
        title: 'Стабильность в ранних раундах',
        text: 'Меньше просадок в старте карты и ровный темп по ходу матча'
      },
      {
        num: '02',
        title: 'Результаты в турнирах',
        text: 'Уверенное закрытие серий в локальных и отборочных турнирах'
      },
      {
        num: '03',
        title: 'Сообщество и партнёрства',
        text: 'Telegram-канал, Steam-группа и совместные проекты с партнёрами'
      }
    ],
    paused: [
      {
        num: '01',
        title: 'Собраться вместе',
        text: 'Хотя бы одна общая катка в неделю. Пока звучит как амбициозный план.'
      },
      {
        num: '02',
        title: 'Дойти до турниров',
        text: 'Сначала до общего лобби, потом уже до турниров'
      },
      {
        num: '03',
        title: 'Сообщество и партнёрства',
        text: 'Telegram-канал, Steam-группа и общение с аудиторией и партнёрами'
      }
    ]
  },

  support: [
    {
      label: 'Партнёрство',
      title: 'Стать спонсором',
      text: 'Поддержка команды и совместные форматы в медиа и на турнирах',
      cta: 'Связаться',
      url: 'https://t.me/boost/DLST_Esport'
    },
    {
      label: 'Сообщество',
      title: 'Следить за новостями',
      text: 'Анонсы матчей, обновления состава и клипы в Telegram и Steam',
      cta: 'Telegram-канал',
      url: 'https://t.me/DLST_Esport'
    },
    {
      label: 'Мини-игра',
      title: 'DST CASINO',
      text: 'Командный слот-автомат, кликер D1LDOCOIN и CS2-апгрейдер скинов',
      cta: 'Открыть DST CASINO',
      url: 'https://d1ldonsteam.github.io/DST-CASINO/'
    }
  ]
};
