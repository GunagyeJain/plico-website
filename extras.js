// Plico website: the small working samples. Sums as you type, To-do, Calendar, and the selected-note styles.
(function () {
  'use strict';

  function byId(id) { return document.getElementById(id); }
  function list(nodes) { return Array.prototype.slice.call(nodes); }
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  /* ---------- sums as you type ---------- */
  var DATE_LIKE = /^\d{1,4}([\/.\-])\d{1,2}\1\d{1,4}$/;

  // A small calculator: + - * /, brackets, and percentages (100+10% is 110, 50% is 0.5).
  // Returns a number, or null when the text is not a sum.
  function calculate(source) {
    var s = source.replace(/\s+/g, '').replace(/[×xX]/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '');
    var at = 0;
    function number() {
      var start = at;
      while (at < s.length && /[\d.]/.test(s[at])) at += 1;
      var value = Number(s.slice(start, at));
      if (start === at || isNaN(value)) throw new Error('number expected');
      return value;
    }
    function factor() {
      if (s[at] === '-') { at += 1; var negated = factor(); return { value: -negated.value, percent: negated.percent }; }
      if (s[at] === '(') {
        at += 1;
        var inner = sum();
        if (s[at] !== ')') throw new Error('bracket expected');
        at += 1;
        return { value: inner, percent: false };
      }
      var value = number();
      if (s[at] === '%') { at += 1; return { value: value, percent: true }; }
      return { value: value, percent: false };
    }
    function product() {
      var left = factor();
      var result = { value: left.percent ? left.value / 100 : left.value, percent: left.percent, raw: left.value };
      var single = true;
      while (s[at] === '*' || s[at] === '/') {
        var op = s[at];
        at += 1;
        var right = factor();
        var r = right.percent ? right.value / 100 : right.value;
        if (op === '/' && r === 0) throw new Error('division by zero');
        result = { value: op === '*' ? result.value * r : result.value / r, percent: false, raw: 0 };
        single = false;
      }
      return { value: result.value, percent: single && left.percent, raw: left.value };
    }
    function sum() {
      var first = product();
      var total = first.value;
      while (s[at] === '+' || s[at] === '-') {
        var op = s[at];
        at += 1;
        var next = product();
        var amount = next.percent ? total * next.raw / 100 : next.value;
        total = op === '+' ? total + amount : total - amount;
      }
      return total;
    }
    try {
      var answer = sum();
      return at === s.length && isFinite(answer) ? answer : null;
    } catch (e) {
      return null;
    }
  }
  function tidy(value) { return String(Number(value.toFixed(2))); }

  (function sums() {
    var input = byId('sumIn');
    var output = byId('sumOut');
    var note = byId('sumNote');
    if (!input || !output || !note) return;
    var HELP = 'Works with + - × ÷, brackets and percentages.';
    function run() {
      var text = input.value.trim();
      output.textContent = '';
      if (!text) { note.textContent = HELP; return; }
      if (text.slice(-1) !== '=') { note.textContent = 'End the sum with = to see the answer.'; return; }
      var sumText = text.slice(0, -1).trim();
      if (DATE_LIKE.test(sumText)) { note.textContent = 'That is a date, not a sum, so Plico leaves it alone.'; return; }
      var answer = /\d/.test(sumText) && /[+\-*/×÷xX%]/.test(sumText) ? calculate(sumText) : null;
      if (answer === null) { note.textContent = 'That is not a sum, so Plico leaves it alone.'; return; }
      output.textContent = tidy(answer);
      note.textContent = HELP;
    }
    input.addEventListener('input', run);
    list(document.querySelectorAll('[data-sum]')).forEach(function (b) {
      b.addEventListener('click', function () { input.value = b.dataset.sum; run(); });
    });
    run();
  })();

  /* ---------- To-do ---------- */
  (function todo() {
    var form = byId('todoForm');
    var input = byId('todoIn');
    var tasks = byId('todo');
    var left = byId('todoLeft');
    var MAX_TASKS = 8;
    if (!form || !input || !tasks || !left) return;
    function count() {
      var open = tasks.querySelectorAll('input:not(:checked)').length;
      left.textContent = open === 0 ? 'All done for today.' : open + ' left today.';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      if (tasks.children.length >= MAX_TASKS) tasks.removeChild(tasks.firstElementChild);
      var li = el('li');
      var label = el('label');
      var box = el('input');
      box.type = 'checkbox';
      label.appendChild(box);
      label.appendChild(el('span', '', text));
      li.appendChild(label);
      tasks.appendChild(li);
      input.value = '';
      count();
    });
    tasks.addEventListener('change', count);
    count();
  })();

  /* ---------- Calendar: one sample month ---------- */
  (function calendar() {
    var grid = byId('calGrid');
    var form = byId('calForm');
    var input = byId('calIn');
    var label = byId('calLabel');
    var upcoming = byId('upcoming');
    if (!grid || !form || !input || !label || !upcoming) return;

    var DAYS = 30; // November 2026 starts on a Sunday
    var TODAY = 25;
    var MAX_SHOWN = 6;
    var COLOURS = ['amber', 'grey', 'red', 'green', 'blue'];
    var events = [
      { day: 26, colour: 'red', text: 'Train to Goa, 6:40 am' },
      { day: 28, colour: 'blue', text: 'Concert, doors at 7' },
      { day: 30, colour: 'green', text: 'Rent reminder' }
    ];
    var selected = 26;
    var added = 0;

    function eventsOn(day) { return events.filter(function (e) { return e.day === day; }); }
    function render() {
      grid.textContent = '';
      for (var day = 1; day <= DAYS; day++) {
        var b = el('button', day === TODAY ? 'today' : '', String(day));
        var todays = eventsOn(day);
        b.type = 'button';
        b.dataset.day = String(day);
        b.setAttribute('aria-pressed', String(day === selected));
        b.setAttribute('aria-label', day + ' November' + (day === TODAY ? ', today' : '') + (todays.length ? ', ' + todays.length + (todays.length === 1 ? ' event' : ' events') : ''));
        if (todays.length) b.appendChild(el('i', 'c-' + todays[0].colour));
        grid.appendChild(b);
      }
      label.textContent = 'Add an event on ' + selected + ' November';
      input.placeholder = 'Add an event on ' + selected + ' Nov';
      upcoming.textContent = '';
      events.slice().sort(function (a, b) { return a.day - b.day; }).slice(0, MAX_SHOWN).forEach(function (e) {
        var li = el('li');
        li.appendChild(el('i', 'c-' + e.colour));
        li.appendChild(el('b', '', e.day + ' Nov'));
        li.appendChild(document.createTextNode(e.text));
        upcoming.appendChild(li);
      });
    }
    grid.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      selected = Number(b.dataset.day);
      render();
      var again = grid.querySelector('[data-day="' + selected + '"]');
      if (again) again.focus();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (!text) return;
      events = events.concat([{ day: selected, colour: COLOURS[added % COLOURS.length], text: text }]);
      added += 1;
      input.value = '';
      render();
    });
    render();
  })();

  /* ---------- the selected-note styles ---------- */
  (function styles() {
    var pick = byId('stylePick');
    var notes = byId('miniList');
    var marker = byId('miniSel');
    if (!pick || !notes || !marker) return;
    var styleButtons = list(pick.querySelectorAll('[data-style]'));
    var noteButtons = list(notes.querySelectorAll('button'));
    var current = noteButtons[0];

    function place() {
      if (!current) return;
      notes.style.setProperty('--y', (current.offsetTop - noteButtons[0].offsetTop) + 'px');
      notes.style.setProperty('--h', current.offsetHeight + 'px');
    }
    styleButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        notes.dataset.style = b.dataset.style;
        styleButtons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === b)); });
      });
    });
    noteButtons.forEach(function (b) {
      b.addEventListener('click', function () {
        current = b;
        noteButtons.forEach(function (other) { other.setAttribute('aria-pressed', String(other === b)); });
        place();
      });
    });
    window.addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    place();
  })();
})();
