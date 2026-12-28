(function () {
  'use strict';
  var L = window.Lodge, $ = function (id) { return document.getElementById(id); };
  var puzzle, marks, hl = -1, bad = [], hints = 0, done = false, KEY = 'liars-lodge-solved-v1';
  var shield = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M15 3 5 7v8c0 6 4 10 10 12 6-2 10-6 10-12V7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15 8v15M9 13h12" stroke="currentColor" stroke-width="2"/></svg>';
  var mask = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 8q11-5 22 0v7q0 9-11 11Q4 24 4 15z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 13l4 2M21 13l-4 2M10 20q5 3 10 0" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  var blank = '<svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="10" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 4"/><text x="15" y="20" text-anchor="middle" font-size="14" fill="currentColor">?</text></svg>';

  function log() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function save(key) { try { var s = log(); s[key] = hints; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function streak() {
    var s = log(), d = new Date(), n = 0;
    function k(dt, lv) { return L.dailySeed(dt) + ':' + lv; }
    function any(dt) { for (var lv = 0; lv < 4; lv++) if (s[k(dt, lv)] !== undefined) return true; return false; }
    if (!any(d)) d.setDate(d.getDate() - 1);
    while (any(d)) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function say(t, win) { $('msg').textContent = t; $('msg').className = win ? 'win' : ''; }
  function kindWord(v) { return v ? 'knight' : 'knave'; }

  function load(seed, level) {
    puzzle = L.generate(seed, level); marks = []; for (var i = 0; i < puzzle.n; i++) marks.push(null);
    hl = -1; bad = []; hints = 0; done = false;
    $('seed').value = seed; $('level').value = level;
    try { history.replaceState(null, '', '#' + seed + '-' + level); } catch (e) { location.hash = seed + '-' + level; }
    say('Click Knight or Knave under each guest. Start with someone whose statement you can test.');
    render();
  }
  function render() {
    var box = $('seats'); box.innerHTML = '';
    puzzle.statements.forEach(function (s, i) {
      var m = marks[i], el = document.createElement('div');
      el.className = 'seat' + (m === true ? ' k' : m === false ? ' n' : '') + (bad.indexOf(i) >= 0 ? ' bad' : '') + (hl === i ? ' hl' : '');
      el.setAttribute('data-person', i);
      var face = document.createElement('div'); face.className = 'face'; face.innerHTML = m === true ? shield : m === false ? mask : blank;
      var mid = document.createElement('div');
      var nm = document.createElement('div'); nm.className = 'name'; nm.textContent = L.NAMES[i];
      var sp = document.createElement('div'); sp.className = 'say'; sp.textContent = L.text(s);
      mid.appendChild(nm); mid.appendChild(sp);
      var ch = document.createElement('div'); ch.className = 'choose';
      [[true, 'Knight', 'kk'], [false, 'Knave', 'nn']].forEach(function (o) {
        var b = document.createElement('button'); b.textContent = o[1]; b.className = o[2];
        b.setAttribute('aria-pressed', String(m === o[0])); b.setAttribute('aria-label', L.NAMES[i] + ' is a ' + o[1].toLowerCase());
        b.addEventListener('click', function () { mark(i, o[0]); });
        ch.appendChild(b);
      });
      el.appendChild(face); el.appendChild(mid); el.appendChild(ch); box.appendChild(el);
    });
    var left = marks.filter(function (x) { return x === null; }).length;
    $('meta').textContent = L.LEVELS[puzzle.level].name + ', puzzle ' + puzzle.seed + ' \u00b7 ' + left + ' undecided \u00b7 ' + hints + (hints === 1 ? ' hint' : ' hints') + ' \u00b7 daily streak ' + streak();
  }
  function mark(i, v) {
    if (done) return;
    marks[i] = marks[i] === v ? null : v; hl = -1; bad = [];
    if (marks.every(function (x) { return x !== null; })) {
      if (L.isSolved(puzzle, marks)) {
        done = true; save(L.dailySeed(new Date()) + ':' + puzzle.level + ':' + puzzle.seed);
        say('Solved' + (hints ? ' with ' + hints + ' hint' + (hints > 1 ? 's' : '') : ' without hints') + '. Every statement fits, and no other seating does.', true);
      } else {
        bad = L.violations(puzzle, marks);
        say('Everyone is marked, but the seating does not fit' + (bad.length ? ': ' + bad.map(function (p) { return L.NAMES[p]; }).join(', ') + (bad.length > 1 ? ' contradict' : ' contradicts') + ' their own statement.' : '. A statement is broken once you look at the pairs together; try changing one guest.'));
      }
    } else say('');
    render();
  }
  function doHint() {
    if (done) return;
    var h = L.hint(puzzle, marks); hints++;
    if (h.kind === 'wrong') {
      bad = h.people; say('Your marks cannot all be true' + (bad.length ? ': ' + bad.map(function (p) { return L.NAMES[p]; }).join(', ') + ' already contradict' + (bad.length > 1 ? '' : 's') + ' their own statement.' : '. No seating fits them, though no single guest is broken on their own; undo your latest mark.'));
    } else if (h.kind === 'local') {
      hl = h.person; var who = L.NAMES[h.person], b = h.because;
      say(who + ' must be a ' + kindWord(h.value) + '. If ' + who + ' were a ' + kindWord(!h.value) + ', the statement "' + L.text(puzzle.statements[h.person]) + '" would have to be ' + (h.value ? 'false' : 'true') + ' \u2014 but with your marks it is always ' + (b.statementIs ? 'true' : 'false') + '.');
    } else if (h.kind === 'forced') {
      hl = h.person; say(L.NAMES[h.person] + ' must be a ' + kindWord(h.value) + '. No single statement shows it: try the other answer and follow it through, and some other guest ends up contradicting themselves.');
    } else { hints--; say('Nothing left to decide.'); }
    render();
  }
  function check() {
    if (done) return;
    bad = L.violations(puzzle, marks);
    var some = L.consistent(puzzle, marks).length;
    say(bad.length ? bad.map(function (p) { return L.NAMES[p]; }).join(', ') + (bad.length > 1 ? ' contradict' : ' contradicts') + ' their own statement.' : !some ? 'No seating fits all your marks, though no one guest is broken alone.' : 'No contradiction so far.');
    render();
  }
  function fromHash() {
    var m = /^#(\d+)-([0-3])$/.exec(location.hash);
    return m ? [parseInt(m[1], 10), parseInt(m[2], 10)] : null;
  }
  function init() {
    L.LEVELS.forEach(function (lv, i) { var o = document.createElement('option'); o.value = i; o.textContent = lv.name + ' (' + lv.n + ' guests)'; $('level').appendChild(o); });
    function go() {
      var s = parseInt($('seed').value, 10); if (!(s >= 0 && s <= 99999999)) { say('Enter a puzzle number from 0 to 99999999.'); return; }
      load(s, parseInt($('level').value, 10));
    }
    $('go').addEventListener('click', go); $('seed').addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); });
    $('level').addEventListener('change', function () { var s = parseInt($('seed').value, 10); load(s >= 0 ? s : L.dailySeed(new Date()), parseInt($('level').value, 10)); });
    $('daily').addEventListener('click', function () { load(L.dailySeed(new Date()), parseInt($('level').value, 10)); });
    $('rand').addEventListener('click', function () { load((Math.random() * 1e6) | 0, parseInt($('level').value, 10)); });
    $('hint').addEventListener('click', doHint); $('check').addEventListener('click', check);
    $('clear').addEventListener('click', function () { marks = marks.map(function () { return null; }); bad = []; hl = -1; done = false; say('Cleared.'); render(); });
    window.addEventListener('hashchange', function () { var h = fromHash(); if (h && (h[0] !== puzzle.seed || h[1] !== puzzle.level)) load(h[0], h[1]); });
    var h = fromHash(); if (h) load(h[0], h[1]); else load(L.dailySeed(new Date()), 1);
  }
  init();
})();
