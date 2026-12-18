/* ==========================================================================
   João Lucas — portfólio · interações (JS puro, sem dependências)
   - Toggle de tema claro/escuro (claro por padrão, persistente, reveal circular)
   - Saudação por horário + relógio local
   - Heatmap de contribuições do GitHub com tooltip
   - Contagem animada das estatísticas
   - Command palette (Ctrl/⌘ + K)
   - Copiar e-mail, voltar ao topo, parallax do banner, reveal ao rolar
   ========================================================================== */
(function () {
  'use strict';

  var doc = document.documentElement;
  var dataEl = document.getElementById('appData');
  var DATA = {
    lang: 'pt',
    locale: 'pt-BR',
    tz: 'America/Sao_Paulo',
    greeting: ['Bom dia', 'Boa tarde', 'Boa noite'],
    contribTip: {},
    copied: 'Copiado!',
    email: '',
    icons: {},
    cmds: [],
  };
  if (dataEl) {
    try {
      DATA = Object.assign(DATA, JSON.parse(dataEl.textContent));
    } catch (e) {}
  }
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nf = new Intl.NumberFormat(DATA.locale);
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ------------------------------------------------------------------ Tema */
  var themeToggle = $('#themeToggle');
  var metaTheme = $('meta[name="theme-color"]');
  function currentTheme() {
    return doc.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }
  function syncThemeUI() {
    var dark = currentTheme() === 'dark';
    if (themeToggle) themeToggle.setAttribute('aria-checked', String(dark));
    if (metaTheme) metaTheme.setAttribute('content', dark ? '#09090b' : '#ffffff');
  }
  function applyTheme(theme) {
    doc.setAttribute('data-theme', theme);
    try { localStorage.setItem('jl-theme', theme); } catch (e) {}
    syncThemeUI();
  }
  function setTheme(theme, originEl) {
    if (theme === currentTheme()) { applyTheme(theme); return; }
    if (reduceMotion || !document.startViewTransition || !originEl) { applyTheme(theme); return; }
    var r = originEl.getBoundingClientRect();
    var x = r.left + r.width / 2;
    var y = r.top + r.height / 2;
    var radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    var transition = document.startViewTransition(function () { applyTheme(theme); });
    transition.ready.then(function () {
      doc.animate(
        { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
      );
    }).catch(function () {});
  }
  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark', themeToggle);
    });
  }
  syncThemeUI();
  window.addEventListener('storage', function (e) {
    if (e.key === 'jl-theme') applyTheme(e.newValue === 'dark' ? 'dark' : 'light');
  });

  /* --------------------------------------------- Saudação + relógio local */
  function tzHour() {
    try {
      return Number(new Intl.DateTimeFormat('en-US', { timeZone: DATA.tz, hour: 'numeric', hour12: false }).format(new Date())) % 24;
    } catch (e) {
      return new Date().getHours();
    }
  }
  var greetingEl = $('[data-greeting]');
  function updateGreeting() {
    if (!greetingEl) return;
    var h = tzHour();
    var idx = h < 12 ? 0 : h < 18 ? 1 : 2;
    greetingEl.textContent = DATA.greeting[idx] || DATA.greeting[1];
  }
  updateGreeting();
  setInterval(updateGreeting, 60000);

  var clockEls = $$('[data-clock]');
  function updateClock() {
    if (!clockEls.length) return;
    var s;
    try {
      s = new Intl.DateTimeFormat('pt-BR', { timeZone: DATA.tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    } catch (e) {
      var d = new Date();
      s = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    }
    clockEls.forEach(function (el) { el.textContent = s; });
  }
  updateClock();
  setInterval(updateClock, 20000);

  /* --------------------------------------- Heatmap de contribuições GitHub */
  var hmGrid = $('#hmGrid');
  var hmMonths = $('#hmMonths');
  var tip = document.createElement('div');
  tip.className = 'hm-tip';
  tip.setAttribute('role', 'status');
  document.body.appendChild(tip);

  var dayFmt = new Intl.DateTimeFormat(DATA.locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  var monthFmt = new Intl.DateTimeFormat(DATA.locale, { month: 'short', timeZone: 'UTC' });
  function clean(s) { return s.replace(/\.$/, '').replace('. de', ''); }
  function tipText(count, date) {
    var d = clean(dayFmt.format(new Date(date + 'T12:00:00Z')));
    var t = DATA.contribTip || {};
    var tpl = count === 0 ? (t.zero || '{d}') : count === 1 ? (t.one || '{d}') : (t.many || '{n} — {d}');
    return tpl.replace('{n}', nf.format(count)).replace('{d}', d);
  }
  function showTip(cell) {
    var r = cell.getBoundingClientRect();
    tip.textContent = tipText(Number(cell.getAttribute('data-count')), cell.getAttribute('data-date'));
    tip.style.left = r.left + r.width / 2 + 'px';
    tip.style.top = r.top - 4 + 'px';
    tip.classList.add('show');
  }
  function hideTip() { tip.classList.remove('show'); }

  function buildHeatmap() {
    var C = window.__CONTRIB__;
    if (!hmGrid || !C || !C.days || !C.days.length) return;
    var days = C.days.map(function (d) { return { date: d[0], count: d[1], level: d[2] }; });
    var lead = new Date(days[0].date + 'T12:00:00Z').getUTCDay(); // 0 = domingo
    var cells = [];
    var i;
    for (i = 0; i < lead; i++) cells.push(null);
    for (i = 0; i < days.length; i++) cells.push(days[i]);
    while (cells.length % 7 !== 0) cells.push(null);
    var weeks = cells.length / 7;

    // rótulos de mês
    var marks = [];
    for (i = 0; i < days.length; i++) {
      var dt = new Date(days[i].date + 'T12:00:00Z');
      if (i === 0 || dt.getUTCDate() === 1) {
        marks.push({ w: Math.floor((lead + i) / 7), label: clean(monthFmt.format(dt)) });
      }
    }
    var mhtml = '';
    for (i = 0; i < marks.length; i++) {
      var nextW = i + 1 < marks.length ? marks[i + 1].w : weeks;
      var span = Math.max(1, Math.min(3, nextW - marks[i].w));
      mhtml += '<span style="grid-column:' + (marks[i].w + 1) + ' / span ' + span + '">' + marks[i].label + '</span>';
    }
    if (hmMonths) hmMonths.innerHTML = mhtml;

    // células
    var html = '';
    for (i = 0; i < cells.length; i++) {
      var d = cells[i];
      if (!d) { html += '<span class="hm-cell is-empty"></span>'; continue; }
      html += '<span class="hm-cell" data-level="' + d.level + '" data-date="' + d.date + '" data-count="' + d.count + '"></span>';
    }
    hmGrid.innerHTML = html;

    // rola para o fim (dados mais recentes) quando não cabe na tela
    var scroller = hmGrid.closest('.hm-scroll');
    if (scroller && scroller.scrollWidth > scroller.clientWidth + 4) scroller.scrollLeft = scroller.scrollWidth;
  }
  if (hmGrid) {
    buildHeatmap();
    hmGrid.addEventListener('mouseover', function (e) {
      var c = e.target.closest ? e.target.closest('.hm-cell[data-date]') : null;
      if (c) showTip(c);
    });
    hmGrid.addEventListener('mouseout', function (e) {
      var c = e.target.closest ? e.target.closest('.hm-cell[data-date]') : null;
      if (c) hideTip();
    });
    window.addEventListener('scroll', hideTip, { passive: true });
  }

  /* ------------------------------------------- Contagem animada das estatísticas */
  function animateCount(el) {
    var target = Number(el.getAttribute('data-count')) || 0;
    if (reduceMotion) { el.textContent = nf.format(target); return; }
    var dur = 950;
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = nf.format(Math.round(target * e));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var statEls = $$('.stat-value[data-count]');
  if (statEls.length && 'IntersectionObserver' in window && !reduceMotion) {
    var statIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { animateCount(en.target); statIO.unobserve(en.target); }
      });
    }, { threshold: 0.45 });
    statEls.forEach(function (el) { statIO.observe(el); });
  }

  /* ------------------------------------------------------- Reveal ao rolar */
  var reveals = $$('.reveal');
  if (reveals.length && 'IntersectionObserver' in window && !reduceMotion) {
    var revIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); revIO.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    reveals.forEach(function (el) { revIO.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('in'); });
  }

  /* ------------------------------------------- Acordeão (um projeto aberto) */
  var detailsList = $$('details.proj-item');
  detailsList.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) {
        detailsList.forEach(function (o) { if (o !== d) o.open = false; });
      }
    });
  });

  /* ---------------------------------------------------------- Voltar ao topo */
  var toTop = $('#toTop');
  if (toTop) {
    var onScroll = function () { toTop.classList.toggle('show', window.scrollY > 560); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
  }

  /* ------------------------------------------------- Parallax leve do banner */
  var banner = $('#heroBanner');
  if (banner && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    var hero = banner.closest('.hero') || banner.parentElement;
    var raf = 0;
    hero.addEventListener('mousemove', function (e) {
      var r = banner.getBoundingClientRect();
      var dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      var dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        banner.style.transform = 'translate(' + (-dx * 10).toFixed(2) + 'px,' + (-dy * 7).toFixed(2) + 'px)';
      });
    });
    hero.addEventListener('mouseleave', function () { banner.style.transform = ''; });
  }

  /* ------------------------------------------------------------- Toast + e-mail */
  var toastEl = null;
  var toastTimer = 0;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1900);
  }
  function copyEmail(email) {
    var done = function () { toast(DATA.copied); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(email).then(done, function () { fallbackCopy(email, done); });
    } else {
      fallbackCopy(email, done);
    }
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) {}
    ta.remove();
  }
  $$('[data-copy-email]').forEach(function (b) {
    b.addEventListener('click', function () { copyEmail(b.getAttribute('data-copy-email') || DATA.email); });
  });

  /* --------------------------------------------------------- Command palette */
  var overlay = $('#cmdOverlay');
  var input = $('#cmdInput');
  var list = $('#cmdList');
  var cmds = (DATA.cmds || []).map(function (c) {
    return Object.assign({}, c, { _icon: (DATA.icons || {})[c.icon] || '' });
  });
  var filtered = [];
  var active = 0;
  var lastFocus = null;

  function normalize(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function renderList(q) {
    if (!list) return;
    var query = normalize(q.trim());
    filtered = cmds.filter(function (c) {
      return !query || normalize(c.label + ' ' + c.group + ' ' + (c.hint || '')).indexOf(query) !== -1;
    });
    active = 0;
    if (!filtered.length) {
      list.innerHTML = '<div class="cmd-empty">' + (DATA.empty || '—') + '</div>';
      return;
    }
    var html = '';
    var lastGroup = '';
    filtered.forEach(function (c, i) {
      if (c.group !== lastGroup) {
        html += '<div class="cmd-group-label">' + c.group + '</div>';
        lastGroup = c.group;
      }
      html += '<button type="button" class="cmd-item" role="option" data-idx="' + i + '" aria-selected="' + (i === 0) + '">' +
        c._icon + '<span>' + c.label + '</span>' + (c.hint ? '<span class="cmd-hint">' + c.hint + '</span>' : '') + '</button>';
    });
    list.innerHTML = html;
  }
  function setActive(i) {
    var items = $$('.cmd-item', list);
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach(function (el, idx) { el.setAttribute('aria-selected', String(idx === active)); });
    if (items[active].scrollIntoView) items[active].scrollIntoView({ block: 'nearest' });
  }
  function openPalette() {
    if (!overlay) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    requestAnimationFrame(function () { overlay.classList.add('open'); });
    if (input) input.value = '';
    renderList('');
    setTimeout(function () { if (input) input.focus(); }, 30);
  }
  function closePalette() {
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('open');
    setTimeout(function () { overlay.hidden = true; }, 150);
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function runCmd(c) {
    if (!c) return;
    closePalette();
    if (c.action === 'theme') {
      setTimeout(function () { setTheme(currentTheme() === 'dark' ? 'light' : 'dark', themeToggle); }, 70);
      return;
    }
    if (c.action === 'copy-email') { copyEmail(DATA.email); return; }
    if (c.href) {
      if (c.external) window.open(c.href, '_blank', 'noopener');
      else window.location.href = c.href;
    }
  }
  if (overlay && input && list) {
    input.addEventListener('input', function () { renderList(input.value); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Enter') { e.preventDefault(); runCmd(filtered[active]); }
    });
    list.addEventListener('click', function (e) {
      var it = e.target.closest ? e.target.closest('.cmd-item') : null;
      if (it) runCmd(filtered[Number(it.getAttribute('data-idx'))]);
    });
    list.addEventListener('mousemove', function (e) {
      var it = e.target.closest ? e.target.closest('.cmd-item') : null;
      if (it) {
        var i = Number(it.getAttribute('data-idx'));
        if (i !== active) setActive(i);
      }
    });
    overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closePalette(); });
  }
  $$('[data-cmd-open]').forEach(function (b) { b.addEventListener('click', openPalette); });
  document.addEventListener('keydown', function (e) {
    var isK = (e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey);
    if (isK) {
      e.preventDefault();
      if (overlay && !overlay.hidden) closePalette(); else openPalette();
    } else if (e.key === 'Escape' && overlay && !overlay.hidden) {
      closePalette();
    }
  });
  if (/Mac|iPhone|iPad/.test(navigator.platform || '')) {
    $$('[data-kbd-mod]').forEach(function (k) { k.textContent = '⌘'; });
  }
})();
