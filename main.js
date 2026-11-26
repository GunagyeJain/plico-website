// Plico website: theme and accent, the price for the visitor's country, and small page behaviour.
// Shared by every page. Each part checks that its elements exist before touching them.
(function () {
  'use strict';

  var root = document.documentElement;
  var ACCENTS = ['terracotta', 'gold', 'ink', 'moss', 'cognac'];
  var THEME_FADE_MS = 260;
  // PLACEHOLDER: the Dodo Payments checkout link. Fill this in to switch buying on.
  var CHECKOUT_URL = '';

  function all(selector) { return Array.prototype.slice.call(document.querySelectorAll(selector)); }
  function remember(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private window: keep it for this visit only */ } }

  /* ---------- light, dark and the accent ---------- */
  function syncPickers() {
    all('[data-theme-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.themeSet === root.dataset.theme)); });
    all('[data-accent-set]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.accentSet === root.dataset.accent)); });
  }
  var fadeTimer;
  function crossFade() {
    root.classList.add('theming');
    clearTimeout(fadeTimer);
    fadeTimer = setTimeout(function () { root.classList.remove('theming'); }, THEME_FADE_MS);
  }
  function setTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') return;
    crossFade();
    root.dataset.theme = theme;
    remember('plico-theme', theme);
    syncPickers();
  }
  function setAccent(accent) {
    if (ACCENTS.indexOf(accent) === -1) return;
    crossFade();
    root.dataset.accent = accent;
    remember('plico-accent', accent);
    syncPickers();
  }
  all('[data-theme-toggle]').forEach(function (b) {
    b.addEventListener('click', function () { setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark'); });
  });
  all('[data-theme-set]').forEach(function (b) { b.addEventListener('click', function () { setTheme(b.dataset.themeSet); }); });
  all('[data-accent-set]').forEach(function (b) { b.addEventListener('click', function () { setAccent(b.dataset.accentSet); }); });
  syncPickers();
  // follow the system while the visitor hasn't chosen for themselves
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');
  function followSystem(e) {
    var chosen = null;
    try { chosen = localStorage.getItem('plico-theme'); } catch (err) { /* no storage */ }
    if (!chosen) { root.dataset.theme = e.matches ? 'dark' : 'light'; syncPickers(); }
  }
  if (systemDark.addEventListener) systemDark.addEventListener('change', followSystem);

  /* ---------- header line once the page has moved ---------- */
  var bar = document.getElementById('bar');
  if (bar) {
    var onScroll = function () { bar.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- the planned price for the visitor's country ---------- */
  function countryName(code) {
    try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || ''; } catch (e) { return ''; }
  }
  function showPrice(data) {
    if (!data || typeof data.display !== 'string' || !/^[^<>]{1,16}$/.test(data.display)) return;
    all('[data-price]').forEach(function (el) { el.textContent = data.display; });
    var name = /^[A-Z]{2}$/.test(data.country || '') ? countryName(data.country) : '';
    if (name) all('[data-where]').forEach(function (el) { el.textContent = 'That is the planned price for ' + name + '.'; });
  }
  if (document.querySelector('[data-price]') && window.fetch) {
    fetch('/api/price', { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(showPrice)
      .catch(function () { /* the page already shows the fallback price */ });
  }

  /* ---------- buying stays off until CHECKOUT_URL is filled in ---------- */
  var buy = document.getElementById('buyBtn');
  if (buy && CHECKOUT_URL) {
    buy.disabled = false;
    buy.addEventListener('click', function () { window.location.href = CHECKOUT_URL; });
    var buyNote = document.getElementById('buyNote');
    if (buyNote) buyNote.textContent = 'One-time purchase. Yours forever.';
  }

  /* ---------- the clock in the top bar, like a taskbar ---------- */
  var clock = document.getElementById('clock');
  if (clock) {
    var CLOCK_TICK_MS = 15000;
    var tick = function () {
      var now = new Date();
      clock.textContent = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    };
    tick();
    setInterval(tick, CLOCK_TICK_MS);
  }

  /* ---------- sections settle in once, then stay still ---------- */
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var settle = all('.row-copy, .row > .win, .pile, .real .shot, .all, .letter, .plan, .faq-list');
  if (!still && 'IntersectionObserver' in window && settle.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    settle.forEach(function (el) { el.classList.add('rv'); io.observe(el); });
  }
})();
