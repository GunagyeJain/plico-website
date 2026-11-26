// Plico website: the bigger demos. Search, the note as a file, the Locked folder, versions.
// Every demo starts from readable HTML, so the page still makes sense without this file.
(function () {
  'use strict';

  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function byId(id) { return document.getElementById(id); }
  function list(nodes) { return Array.prototype.slice.call(nodes); }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }
  function checkIcon() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    var use = document.createElementNS(ns, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-check');
    svg.appendChild(use);
    return svg;
  }

  /* ---------- search over the sample notes ---------- */
  (function search() {
    var input = byId('q');
    var wall = byId('wall');
    var count = byId('count');
    var none = byId('none');
    if (!input || !wall) return;

    var cards = list(wall.querySelectorAll('.card')).map(function (card) {
      var parts = [card.querySelector('.t span'), card.querySelector('.b'), card.querySelector('.tags')].filter(Boolean);
      return {
        card: card,
        parts: parts.map(function (node) { return { node: node, text: node.textContent }; }),
        ocr: (card.dataset.ocr || '').toLowerCase(),
        badge: card.querySelector('.in-pic')
      };
    });

    // put the text back, with the matched words marked
    function paint(part, q) {
      var lower = part.text.toLowerCase();
      var at = q ? lower.indexOf(q) : -1;
      var from = 0;
      part.node.textContent = '';
      while (at !== -1) {
        part.node.appendChild(document.createTextNode(part.text.slice(from, at)));
        part.node.appendChild(el('mark', '', part.text.slice(at, at + q.length)));
        from = at + q.length;
        at = lower.indexOf(q, from);
      }
      part.node.appendChild(document.createTextNode(part.text.slice(from)));
      return from > 0;
    }
    function run() {
      var q = input.value.trim().toLowerCase();
      var found = 0;
      cards.forEach(function (c) {
        var inText = false;
        c.parts.forEach(function (part) { if (paint(part, q)) inText = true; });
        var inPicture = Boolean(q) && c.ocr.indexOf(q) !== -1;
        var match = !q || inText || inPicture;
        c.card.classList.toggle('hide', !match);
        if (c.badge) c.badge.hidden = !inPicture;
        if (match) found += 1;
      });
      if (count) count.textContent = q ? found + (found === 1 ? ' note' : ' notes') + ' of ' + cards.length : '';
      if (none) none.hidden = found > 0;
    }
    input.addEventListener('input', run);
    list(document.querySelectorAll('[data-q]')).forEach(function (b) {
      b.addEventListener('click', function () { input.value = b.dataset.q; run(); });
    });
    run();
  })();

  /* ---------- one note, shown in Plico and in Notepad ---------- */
  (function fileViews() {
    var win = byId('noteWin');
    var tab = byId('noteTab');
    if (!win || !tab) return;
    var buttons = list(win.querySelectorAll('[data-view]'));
    var rendered = win.querySelector('.rendered');
    var raw = win.querySelector('.raw');
    function show(view) {
      win.dataset.view = view;
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.view === view)); });
      tab.textContent = view === 'notepad' ? 'Goa trip.md' : 'Goa trip';
      rendered.setAttribute('aria-hidden', String(view === 'notepad'));
      raw.setAttribute('aria-hidden', String(view !== 'notepad'));
    }
    buttons.forEach(function (b) { b.addEventListener('click', function () { show(b.dataset.view); }); });
    show('plico');
  })();

  /* ---------- the Locked folder sample ---------- */
  (function vault() {
    var box = byId('vault');
    var cipher = byId('cipher');
    var form = byId('unlockForm');
    var pw = byId('pw');
    var btn = byId('unlockBtn');
    var state = byId('vaultState');
    if (!box || !cipher || !form || !pw || !btn || !state) return;

    var PLAIN = cipher.textContent;
    var GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz23456789+/';
    var REVEAL_MS = 700;
    var label = form.querySelector('label');
    var locked = true;
    var frame;

    // looks like ciphertext, and is the same every time for the same position
    function scramble(from) {
      var out = PLAIN.slice(0, from);
      for (var i = from; i < PLAIN.length; i++) {
        out += PLAIN[i] === '\n' ? '\n' : GLYPHS[(i * 31 + PLAIN.charCodeAt(i) * 7) % GLYPHS.length];
      }
      return out;
    }
    function lock() {
      cancelAnimationFrame(frame);
      locked = true;
      box.classList.add('is-locked');
      cipher.textContent = scramble(0);
      state.textContent = 'Encrypted';
      label.textContent = 'A sample folder. Type any word to open it.';
      pw.hidden = false;
      pw.value = '';
      btn.textContent = 'Unlock';
    }
    function unlock() {
      locked = false;
      state.textContent = 'Unlocked';
      label.textContent = 'Open. In the app it locks again after 5 minutes without use.';
      pw.hidden = true;
      btn.textContent = 'Lock now';
      if (still) { box.classList.remove('is-locked'); cipher.textContent = PLAIN; return; }
      var start = performance.now();
      (function tick(now) {
        var done = Math.min(1, (now - start) / REVEAL_MS);
        cipher.textContent = scramble(Math.floor(PLAIN.length * done));
        if (done < 1) frame = requestAnimationFrame(tick);
        else box.classList.remove('is-locked');
      })(start);
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!locked) { lock(); pw.focus(); return; }
      if (!pw.value) { pw.focus(); return; }
      unlock();
    });
    state.setAttribute('role', 'status');
    lock();
  })();

  /* ---------- one note's earlier versions ---------- */
  (function versions() {
    var range = byId('verRange');
    var body = byId('verBody');
    var when = byId('verWhen');
    if (!range || !body || !when) return;

    var VERSIONS = [
      { when: '18 Nov, 15:03', intro: 'Train leaves Thursday 6:40 am.', pack: [] },
      { when: '19 Nov, 21:15', intro: 'Train leaves Thursday 6:40 am.', pack: [['Charger and power bank', false], ['Sunscreen', false]] },
      { when: '20 Nov, 9:10', intro: 'Train leaves Thursday 6:40 am from platform 4.', pack: [['Charger and power bank', false], ['Sunscreen', false], ['Swimming goggles', false]] },
      { when: '20 Nov, 15:03', intro: 'Train leaves Thursday 6:40 am from platform 4.', pack: [['Charger and power bank', true], ['Sunscreen', false], ['Swimming goggles', false]] },
      { when: '20 Nov, 16:39', intro: 'Train leaves Thursday 6:40 am from platform 4. Tickets are in the email from IRCTC.', pack: [['Charger and power bank', true], ['Sunscreen', true], ['Swimming goggles', false], ['Cash for the shack near Palolem', false]] }
    ];
    function show() {
      var v = VERSIONS[Number(range.value)] || VERSIONS[VERSIONS.length - 1];
      when.textContent = v.when;
      range.setAttribute('aria-valuetext', 'Saved ' + v.when);
      body.textContent = '';
      body.appendChild(el('p', 'n-h1', 'Goa trip'));
      body.appendChild(el('p', '', v.intro));
      if (!v.pack.length) return;
      body.appendChild(el('p', 'n-h2', 'Pack'));
      var ul = el('ul', 'checks');
      v.pack.forEach(function (item) {
        var li = el('li', item[1] ? 'done' : '');
        var box = el('i', 'box');
        if (item[1]) box.appendChild(checkIcon());
        li.appendChild(box);
        li.appendChild(el('span', '', item[0]));
        ul.appendChild(li);
      });
      body.appendChild(ul);
    }
    range.addEventListener('input', show);
    show();
  })();
})();
