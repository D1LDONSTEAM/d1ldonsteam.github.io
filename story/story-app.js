/* ==========================================================
   D1LDONS TEAM — story/story-app.js
   Unified 6-Section Continuous Scroll-Driven Storytelling Engine
   • Strictly real confirmed data from ../data.js (ZERO fabricated stats)
   • Preserves live Steam Cloudflare Worker integration
   • 4 Transparent Studio Roster Portraits + CS2 Crosshair Canvas
   • Vertical 9:16 Videos + Generated Posters on Mobile / 16:9 on Desktop
   • GSAP + ScrollTrigger Bidirectional Scrub Choreography (5 Transitions)
   ========================================================== */
(function () {
  'use strict';

  var DATA = window.D1L_DATA;
  if (!DATA) return;

  var MODE = document.documentElement.dataset.mode === 'desktop' ? 'desktop' : 'mobile';
  var IS_MOBILE = MODE === 'mobile';
  var PAUSE = !!DATA.PAUSE_MODE;
  var IS_PREVIEW = /(?:^|[?&])preview=1(?:&|$)/.test(window.location.search);
  var REDUCE_MOTION = !IS_PREVIEW && !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // Studio cutout portraits mapped strictly by SteamID64
  var PORTRAIT_MAP = {
    '76561199788032731': 'assets/player_kiporiss.png?v=2',
    '76561199508602143': 'assets/player_hell7staf.png?v=2',
    '76561199205058140': 'assets/player_ot4im.png?v=2',
    '76561199169413562': 'assets/player_sanya.png?v=2'
  };

  // Automatic device-based routing when resizing across mobile/desktop breakpoint
  (function initAutoDeviceSwitch() {
    if (/(?:^|[?&])lock=1(?:&|$)/.test(window.location.search)) return;
    var switchTimer = null;
    function checkBreakpoint() {
      var w = window.innerWidth || document.documentElement.clientWidth;
      var coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      var wantMobile = w <= 900 || (coarse && w <= 1024 && window.innerHeight > w);
      if (wantMobile && !IS_MOBILE) {
        window.location.replace('mobile.html' + window.location.search + window.location.hash);
      } else if (!wantMobile && IS_MOBILE && !coarse) {
        window.location.replace('desktop.html' + window.location.search + window.location.hash);
      }
    }
    window.addEventListener('resize', function () {
      clearTimeout(switchTimer);
      switchTimer = setTimeout(checkBreakpoint, 220);
    }, { passive: true });
  })();

  // Compact lightweight mobile videos (640x360 H.264 Main +faststart) + monochrome posters
  var MOBILE_MEDIA = [
    { src: 'assets/video_1_m.mp4', poster: 'assets/poster_inferno_v.jpg' },
    { src: 'assets/video_2_m.mp4', poster: 'assets/poster_dust2_v.jpg' },
    { src: 'assets/video_3_m.mp4', poster: 'assets/poster_anubis_v.jpg' }
  ];

  /* ---------- DOM HELPERS ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var ICONS = {
    'arrow-up-right': [['path', { d: 'M7 7h10v10' }], ['path', { d: 'M7 17 17 7' }]],
    'arrow-right': [['path', { d: 'M5 12h14' }], ['path', { d: 'm12 5 7 7-7 7' }]],
    'chevron-left': [['path', { d: 'm15 18-6-6 6-6' }]],
    'chevron-right': [['path', { d: 'm9 18 6-6-6-6' }]],
    'play': [['polygon', { points: '6 3 20 12 6 21 6 3' }]],
    'volume-2': [['polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }], ['path', { d: 'M15.54 8.46a5 5 0 0 1 0 7.07' }], ['path', { d: 'M19.07 4.93a10 10 0 0 1 0 14.14' }]],
    'volume-x': [['polygon', { points: '11 5 6 9 2 9 2 15 6 15 11 19 11 5' }], ['line', { x1: '22', x2: '16', y1: '9', y2: '15' }], ['line', { x1: '16', x2: '22', y1: '9', y2: '15' }]],
    'maximize': [['path', { d: 'M15 3h6v6' }], ['path', { d: 'M9 21H3v-6' }], ['path', { d: 'M21 3l-7 7' }], ['path', { d: 'M3 21l7-7' }]],
    'x': [['path', { d: 'M18 6 6 18' }], ['path', { d: 'm6 6 12 12' }]],
    'crosshair': [['circle', { cx: '12', cy: '12', r: '10' }], ['line', { x1: '22', x2: '18', y1: '12', y2: '12' }], ['line', { x1: '6', x2: '2', y1: '12', y2: '12' }], ['line', { x1: '12', x2: '12', y1: '6', y2: '2' }], ['line', { x1: '12', x2: '12', y1: '22', y2: '18' }]],
    'copy': [['rect', { width: '14', height: '14', x: '8', y: '8', rx: '2', ry: '2' }], ['path', { d: 'M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2' }]]
  };

  function createIcon(name) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'ui-icon');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.5');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    (ICONS[name] || []).forEach(function (pair) {
      var shape = document.createElementNS(SVG_NS, pair[0]);
      Object.keys(pair[1]).forEach(function (k) { shape.setAttribute(k, pair[1][k]); });
      svg.appendChild(shape);
    });
    return svg;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isSafeUrl(u) { return typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u); }
  function formatNumber(value, decimals, grouped) {
    if (grouped) return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    return Number(value).toFixed(decimals || 0);
  }
  function shortGame(name) {
    if (!name) return '';
    return /counter-?strike/i.test(name) ? 'CS2' : String(name);
  }
  function localizeSteamLabel(label) {
    var low = String(label || '').trim().toLowerCase();
    if (low === 'away') return 'Отошёл';
    if (low === 'busy') return 'Занят';
    if (low === 'snooze') return 'Спит';
    if (low === 'looking to play') return 'Ищет игру';
    if (low === 'looking to trade') return 'В сети';
    return String(label || '').trim();
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return fallbackCopy(text); });
    }
    return fallbackCopy(text);
  }
  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) { reject(e); }
    });
  }

  /* ---------- LIVE STEAM STATE ---------- */
  var steamState = {};
  DATA.players.forEach(function (p) {
    steamState[p.id] = { status: 'loading', text: 'Загрузка', avatar: null };
  });

  var activePlayerIndex = 0;
  var activePlayerView = 'profile';
  var activeCrosshairWall = 'dark';
  var selectPlayerFn = null;
  var updateSteamUIFn = null;

  /* ==========================================================
     SECTION 1 & 6 STATIC COPY + CLOCK
     ========================================================== */
  function initHeroAndMeta() {
    var modeCopy = PAUSE ? DATA.hero.paused : DATA.hero.active;
    var badge = $('#heroBadge');
    var badgeText = $('#heroBadgeText');
    var sub = $('#heroSubtitle');
    var note = $('#heroNote');
    if (badge) badge.classList.toggle('is-paused', PAUSE);
    if (badgeText) badgeText.textContent = modeCopy.badge;
    if (sub) sub.textContent = DATA.hero.subtitle;
    if (note) note.textContent = modeCopy.note;

    var aboutEyebrow = $('#aboutEyebrow');
    var aboutTitle = $('#aboutTitle');
    var aboutLead = $('#aboutLead');
    if (aboutEyebrow) aboutEyebrow.textContent = DATA.about.eyebrow + (PAUSE ? ' · из прошлой жизни' : '');
    if (aboutTitle) aboutTitle.textContent = DATA.about.title;
    if (aboutLead) aboutLead.textContent = DATA.about.lead;

    var gLabel = $('#goalCardLabel');
    var gVal = $('#goalCardValue');
    var gText = $('#goalCardText');
    if (gLabel) gLabel.textContent = DATA.about.goalCard.label;
    if (gVal) gVal.textContent = DATA.about.goalCard.value;
    if (gText) gText.textContent = DATA.about.goalCard.text;

    var hlRow = $('#highlightsRow');
    if (hlRow) {
      hlRow.innerHTML = '';
      (PAUSE ? DATA.about.highlights.paused : DATA.about.highlights.active).forEach(function (item) {
        var card = el('article', 's-card s-highlight-card');
        card.appendChild(el('span', 'eyebrow', item.label));
        card.appendChild(el('div', 's-highlight-val mono', item.value));
        card.appendChild(el('p', 's-desc', item.desc));
        hlRow.appendChild(card);
      });
    }

    var pillars = $('#pillarsGrid');
    if (pillars) {
      pillars.innerHTML = '';
      DATA.about.pillars.forEach(function (p, idx) {
        var item = el('div', 'pillar-cell');
        item.appendChild(el('span', 'pillar-idx mono', '0' + (idx + 1)));
        item.appendChild(el('h4', null, p.title));
        item.appendChild(el('p', null, p.desc));
        pillars.appendChild(item);
      });
    }

    var goalsHeading = $('#goalsHeading');
    if (goalsHeading) goalsHeading.textContent = PAUSE ? DATA.goals.titlePaused : DATA.goals.titleActive;

    var goalsGrid = $('#goalsGrid');
    if (goalsGrid) {
      goalsGrid.innerHTML = '';
      (PAUSE ? DATA.goals.paused : DATA.goals.active).forEach(function (g) {
        var card = el('article', 's-card goal-step');
        card.appendChild(el('span', 'goal-num mono', g.num));
        var body = el('div', 'goal-step-body');
        body.appendChild(el('h3', null, g.title));
        body.appendChild(el('p', 's-desc', g.text));
        card.appendChild(body);
        goalsGrid.appendChild(card);
      });
    }

    var supportGrid = $('#supportGrid');
    if (supportGrid) {
      supportGrid.innerHTML = '';
      DATA.support.forEach(function (s) {
        var card = el('a', 's-card portal-card');
        card.href = s.url;
        card.target = '_blank';
        card.rel = 'noopener';
        var top = el('div', 'portal-top');
        top.appendChild(el('span', 'eyebrow', s.label));
        top.appendChild(createIcon('arrow-up-right'));
        card.appendChild(top);
        card.appendChild(el('h3', null, s.title));
        card.appendChild(el('p', 's-desc', s.text));
        card.appendChild(el('span', 'portal-cta', s.cta));
        supportGrid.appendChild(card);
      });
    }
  }

  function initClock() {
    var node = $('#clock');
    if (!node) return;
    function tick() {
      try {
        node.textContent = new Intl.DateTimeFormat('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Moscow'
        }).format(new Date());
      } catch (e) { node.textContent = '--:--'; }
    }
    tick();
    setInterval(tick, 15000);
  }

  /* ==========================================================
     SECTION 2: STATS & COMPARISON
     ========================================================== */
  function initStats() {
    var sw = $('#statSwitch');
    var kpiGrid = $('#kpiGrid');
    var noteEl = $('#statsNote');
    var compareTitle = $('#compareTitle');
    var compareCount = $('#compareCount');
    var compareList = $('#compareList');
    var compareFoot = $('#compareFoot');
    if (!sw || !kpiGrid || !compareList) return;

    var tabs = $$('[role="tab"]', sw);
    var currentMode = 'premier';

    function renderMode(mode, animate) {
      currentMode = mode;
      var cfg = DATA.stats[mode];
      if (!cfg) return;

      sw.setAttribute('data-active', mode);
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-mode') === mode;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });

      kpiGrid.innerHTML = '';
      cfg.metrics.forEach(function (m) {
        var card = el('div', 'kpi-tile');
        var num = el('div', 'kpi-val mono', formatNumber(m.value, m.decimals, m.grouped) + (m.suffix || ''));
        card.appendChild(num);
        card.appendChild(el('div', 'kpi-lbl', m.label));
        kpiGrid.appendChild(card);
      });

      if (noteEl) noteEl.textContent = PAUSE ? cfg.notePaused : cfg.noteActive;

      var withStats = [];
      var withoutStats = [];
      DATA.players.forEach(function (p, idx) {
        if (p[mode]) withStats.push({ player: p, idx: idx, stat: p[mode] });
        else withoutStats.push(p.nick);
      });
      withStats.sort(function (a, b) { return (b.stat.ratingNum || 0) - (a.stat.ratingNum || 0); });
      var maxRating = withStats.length ? (withStats[0].stat.ratingNum || 1) : 1;

      if (compareTitle) compareTitle.textContent = 'Рейтинг состава · ' + (mode === 'premier' ? 'Premier S4' : 'FACEIT S8');
      if (compareCount) compareCount.textContent = withStats.length + ' из ' + DATA.players.length;

      compareList.innerHTML = '';
      withStats.forEach(function (entry, rank) {
        var row = el('button', 'compare-row' + (rank === 0 ? ' is-leader' : ''));
        row.type = 'button';
        row.setAttribute('aria-label', 'Открыть игрока ' + entry.player.nick);

        var head = el('div', 'compare-head');
        var who = el('div', 'compare-who');
        who.appendChild(el('span', 'compare-nick', entry.player.nick));
        who.appendChild(el('span', 'compare-role', entry.player.role));
        head.appendChild(who);

        var vals = el('div', 'compare-vals mono');
        vals.appendChild(el('span', null, 'WR ' + entry.stat.wr));
        vals.appendChild(el('span', null, 'K/D ' + entry.stat.kd));
        vals.appendChild(el('b', null, entry.stat.rating));
        head.appendChild(vals);

        var track = el('div', 'compare-track');
        var fill = el('div', 'compare-fill');
        var ratio = Math.max(0.14, entry.stat.ratingNum / maxRating);
        fill.dataset.ratio = ratio.toFixed(4);
        fill.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
        track.appendChild(fill);

        row.appendChild(head);
        row.appendChild(track);
        row.addEventListener('click', function () {
          if (selectPlayerFn) selectPlayerFn(entry.idx, false);
          var sec = $('#s4-roster');
          if (sec) sec.scrollIntoView({ behavior: REDUCE_MOTION ? 'auto' : 'smooth' });
        });
        compareList.appendChild(row);
      });

      if (animate && window.gsap && !REDUCE_MOTION) {
        window.gsap.fromTo(
          $$('.compare-fill', compareList),
          { scaleX: 0 },
          {
            scaleX: function (_, target) { return parseFloat(target.dataset.ratio || '1'); },
            duration: 0.6,
            stagger: 0.06,
            ease: 'power3.out'
          }
        );
      }

      if (compareFoot) {
        compareFoot.textContent = withoutStats.length
          ? 'Без данных в этом режиме: ' + withoutStats.join(', ') + '. Нажмите на строку для профиля.'
          : 'Нажмите на игрока, чтобы перейти в карточку состава';
      }
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        var mode = t.getAttribute('data-mode');
        if (mode !== currentMode) renderMode(mode, true);
      });
    });

    renderMode('premier', false);
  }

  /* ==========================================================
     SECTION 3: FACEIT REPLAY 2026
     ========================================================== */
  function initReplay2026() {
    var grid = $('#replayGrid');
    if (!grid) return;
    var meta = DATA.replay2026 || {};
    var ey = $('#replayEyebrow');
    var ti = $('#replayTitle');
    var ld = $('#replayLead');
    var ct = $('#replayCount');
    if (ey && meta.eyebrow) ey.textContent = meta.eyebrow;
    if (ti && meta.title) ti.textContent = meta.title;
    if (ld && meta.lead) ld.textContent = meta.lead;

    var list = [];
    DATA.players.forEach(function (p, idx) {
      if (p.replay2026) list.push({ player: p, idx: idx, r: p.replay2026 });
    });
    if (ct) ct.textContent = list.length + ' из ' + DATA.players.length;

    grid.innerHTML = '';
    list.forEach(function (entry) {
      var p = entry.player;
      var r = entry.r;
      var card = el('article', 's-card replay-dossier');

      var top = el('div', 'replay-top');
      var who = el('div', 'replay-who');
      var av = el('div', 'replay-av');
      av.dataset.playerId = p.id;
      av.appendChild(el('span', 'av-letter', p.nick.charAt(0).toUpperCase()));
      who.appendChild(av);

      var wm = el('div', 'replay-who-meta');
      wm.appendChild(el('div', 'replay-nick', p.nick));
      wm.appendChild(el('div', 'replay-handle mono', r.handle + ' · ' + r.role));
      who.appendChild(wm);
      top.appendChild(who);

      var btn = el('button', 'replay-jump');
      btn.type = 'button';
      btn.appendChild(el('span', null, 'Профиль'));
      btn.appendChild(createIcon('arrow-up-right'));
      btn.addEventListener('click', function () {
        if (selectPlayerFn) selectPlayerFn(entry.idx, false);
        var sec = $('#s4-roster');
        if (sec) sec.scrollIntoView({ behavior: REDUCE_MOTION ? 'auto' : 'smooth' });
      });
      top.appendChild(btn);
      card.appendChild(top);

      card.appendChild(el('div', 'replay-arch', r.archetype.toUpperCase()));

      var tbl = el('div', 'replay-metrics');
      [
        { v: formatNumber(r.endElo, 0, true), badge: 'Lvl ' + r.endLevel, l: 'Конец 2026', pos: false },
        { v: formatNumber(r.peakElo, 0, true), badge: 'Lvl ' + r.peakLevel, l: 'Пик 2026', pos: false },
        { v: '+' + formatNumber(r.eloGained, 0, true), badge: null, l: 'Получено Elo', pos: true },
        { v: String(r.hours) + ' ч', badge: null, l: 'В игре', pos: false },
        { v: String(r.matches), badge: null, l: 'Матчи', pos: false },
        { v: r.winRate, badge: null, l: 'Побед', pos: false }
      ].forEach(function (c) {
        var cell = el('div', 'rm-cell');
        var vRow = el('div', 'rm-val mono' + (c.pos ? ' is-pos' : ''));
        vRow.appendChild(el('span', null, c.v));
        if (c.badge) vRow.appendChild(el('span', 'rm-lvl', c.badge));
        cell.appendChild(vRow);
        cell.appendChild(el('div', 'rm-lbl', c.l));
        tbl.appendChild(cell);
      });
      card.appendChild(tbl);

      var rRow = el('div', 'replay-ratings');
      [
        { v: r.highestRating, l: 'Высший рейтинг', hi: true },
        { v: String(r.greenRatings), l: 'Зелёные рейтинги', hi: false },
        { v: String(r.greenStreak), l: 'Серия зелёных', hi: false }
      ].forEach(function (it) {
        var box = el('div', 'rr-box' + (it.hi ? ' is-hi' : ''));
        box.appendChild(el('div', 'rr-val mono', it.v));
        box.appendChild(el('div', 'rr-lbl', it.l));
        rRow.appendChild(box);
      });
      card.appendChild(rRow);
      grid.appendChild(card);
    });
  }

  /* ==========================================================
     CS2 CROSSHAIR CANVAS
     ========================================================== */
  function parseCrosshairCmd(cmd) {
    var cfg = { size: 2.5, gap: 0, thickness: 0.5, outline: false, dot: false, alpha: 255 };
    if (!cmd) return cfg;
    cmd.split(';').forEach(function (part) {
      var m = part.trim().match(/^(\S+)\s+(-?[\d.]+)/);
      if (!m) return;
      var k = m[1].toLowerCase();
      var v = parseFloat(m[2]);
      if (isNaN(v)) return;
      if (k === 'cl_crosshairsize') cfg.size = v;
      else if (k === 'cl_crosshairgap') cfg.gap = v;
      else if (k === 'cl_crosshairthickness') cfg.thickness = v;
      else if (k === 'cl_crosshair_drawoutline') cfg.outline = v > 0;
      else if (k === 'cl_crosshairdot') cfg.dot = v > 0;
      else if (k === 'cl_crosshairalpha') cfg.alpha = Math.max(60, Math.min(255, v));
    });
    return cfg;
  }

  function drawCrosshair(canvas, cmd) {
    if (!canvas || !canvas.parentElement) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var wrapRect = canvas.parentElement.getBoundingClientRect();
    var w = Math.max(120, Math.round(wrapRect.width || 300));
    var h = Math.max(92, Math.round(wrapRect.height || 108));
    // Always sync backing buffer strictly to exact CSS box dimensions so 1:1 aspect never stretches
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var lightWall = canvas.parentElement.classList.contains('is-light-wall');
    var cx = Math.round(w / 2);
    var cy = Math.round(h / 2);

    ctx.strokeStyle = lightWall ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(cx - 40, cy + 0.5); ctx.lineTo(cx - 32, cy + 0.5);
    ctx.moveTo(cx + 32, cy + 0.5); ctx.lineTo(cx + 40, cy + 0.5);
    ctx.moveTo(cx + 0.5, cy - 40); ctx.lineTo(cx + 0.5, cy - 32);
    ctx.moveTo(cx + 0.5, cy + 32); ctx.lineTo(cx + 0.5, cy + 40);
    ctx.stroke();

    var p = parseCrosshairCmd(cmd);
    var len = Math.max(4, Math.round(p.size * 3.1));
    var thick = Math.max(2, Math.round(p.thickness * 3.4));
    var gap = Math.max(1, Math.round((p.gap + 4) * 1.35));
    var halfT = Math.floor(thick / 2);

    var rects = [
      [cx - gap - len, cy - halfT, len, thick],
      [cx + gap, cy - halfT, len, thick],
      [cx - halfT, cy - gap - len, thick, len],
      [cx - halfT, cy + gap, thick, len]
    ];
    if (p.dot) rects.push([cx - halfT, cy - halfT, thick, thick]);

    if (p.outline) {
      ctx.fillStyle = 'rgba(0,0,0,0.92)';
      rects.forEach(function (r) { ctx.fillRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2); });
    }
    var a = (p.alpha / 255).toFixed(2);
    ctx.fillStyle = (!p.outline && lightWall) ? 'rgba(17,17,17,' + a + ')' : 'rgba(255,255,255,' + a + ')';
    rects.forEach(function (r) { ctx.fillRect(r[0], r[1], r[2], r[3]); });
  }

  /* ==========================================================
     SECTION 4: ROSTER WITH STUDIO PORTRAITS + LIVE STEAM + SWIPE
     ========================================================== */
  function buildAvatarImg(container, url, nick) {
    if (!isSafeUrl(url)) return;
    var existing = container.querySelector('img');
    if (existing) {
      if (existing.getAttribute('src') === url) return;
      existing.remove();
    }
    var img = new Image();
    img.alt = nick;
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.addEventListener('load', function () {
      img.classList.add('loaded');
      var l = container.querySelector('.av-letter');
      if (l) l.style.opacity = '0';
    });
    img.addEventListener('error', function () { img.remove(); });
    img.src = url;
    container.appendChild(img);
  }

  function initRoster() {
    var tabsWrap = $('#rosterTabs');
    var stage = $('#rosterStage');
    var prevBtn = $('#rosterPrev');
    var nextBtn = $('#rosterNext');
    var counter = $('#rosterCounter');
    if (!tabsWrap || !stage) return;

    var n = DATA.players.length;
    var tabNodes = [];

    tabsWrap.innerHTML = '';
    DATA.players.forEach(function (p, i) {
      var btn = el('button', 'roster-tab');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(i === activePlayerIndex));
      btn.dataset.playerId = p.id;

      var dot = el('span', 'status-dot is-loading');
      btn.appendChild(dot);
      var meta = el('span', 'rt-meta');
      meta.appendChild(el('span', 'rt-nick', p.nick));
      meta.appendChild(el('span', 'rt-role', p.role));
      btn.appendChild(meta);

      btn.addEventListener('click', function () { selectPlayer(i, true); });
      tabsWrap.appendChild(btn);
      tabNodes.push(btn);
    });

    function hasAnyCfg(cfg) {
      return !!(cfg && (cfg.sens || cfg.dpi || cfg.res || cfg.maps || cfg.crosshair));
    }

    function buildStatBox(title, s) {
      var box = el('div', 'r-stat-box');
      var head = el('div', 'r-stat-head');
      head.appendChild(el('span', 'r-stat-lbl', title));
      head.appendChild(el('span', 'r-stat-main mono', s.rating));
      box.appendChild(head);

      var tri = el('div', 'r-stat-tri');
      [['Win rate', s.wr], ['K/D', s.kd], ['HS%', s.hs]].forEach(function (pair) {
        var c = el('div', 'r-stat-cell');
        c.appendChild(el('div', 'v mono', pair[1]));
        c.appendChild(el('div', 'l', pair[0]));
        tri.appendChild(c);
      });
      box.appendChild(tri);
      return box;
    }

    function renderActivePlayer(animateDir) {
      var p = DATA.players[activePlayerIndex];
      var st = steamState[p.id];

      tabNodes.forEach(function (t, i) {
        var on = i === activePlayerIndex;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      if (prevBtn) prevBtn.disabled = activePlayerIndex === 0;
      if (nextBtn) nextBtn.disabled = activePlayerIndex === n - 1;
      if (counter) counter.textContent = pad(activePlayerIndex + 1) + ' / ' + pad(n);

      var card = el('article', 's-card roster-card');
      card.dataset.playerId = p.id;

      // Visual Studio Portrait Stage (with transparent cutout!)
      var visualCol = el('div', 'roster-visual');
      var portraitWrap = el('div', 'roster-portrait-frame');

      var portraitUrl = PORTRAIT_MAP[p.id];
      if (portraitUrl) {
        var portraitImg = document.createElement('img');
        portraitImg.className = 'roster-portrait-img';
        portraitImg.src = portraitUrl;
        portraitImg.alt = p.nick + ' — ' + p.role;
        portraitImg.decoding = 'async';
        portraitWrap.appendChild(portraitImg);
      }

      // Live Steam Status + Mini Steam Avatar badge overlay on top of portrait frame
      var liveOverlay = el('div', 'roster-live-badge is-' + st.status);
      var miniAv = el('div', 'roster-steam-av');
      miniAv.appendChild(el('span', 'av-letter', p.nick.charAt(0).toUpperCase()));
      if (st.avatar) buildAvatarImg(miniAv, st.avatar, p.nick);
      liveOverlay.appendChild(miniAv);
      var liveInfo = el('div', 'roster-live-meta');
      liveInfo.appendChild(el('span', 'status-dot is-' + st.status));
      liveInfo.appendChild(el('span', 'st-label', st.text));
      liveOverlay.appendChild(liveInfo);
      portraitWrap.appendChild(liveOverlay);

      // Identity plate anchored at bottom of portrait frame
      var idPlate = el('div', 'roster-id-plate');
      idPlate.appendChild(el('div', 'roster-role mono', p.role));
      idPlate.appendChild(el('h3', 'roster-nick', p.nick));
      idPlate.appendChild(el('p', 'roster-quote', p.quote));
      portraitWrap.appendChild(idPlate);

      visualCol.appendChild(portraitWrap);

      // Weapons & Steam link row
      var metaRow = el('div', 'roster-meta-row');
      var wList = el('div', 'weapons-row');
      (p.weapons || []).forEach(function (w) { wList.appendChild(el('span', 'weapon-chip mono', w)); });
      metaRow.appendChild(wList);

      var steamBtn = el('a', 'roster-steam-btn');
      steamBtn.href = p.steam;
      steamBtn.target = '_blank';
      steamBtn.rel = 'noopener';
      steamBtn.appendChild(el('span', null, 'Steam'));
      steamBtn.appendChild(createIcon('arrow-up-right'));
      metaRow.appendChild(steamBtn);
      visualCol.appendChild(metaRow);

      // Right / Lower Detail Column (Profile vs CFG & Crosshair)
      var detailCol = el('div', 'roster-detail');

      var subSwitch = el('div', 'segmented roster-subswitch');
      subSwitch.setAttribute('data-active', activePlayerView);
      subSwitch.appendChild(el('span', 'segmented-thumb'));
      var bProf = el('button', null, 'Профиль');
      var bCfg = el('button', null, 'CFG и прицел');
      bProf.type = bCfg.type = 'button';
      bProf.setAttribute('aria-pressed', String(activePlayerView === 'profile'));
      bCfg.setAttribute('aria-pressed', String(activePlayerView === 'cfg'));
      subSwitch.appendChild(bProf);
      subSwitch.appendChild(bCfg);
      detailCol.appendChild(subSwitch);

      var mount = el('div', 'roster-detail-mount');
      detailCol.appendChild(mount);

      function renderDetail(view) {
        activePlayerView = view;
        subSwitch.setAttribute('data-active', view);
        bProf.setAttribute('aria-pressed', String(view === 'profile'));
        bCfg.setAttribute('aria-pressed', String(view === 'cfg'));
        mount.innerHTML = '';

        if (view === 'profile') {
          if (p.premier) mount.appendChild(buildStatBox('CS2 Premier · Сезон 4', p.premier));
          if (p.faceit) mount.appendChild(buildStatBox('FACEIT · Сезон 8', p.faceit));
          if (p.replay2026) {
            var r = p.replay2026;
            var repBox = el('div', 'r-stat-box');
            var rh = el('div', 'r-stat-head');
            rh.appendChild(el('span', 'r-stat-lbl', 'FACEIT Replay · 2026'));
            rh.appendChild(el('span', 'r-stat-main mono', formatNumber(r.endElo, 0, true) + ' Elo'));
            repBox.appendChild(rh);
            repBox.appendChild(el('div', 'r-stat-sub mono', r.archetype + ' · Lvl ' + r.endLevel + ' · +' + r.eloGained + ' Elo'));
            var tri = el('div', 'r-stat-tri');
            [['Пик 2026', formatNumber(r.peakElo, 0, true)], ['Win rate', r.winRate], ['Рейтинг', r.highestRating]].forEach(function (pair) {
              var c = el('div', 'r-stat-cell');
              c.appendChild(el('div', 'v mono', pair[1]));
              c.appendChild(el('div', 'l', pair[0]));
              tri.appendChild(c);
            });
            repBox.appendChild(tri);
            mount.appendChild(repBox);
          }
          return;
        }

        // CFG view
        if (!hasAnyCfg(p.cfg)) {
          var emp = el('div', 'r-empty');
          emp.appendChild(createIcon('crosshair'));
          emp.appendChild(el('p', null, 'Конфиг пока не добавлен'));
          mount.appendChild(emp);
          return;
        }

        var specs = [];
        if (p.cfg.sens) specs.push(['Сенса', p.cfg.sens]);
        if (p.cfg.dpi) specs.push(['DPI', p.cfg.dpi]);
        if (p.cfg.res) specs.push(['Экран', p.cfg.res]);
        if (specs.length) {
          var sGrid = el('div', 'cfg-grid');
          specs.forEach(function (pair) {
            var tile = el('div', 'cfg-tile');
            tile.appendChild(el('span', 'cfg-k', pair[0]));
            tile.appendChild(el('span', 'cfg-v mono', pair[1]));
            sGrid.appendChild(tile);
          });
          mount.appendChild(sGrid);
        }

        if (p.cfg.crosshair) {
          var xh = el('div', 'xh-box');
          var xhHead = el('div', 'xh-head');
          xhHead.appendChild(el('span', 'r-stat-lbl', 'Превью прицела CS2'));
          var toggle = el('div', 'xh-wall-toggle');
          var bDark = el('button', 'xh-w-btn' + (activeCrosshairWall === 'dark' ? ' active' : ''), 'Тёмный');
          var bLight = el('button', 'xh-w-btn' + (activeCrosshairWall === 'light' ? ' active' : ''), 'Светлый');
          bDark.type = bLight.type = 'button';
          toggle.appendChild(bDark);
          toggle.appendChild(bLight);
          xhHead.appendChild(toggle);
          xh.appendChild(xhHead);

          var box = el('div', 'xh-canvas-wrap' + (activeCrosshairWall === 'light' ? ' is-light-wall' : ''));
          var cv = document.createElement('canvas');
          cv.setAttribute('aria-label', 'Прицел ' + p.nick);
          box.appendChild(cv);
          xh.appendChild(box);

          var ro = null;
          var redraw = function () {
            if (document.body.contains(cv)) {
              drawCrosshair(cv, p.cfg.crosshair);
            } else {
              window.removeEventListener('resize', redraw);
              if (ro) { ro.disconnect(); ro = null; }
            }
          };
          if ('ResizeObserver' in window) {
            ro = new ResizeObserver(redraw);
            ro.observe(box);
          }
          window.addEventListener('resize', redraw, { passive: true });
          bDark.addEventListener('click', function () {
            activeCrosshairWall = 'dark';
            box.classList.remove('is-light-wall');
            bDark.classList.add('active'); bLight.classList.remove('active');
            redraw();
          });
          bLight.addEventListener('click', function () {
            activeCrosshairWall = 'light';
            box.classList.add('is-light-wall');
            bLight.classList.add('active'); bDark.classList.remove('active');
            redraw();
          });

          xh.appendChild(el('code', 'xh-code mono', p.cfg.crosshair));

          var copyBtn = el('button', 's-btn s-btn-light xh-copy');
          copyBtn.type = 'button';
          copyBtn.appendChild(createIcon('copy'));
          var copyLbl = el('span', null, 'Копировать код прицела');
          copyBtn.appendChild(copyLbl);
          var timer = null;
          copyBtn.addEventListener('click', function () {
            copyText(p.cfg.crosshair).then(function () {
              copyLbl.textContent = 'Скопировано';
            }, function () {
              copyLbl.textContent = 'Ошибка копирования';
            }).then(function () {
              clearTimeout(timer);
              timer = setTimeout(function () { copyLbl.textContent = 'Копировать код прицела'; }, 1800);
            });
          });
          xh.appendChild(copyBtn);
          mount.appendChild(xh);

          requestAnimationFrame(redraw);
        }
      }

      bProf.addEventListener('click', function () { renderDetail('profile'); });
      bCfg.addEventListener('click', function () { renderDetail('cfg'); });
      renderDetail(activePlayerView);

      card.appendChild(visualCol);
      card.appendChild(detailCol);

      stage.innerHTML = '';
      stage.appendChild(card);

      if (animateDir && window.gsap && !REDUCE_MOTION) {
        window.gsap.fromTo(
          card,
          { opacity: 0.25, x: animateDir * 28, scale: 0.985 },
          { opacity: 1, x: 0, scale: 1, duration: 0.42, ease: 'power3.out' }
        );
      }
    }

    function selectPlayer(idx, animate) {
      var prev = activePlayerIndex;
      idx = Math.max(0, Math.min(n - 1, idx));
      activePlayerIndex = idx;
      var dir = animate ? (idx >= prev ? 1 : -1) : 0;
      renderActivePlayer(dir);
      if (window.D1L_STAGE && window.D1L_STAGE.setRosterFocus) {
        window.D1L_STAGE.setRosterFocus(idx);
      }
    }

    selectPlayerFn = selectPlayer;
    if (prevBtn) prevBtn.addEventListener('click', function () { selectPlayer(activePlayerIndex - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { selectPlayer(activePlayerIndex + 1, true); });

    // Touch swipe on roster stage (mobile-native horizontal gesture without locking vertical scroll!)
    var sx = 0, sy = 0, tracking = false;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchcancel', function () { tracking = false; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - sx;
      var dy = t.clientY - sy;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        selectPlayer(activePlayerIndex + (dx < 0 ? 1 : -1), true);
      }
    }, { passive: true });

    updateSteamUIFn = function () {
      var onlineCount = 0;
      var ingameCount = 0;
      var ingameNicks = [];

      DATA.players.forEach(function (p, i) {
        var st = steamState[p.id];
        if (st.status === 'ingame') { onlineCount++; ingameCount++; ingameNicks.push(p.nick); }
        else if (st.status === 'online') { onlineCount++; }

        var tab = tabNodes[i];
        if (tab) {
          var d = tab.querySelector('.status-dot');
          if (d) d.className = 'status-dot is-' + st.status;
        }
        if (st.avatar) {
          var repAv = $('.replay-av[data-player-id="' + p.id + '"]');
          if (repAv) buildAvatarImg(repAv, st.avatar, p.nick);
        }
      });

      var activeCard = stage.querySelector('.roster-card');
      var cp = DATA.players[activePlayerIndex];
      if (activeCard && cp) {
        var cst = steamState[cp.id];
        var badge = activeCard.querySelector('.roster-live-badge');
        if (badge) {
          badge.className = 'roster-live-badge is-' + cst.status;
          var dot = badge.querySelector('.status-dot');
          var lbl = badge.querySelector('.st-label');
          if (dot) dot.className = 'status-dot is-' + cst.status;
          if (lbl) lbl.textContent = cst.text;
          if (cst.avatar) {
            var mav = badge.querySelector('.roster-steam-av');
            if (mav) buildAvatarImg(mav, cst.avatar, cp.nick);
          }
        }
      }

      var stateCls = ingameCount > 0 ? 'is-ingame' : (onlineCount > 0 ? 'is-online' : 'is-offline');
      ['onlineCount', 'navOnlineCount', 'drawerOnlineCount'].forEach(function (id) {
        var node = document.getElementById(id);
        if (node) node.textContent = String(onlineCount);
      });
      ['onlineTotal', 'navOnlineTotal', 'drawerOnlineTotal'].forEach(function (id) {
        var node = document.getElementById(id);
        if (node) node.textContent = String(n);
      });
      ['navOnlinePill', 'heroOnlineCell', 'rosterLiveSummary', 'drawerOnlineBox'].forEach(function (id) {
        var box = document.getElementById(id);
        if (!box) return;
        box.classList.remove('is-ingame', 'is-online', 'is-offline');
        box.classList.add(stateCls);
      });
      var sumTxt = $('#rosterLiveText');
      if (sumTxt) {
        if (ingameCount > 0) sumTxt.textContent = 'В игре: ' + ingameNicks.join(', ');
        else if (onlineCount > 0) sumTxt.textContent = 'В сети Steam: ' + onlineCount + ' из ' + n;
        else sumTxt.textContent = 'Сейчас все офлайн в Steam';
      }
    };

    renderActivePlayer(0);
  }

  /* ==========================================================
     STEAM CLOUDFLARE WORKER
     ========================================================== */
  function initSteamWorker() {
    var inFlight = false;
    var loadedOnce = false;
    var lastAt = 0;

    function apply(list) {
      var seen = {};
      list.forEach(function (w) {
        if (!w || !w.id) return;
        var id = String(w.id);
        if (!steamState[id]) return;
        seen[id] = true;
        var label = String(w.label || '').trim();
        var low = label.toLowerCase();
        var status = 'offline';
        var text = 'Офлайн';
        if (low === 'in game' || w.inGame) {
          status = 'ingame';
          var g = shortGame(w.inGame);
          text = 'В игре' + (g ? ': ' + g : '');
        } else if (low === 'online') {
          status = 'online';
          text = 'Онлайн';
        } else if (label && low !== 'offline') {
          status = 'online';
          text = localizeSteamLabel(label);
        }
        steamState[id].status = status;
        steamState[id].text = text;
        if (isSafeUrl(w.avatar)) steamState[id].avatar = w.avatar;
      });
      Object.keys(steamState).forEach(function (id) {
        if (!seen[id] && steamState[id].status === 'loading') {
          steamState[id].status = 'offline';
          steamState[id].text = 'Офлайн';
        }
      });
      if (updateSteamUIFn) updateSteamUIFn();
    }

    function fallbackOffline() {
      if (loadedOnce) return;
      Object.keys(steamState).forEach(function (id) {
        if (steamState[id].status === 'loading') {
          steamState[id].status = 'offline';
          steamState[id].text = 'Офлайн';
        }
      });
      if (updateSteamUIFn) updateSteamUIFn();
    }

    function poll() {
      if (inFlight || !DATA.STEAM_WORKER_URL) return;
      inFlight = true;
      lastAt = Date.now();
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, DATA.FETCH_TIMEOUT_MS || 8000);
      fetch(DATA.STEAM_WORKER_URL, ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (p) {
          clearTimeout(timer); inFlight = false;
          if (!p || p.error || !Array.isArray(p.players)) throw new Error('bad');
          loadedOnce = true;
          apply(p.players);
        })
        .catch(function () {
          clearTimeout(timer); inFlight = false;
          fallbackOffline();
        });
    }

    poll();
    setInterval(function () { if (!document.hidden) poll(); }, DATA.REFRESH_MS || 60000);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - lastAt > 15000) poll();
    });
  }

  /* ==========================================================
     SECTION 5: HIGHLIGHTS GALLERY (VERTICAL REELS ON MOBILE / 16:9 ON DESKTOP)
     ========================================================== */
  function initGallery() {
    var grid = $('#galleryGrid');
    var countEl = $('#galleryCount');
    if (!grid || !DATA.gallery) return;

    var items = DATA.gallery;
    if (countEl) countEl.textContent = items.length + ' клипа';

    var activeInlineVideos = [];
    grid.innerHTML = '';

    items.forEach(function (item, idx) {
      var mediaSrc = IS_MOBILE && MOBILE_MEDIA[idx] ? MOBILE_MEDIA[idx].src : ('../' + item.src);
      var posterSrc = IS_MOBILE && MOBILE_MEDIA[idx] ? MOBILE_MEDIA[idx].poster : ('../' + item.poster);

      var card = el('article', 'reel-card');
      card.dataset.index = String(idx);

      var stageBox = el('div', 'reel-media');
      var vid = document.createElement('video');
      vid.className = 'reel-video';
      vid.src = mediaSrc;
      vid.poster = posterSrc;
      vid.muted = true;
      vid.loop = true;
      vid.playsInline = true;
      vid.setAttribute('playsinline', '');
      vid.setAttribute('webkit-playsinline', '');
      vid.setAttribute('muted', '');
      vid.preload = 'metadata';
      stageBox.appendChild(vid);
      activeInlineVideos.push(vid);

      var topBar = el('div', 'reel-top');
      topBar.appendChild(el('span', 'reel-tag mono', item.tag || 'Клип'));

      var ctrlGroup = el('div', 'reel-ctrls');
      var muteBtn = el('button', 'reel-icon-btn');
      muteBtn.type = 'button';
      muteBtn.setAttribute('aria-label', 'Включить или выключить звук');
      muteBtn.appendChild(createIcon('volume-x'));
      muteBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var nextMuted = !vid.muted;
        // Mute all other videos when unmuting one
        if (!nextMuted) {
          activeInlineVideos.forEach(function (other) { if (other !== vid) other.muted = true; });
          $$('.reel-mute-btn').forEach(function (b) { b.innerHTML = ''; b.appendChild(createIcon('volume-x')); });
        }
        vid.muted = nextMuted;
        muteBtn.innerHTML = '';
        muteBtn.appendChild(createIcon(vid.muted ? 'volume-x' : 'volume-2'));
        if (vid.paused) {
          var pr = vid.play();
          if (pr && pr.catch) pr.catch(function () {});
        }
      });
      muteBtn.classList.add('reel-mute-btn');
      ctrlGroup.appendChild(muteBtn);

      var expandBtn = el('button', 'reel-icon-btn');
      expandBtn.type = 'button';
      expandBtn.setAttribute('aria-label', 'Открыть ' + item.title + ' на весь экран');
      expandBtn.appendChild(createIcon('maximize'));
      expandBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        openLightbox(idx);
      });
      ctrlGroup.appendChild(expandBtn);
      topBar.appendChild(ctrlGroup);
      stageBox.appendChild(topBar);

      var foot = el('div', 'reel-foot');
      foot.appendChild(el('div', 'reel-moment', item.moment));
      foot.appendChild(el('div', 'reel-sub mono', item.player + ' · ' + item.meta));
      stageBox.appendChild(foot);

      // Tap / click card opens cinema lightbox (or toggles play)
      stageBox.addEventListener('click', function () { openLightbox(idx); });
      card.appendChild(stageBox);
      grid.appendChild(card);
    });

    // Smooth iPhone/Android viewport playback: ONLY play the visible centered clip, pause offscreen!
    if ('IntersectionObserver' in window) {
      var vidIO = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting && en.intersectionRatio >= 0.45) {
            var p = v.play();
            if (p && p.catch) p.catch(function () {});
          } else {
            if (!v.paused) v.pause();
          }
        });
      }, { threshold: [0.15, 0.5] });
      activeInlineVideos.forEach(function (v) { vidIO.observe(v); });
    }

    // Lightbox modal
    var lb = null, lbVid, lbTitle, lbMeta, lbClose, lbPrev, lbNext;
    var cur = 0, isOpen = false;

    function buildLightbox() {
      lb = el('div', 'lightbox');
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Просмотр момента');

      var inner = el('div', 'lb-inner');
      var media = el('div', 'lb-stage');
      lbVid = document.createElement('video');
      lbVid.controls = true;
      lbVid.playsInline = true;
      lbVid.setAttribute('playsinline', '');
      lbVid.setAttribute('webkit-playsinline', '');
      lbVid.preload = 'metadata';
      media.appendChild(lbVid);

      var bar = el('div', 'lb-bar');
      var info = el('div', 'lb-info');
      lbTitle = el('b', 'lb-title');
      lbMeta = el('span', 'lb-meta mono');
      info.appendChild(lbTitle);
      info.appendChild(lbMeta);

      var acts = el('div', 'lb-actions');
      lbPrev = el('button', 'lb-btn lb-icon'); lbPrev.type = 'button'; lbPrev.appendChild(createIcon('chevron-left'));
      lbNext = el('button', 'lb-btn lb-icon'); lbNext.type = 'button'; lbNext.appendChild(createIcon('chevron-right'));
      lbClose = el('button', 'lb-btn'); lbClose.type = 'button';
      lbClose.appendChild(el('span', null, 'Закрыть')); lbClose.appendChild(createIcon('x'));
      lbPrev.setAttribute('aria-label', 'Предыдущий');
      lbNext.setAttribute('aria-label', 'Следующий');
      lbClose.setAttribute('aria-label', 'Закрыть');
      acts.appendChild(lbPrev); acts.appendChild(lbNext); acts.appendChild(lbClose);
      bar.appendChild(info); bar.appendChild(acts);

      inner.appendChild(media); inner.appendChild(bar);
      lb.appendChild(inner);
      document.body.appendChild(lb);

      lbPrev.addEventListener('click', function () { openLightbox(cur - 1); });
      lbNext.addEventListener('click', function () { openLightbox(cur + 1); });
      lbClose.addEventListener('click', closeLightbox);
      lb.addEventListener('click', function (e) { if (e.target === lb) closeLightbox(); });
      document.addEventListener('keydown', function (e) {
        if (!isOpen) return;
        if (e.key === 'Escape') closeLightbox();
        else if (e.key === 'ArrowLeft') openLightbox(cur - 1);
        else if (e.key === 'ArrowRight') openLightbox(cur + 1);
      });
    }

    function openLightbox(idx) {
      if (!lb) buildLightbox();
      // Pause inline previews while modal is open
      activeInlineVideos.forEach(function (v) { if (!v.paused) v.pause(); });
      cur = ((idx % items.length) + items.length) % items.length;
      var item = items[cur];
      var src = IS_MOBILE && MOBILE_MEDIA[cur] ? MOBILE_MEDIA[cur].src : ('../' + item.src);
      var poster = IS_MOBILE && MOBILE_MEDIA[cur] ? MOBILE_MEDIA[cur].poster : ('../' + item.poster);

      lbTitle.textContent = item.title;
      lbMeta.textContent = item.meta;
      lbVid.poster = poster;
      lbVid.src = src;
      lbVid.muted = false;
      var pr = lbVid.play();
      if (pr && pr.catch) pr.catch(function () { lbVid.muted = true; lbVid.play().catch(function () {}); });

      if (!isOpen) {
        isOpen = true;
        lb.hidden = false;
        document.body.classList.add('no-scroll');
        requestAnimationFrame(function () { lb.classList.add('open'); });
      }
    }

    function closeLightbox() {
      if (!lb || !isOpen) return;
      isOpen = false;
      lb.classList.remove('open');
      lbVid.pause();
      lbVid.removeAttribute('src');
      lbVid.load();
      document.body.classList.remove('no-scroll');
      setTimeout(function () { if (!isOpen) lb.hidden = true; }, 220);
    }
  }

  /* ==========================================================
     NAVIGATION DRAWER + SINGLE TOP SCROLL PROGRESS
     ========================================================== */
  function initChrome() {
    var burger = $('#burgerBtn');
    var drawer = $('#navDrawer');
    if (burger && drawer) {
      function setOpen(open) {
        burger.classList.toggle('open', open);
        drawer.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', String(open));
        drawer.setAttribute('aria-hidden', String(!open));
        document.body.classList.toggle('no-scroll', open);
      }
      burger.addEventListener('click', function () { setOpen(!drawer.classList.contains('open')); });
      $$('a', drawer).forEach(function (a) { a.addEventListener('click', function () { setOpen(false); }); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) setOpen(false); });
    }

    var progBar = $('#scrollProgress');
    var topBtn = $('#backToTop');
    var ticking = false;
    function updateChrome() {
      ticking = false;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var ratio = Math.max(0, Math.min(1, window.scrollY / max));
      if (progBar) progBar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      if (topBtn) topBtn.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.6);
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateChrome); }
    }, { passive: true });
    updateChrome();

    if (topBtn) {
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: REDUCE_MOTION ? 'auto' : 'smooth' });
      });
    }
  }

  /* ==========================================================
     MASTER GSAP + SCROLLTRIGGER CHOREOGRAPHY (6 SECTIONS, 5 TRANSITIONS)
     ========================================================== */
  function initChoreography() {
    if (!window.gsap || !window.ScrollTrigger) return;
    var gsap = window.gsap;
    var ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });

    if (REDUCE_MOTION) return;

    var stage = window.D1L_STAGE;
    var rig = stage ? stage.rig : null;

    // 0. Intro Entrance (Hero wordmark + telemetry)
    gsap.fromTo(
      '.hero-word-a',
      { y: 26, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.72, ease: 'power3.out', delay: 0.08 }
    );
    gsap.fromTo(
      '.hero-word-b',
      { y: 34, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.78, ease: 'power3.out', delay: 0.16 }
    );
    gsap.fromTo(
      '.hero-stagger',
      { y: 18, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.62, stagger: 0.06, ease: 'power3.out', delay: 0.2 }
    );

    var sectionIds = ['#s1-hero', '#s2-stats', '#s3-replay', '#s4-roster', '#s5-gallery', '#s6-support'];
    var masterST = null;

    function buildMaster3D() {
      var activeStage = window.D1L_STAGE;
      var activeRig = activeStage ? activeStage.rig : null;
      if (!activeRig) return false;
      if (masterST) {
        masterST.kill();
        masterST = null;
      }
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      var pts = sectionIds.map(function (id, idx) {
        var node = $(id);
        if (!node) return idx / (sectionIds.length - 1);
        var y = Math.max(0, node.offsetTop - (idx === 0 ? 0 : window.innerHeight * 0.22));
        return Math.max(0, Math.min(1, y / maxScroll));
      });
      // Guarantee strictly monotonic normalized stops [0 .. 1]
      pts[0] = 0;
      pts[5] = 1;
      for (var k = 1; k < 5; k++) {
        pts[k] = Math.max(pts[k - 1] + 0.08, Math.min(0.92, pts[k]));
      }

      // Exact keyframe poses for S1..S6 (Mobile 393x852 vs Desktop 1512x945)
      var poses = IS_MOBILE
        ? [
            // S1 Hero: Crown floating cleanly above D1LDONS TEAM wordmark with clear margin
            {
              rootX: 0.0, rootY: 1.08, rootZ: 0.0,
              rootRotX: 0.34, rootRotY: -0.26, rootRotZ: 0.12, rootScale: 0.82,
              camX: 0.0, camY: 0.12, camZ: 7.75, camFov: 44,
              outerRotX: 0.0, outerRotZ: 0.0, outerScale: 1.0,
              innerRotX: 0.58, innerRotY: -0.34, innerRotZ: 0.0, innerScale: 1.0,
              coreY: 0.0, coreZ: 0.0, coreScale: 1.0,
              pinsScale: 1.0, shardSpread: 0.96, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.20, lightAngle: 0.0
            },
            // S2 Stats: Flattened horizontal tactical radar plane, 4 shards spread to edges
            {
              rootX: 0.0, rootY: 1.32, rootZ: -0.95,
              rootRotX: 1.24, rootRotY: 0.95, rootRotZ: -0.18, rootScale: 0.76,
              camX: 0.0, camY: 0.05, camZ: 8.10, camFov: 44,
              outerRotX: 0.26, outerRotZ: Math.PI * 0.75, outerScale: 1.08,
              innerRotX: 0.18, innerRotY: 0.4, innerRotZ: -Math.PI * 0.85, innerScale: 1.0,
              coreY: 0.0, coreZ: 0.0, coreScale: 0.92,
              pinsScale: 0.95, shardSpread: 1.65, shardTriad: 0.0, shardZ: -0.2,
              veilAlpha: 0.64, lightAngle: 1.25
            },
            // S3 Replay 2026: 180deg gyro flip into trophy halo, Shards 1..3 triad crest
            {
              rootX: -0.28, rootY: 1.02, rootZ: -0.60,
              rootRotX: 0.26, rootRotY: Math.PI * 1.25, rootRotZ: 0.32, rootScale: 0.84,
              camX: 0.0, camY: 0.08, camZ: 7.50, camFov: 44,
              outerRotX: 0.0, outerRotZ: Math.PI * 1.65, outerScale: 1.04,
              innerRotX: 0.16, innerRotY: -0.15, innerRotZ: Math.PI * 0.9, innerScale: 1.02,
              coreY: 0.06, coreZ: 0.0, coreScale: 1.04,
              pinsScale: 0.92, shardSpread: 1.15, shardTriad: 1.0, shardZ: 0.1,
              veilAlpha: 0.64, lightAngle: 2.55
            },
            // S4 Roster: Straight-on CS2 sniper scope lock-on framing squad
            {
              rootX: 0.0, rootY: 1.32, rootZ: -0.38,
              rootRotX: 0.04, rootRotY: Math.PI * 2.0, rootRotZ: 0.0, rootScale: 0.88,
              camX: 0.0, camY: 0.10, camZ: 6.90, camFov: 43,
              outerRotX: 0.0, outerRotZ: Math.PI * 2.5, outerScale: 1.10,
              innerRotX: 0.06, innerRotY: 0.0, innerRotZ: Math.PI * 1.6, innerScale: 1.04,
              coreY: 0.0, coreZ: 0.0, coreScale: 0.96,
              pinsScale: 1.22, shardSpread: 1.22, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.62, lightAngle: 3.85
            },
            // S5 Highlights Cinema: Aperture expands wide around perimeter, core dives deep
            {
              rootX: 0.0, rootY: 0.0, rootZ: -0.95,
              rootRotX: 0.18, rootRotY: Math.PI * 2.85, rootRotZ: 0.42, rootScale: 1.06,
              camX: 0.0, camY: 0.0, camZ: 7.65, camFov: 46,
              outerRotX: 0.08, outerRotZ: Math.PI * 3.45, outerScale: 1.56,
              innerRotX: 0.25, innerRotY: 0.2, innerRotZ: Math.PI * 2.6, innerScale: 1.42,
              coreY: -0.25, coreZ: -2.25, coreScale: 0.65,
              pinsScale: 1.38, shardSpread: 1.92, shardTriad: 0.0, shardZ: -0.5,
              veilAlpha: 0.66, lightAngle: 5.10
            },
            // S6 Pause Plans & Portals: Converges back into tranquil equilibrium loop
            {
              rootX: 0.0, rootY: 0.72, rootZ: 0.0,
              rootRotX: 0.34, rootRotY: Math.PI * 4.0, rootRotZ: 0.14, rootScale: 0.88,
              camX: 0.0, camY: 0.10, camZ: 7.45, camFov: 44,
              outerRotX: 0.0, outerRotZ: Math.PI * 4.0, outerScale: 0.96,
              innerRotX: 0.56, innerRotY: -0.32, innerRotZ: Math.PI * 3.2, innerScale: 0.96,
              coreY: 0.0, coreZ: 0.0, coreScale: 1.0,
              pinsScale: 0.96, shardSpread: 1.02, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.48, lightAngle: 6.28
            }
          ]
        : [
            // Desktop S1 Hero (right editorial lane)
            {
              rootX: 1.28, rootY: 0.08, rootZ: 0.0,
              rootRotX: 0.32, rootRotY: -0.34, rootRotZ: 0.12, rootScale: 1.06,
              camX: 0.0, camY: 0.05, camZ: 5.75, camFov: 36,
              outerRotX: 0.0, outerRotZ: 0.0, outerScale: 1.0,
              innerRotX: 0.58, innerRotY: -0.34, innerRotZ: 0.0, innerScale: 1.0,
              coreY: 0.0, coreZ: 0.0, coreScale: 1.0,
              pinsScale: 1.0, shardSpread: 1.0, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.20, lightAngle: 0.0
            },
            // Desktop S2 Stats (left radar horizon)
            {
              rootX: -1.52, rootY: 0.24, rootZ: -0.45,
              rootRotX: 1.20, rootRotY: 0.90, rootRotZ: -0.18, rootScale: 0.92,
              camX: 0.0, camY: 0.04, camZ: 6.20, camFov: 36,
              outerRotX: 0.25, outerRotZ: Math.PI * 0.75, outerScale: 1.08,
              innerRotX: 0.18, innerRotY: 0.35, innerRotZ: -Math.PI * 0.85, innerScale: 1.0,
              coreY: 0.0, coreZ: 0.0, coreScale: 0.92,
              pinsScale: 0.96, shardSpread: 1.72, shardTriad: 0.0, shardZ: -0.2,
              veilAlpha: 0.52, lightAngle: 1.25
            },
            // Desktop S3 Replay 2026 (right trophy elevation + triad)
            {
              rootX: 1.55, rootY: 0.16, rootZ: -0.25,
              rootRotX: 0.26, rootRotY: Math.PI * 1.25, rootRotZ: 0.30, rootScale: 1.02,
              camX: 0.0, camY: 0.05, camZ: 5.85, camFov: 36,
              outerRotX: 0.0, outerRotZ: Math.PI * 1.65, outerScale: 1.05,
              innerRotX: 0.18, innerRotY: -0.18, innerRotZ: Math.PI * 0.9, innerScale: 1.02,
              coreY: 0.04, coreZ: 0.0, coreScale: 1.04,
              pinsScale: 0.94, shardSpread: 1.15, shardTriad: 1.0, shardZ: 0.1,
              veilAlpha: 0.40, lightAngle: 2.55
            },
            // Desktop S4 Roster (left locked sniper reticle framing portrait stage)
            {
              rootX: -1.58, rootY: 0.08, rootZ: -0.15,
              rootRotX: 0.04, rootRotY: Math.PI * 2.0, rootRotZ: 0.0, rootScale: 1.04,
              camX: 0.0, camY: 0.04, camZ: 5.55, camFov: 35,
              outerRotX: 0.0, outerRotZ: Math.PI * 2.5, outerScale: 1.10,
              innerRotX: 0.06, innerRotY: 0.0, innerRotZ: Math.PI * 1.6, innerScale: 1.04,
              coreY: 0.0, coreZ: 0.0, coreScale: 0.96,
              pinsScale: 1.24, shardSpread: 1.24, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.42, lightAngle: 3.85
            },
            // Desktop S5 Highlights Cinema (center wide aperture open)
            {
              rootX: 0.0, rootY: 0.0, rootZ: -0.85,
              rootRotX: 0.18, rootRotY: Math.PI * 2.85, rootRotZ: 0.40, rootScale: 1.18,
              camX: 0.0, camY: 0.0, camZ: 6.10, camFov: 38,
              outerRotX: 0.08, outerRotZ: Math.PI * 3.45, outerScale: 1.60,
              innerRotX: 0.25, innerRotY: 0.2, innerRotZ: Math.PI * 2.6, innerScale: 1.44,
              coreY: -0.20, coreZ: -2.25, coreScale: 0.65,
              pinsScale: 1.40, shardSpread: 1.98, shardTriad: 0.0, shardZ: -0.5,
              veilAlpha: 0.56, lightAngle: 5.10
            },
            // Desktop S6 Pause Plans & Portals (right serene equilibrium)
            {
              rootX: 1.32, rootY: 0.12, rootZ: 0.0,
              rootRotX: 0.32, rootRotY: Math.PI * 4.0, rootRotZ: 0.12, rootScale: 1.02,
              camX: 0.0, camY: 0.05, camZ: 5.80, camFov: 36,
              outerRotX: 0.0, outerRotZ: Math.PI * 4.0, outerScale: 0.98,
              innerRotX: 0.56, innerRotY: -0.32, innerRotZ: Math.PI * 3.2, innerScale: 0.98,
              coreY: 0.0, coreZ: 0.0, coreScale: 1.0,
              pinsScale: 0.98, shardSpread: 1.04, shardTriad: 0.0, shardZ: 0.0,
              veilAlpha: 0.34, lightAngle: 6.28
            }
          ];

      var masterTl = gsap.timeline({ paused: true });
      masterTl.set(activeRig, poses[0], 0);
      for (var s = 1; s < poses.length; s++) {
        var dur = Math.max(0.05, pts[s] - pts[s - 1]);
        var tweenProps = Object.assign({ duration: dur, ease: 'power1.inOut' }, poses[s]);
        masterTl.to(activeRig, tweenProps, pts[s - 1]);
      }

      masterST = ScrollTrigger.create({
        trigger: '#storyMain',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.65,
        animation: masterTl
      });
      return true;
    }

    if (!buildMaster3D()) {
      window.addEventListener('d1l:stage-ready', function () {
        buildMaster3D();
        ScrollTrigger.refresh();
      }, { once: true });
    }
    window.addEventListener('load', function () { buildMaster3D(); ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { buildMaster3D(); ScrollTrigger.refresh(); });
    }

    // ------------------------------------------------------------
    // FOREGROUND DOM + SVG SCRUBBED TRANSITIONS (ALL 5 TRANSITIONS)
    // ------------------------------------------------------------

    // T1 -> T2: Split Hero words outward + draw vertical SVG spine + KPI & rating bars
    var t12 = gsap.timeline({
      scrollTrigger: {
        trigger: '#s1-hero',
        start: 'top top',
        endTrigger: '#s2-stats',
        end: 'top 38%',
        scrub: 0.65
      }
    });
    t12.to('.hero-word-a', { x: IS_MOBILE ? -34 : -68, opacity: 0.25, ease: 'none' }, 0)
       .to('.hero-word-b', { x: IS_MOBILE ? 34 : 68, opacity: 0.25, ease: 'none' }, 0)
       .to('.hero-telemetry', { y: -22, scale: 0.96, opacity: 0.35, ease: 'none' }, 0);

    var spine12 = $('#spine12');
    if (spine12) {
      var len12 = spine12.getTotalLength ? spine12.getTotalLength() : 160;
      gsap.set(spine12, { strokeDasharray: len12, strokeDashoffset: len12 });
      t12.to(spine12, { strokeDashoffset: 0, ease: 'none' }, 0.15);
    }

    gsap.fromTo(
      '#s2-stats .kpi-tile',
      { y: 32, scale: 0.92, opacity: 0.35 },
      {
        y: 0, scale: 1, opacity: 1, stagger: 0.08, ease: 'none',
        scrollTrigger: { trigger: '#kpiGrid', start: 'top 94%', end: 'top 48%', scrub: 0.6 }
      }
    );
    gsap.fromTo(
      '#s2-stats .compare-fill',
      { scaleX: 0 },
      {
        scaleX: function (_, t) { return parseFloat(t.dataset.ratio || '1'); },
        stagger: 0.08, ease: 'none',
        scrollTrigger: { trigger: '#compareList', start: 'top 90%', end: 'top 44%', scrub: 0.65 }
      }
    );
    gsap.fromTo(
      '#s2-stats .goal-year-scrub',
      { y: 20, letterSpacing: '0.07em' },
      {
        y: -12, letterSpacing: '-0.02em', ease: 'none',
        scrollTrigger: { trigger: '#goalCardWrap', start: 'top 95%', end: 'bottom 25%', scrub: 0.7 }
      }
    );
    gsap.fromTo(
      '#s2-stats .pillar-cell',
      { y: 24, opacity: 0.35 },
      {
        y: 0, opacity: 1, stagger: 0.09, ease: 'none',
        scrollTrigger: { trigger: '#pillarsGrid', start: 'top 92%', end: 'top 46%', scrub: 0.6 }
      }
    );

    // T2 -> T3: SVG spine + 2026 watermark sweep + 3D perspective pitch on Replay dossiers
    var spine23 = $('#spine23');
    if (spine23) {
      var len23 = spine23.getTotalLength ? spine23.getTotalLength() : 160;
      gsap.set(spine23, { strokeDasharray: len23, strokeDashoffset: len23 });
      gsap.to(spine23, {
        strokeDashoffset: 0, ease: 'none',
        scrollTrigger: { trigger: '#s2-stats', start: 'bottom 90%', endTrigger: '#s3-replay', end: 'top 35%', scrub: 0.65 }
      });
    }

    gsap.fromTo(
      '.replay-watermark',
      { xPercent: 14 },
      {
        xPercent: -18, ease: 'none',
        scrollTrigger: { trigger: '#s3-replay', start: 'top bottom', end: 'bottom top', scrub: 0.7 }
      }
    );

    $$('#replayGrid .replay-dossier').forEach(function (card) {
      gsap.fromTo(
        card,
        { y: 44, scale: 0.94, rotateX: IS_MOBILE ? 7 : 5, opacity: 0.35 },
        {
          y: 0, scale: 1, rotateX: 0, opacity: 1, ease: 'none',
          scrollTrigger: { trigger: card, start: 'top 94%', end: 'top 54%', scrub: 0.65 }
        }
      );
    });

    // T3 -> T4: Scope crosshair line draws outward + Roster deck kinetic lock-on
    gsap.fromTo(
      '.scope-rail-line',
      { scaleX: 0 },
      {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: '#s3-replay', start: 'bottom 88%', endTrigger: '#s4-roster', end: 'top 30%', scrub: 0.65 }
      }
    );
    gsap.fromTo(
      '#rosterStage',
      { y: 36, scale: 0.95 },
      {
        y: 0, scale: 1, ease: 'none',
        scrollTrigger: { trigger: '#s4-roster', start: 'top 88%', end: 'top 38%', scrub: 0.65 }
      }
    );

    // T4 -> T5: Opposing split headline merge + focal scale scrub on every cinema reel
    var t45 = gsap.timeline({
      scrollTrigger: {
        trigger: '#s4-roster',
        start: 'bottom 86%',
        endTrigger: '#s5-gallery',
        end: 'top 28%',
        scrub: 0.65
      }
    });
    t45.fromTo('.gal-word-a', { x: IS_MOBILE ? -36 : -72, opacity: 0.25 }, { x: 0, opacity: 1, ease: 'none' }, 0.1)
       .fromTo('.gal-word-b', { x: IS_MOBILE ? 36 : 72, opacity: 0.25 }, { x: 0, opacity: 1, ease: 'none' }, 0.1);

    $$('#galleryGrid .reel-card').forEach(function (card) {
      gsap.fromTo(
        card,
        { scale: 0.93, y: 34 },
        {
          scale: 1.0, y: 0, ease: 'none',
          scrollTrigger: { trigger: card, start: 'top 95%', end: 'top 44%', scrub: 0.65 }
        }
      );
    });

    // T5 -> T6: Convergence spine + 01/02/03 sequential unstack + portals
    var spine56 = $('#spine56');
    if (spine56) {
      var len56 = spine56.getTotalLength ? spine56.getTotalLength() : 160;
      gsap.set(spine56, { strokeDasharray: len56, strokeDashoffset: len56 });
      gsap.to(spine56, {
        strokeDashoffset: 0, ease: 'none',
        scrollTrigger: { trigger: '#s5-gallery', start: 'bottom 88%', endTrigger: '#s6-support', end: 'top 35%', scrub: 0.65 }
      });
    }

    gsap.fromTo(
      '#goalsGrid .goal-step',
      { y: 34, x: IS_MOBILE ? -14 : 0, opacity: 0.3 },
      {
        y: 0, x: 0, opacity: 1, stagger: 0.12, ease: 'none',
        scrollTrigger: { trigger: '#goalsGrid', start: 'top 92%', end: 'top 44%', scrub: 0.65 }
      }
    );
    gsap.fromTo(
      '#supportGrid .portal-card',
      { y: 32, scale: 0.95, opacity: 0.35 },
      {
        y: 0, scale: 1, opacity: 1, stagger: 0.1, ease: 'none',
        scrollTrigger: { trigger: '#supportGrid', start: 'top 94%', end: 'top 52%', scrub: 0.65 }
      }
    );

    window.addEventListener('load', function () { ScrollTrigger.refresh(); });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
    }
  }

  // Diagnostic telemetry hook for QA verification (read-only)
  window.D1L_STORY_DEBUG = {
    getState: function () {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      return {
        mode: MODE,
        scrollY: Math.round(window.scrollY),
        scrollProgress: +(window.scrollY / max).toFixed(4),
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        activePlayer: DATA.players[activePlayerIndex] ? DATA.players[activePlayerIndex].nick : null,
        stage3d: window.D1L_STAGE ? window.D1L_STAGE.getSnapshot() : null,
        videos: $$('video.reel-video').map(function (v) {
          return { src: v.getAttribute('src'), paused: v.paused, readyState: v.readyState, muted: v.muted, playsInline: v.playsInline };
        })
      };
    }
  };

  /* ---------- BOOT ---------- */
  initHeroAndMeta();
  initClock();
  initStats();
  initReplay2026();
  initRoster();
  initSteamWorker();
  initGallery();
  initChrome();
  initChoreography();
})();
