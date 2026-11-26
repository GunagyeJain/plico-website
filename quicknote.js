// Plico website: the working quick note box.
// One box sits in the hero. Ctrl+Shift+Space opens a second copy over the page, as the app does over Windows.
// Notes written here stay in this browser (localStorage) and are listed in the "Your notes" drawer.
(function () {
  'use strict';

  var heroBox = document.querySelector('[data-qn]');
  var overlay = document.getElementById('overlay');
  if (!heroBox || !overlay) return;

  var STORE_KEY = 'plico-demo-notes';
  var MODE_KEY = 'plico-demo-mode';
  var FOLD_MS = 350;
  var UNFOLD_MS = 280;
  var TOAST_MS = 1500;
  var MAX_NOTES = 40;
  var MAX_TITLE = 80;
  var MAX_BODY = 4000;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var SAMPLES = [
    { title: 'Goa trip', body: 'Train leaves Thursday 6:40 am from platform 4.' },
    { title: 'Groceries', body: 'Milk, eggs, coffee beans, basmati rice.' },
    { title: 'Gift ideas', body: 'Maa: a good pressure cooker.' }
  ];

  /* ---------- the notes ---------- */
  function isNote(n) { return n && typeof n.title === 'string' && typeof n.body === 'string'; }
  function readNotes() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(parsed) ? parsed.filter(isNote).slice(0, MAX_NOTES) : [];
    } catch (e) { return []; }
  }
  function writeNotes(list) {
    notes = list;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(list)); } catch (e) { /* private window: kept for this visit only */ }
    renderDrawer();
  }
  function sameTitle(a, b) { return a.toLowerCase() === b.toLowerCase(); }
  function findNote(list, title) {
    for (var i = 0; i < list.length; i++) if (sameTitle(list[i].title, title)) return list[i];
    return null;
  }
  // what "Add to a note" offers: your own notes, newest first, then the samples
  function pickable() {
    return notes.concat(SAMPLES.filter(function (s) { return !findNote(notes, s.title); }));
  }
  function saveNew(title, body) {
    var lines = body.split('\n');
    // as in the app: with no title, the first line is the title
    var finalTitle = (title || lines.shift() || '').trim().slice(0, MAX_TITLE);
    var finalBody = (title ? body : lines.join('\n')).trim();
    if (!finalTitle) return null;
    var note = { title: finalTitle, body: finalBody.slice(0, MAX_BODY) };
    writeNotes([note].concat(notes).slice(0, MAX_NOTES));
    return 'Saved to Plico';
  }
  function addTo(title, text) {
    var existing = findNote(pickable(), title);
    if (!existing) return null;
    var updated = { title: existing.title, body: (existing.body ? existing.body + '\n' : '') + text };
    updated.body = updated.body.slice(0, MAX_BODY);
    var others = notes.filter(function (n) { return !sameTitle(n.title, title); });
    writeNotes([updated].concat(others).slice(0, MAX_NOTES));
    return 'Added to ' + existing.title;
  }

  var notes = readNotes();
  var overlayBox = heroBox.cloneNode(true);

  /* ---------- one box ---------- */
  function setupBox(form, afterSave) {
    var tabs = Array.prototype.slice.call(form.querySelectorAll('[data-mode]'));
    var newPart = form.querySelector('.qn-new');
    var addPart = form.querySelector('.qn-add');
    var pickPart = form.querySelector('.qn-pick');
    var title = form.querySelector('.qn-title');
    var body = form.querySelector('.qn-body');
    var find = form.querySelector('.qn-find');
    var list = form.querySelector('.qn-list');
    var pickedLine = form.querySelector('.qn-picked');
    var toast = form.querySelector('.qn-toast');
    var mode = 'new';
    var picked = null;
    var busy = false;

    function show() {
      tabs.forEach(function (t) { t.setAttribute('aria-pressed', String(t.dataset.mode === mode)); });
      newPart.hidden = mode !== 'new';
      addPart.hidden = mode !== 'add';
      pickPart.hidden = picked !== null;
      pickedLine.hidden = picked === null;
      pickedLine.querySelector('b').textContent = picked || '';
      body.hidden = mode === 'add' && picked === null;
      body.placeholder = mode === 'add' ? 'A line to add' : 'A thought, a link, a list';
    }
    function renderList() {
      var q = find.value.trim().toLowerCase();
      var matches = pickable().filter(function (n) { return n.title.toLowerCase().indexOf(q) !== -1; });
      list.textContent = '';
      if (!matches.length) {
        var none = document.createElement('li');
        none.className = 'empty';
        none.textContent = 'No note with that name.';
        list.appendChild(none);
        return;
      }
      matches.forEach(function (n) {
        var li = document.createElement('li');
        var b = document.createElement('button');
        var line = document.createElement('small');
        b.type = 'button';
        b.dataset.title = n.title;
        b.textContent = n.title;
        line.textContent = n.body.split('\n')[0] || 'Empty note';
        b.appendChild(line);
        li.appendChild(b);
        list.appendChild(li);
      });
    }
    function setMode(next, moveFocus) {
      mode = next === 'add' ? 'add' : 'new';
      picked = null;
      find.value = '';
      if (mode === 'add') renderList();
      show();
      try { localStorage.setItem(MODE_KEY, mode); } catch (e) { /* not remembered */ }
      if (moveFocus) focusFirst();
    }
    function pick(noteTitle) {
      picked = noteTitle;
      show();
      body.focus();
    }
    function focusFirst(options) {
      if (mode === 'add' && picked === null) find.focus(options); else body.focus(options);
    }
    function reset() {
      title.value = '';
      body.value = '';
      if (mode === 'add') { picked = null; find.value = ''; renderList(); }
      show();
    }
    function submit() {
      if (busy) return;
      var text = body.value.trim();
      var message = null;
      if (mode === 'add') {
        if (picked === null || !text) { focusFirst(); return; }
        message = addTo(picked, text);
      } else {
        if (!text && !title.value.trim()) { body.focus(); return; }
        message = saveNew(title.value.trim(), text);
      }
      if (!message) return;
      busy = true;
      var hadFocus = form.contains(document.activeElement);
      form.classList.add('folding');
      setTimeout(function () {
        form.classList.remove('folding');
        form.classList.add('saved');
        toast.textContent = message;
        reset();
        setTimeout(function () {
          toast.textContent = '';
          form.classList.remove('saved');
          busy = false;
          if (afterSave) { afterSave(); return; }
          form.classList.add('unfolding');
          setTimeout(function () { form.classList.remove('unfolding'); }, still ? 0 : UNFOLD_MS);
          if (hadFocus) focusFirst();
        }, TOAST_MS);
      }, still ? 0 : FOLD_MS);
    }

    tabs.forEach(function (t) { t.addEventListener('click', function () { setMode(t.dataset.mode, true); }); });
    find.addEventListener('input', renderList);
    find.addEventListener('keydown', function (e) {
      var first = list.querySelector('button');
      if (e.key === 'ArrowDown' && first) { e.preventDefault(); first.focus(); }
      if (e.key === 'Enter') { e.preventDefault(); if (first) pick(first.dataset.title); }
    });
    list.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (b) pick(b.dataset.title);
    });
    list.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      var buttons = Array.prototype.slice.call(list.querySelectorAll('button'));
      var at = buttons.indexOf(document.activeElement);
      if (at === -1) return;
      e.preventDefault();
      var next = buttons[at + (e.key === 'ArrowDown' ? 1 : -1)];
      if (next) next.focus(); else if (e.key === 'ArrowUp') find.focus();
    });
    pickedLine.querySelector('button').addEventListener('click', function () {
      picked = null;
      renderList();
      show();
      find.focus();
    });
    title.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); body.focus(); }
    });
    body.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });

    var remembered = null;
    try { remembered = localStorage.getItem(MODE_KEY); } catch (e) { /* no storage */ }
    setMode(remembered === 'add' ? 'add' : 'new', false);
    return { focusFirst: focusFirst };
  }

  /* ---------- the copy that opens over the page ---------- */
  var lastFocus = null;
  overlayBox.removeAttribute('data-qn');
  overlayBox.setAttribute('aria-label', 'Quick note');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Quick note');
  overlay.appendChild(overlayBox);

  function closeOverlay() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    if (lastFocus && document.contains(lastFocus)) lastFocus.focus();
  }
  function openOverlay() {
    lastFocus = document.activeElement;
    overlay.hidden = false;
    overlayApi.focusFirst();
  }
  var overlayApi = setupBox(overlayBox, closeOverlay);
  var heroApi = setupBox(heroBox, null);
  var tryBtn = document.getElementById('tryBtn');
  if (tryBtn) {
    tryBtn.addEventListener('click', function () {
      heroBox.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
      heroApi.focusFirst({ preventScroll: true });
    });
  }

  overlay.addEventListener('mousedown', function (e) { if (e.target === overlay) closeOverlay(); });
  overlay.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
    if (e.key !== 'Tab') return;
    var stops = Array.prototype.filter.call(overlay.querySelectorAll('button, input, textarea'), function (el) {
      return el.getClientRects().length > 0;
    });
    if (!stops.length) return;
    var first = stops[0];
    var last = stops[stops.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey && e.shiftKey && !e.altKey && e.code === 'Space') {
      e.preventDefault();
      if (overlay.hidden) openOverlay(); else closeOverlay();
    }
  });

  /* ---------- the drawer: what you wrote, shown as files ---------- */
  var drawerBtn = document.getElementById('drawerBtn');
  var drawer = document.getElementById('drawer');
  var drawerList = document.getElementById('drawerList');
  var drawerCount = document.getElementById('drawerCount');
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function fileName(title) { return (title.replace(/[\\/:*?"<>|]/g, '').trim() || 'Untitled') + '.md'; }
  function fileIcon() {
    var svg = document.createElementNS(SVG_NS, 'svg');
    var use = document.createElementNS(SVG_NS, 'use');
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', '#i-file');
    svg.appendChild(use);
    return svg;
  }
  function setDrawer(open) {
    drawer.hidden = !open;
    drawerBtn.setAttribute('aria-expanded', String(open));
  }
  function renderDrawer() {
    if (!drawerBtn || !drawer) return;
    drawerBtn.hidden = notes.length === 0;
    drawerCount.textContent = String(notes.length);
    if (!notes.length) setDrawer(false);
    drawerList.textContent = '';
    notes.forEach(function (n) {
      var li = document.createElement('li');
      var name = document.createElement('b');
      name.appendChild(fileIcon());
      name.appendChild(document.createTextNode(fileName(n.title)));
      li.appendChild(name);
      if (n.body) {
        var text = document.createElement('p');
        text.textContent = n.body;
        li.appendChild(text);
      }
      drawerList.appendChild(li);
    });
  }
  if (drawerBtn && drawer) {
    drawerBtn.addEventListener('click', function () { setDrawer(drawer.hidden); });
    document.getElementById('drawerClose').addEventListener('click', function () { setDrawer(false); drawerBtn.focus(); });
    document.getElementById('drawerClear').addEventListener('click', function () { writeNotes([]); });
    drawer.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { setDrawer(false); drawerBtn.focus(); }
    });
    renderDrawer();
  }
})();
