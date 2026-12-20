(function () {
  'use strict';
  var R = window.Recur, $ = function (id) { return document.getElementById(id); };
  var PRESETS = [
    ['Last Friday of the month', 'FREQ=MONTHLY;BYDAY=-1FR', '2027-01-01'],
    ['Every other Monday and Wednesday', 'FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE', '2027-01-04'],
    ['Day 31 (skips short months)', 'FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31'],
    ['Last day of every month', 'FREQ=MONTHLY;BYMONTHDAY=-1', '2027-01-31'],
    ['US Thanksgiving', 'FREQ=YEARLY;BYMONTH=11;BYDAY=4TH', '2026-11-26'],
    ['Last working day of the month', 'FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', '2027-01-29'],
    ['Friday the 13th', 'FREQ=MONTHLY;BYMONTHDAY=13;BYDAY=FR', '2026-01-01'],
    ['Leap day', 'FREQ=YEARLY', '2028-02-29'],
    ['Every 10 days, 6 times', 'FREQ=DAILY;INTERVAL=10;COUNT=6', '2027-01-01']
  ];
  var view = null; // {y, m} month shown
  var cur = null;  // {rule, start, text}

  PRESETS.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = p[0];
    b.onclick = function () { $('rule').value = p[1]; $('start').value = p[2]; view = null; update(); };
    $('presets').appendChild(b);
  });

  function readHash() {
    var h = location.hash.replace(/^#/, ''); if (!h) return;
    h.split('&').forEach(function (kv) {
      var i = kv.indexOf('='); if (i < 0) return;
      var k = kv.slice(0, i), v; try { v = decodeURIComponent(kv.slice(i + 1)); } catch (e) { return; }
      if (k === 'r') $('rule').value = v.slice(0, 300);
      if (k === 's' && R.parseDate(v) !== null) $('start').value = R.iso(R.parseDate(v));
    });
  }
  function writeHash() { try { history.replaceState(null, '', '#r=' + encodeURIComponent($('rule').value) + '&s=' + $('start').value); } catch (e) {} }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  function update() {
    var errBox = $('error'), eng = $('english'), warn = $('warnings');
    warn.textContent = ''; $('dates').textContent = ''; $('more').textContent = '';
    var start = R.parseDate($('start').value), parsed = R.parseRule($('rule').value);
    cur = null;
    if (start === null) { errBox.hidden = false; errBox.textContent = 'Pick a start date.'; eng.textContent = ''; drawCal([], null); return; }
    if (parsed.error) { errBox.hidden = false; errBox.textContent = parsed.error; eng.textContent = ''; drawCal([], start); return; }
    errBox.hidden = true;
    var rule = parsed.rule, max = +$('howmany').value;
    var res = R.occurrences(rule, start, { max: max });
    cur = { rule: rule, start: start };
    eng.textContent = R.explain(rule, start);
    R.warnings(rule, start, res).forEach(function (w) { warn.appendChild(el('div', 'warn', w)); });
    res.dates.forEach(function (z) { var li = el('li', '', R.fmtLong(z) + ' '); li.appendChild(el('span', '', R.LONG_DAYS[R.weekday(z)])); $('dates').appendChild(li); });
    $('listtitle').textContent = res.dates.length ? (res.truncated ? 'First ' + res.dates.length + ' dates' : 'All ' + res.dates.length + ' date' + (res.dates.length === 1 ? '' : 's')) : 'No dates';
    $('more').textContent = res.truncated ? 'The rule goes on past these.' : (res.dates.length ? 'The rule ends after the last date shown.' : '');
    if (!view) { var f = res.dates.length ? res.dates[0] : start, c = R.fromDay(f); view = { y: c.y, m: c.m }; }
    drawCal(null, start);
    writeHash();
  }

  function drawCal(_, start) {
    var t = $('cal'); t.textContent = '';
    if (!view) { var c0 = R.fromDay(start === null ? R.toDay(2027, 1, 1) : start); view = { y: c0.y, m: c0.m }; }
    $('monthname').textContent = R.MONTHS[view.m - 1] + ' ' + view.y;
    var first = R.toDay(view.y, view.m, 1), last = R.toDay(view.y, view.m, R.monthLen(view.y, view.m));
    var hits = {};
    if (cur) R.occurrences(cur.rule, cur.start, { from: first - 7, to: last + 7, max: 100 }).dates.forEach(function (z) { hits[z] = true; });
    var tr = el('tr'); for (var d = 0; d < 7; d++) tr.appendChild(el('th', '', R.LONG_DAYS[d].slice(0, 3))); t.appendChild(tr);
    var z = first - R.weekday(first);
    while (z <= last) {
      tr = el('tr');
      for (var i = 0; i < 7; i++, z++) {
        var c = R.fromDay(z), td = el('td', (c.m !== view.m ? 'out ' : '') + (hits[z] ? 'hit ' : '') + (start === z ? 'start' : ''), String(c.d));
        if (hits[z]) td.setAttribute('aria-label', R.fmtLong(z) + ', repeat date');
        tr.appendChild(td);
      }
      t.appendChild(tr);
    }
    $('calhint').textContent = cur ? 'Blue days are repeat dates. The red dot marks your start date.' : '';
  }

  function shift(n) { var i = view.y * 12 + view.m - 1 + n; view = { y: Math.floor(i / 12), m: i % 12 + 1 }; drawCal(null, R.parseDate($('start').value)); }
  $('prev').onclick = function () { shift(-1); }; $('next').onclick = function () { shift(1); };
  $('rule').addEventListener('input', function () { view = null; update(); });
  $('start').addEventListener('input', function () { view = null; update(); });
  $('howmany').addEventListener('change', update);
  function copy(text, ok) {
    var done = function () { $('copied').textContent = ok; setTimeout(function () { $('copied').textContent = ''; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, function () { $('copied').textContent = 'Copy failed'; });
    else $('copied').textContent = 'Copy is not available here';
  }
  $('copyics').onclick = function () { if (cur) copy(R.ics(cur.rule, cur.start, 'Repeating event'), 'Copied'); };
  $('copylink').onclick = function () { copy(location.href, 'Link copied'); };

  readHash(); update();
  window.__recur = { update: update, get cur() { return cur; }, get view() { return view; } };
})();
