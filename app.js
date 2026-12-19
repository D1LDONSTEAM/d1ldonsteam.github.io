/* ==========================================================
   D1LDONS TEAM — app.js
   • Статистика Premier / FACEIT и сравнение состава
   • Шоукейс состава (4 игрока) и живые статусы Steam (Cloudflare Worker)
   • Визуальный превью-рендер прицела CS2 из консольных команд
   • Галерея моментов и лайтбокс
   • Мобильное меню, часы MSK, scrollspy и плавные переходы
   ========================================================== */
(function () {
  'use strict';

  var DATA = window.D1L_DATA;
  if (!DATA) return;

  var PAUSE = !!DATA.PAUSE_MODE;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  /* ---------- DOM HELPERS ---------- */
  function $(sel, root) {
    return (root || document).querySelector(sel);
  }

  function $$(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var ICONS = {
    'arrow-up-right': [
      ['path', { d: 'M7 7h10v10' }],
      ['path', { d: 'M7 17 17 7' }]
    ],
    'chevron-left': [
      ['path', { d: 'm15 18-6-6 6-6' }]
    ],
    'chevron-right': [
      ['path', { d: 'm9 18 6-6-6-6' }]
    ],
    'play': [
      ['polygon', { points: '6 3 20 12 6 21 6 3' }]
    ],
    'x': [
      ['path', { d: 'M18 6 6 18' }],
      ['path', { d: 'm6 6 12 12' }]
    ],
    'bar-chart-2': [
      ['line', { x1: '18', x2: '18', y1: '20', y2: '10' }],
      ['line', { x1: '12', x2: '12', y1: '20', y2: '4' }],
      ['line', { x1: '6', x2: '6', y1: '20', y2: '14' }]
    ],
    'crosshair': [
      ['circle', { cx: '12', cy: '12', r: '10' }],
      ['line', { x1: '22', x2: '18', y1: '12', y2: '12' }],
      ['line', { x1: '6', x2: '2', y1: '12', y2: '12' }],
      ['line', { x1: '12', x2: '12', y1: '6', y2: '2' }],
      ['line', { x1: '12', x2: '12', y1: '22', y2: '18' }]
    ]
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

    var shapes = ICONS[name] || [];
    shapes.forEach(function (item) {
      var shape = document.createElementNS(SVG_NS, item[0]);
      var attrs = item[1];
      Object.keys(attrs).forEach(function (k) {
        shape.setAttribute(k, attrs[k]);
      });
      svg.appendChild(shape);
    });
    return svg;
  }

  function pad(n) {
    return (n < 10 ? '0' : '') + n;
  }

  function isSafeUrl(u) {
    return typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/.test(u);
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

  function formatNumber(value, decimals, grouped) {
    if (grouped) {
      return Math.round(value).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
    }
    return Number(value).toFixed(decimals || 0);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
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
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        ok ? resolve() : reject(new Error('copy failed'));
      } catch (e) {
        reject(e);
      }
    });
  }

  /* ---------- LIVE STATE FOR STEAM ---------- */
  var steamState = {};
  DATA.players.forEach(function (p) {
    steamState[p.id] = {
      status: 'loading', // 'ingame' | 'online' | 'offline' | 'loading'
      text: 'Загрузка',
      avatar: null
    };
  });

  var activePlayerIndex = 0;
  var activePlayerView = 'profile';
  var activeCrosshairWall = 'dark'; // 'dark' | 'light'
  var selectPlayerFn = null;
  var updateRosterLiveUIFn = null;

  /* ==========================================================
     1. HERO & STATIC COPY (С УЧЁТОМ PAUSE_MODE)
     ========================================================== */
  function initCopy() {
    var badge = $('#heroBadge');
    var badgeText = $('#heroBadgeText');
    var sub = $('#heroSubtitle');
    var note = $('#heroNote');

    var modeCopy = PAUSE ? DATA.hero.paused : DATA.hero.active;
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

    var highlightsRow = $('#highlightsRow');
    if (highlightsRow) {
      highlightsRow.innerHTML = '';
      var list = PAUSE ? DATA.about.highlights.paused : DATA.about.highlights.active;
      list.forEach(function (item) {
        var card = el('article', 'bento-card bento-mini reveal');
        card.appendChild(el('span', 'card-eyebrow', item.label));
        card.appendChild(el('div', 'bento-mini-val', item.value));
        card.appendChild(el('p', 'card-desc', item.desc));
        highlightsRow.appendChild(card);
      });
    }

    var pillarsGrid = $('#pillarsGrid');
    if (pillarsGrid) {
      pillarsGrid.innerHTML = '';
      DATA.about.pillars.forEach(function (p) {
        var card = el('div', 'pillar-card');
        card.appendChild(el('h4', null, p.title));
        card.appendChild(el('p', null, p.desc));
        pillarsGrid.appendChild(card);
      });
    }

    initReplay2026();

    var goalsHeading = $('#goalsHeading');
    if (goalsHeading) {
      goalsHeading.textContent = PAUSE ? DATA.goals.titlePaused : DATA.goals.titleActive;
    }

    var goalsGrid = $('#goalsGrid');
    if (goalsGrid) {
      goalsGrid.innerHTML = '';
      var goals = PAUSE ? DATA.goals.paused : DATA.goals.active;
      goals.forEach(function (g) {
        var card = el('article', 'bento-card goal-item reveal');
        card.appendChild(el('span', 'goal-num', g.num));
        card.appendChild(el('h3', null, g.title));
        card.appendChild(el('p', null, g.text));
        goalsGrid.appendChild(card);
      });
    }

    var supportGrid = $('#supportGrid');
    if (supportGrid) {
      supportGrid.innerHTML = '';
      DATA.support.forEach(function (s) {
        var card = el('article', 'bento-card support-card reveal');
        var top = el('div');
        top.appendChild(el('span', 'card-eyebrow', s.label));
        top.appendChild(el('h3', null, s.title));
        top.appendChild(el('p', 'card-desc', s.text));
        card.appendChild(top);

        var link = el('a', 'support-cta');
        link.href = s.url;
        link.target = '_blank';
        link.rel = 'noopener';
        link.appendChild(el('span', null, s.cta));
        link.appendChild(createIcon('arrow-up-right'));
        card.appendChild(link);
        supportGrid.appendChild(card);
      });
    }
  }

  /* ==========================================================
     2. ЧАСЫ MSK
     ========================================================== */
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
      } catch (e) {
        node.textContent = '--:--';
      }
    }
    tick();
    setInterval(tick, 15000);
  }

  /* ==========================================================
     3. СТАТИСТИКА И СРАВНЕНИЕ ИГРОКОВ
     ========================================================== */
  function initStatsBento() {
    var sw = $('#statSwitch');
    var kpiGrid = $('#kpiGrid');
    var noteEl = $('#statsNote');
    var compareTitle = $('#compareTitle');
    var compareCount = $('#compareCount');
    var compareList = $('#compareList');
    var compareFoot = $('#compareFoot');
    var panel = $('#statsPanel');
    if (!sw || !kpiGrid || !compareList) return;

    var tabs = $$('[role="tab"]', sw);
    var currentMode = 'premier';
    var hasAnimatedOnce = false;

    function animateValue(node, m) {
      if (node._raf) {
        cancelAnimationFrame(node._raf);
        node._raf = 0;
      }
      var finalStr = formatNumber(m.value, m.decimals, m.grouped) + (m.suffix || '');
      if (reduceMotion) {
        node.textContent = finalStr;
        return;
      }
      var start = null;
      var duration = 420;
      function frame(ts) {
        if (start === null) start = ts;
        var p = Math.min(1, (ts - start) / duration);
        var eased = 1 - Math.pow(1 - p, 3);
        node.textContent = formatNumber(m.value * eased, m.decimals, m.grouped) + (m.suffix || '');
        if (p < 1) {
          node._raf = requestAnimationFrame(frame);
        } else {
          node._raf = 0;
          node.textContent = finalStr;
        }
      }
      node._raf = requestAnimationFrame(frame);
    }

    function renderMode(mode, shouldAnimate) {
      currentMode = mode;
      var cfg = DATA.stats[mode];
      if (!cfg) return;

      sw.setAttribute('data-active', mode);
      tabs.forEach(function (t) {
        var on = t.getAttribute('data-mode') === mode;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        if (on && panel) panel.setAttribute('aria-labelledby', t.id);
      });

      // KPI cards
      kpiGrid.innerHTML = '';
      cfg.metrics.forEach(function (m) {
        var card = el('div', 'kpi-card');
        var num = el('div', 'kpi-num', formatNumber(m.value, m.decimals, m.grouped) + (m.suffix || ''));
        card.appendChild(num);
        card.appendChild(el('div', 'kpi-label', m.label));
        kpiGrid.appendChild(card);
        if (shouldAnimate) animateValue(num, m);
      });

      if (noteEl) {
        noteEl.textContent = PAUSE ? cfg.notePaused : cfg.noteActive;
      }

      // Comparison rows (only real player data for this mode)
      var withStats = [];
      var withoutStats = [];
      DATA.players.forEach(function (p, idx) {
        if (p[mode]) {
          withStats.push({ player: p, idx: idx, stat: p[mode] });
        } else {
          withoutStats.push(p.nick);
        }
      });

      withStats.sort(function (a, b) {
        return (b.stat.ratingNum || 0) - (a.stat.ratingNum || 0);
      });

      var maxRating = withStats.length ? (withStats[0].stat.ratingNum || 1) : 1;

      if (compareTitle) {
        compareTitle.textContent = 'Рейтинг состава · ' + (mode === 'premier' ? 'Premier S4' : 'FACEIT S8');
      }
      if (compareCount) {
        compareCount.textContent = withStats.length + ' из ' + DATA.players.length;
      }

      compareList.innerHTML = '';
      withStats.forEach(function (entry, rank) {
        var btn = el('button', 'compare-row' + (rank === 0 ? ' is-leader' : ''));
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Открыть карточку игрока ' + entry.player.nick);

        var head = el('div', 'compare-row-head');
        var who = el('div', 'compare-who');
        who.appendChild(el('span', 'compare-nick', entry.player.nick));
        who.appendChild(el('span', 'compare-role', entry.player.role));

        var metrics = el('div', 'compare-metrics');
        metrics.appendChild(el('span', null, 'WR ' + entry.stat.wr));
        metrics.appendChild(el('span', null, 'K/D ' + entry.stat.kd));
        metrics.appendChild(el('b', null, entry.stat.rating));

        head.appendChild(who);
        head.appendChild(metrics);

        var track = el('div', 'compare-bar-track');
        var scale = Math.max(0.12, entry.stat.ratingNum / maxRating);
        var fill = el('div', 'compare-bar-fill');
        fill.style.transform = 'scaleX(' + scale.toFixed(4) + ')';
        track.appendChild(fill);

        btn.appendChild(head);
        btn.appendChild(track);

        btn.addEventListener('click', function () {
          if (selectPlayerFn) selectPlayerFn(entry.idx, false);
          var rosterSec = $('#roster');
          if (rosterSec) rosterSec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        });

        compareList.appendChild(btn);
      });

      if (compareFoot) {
        compareFoot.textContent = withoutStats.length
          ? 'Без данных в этом режиме: ' + withoutStats.join(', ') + '. Нажмите на строку, чтобы открыть профиль.'
          : 'Нажмите на игрока, чтобы открыть профиль';
      }
    }

    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () {
        var mode = t.getAttribute('data-mode');
        if (mode !== currentMode) renderMode(mode, true);
      });
      t.addEventListener('keydown', function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        var nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (i + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (i + tabs.length - 1) % tabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx === -1) return;
        e.preventDefault();
        var mode = tabs[nextIdx].getAttribute('data-mode');
        renderMode(mode, true);
        tabs[nextIdx].focus();
      });
    });

    renderMode('premier', false);

    if ('IntersectionObserver' in window && !reduceMotion) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting && !hasAnimatedOnce) {
            hasAnimatedOnce = true;
            renderMode(currentMode, true);
            io.disconnect();
          }
        });
      }, { threshold: 0.25 });
      io.observe(kpiGrid);
    }
  }

  /* ==========================================================
     3B. ИТОГИ ГОДА FACEIT REPLAY 2026
     ========================================================== */
  function initReplay2026() {
    var block = $('#replay');
    var grid = $('#replayGrid');
    if (!block || !grid) return;

    var meta = DATA.replay2026 || {};
    var eyebrowEl = $('#replayEyebrow');
    var titleEl = $('#replayTitle');
    var leadEl = $('#replayLead');
    var countEl = $('#replayCount');

    if (eyebrowEl && meta.eyebrow) eyebrowEl.textContent = meta.eyebrow;
    if (titleEl && meta.title) titleEl.textContent = meta.title;
    if (leadEl && meta.lead) leadEl.textContent = meta.lead;

    var withReplay = [];
    DATA.players.forEach(function (p, idx) {
      if (p.replay2026) {
        withReplay.push({ player: p, idx: idx, r: p.replay2026 });
      }
    });

    if (!withReplay.length) {
      block.hidden = true;
      return;
    }

    if (countEl) {
      countEl.textContent = withReplay.length + ' из ' + DATA.players.length;
    }

    grid.dataset.count = String(withReplay.length);
    grid.innerHTML = '';
    withReplay.forEach(function (entry) {
      var p = entry.player;
      var r = entry.r;

      var card = el('article', 'bento-card replay-card');

      // Top identity bar
      var top = el('div', 'replay-card-top');
      var who = el('div', 'replay-who');

      var av = el('div', 'replay-avatar');
      av.dataset.playerId = p.id;
      av.appendChild(el('span', 'av-letter', p.nick.charAt(0).toUpperCase()));
      who.appendChild(av);

      var whoMeta = el('div', 'replay-who-meta');
      whoMeta.appendChild(el('div', 'replay-nick', p.nick));
      whoMeta.appendChild(el('div', 'replay-handle', r.handle + ' · ' + r.role));
      who.appendChild(whoMeta);
      top.appendChild(who);

      var actions = el('div', 'replay-card-actions');
      actions.appendChild(el('span', 'replay-tag', '#FACEITREPLAY'));
      var profBtn = el('button', 'replay-profile-btn');
      profBtn.type = 'button';
      profBtn.appendChild(el('span', null, 'Профиль'));
      profBtn.appendChild(createIcon('arrow-up-right'));
      profBtn.addEventListener('click', function () {
        if (selectPlayerFn) selectPlayerFn(entry.idx, false);
        var rosterSec = $('#roster');
        if (rosterSec) rosterSec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      });
      actions.appendChild(profBtn);
      top.appendChild(actions);
      card.appendChild(top);

      // Archetype title
      card.appendChild(el('div', 'replay-archetype', r.archetype.toUpperCase()));

      // 3x2 Core Metrics Table
      var table = el('div', 'replay-table');
      var cells = [
        { val: formatNumber(r.endElo, 0, true), lvl: 'Lvl ' + r.endLevel, lbl: 'Конец 2026', pos: false },
        { val: formatNumber(r.peakElo, 0, true), lvl: 'Lvl ' + r.peakLevel, lbl: 'Пик 2026', pos: false },
        { val: '+' + formatNumber(r.eloGained, 0, true), lvl: null, lbl: 'Получено Elo', pos: true },
        { val: String(r.hours), lvl: null, lbl: 'Часы в игре', pos: false },
        { val: String(r.matches), lvl: null, lbl: 'Матчи', pos: false },
        { val: r.winRate, lvl: null, lbl: 'Побед', pos: false }
      ];
      cells.forEach(function (c) {
        var cell = el('div', 'replay-cell');
        var valRow = el('div', c.pos ? 'replay-cell-val is-pos' : 'replay-cell-val');
        valRow.appendChild(el('span', null, c.val));
        if (c.lvl) valRow.appendChild(el('span', 'replay-lvl', c.lvl));
        cell.appendChild(valRow);
        cell.appendChild(el('div', 'replay-cell-lbl', c.lbl));
        table.appendChild(cell);
      });
      card.appendChild(table);

      // Bottom Ratings Row
      var ratings = el('div', 'replay-ratings');
      [
        { val: r.highestRating, lbl: 'Высший рейтинг 2026', hi: true },
        { val: String(r.greenRatings), lbl: 'Зелёные рейтинги', hi: false },
        { val: String(r.greenStreak), lbl: 'Серия зелёных', hi: false }
      ].forEach(function (item) {
        var box = el('div', item.hi ? 'replay-rating-box is-highlight' : 'replay-rating-box');
        box.appendChild(el('div', 'replay-rating-val', item.val));
        box.appendChild(el('div', 'replay-rating-lbl', item.lbl));
        ratings.appendChild(box);
      });
      card.appendChild(ratings);

      grid.appendChild(card);
    });
  }

  /* ==========================================================
     4. ВИЗУАЛЬНЫЙ РЕНДЕР ПРИЦЕЛА CS2 (CANVAS)
     ========================================================== */
  function parseCrosshairCmd(cmd) {
    var cfg = {
      size: 2.5,
      gap: 0,
      thickness: 0.5,
      outline: false,
      dot: false,
      r: 0,
      g: 255,
      b: 0,
      alpha: 255
    };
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
      else if (k === 'cl_crosshaircolor_r') cfg.r = Math.max(0, Math.min(255, v));
      else if (k === 'cl_crosshaircolor_g') cfg.g = Math.max(0, Math.min(255, v));
      else if (k === 'cl_crosshaircolor_b') cfg.b = Math.max(0, Math.min(255, v));
      else if (k === 'cl_crosshairalpha') cfg.alpha = Math.max(40, Math.min(255, v));
    });
    return cfg;
  }

  function drawCrosshairCanvas(canvas, cmd) {
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    if (!ctx) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = Math.max(200, Math.round(rect.width || (canvas.parentElement && canvas.parentElement.clientWidth) || 360));
    var h = Math.max(100, Math.round(rect.height || 120));
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    var isLightWall = !!(canvas.parentElement && canvas.parentElement.classList.contains('is-light-wall'));
    var cx = Math.round(w / 2);
    var cy = Math.round(h / 2);

    // Subtle technical hairline calibration ticks (strict monochrome)
    ctx.strokeStyle = isLightWall ? 'rgba(0, 0, 0, 0.14)' : 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1;

    // Reference circle
    ctx.beginPath();
    ctx.arc(cx, cy, 32, 0, Math.PI * 2);
    ctx.stroke();

    // 4 cardinal hairline ticks outside the ring
    ctx.beginPath();
    ctx.moveTo(cx - 44, cy + 0.5);
    ctx.lineTo(cx - 36, cy + 0.5);
    ctx.moveTo(cx + 36, cy + 0.5);
    ctx.lineTo(cx + 44, cy + 0.5);
    ctx.moveTo(cx + 0.5, cy - 44);
    ctx.lineTo(cx + 0.5, cy - 36);
    ctx.moveTo(cx + 0.5, cy + 36);
    ctx.lineTo(cx + 0.5, cy + 44);
    ctx.stroke();

    // 4 subtle corner frame marks
    var m = 12;
    var arm = 8;
    ctx.beginPath();
    ctx.moveTo(m + 0.5, m + arm); ctx.lineTo(m + 0.5, m + 0.5); ctx.lineTo(m + arm, m + 0.5);
    ctx.moveTo(w - m - arm, m + 0.5); ctx.lineTo(w - m - 0.5, m + 0.5); ctx.lineTo(w - m - 0.5, m + arm);
    ctx.moveTo(m + 0.5, h - m - arm); ctx.lineTo(m + 0.5, h - m - 0.5); ctx.lineTo(m + arm, h - m - 0.5);
    ctx.moveTo(w - m - arm, h - m - 0.5); ctx.lineTo(w - m - 0.5, h - m - 0.5); ctx.lineTo(w - m - 0.5, h - m - arm);
    ctx.stroke();

    var p = parseCrosshairCmd(cmd);
    var scale = 3.2;
    var len = Math.max(4, Math.round(p.size * scale));
    var thick = Math.max(2, Math.round(p.thickness * 3.5));
    var gap = Math.max(1, Math.round((p.gap + 4) * 1.4));
    var halfT = Math.floor(thick / 2);

    var rects = [
      [cx - gap - len, cy - halfT, len, thick],
      [cx + gap, cy - halfT, len, thick],
      [cx - halfT, cy - gap - len, thick, len],
      [cx - halfT, cy + gap, thick, len]
    ];
    if (p.dot) {
      rects.push([cx - halfT, cy - halfT, thick, thick]);
    }

    if (p.outline) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.92)';
      rects.forEach(function (r) {
        ctx.fillRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2);
      });
    }

    // Strict monochrome preview (copied CS2 console code keeps player's real RGB values)
    var alpha = (p.alpha / 255).toFixed(2);
    ctx.fillStyle = (!p.outline && isLightWall)
      ? 'rgba(17, 17, 17, ' + alpha + ')'
      : 'rgba(255, 255, 255, ' + alpha + ')';
    rects.forEach(function (r) {
      ctx.fillRect(r[0], r[1], r[2], r[3]);
    });
  }

  /* ==========================================================
     5. РОСТЕР-ШОУКЕЙС + ЖИВЫЕ СТАТУСЫ STEAM
     ========================================================== */
  function initRoster() {
    var bar = $('#rosterBar');
    var stage = $('#rosterStage');
    var prevBtn = $('#rosterPrev');
    var nextBtn = $('#rosterNext');
    var counterEl = $('#rosterCounter');
    if (!bar || !stage) return;

    var pills = [];
    var n = DATA.players.length;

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
        var letter = container.querySelector('.av-letter');
        if (letter) letter.style.opacity = '0';
      });
      img.addEventListener('error', function () {
        img.remove();
      });
      img.src = url;
      container.appendChild(img);
    }

    // Build 4 player selector tabs
    bar.innerHTML = '';
    DATA.players.forEach(function (p, i) {
      var pill = el('button', 'roster-pill');
      pill.type = 'button';
      pill.setAttribute('role', 'tab');
      pill.setAttribute('aria-selected', String(i === activePlayerIndex));
      pill.dataset.playerId = p.id;

      var av = el('div', 'rp-avatar');
      av.appendChild(el('span', 'av-letter', p.nick.charAt(0).toUpperCase()));
      pill.appendChild(av);

      var info = el('div', 'rp-info');
      var nickRow = el('div', 'rp-nick-row');
      nickRow.appendChild(el('span', 'status-dot is-loading'));
      nickRow.appendChild(el('span', 'rp-nick', p.nick));
      info.appendChild(nickRow);
      info.appendChild(el('span', 'rp-role', p.role));
      pill.appendChild(info);

      pill.addEventListener('click', function () {
        selectPlayer(i, false);
      });

      bar.appendChild(pill);
      pills.push(pill);
    });

    function hasAnyCfg(cfg) {
      if (!cfg) return false;
      return !!(cfg.sens || cfg.dpi || cfg.res || cfg.maps || cfg.crosshair);
    }

    function buildStatBlock(title, s) {
      var box = el('div', 'stat-block');
      var head = el('div', 'stat-block-head');
      head.appendChild(el('span', 'stat-block-label', title));
      head.appendChild(el('span', 'stat-block-rating', s.rating));
      box.appendChild(head);

      var tri = el('div', 'stat-tri');
      [['Win rate', s.wr], ['K/D', s.kd], ['HS%', s.hs]].forEach(function (item) {
        var cell = el('div', 'stat-mini-box');
        cell.appendChild(el('div', 'v', item[1]));
        cell.appendChild(el('div', 'l', item[0]));
        tri.appendChild(cell);
      });
      box.appendChild(tri);
      return box;
    }

    function buildReplayStatBlock(r) {
      var box = el('div', 'stat-block');
      var head = el('div', 'stat-block-head');
      head.appendChild(el('span', 'stat-block-label', 'FACEIT Replay · 2026'));
      head.appendChild(el('span', 'stat-block-rating', formatNumber(r.endElo, 0, true) + ' Elo'));
      box.appendChild(head);

      box.appendChild(el('div', 'stat-block-sub', r.archetype + ' · ' + r.handle + ' · Lvl ' + r.endLevel));

      var tri = el('div', 'stat-tri');
      [
        ['Пик 2026', formatNumber(r.peakElo, 0, true), false],
        ['Win rate', r.winRate, false],
        ['Высший рейтинг', r.highestRating, true]
      ].forEach(function (item) {
        var cell = el('div', 'stat-mini-box');
        cell.appendChild(el('div', item[2] ? 'v is-pos' : 'v', item[1]));
        cell.appendChild(el('div', 'l', item[0]));
        tri.appendChild(cell);
      });
      box.appendChild(tri);

      var footText = r.matches + ' матчей · ' + r.hours + ' ч · +' + r.eloGained + ' Elo · ' + r.greenRatings + ' зелёных (серия ' + r.greenStreak + ')';
      box.appendChild(el('div', 'stat-block-foot', footText));
      return box;
    }

    function renderActivePlayer() {
      var p = DATA.players[activePlayerIndex];
      var st = steamState[p.id];

      pills.forEach(function (pill, idx) {
        var on = idx === activePlayerIndex;
        pill.setAttribute('aria-selected', String(on));
        pill.tabIndex = on ? 0 : -1;
      });

      if (prevBtn) prevBtn.disabled = activePlayerIndex === 0;
      if (nextBtn) nextBtn.disabled = activePlayerIndex === n - 1;
      if (counterEl) counterEl.textContent = pad(activePlayerIndex + 1) + ' / ' + pad(n);

      var panel = el('article', 'player-panel');
      panel.dataset.playerId = p.id;

      // Left column: Identity
      var left = el('div', 'player-identity');
      var heroRow = el('div', 'player-hero-row');

      var avLg = el('div', 'player-avatar-lg');
      avLg.appendChild(el('span', 'av-letter', p.nick.charAt(0).toUpperCase()));
      if (st.avatar) buildAvatarImg(avLg, st.avatar, p.nick);
      heroRow.appendChild(avLg);

      var metaHead = el('div', 'player-meta-head');
      var statusLine = el('span', 'player-status-pill is-' + st.status);
      statusLine.appendChild(el('span', 'status-dot is-' + st.status));
      statusLine.appendChild(el('span', 'st-label', st.text));
      metaHead.appendChild(statusLine);
      metaHead.appendChild(el('h3', 'player-nick', p.nick));
      metaHead.appendChild(el('div', 'player-role-label', p.role));
      heroRow.appendChild(metaHead);
      left.appendChild(heroRow);

      left.appendChild(el('p', 'player-quote', p.quote));

      var wWrap = el('div', 'player-weapons-wrap');
      wWrap.appendChild(el('span', 'sub-label', 'Сигнатурное оружие'));
      var wList = el('div', 'weapons-list');
      (p.weapons || []).forEach(function (w) {
        wList.appendChild(el('span', 'weapon-tag', w));
      });
      wWrap.appendChild(wList);
      left.appendChild(wWrap);

      var steamLink = el('a', 'player-steam-link');
      steamLink.href = p.steam;
      steamLink.target = '_blank';
      steamLink.rel = 'noopener';
      steamLink.appendChild(el('span', null, 'Профиль Steam'));
      steamLink.appendChild(createIcon('arrow-up-right'));
      left.appendChild(steamLink);

      // Right column: Stats / CFG Tabs
      var right = el('div', 'player-detail-col');

      var subSwitch = el('div', 'segmented player-subswitch');
      subSwitch.setAttribute('data-active', activePlayerView);
      subSwitch.appendChild(el('span', 'segmented-thumb'));

      var bProfile = el('button', null, 'Профиль');
      var bCfg = el('button', null, 'CFG и прицел');
      bProfile.type = bCfg.type = 'button';
      bProfile.setAttribute('aria-pressed', String(activePlayerView === 'profile'));
      bCfg.setAttribute('aria-pressed', String(activePlayerView === 'cfg'));
      subSwitch.appendChild(bProfile);
      subSwitch.appendChild(bCfg);
      right.appendChild(subSwitch);

      var viewMount = el('div', 'player-view-mount');
      right.appendChild(viewMount);

      function renderRightView(view) {
        activePlayerView = view;
        subSwitch.setAttribute('data-active', view);
        bProfile.setAttribute('aria-pressed', String(view === 'profile'));
        bCfg.setAttribute('aria-pressed', String(view === 'cfg'));
        viewMount.innerHTML = '';

        if (view === 'profile') {
          if (p.premier) viewMount.appendChild(buildStatBlock('CS2 Premier · Сезон 4', p.premier));
          if (p.faceit) viewMount.appendChild(buildStatBlock('FACEIT · Сезон 8', p.faceit));
          if (p.replay2026) viewMount.appendChild(buildReplayStatBlock(p.replay2026));
          if (!p.premier && !p.faceit && !p.replay2026) {
            var emptySt = el('div', 'empty-state');
            var emptyStIcon = el('div', 'empty-icon');
            emptyStIcon.appendChild(createIcon('bar-chart-2'));
            emptySt.appendChild(emptyStIcon);
            emptySt.appendChild(el('h4', null, 'Статистика пока не собрана'));
            emptySt.appendChild(el('p', null, 'У игрока нет записанных показателей Premier S4 и FACEIT S8'));
            viewMount.appendChild(emptySt);
          }
          return;
        }

        // CFG view
        if (!hasAnyCfg(p.cfg)) {
          var emptyCfg = el('div', 'empty-state');
          var emptyCfgIcon = el('div', 'empty-icon');
          emptyCfgIcon.appendChild(createIcon('crosshair'));
          emptyCfg.appendChild(emptyCfgIcon);
          emptyCfg.appendChild(el('h4', null, 'Конфиг пока не добавлен'));
          emptyCfg.appendChild(el('p', null, 'Чувствительность, разрешение и код прицела появятся, когда игрок поделится .cfg'));
          viewMount.appendChild(emptyCfg);
          return;
        }

        var specs = [];
        if (p.cfg.sens) specs.push(['Чувствительность', p.cfg.sens]);
        if (p.cfg.dpi) specs.push(['DPI мыши', p.cfg.dpi]);
        if (p.cfg.res) specs.push(['Разрешение', p.cfg.res]);
        if (p.cfg.maps) specs.push(['Любимые карты', Array.isArray(p.cfg.maps) ? p.cfg.maps.join(', ') : p.cfg.maps]);

        if (specs.length) {
          var grid = el('div', 'cfg-specs');
          specs.forEach(function (pair) {
            var tile = el('div', 'cfg-spec-tile');
            tile.appendChild(el('span', 'k', pair[0]));
            tile.appendChild(el('span', 'v', pair[1]));
            grid.appendChild(tile);
          });
          viewMount.appendChild(grid);
        }

        if (p.cfg.crosshair) {
          var xh = el('div', 'xh-card');
          var xhHead = el('div', 'xh-head');
          xhHead.appendChild(el('span', 'sub-label', 'Превью прицела CS2'));

          var bgToggle = el('div', 'xh-bg-toggle');
          var btnDark = el('button', 'xh-bg-btn' + (activeCrosshairWall === 'dark' ? ' active' : ''), 'Тёмный');
          var btnLight = el('button', 'xh-bg-btn' + (activeCrosshairWall === 'light' ? ' active' : ''), 'Светлый');
          btnDark.type = btnLight.type = 'button';
          bgToggle.appendChild(btnDark);
          bgToggle.appendChild(btnLight);
          xhHead.appendChild(bgToggle);
          xh.appendChild(xhHead);

          var previewBox = el('div', 'xh-preview' + (activeCrosshairWall === 'light' ? ' is-light-wall' : ''));
          var canvas = document.createElement('canvas');
          canvas.setAttribute('aria-label', 'Визуализация прицела игрока ' + p.nick);
          previewBox.appendChild(canvas);
          xh.appendChild(previewBox);

          var redrawCrosshair = function () {
            if (document.body.contains(canvas)) {
              drawCrosshairCanvas(canvas, p.cfg.crosshair);
            } else {
              window.removeEventListener('resize', redrawCrosshair);
            }
          };

          btnDark.addEventListener('click', function () {
            activeCrosshairWall = 'dark';
            previewBox.classList.remove('is-light-wall');
            btnDark.classList.add('active');
            btnLight.classList.remove('active');
            redrawCrosshair();
          });
          btnLight.addEventListener('click', function () {
            activeCrosshairWall = 'light';
            previewBox.classList.add('is-light-wall');
            btnLight.classList.add('active');
            btnDark.classList.remove('active');
            redrawCrosshair();
          });

          xh.appendChild(el('code', 'xh-code', p.cfg.crosshair));

          var copyBtn = el('button', 'btn-ctrl btn-ctrl-light xh-copy-btn', 'Копировать код прицела');
          copyBtn.type = 'button';
          var copyTimer = null;
          copyBtn.addEventListener('click', function () {
            copyText(p.cfg.crosshair).then(function () {
              copyBtn.textContent = 'Скопировано';
            }, function () {
              copyBtn.textContent = 'Не удалось скопировать';
            }).then(function () {
              clearTimeout(copyTimer);
              copyTimer = setTimeout(function () {
                copyBtn.textContent = 'Копировать код прицела';
              }, 1800);
            });
          });
          xh.appendChild(copyBtn);
          viewMount.appendChild(xh);

          requestAnimationFrame(redrawCrosshair);
          window.addEventListener('resize', redrawCrosshair);
        }
      }

      bProfile.addEventListener('click', function () { renderRightView('profile'); });
      bCfg.addEventListener('click', function () { renderRightView('cfg'); });
      renderRightView(activePlayerView);

      panel.appendChild(left);
      panel.appendChild(right);

      stage.innerHTML = '';
      stage.appendChild(panel);
    }

    function selectPlayer(idx, focusPill) {
      idx = Math.max(0, Math.min(n - 1, idx));
      activePlayerIndex = idx;
      renderActivePlayer();
      if (focusPill && pills[idx]) pills[idx].focus();
      if (pills[idx] && pills[idx].scrollIntoView && window.innerWidth <= 640) {
        pills[idx].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }

    selectPlayerFn = selectPlayer;

    if (prevBtn) prevBtn.addEventListener('click', function () { selectPlayer(activePlayerIndex - 1, false); });
    if (nextBtn) nextBtn.addEventListener('click', function () { selectPlayer(activePlayerIndex + 1, false); });

    // Keyboard navigation on roster tabs
    bar.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        selectPlayer((activePlayerIndex + 1) % n, true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        selectPlayer((activePlayerIndex + n - 1) % n, true);
      } else if (e.key === 'Home') {
        e.preventDefault();
        selectPlayer(0, true);
      } else if (e.key === 'End') {
        e.preventDefault();
        selectPlayer(n - 1, true);
      }
    });

    // Touch swipe on showcase panel
    var tx = 0, ty = 0, tracking = false;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { tracking = false; return; }
      tracking = true;
      tx = e.touches[0].clientX;
      ty = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchcancel', function () { tracking = false; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!tracking || !e.changedTouches || !e.changedTouches.length) return;
      tracking = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - tx;
      var dy = t.clientY - ty;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        selectPlayer(activePlayerIndex + (dx < 0 ? 1 : -1), false);
      }
    }, { passive: true });

    // Update UI when Steam Worker returns statuses
    function updateLiveUI() {
      var onlineCount = 0;
      var ingameCount = 0;
      var ingameNicks = [];

      DATA.players.forEach(function (p, i) {
        var st = steamState[p.id];
        if (st.status === 'ingame') {
          onlineCount++;
          ingameCount++;
          ingameNicks.push(p.nick);
        } else if (st.status === 'online') {
          onlineCount++;
        }

        // Update tab dot + mini avatar
        var pill = pills[i];
        if (pill) {
          var dot = pill.querySelector('.status-dot');
          if (dot) dot.className = 'status-dot is-' + st.status;
          if (st.avatar) {
            var av = pill.querySelector('.rp-avatar');
            if (av) buildAvatarImg(av, st.avatar, p.nick);
          }
        }

        // Sync Steam avatar into FACEIT Replay 2026 card if present
        if (st.avatar) {
          var repAv = $('.replay-avatar[data-player-id="' + p.id + '"]');
          if (repAv) buildAvatarImg(repAv, st.avatar, p.nick);
        }
      });

      // Update active card live status + avatar without re-animating entire card
      var activeCard = stage.querySelector('.player-panel');
      var curPlayer = DATA.players[activePlayerIndex];
      if (activeCard && curPlayer) {
        var curSt = steamState[curPlayer.id];
        var stPill = activeCard.querySelector('.player-status-pill');
        if (stPill) {
          stPill.className = 'player-status-pill is-' + curSt.status;
          var dotEl = stPill.querySelector('.status-dot');
          var lblEl = stPill.querySelector('.st-label');
          if (dotEl) dotEl.className = 'status-dot is-' + curSt.status;
          if (lblEl) lblEl.textContent = curSt.text;
        }
        if (curSt.avatar) {
          var lgAv = activeCard.querySelector('.player-avatar-lg');
          if (lgAv) buildAvatarImg(lgAv, curSt.avatar, curPlayer.nick);
        }
      }

      // Global counters: nav, mobile drawer, hero telemetry, roster header
      var totalStr = String(n);
      var onlineStr = String(onlineCount);
      var stateCls = ingameCount > 0 ? 'is-ingame' : (onlineCount > 0 ? 'is-online' : 'is-offline');

      ['onlineCount', 'navOnlineCount', 'mobileOnlineCount'].forEach(function (id) {
        var elNode = document.getElementById(id);
        if (elNode) elNode.textContent = onlineStr;
      });
      ['onlineTotal', 'navOnlineTotal', 'mobileOnlineTotal'].forEach(function (id) {
        var elNode = document.getElementById(id);
        if (elNode) elNode.textContent = totalStr;
      });

      ['navOnlinePill', 'mobileOnlineBox', 'heroOnlineCell', 'rosterLiveSummary'].forEach(function (id) {
        var box = document.getElementById(id);
        if (!box) return;
        box.classList.remove('is-ingame', 'is-online', 'is-offline');
        box.classList.add(stateCls);
      });

      var summaryText = $('#rosterLiveText');
      if (summaryText) {
        if (ingameCount > 0) {
          summaryText.textContent = 'Сейчас в игре: ' + ingameNicks.join(', ');
        } else if (onlineCount > 0) {
          summaryText.textContent = 'В сети Steam: ' + onlineCount + ' из ' + n;
        } else {
          summaryText.textContent = 'Сейчас все офлайн в Steam';
        }
      }
    }

    updateRosterLiveUIFn = updateLiveUI;
    renderActivePlayer();
  }

  /* ==========================================================
     6. CLOUDFLARE WORKER (STEAM STATUS)
     ========================================================== */
  function initSteamWorker() {
    var inFlight = false;
    var loadedOnce = false;
    var lastFetchAt = 0;

    function applyPlayers(list) {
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

      if (updateRosterLiveUIFn) updateRosterLiveUIFn();
    }

    function markAllOfflineIfUnloaded() {
      if (loadedOnce) return;
      Object.keys(steamState).forEach(function (id) {
        if (steamState[id].status === 'loading') {
          steamState[id].status = 'offline';
          steamState[id].text = 'Офлайн';
        }
      });
      if (updateRosterLiveUIFn) updateRosterLiveUIFn();
    }

    function fetchStatuses() {
      if (inFlight || !DATA.STEAM_WORKER_URL) return;
      inFlight = true;
      lastFetchAt = Date.now();
      var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, DATA.FETCH_TIMEOUT_MS || 8000);

      fetch(DATA.STEAM_WORKER_URL, ctrl ? { signal: ctrl.signal } : undefined)
        .then(function (r) {
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (payload) {
          clearTimeout(timer);
          inFlight = false;
          if (!payload || payload.error || !Array.isArray(payload.players)) throw new Error('bad payload');
          loadedOnce = true;
          applyPlayers(payload.players);
        })
        .catch(function () {
          clearTimeout(timer);
          inFlight = false;
          markAllOfflineIfUnloaded();
        });
    }

    fetchStatuses();
    setInterval(function () {
      if (!document.hidden) fetchStatuses();
    }, DATA.REFRESH_MS || 60000);

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && Date.now() - lastFetchAt > 15000) fetchStatuses();
    });
  }

  /* ==========================================================
     7. ГАЛЕРЕЯ И ЛАЙТБОКС
     ========================================================== */
  function initGallery() {
    var grid = $('#galleryGrid');
    var countBadge = $('#galleryCount');
    if (!grid || !DATA.gallery) return;

    var items = DATA.gallery;
    if (countBadge) {
      var len = items.length;
      var word = len === 1 ? 'клип' : (len >= 2 && len <= 4 ? 'клипа' : 'клипов');
      countBadge.textContent = len + ' ' + word;
    }

    grid.innerHTML = '';
    items.forEach(function (item, idx) {
      var btn = el('button', 'gal-card reveal');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Открыть ' + item.title);

      var poster = el('img', 'gal-poster');
      poster.src = item.poster;
      poster.alt = item.title;
      poster.loading = 'lazy';
      btn.appendChild(poster);

      var top = el('div', 'gal-top');
      top.appendChild(el('span', 'gal-tag', item.tag || (item.type === 'video' ? 'Клип' : 'Кадр')));
      if (item.type === 'video') {
        var play = el('span', 'gal-play');
        play.appendChild(createIcon('play'));
        top.appendChild(play);
      }
      btn.appendChild(top);

      var info = el('div', 'gal-info');
      info.appendChild(el('span', 'gal-moment', item.moment));
      info.appendChild(el('span', 'gal-sub', item.player + ' · ' + item.meta));
      btn.appendChild(info);

      btn.addEventListener('click', function () { openAt(idx); });
      grid.appendChild(btn);
    });

    // Lightbox
    var lb = null, lbVideo, lbImg, lbTitle, lbMeta, lbPrev, lbNext, lbClose;
    var current = -1, lastFocus = null, isOpen = false, closeTimer = null;

    function buildLightbox() {
      lb = el('div', 'lightbox');
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.setAttribute('aria-label', 'Просмотр момента');

      var inner = el('div', 'lb-inner');
      var stage = el('div', 'lb-stage');

      lbVideo = document.createElement('video');
      lbVideo.controls = true;
      lbVideo.playsInline = true;
      lbVideo.preload = 'metadata';
      lbVideo.hidden = true;

      lbImg = new Image();
      lbImg.alt = '';
      lbImg.decoding = 'async';
      lbImg.hidden = true;

      stage.appendChild(lbVideo);
      stage.appendChild(lbImg);

      var bar = el('div', 'lb-bar');
      var txt = el('div');
      lbTitle = el('b', 'lb-title');
      lbMeta = el('span', 'lb-meta');
      txt.appendChild(lbTitle);
      txt.appendChild(lbMeta);

      var actions = el('div', 'lb-actions');
      lbPrev = el('button', 'lb-btn lb-btn-icon');
      lbPrev.appendChild(createIcon('chevron-left'));
      lbNext = el('button', 'lb-btn lb-btn-icon');
      lbNext.appendChild(createIcon('chevron-right'));
      lbClose = el('button', 'lb-btn');
      lbClose.appendChild(el('span', null, 'Закрыть'));
      lbClose.appendChild(createIcon('x'));

      lbPrev.type = lbNext.type = lbClose.type = 'button';
      lbPrev.setAttribute('aria-label', 'Предыдущий момент');
      lbNext.setAttribute('aria-label', 'Следующий момент');
      lbClose.setAttribute('aria-label', 'Закрыть окно');
      if (items.length < 2) {
        lbPrev.hidden = true;
        lbNext.hidden = true;
      }

      actions.appendChild(lbPrev);
      actions.appendChild(lbNext);
      actions.appendChild(lbClose);

      bar.appendChild(txt);
      bar.appendChild(actions);

      inner.appendChild(stage);
      inner.appendChild(bar);
      lb.appendChild(inner);
      document.body.appendChild(lb);

      lbPrev.addEventListener('click', function () { openAt(current - 1); });
      lbNext.addEventListener('click', function () { openAt(current + 1); });
      lbClose.addEventListener('click', closeLb);
      lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    }

    function openAt(idx) {
      if (!lb) buildLightbox();
      var total = items.length;
      current = ((idx % total) + total) % total;
      var item = items[current];

      lbTitle.textContent = item.title;
      lbMeta.textContent = item.meta;

      if (item.type === 'image') {
        lbVideo.pause();
        lbVideo.removeAttribute('src');
        lbVideo.load();
        lbVideo.hidden = true;
        lbImg.alt = item.title;
        lbImg.src = item.src;
        lbImg.hidden = false;
      } else {
        lbImg.hidden = true;
        lbImg.removeAttribute('src');
        lbVideo.hidden = false;
        if (item.poster) lbVideo.setAttribute('poster', item.poster);
        else lbVideo.removeAttribute('poster');
        lbVideo.src = item.src;
        var pr = lbVideo.play();
        if (pr && pr.catch) pr.catch(function () {});
      }

      clearTimeout(closeTimer);
      if (!isOpen) {
        isOpen = true;
        lastFocus = document.activeElement;
        lb.hidden = false;
        document.body.classList.add('no-scroll');
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (isOpen) lb.classList.add('open');
          });
        });
        lbClose.focus();
      }
    }

    function closeLb() {
      if (!lb || !isOpen) return;
      isOpen = false;
      lb.classList.remove('open');
      lbVideo.pause();
      lbVideo.removeAttribute('src');
      lbVideo.load();
      lbImg.removeAttribute('src');
      document.body.classList.remove('no-scroll');
      clearTimeout(closeTimer);
      closeTimer = setTimeout(function () {
        if (!isOpen) lb.hidden = true;
      }, 200);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    document.addEventListener('keydown', function (e) {
      if (!lb || !isOpen) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLb();
      } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && items.length > 1) {
        if (e.target && e.target.tagName === 'VIDEO') return;
        e.preventDefault();
        openAt(current + (e.key === 'ArrowRight' ? 1 : -1));
      } else if (e.key === 'Tab') {
        var focusables = [];
        if (!lbVideo.hidden) focusables.push(lbVideo);
        [lbPrev, lbNext, lbClose].forEach(function (b) { if (!b.hidden) focusables.push(b); });
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (!lb.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ==========================================================
     8. НАВИГАЦИЯ, ПРОГРЕСС, SCROLLSPY, REVEAL, BACK TO TOP
     ========================================================== */
  function initMobileMenu() {
    var burger = $('#burgerBtn');
    var drawer = $('#mobileDrawer');
    if (!burger || !drawer) return;

    function setOpen(open) {
      burger.classList.toggle('open', open);
      drawer.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      drawer.setAttribute('aria-hidden', String(!open));
      document.body.classList.toggle('no-scroll', open);
    }

    burger.addEventListener('click', function () {
      setOpen(!drawer.classList.contains('open'));
    });

    $$('a', drawer).forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('open')) {
        setOpen(false);
        burger.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 860 && drawer.classList.contains('open')) setOpen(false);
    });
  }

  function initScrollChrome() {
    var bar = $('#scrollProgress');
    var topBtn = $('#backToTop');
    var ticking = false;

    function update() {
      ticking = false;
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var ratio = h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0;
      if (bar) bar.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
      if (topBtn) topBtn.classList.toggle('is-visible', window.scrollY > window.innerHeight * 0.5);
    }

    function onScroll() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    if (topBtn) {
      topBtn.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }
  }

  function initScrollspy() {
    var links = $$('.nav-links a');
    var pairs = [];
    links.forEach(function (link) {
      var id = link.getAttribute('href');
      if (id && id.charAt(0) === '#') {
        var sec = $(id);
        if (sec) pairs.push({ el: sec, link: link });
      }
    });
    if (!pairs.length || !('IntersectionObserver' in window)) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        pairs.forEach(function (p) {
          p.link.classList.toggle('active', p.el === en.target);
        });
      });
    }, { rootMargin: '-42% 0px -48% 0px', threshold: 0 });

    pairs.forEach(function (p) { io.observe(p.el); });
  }

  function initReveal() {
    var nodes = $$('.reveal');
    if (!nodes.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      nodes.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------- BOOT ---------- */
  initCopy();
  initClock();
  initStatsBento();
  initRoster();
  initSteamWorker();
  initGallery();
  initMobileMenu();
  initScrollChrome();
  initScrollspy();
  initReveal();
})();
