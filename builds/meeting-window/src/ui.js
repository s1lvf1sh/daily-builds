(function () {
  'use strict';
  var M = window.MeetingWindow, DAY = 86400000, MIN = 60000;
  var $ = function (id) { return document.getElementById(id); };
  var state = { people: [], weekdaysOnly: true, date: '', sel: -1 };
  var DEFAULT_START = 540, DEFAULT_END = 1020;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function zoneList() { try { return Intl.supportedValuesOf('timeZone'); } catch (e) { return ['UTC', 'Europe/London', 'America/New_York', 'Asia/Tokyo', 'Australia/Sydney']; } }
  function myZone() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; } catch (e) { return 'UTC'; } }
  function cityName(z) { return z.split('/').pop().replace(/_/g, ' '); }
  var tf = {};
  function f(zone, opts, key) { var k = zone + key; if (!tf[k]) tf[k] = new Intl.DateTimeFormat('en-GB', Object.assign({ timeZone: zone }, opts)); return tf[k]; }
  function clock(ms, zone) { return f(zone, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, 'c').format(new Date(ms)); }
  function dayLabel(ms, zone) { return f(zone, { weekday: 'short', day: 'numeric', month: 'short' }, 'd').format(new Date(ms)); }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }

  // The chosen day starts at local midnight in the first person's zone.
  function day0() {
    var p = state.people[0], m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(state.date);
    if (!m) return null;
    var guess = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    if (!p) return guess;
    var off = M.offsetMin(p.zone, guess - M.offsetMin(p.zone, guess) * MIN);
    return guess - off * MIN;
  }
  function opts() { return { weekdaysOnly: state.weekdaysOnly }; }

  // ---- people editor ---------------------------------------------------------
  function renderPeople() {
    var host = $('people'); host.innerHTML = '';
    state.people.forEach(function (p, i) {
      var d = document.createElement('div'); d.className = 'person';
      d.innerHTML = '<div><label>Name</label><input class="n" value="' + esc(p.name) + '" aria-label="Name of person ' + (i + 1) + '"></div>' +
        '<div class="zone"><label>Time zone</label><input class="z" list="zones" value="' + esc(p.zone) + '" aria-label="Time zone of person ' + (i + 1) + '"></div>' +
        '<div><label>From</label><input class="s" value="' + M.fmtHM(p.start) + '" aria-label="Work starts"></div>' +
        '<div><label>To</label><input class="e" value="' + M.fmtHM(p.end) + '" aria-label="Work ends"></div>' +
        '<div><label>&nbsp;</label><button class="rm" aria-label="Remove person ' + (i + 1) + '">Remove</button></div>';
      host.appendChild(d);
      d.querySelector('.n').addEventListener('input', function (e) { p.name = e.target.value; refresh(true); });
      d.querySelector('.z').addEventListener('input', function (e) { if (M.validZone(e.target.value)) { p.zone = e.target.value; e.target.classList.remove('bad'); refresh(); } else { setStatus('"' + e.target.value + '" is not a time zone name yet. Pick one from the list, such as Europe/London.', true); } });
      d.querySelector('.s').addEventListener('input', function (e) { var v = M.parseHM(e.target.value); if (v !== null) { p.start = v; refresh(); } else setStatus('Start time must look like 9 or 09:30.', true); });
      d.querySelector('.e').addEventListener('input', function (e) { var v = M.parseHM(e.target.value); if (v !== null) { p.end = v; refresh(); } else setStatus('End time must look like 17 or 17:30.', true); });
      d.querySelector('.rm').addEventListener('click', function () { state.people.splice(i, 1); renderPeople(); refresh(); });
    });
  }
  function setStatus(msg, bad) { var s = $('status'); s.textContent = msg || ''; s.className = bad ? 'err' : 'msg'; }

  // ---- output -----------------------------------------------------------------
  var LV = ['in work hours', 'outside work hours, within 2 h', 'at night or on a day off'];
  function who(run, ppl) {
    return ppl.map(function (p, i) { return (p.name || cityName(p.zone)) + ' ' + dayLabel(run.start, p.zone) + ' ' + clock(run.start, p.zone) + '–' + clock(run.end, p.zone); });
  }
  var last = null;
  function refresh(skipGrid) {
    var ppl = state.people, d0 = day0();
    if (!ppl.length || d0 === null) { $('result').innerHTML = '<p class="msg">Add at least one person.</p>'; $('grid').innerHTML = ''; $('dst').innerHTML = ''; $('copyTxt').hidden = true; last = null; return; }
    var o = opts(), slots = M.scan(ppl, d0, o), b = M.best(slots, 30);
    last = { slots: slots, best: b, d0: d0 };
    var html = '', lines = [];
    if (b.worst === 0) {
      html += '<p>Everyone is in work hours at:</p><ul class="res">';
    } else {
      html += '<p><b>No time on this day is inside everyone\'s work hours.</b> The least bad ' + (b.runs.length > 1 ? 'times are' : 'time is') + ':</p><ul class="res">';
    }
    b.runs.forEach(function (r) {
      var w = who(r, ppl), bad = ppl.map(function (p, i) { return r.lv[i] > 0 ? (p.name || cityName(p.zone)) + ' is ' + LV[r.lv[i]] : null; }).filter(Boolean);
      html += '<li>' + w.map(esc).join(' · ') + (bad.length ? '<br><span class="msg">' + esc(bad.join('; ')) + '</span>' : '') + '</li>';
      lines.push(w.join(' | ') + (bad.length ? ' (' + bad.join('; ') + ')' : ''));
    });
    if (!b.runs.length) html += '<li>none</li>';
    $('result').innerHTML = html + '</ul>'; $('copyTxt').hidden = false; $('copyTxt').dataset.text = lines.join('\n');
    if (!skipGrid) renderGrid();
    renderDst();
    writeHash();
  }
  function renderGrid() {
    var g = $('grid'), ppl = state.people, L = last, bestSet = {}, html = '';
    L.best.runs.forEach(function (r) { for (var t = r.start; t < r.end; t += 30 * MIN) bestSet[t] = 1; });
    ppl.forEach(function (p, pi) {
      html += '<div class="name"><span>' + esc(p.name || cityName(p.zone)) + '</span><span>' + esc(p.zone) + ' · ' + M.fmtHM(p.start) + '–' + M.fmtHM(p.end) + '</span></div><div class="strip">';
      L.slots.forEach(function (s, k) {
        var c = clock(s.t, p.zone), show = /:00$/.test(c) && (+c.slice(0, 2)) % 3 === 0 ? String(+c.slice(0, 2)) : '';
        html += '<div class="cell l' + s.lv[pi] + (bestSet[s.t] ? ' best' : '') + (state.sel === k ? ' sel' : '') + '" data-k="' + k + '" title="' + esc(c) + '">' + show + '</div>';
      });
      html += '</div>';
    });
    g.innerHTML = html;
    g.querySelectorAll('.cell').forEach(function (c) { c.addEventListener('click', function () { select(+c.dataset.k); }); });
    if (state.sel >= 0) tip(state.sel);
  }
  function tip(k) {
    var s = last.slots[k], ppl = state.people;
    $('tip').textContent = ppl.map(function (p, i) { return (p.name || cityName(p.zone)) + ': ' + dayLabel(s.t, p.zone) + ' ' + clock(s.t, p.zone) + ' (' + LV[s.lv[i]] + ')'; }).join('   ·   ');
  }
  function select(k) { state.sel = k; document.querySelectorAll('.cell.sel').forEach(function (c) { c.classList.remove('sel'); }); document.querySelectorAll('.cell[data-k="' + k + '"]').forEach(function (c) { c.classList.add('sel'); }); tip(k); }

  function runText(w, zone) {
    var t = w.runs.map(function (r) { return clock(r[0], zone) + '–' + clock(r[1], zone); }).join(' and ');
    return w.worst > 0 ? 'no common working time (best compromise ' + t + ')' : t;
  }
  function renderDst() {
    var ppl = state.people, host = $('dst');
    if (ppl.length < 2) { host.innerHTML = '<p class="msg">Add a second person to see when daylight saving changes your overlap.</p>'; return; }
    var ev = M.changes(ppl, last.d0, 365, opts()), z = ppl[0].zone, name = ppl[0].name || cityName(z);
    if (!ev.length) { host.innerHTML = '<p>Nothing moves your common window in the next 12 months. Neither zone changes its clocks in a way that alters the overlap.</p>'; return; }
    var h = '<p>These dates change the common window (shown in ' + esc(name) + '\'s time, ' + esc(z) + '):</p><ul>';
    ev.forEach(function (e) {
      h += '<li><b>' + esc(dayLabel(e.day + 12 * 3600000, z)) + ' ' + new Date(e.day).getUTCFullYear() + '</b>: ' + esc(runText(e.before, z)) + ' becomes ' + esc(runText(e.after, z)) + '</li>';
    });
    host.innerHTML = h + '</ul><p class="msg">Compared with the same weekday a week earlier. A window listed as two parts crosses midnight UTC.</p>';
  }

  // ---- persistence and sharing ---------------------------------------------------
  function writeHash() {
    try {
      var h = 'p=' + encodeURIComponent(M.encode(state.people)) + '&w=' + (state.weekdaysOnly ? 1 : 0);
      history.replaceState(null, '', '#' + h);
      localStorage.setItem('meeting-window', JSON.stringify({ p: M.encode(state.people), w: state.weekdaysOnly }));
    } catch (e) { /* storage or history may be blocked */ }
  }
  function load() {
    var q = {}, ppl = null;
    try { location.hash.slice(1).split('&').forEach(function (kv) { var i = kv.indexOf('='); if (i > 0) q[kv.slice(0, i)] = decodeURIComponent(kv.slice(i + 1)); }); } catch (e) { q = {}; }
    if (q.p) { ppl = M.decode(q.p); state.weekdaysOnly = q.w !== '0'; }
    if (!ppl || !ppl.length) {
      try { var s = JSON.parse(localStorage.getItem('meeting-window') || 'null'); if (s && s.p) { ppl = M.decode(s.p); state.weekdaysOnly = s.w !== false; } } catch (e) { /* ignore */ }
    }
    if (!ppl || !ppl.length) ppl = [{ name: 'Me', zone: myZone(), start: DEFAULT_START, end: DEFAULT_END }];
    state.people = ppl;
  }
  function example() {
    state.people = [
      { name: 'Ana', zone: 'Europe/London', start: 540, end: 1020 },
      { name: 'Ben', zone: 'America/New_York', start: 540, end: 1020 },
      { name: 'Chi', zone: 'Asia/Singapore', start: 600, end: 1140 }];
    renderPeople(); refresh();
  }

  document.addEventListener('DOMContentLoaded', function () {
    var dl = document.createElement('datalist'); dl.id = 'zones';
    dl.innerHTML = zoneList().concat(['UTC']).map(function (z) { return '<option value="' + esc(z) + '">'; }).join(''); document.body.appendChild(dl);
    load(); state.date = todayISO(); $('date').value = state.date; $('wk').checked = state.weekdaysOnly;
    renderPeople(); refresh();
    $('add').addEventListener('click', function () {
      if (state.people.length >= 12) { setStatus('Twelve people is the limit.', true); return; }
      state.people.push({ name: '', zone: myZone(), start: DEFAULT_START, end: DEFAULT_END }); renderPeople(); refresh(); setStatus('Added. Set the time zone and hours.');
    });
    $('example').addEventListener('click', example);
    $('wk').addEventListener('change', function (e) { state.weekdaysOnly = e.target.checked; refresh(); });
    $('date').addEventListener('input', function (e) { if (e.target.value) { state.date = e.target.value; state.sel = -1; refresh(); } });
    function copy(text, ok) { try { navigator.clipboard.writeText(text).then(function () { setStatus(ok); }, function () { setStatus('Copy was blocked; select the text yourself.', true); }); } catch (e) { setStatus('Copy is not available here.', true); } }
    $('copy').addEventListener('click', function () { copy(location.href, 'Link copied. It holds the people and hours, not the day.'); });
    $('copyTxt').addEventListener('click', function () { copy($('copyTxt').dataset.text, 'Copied.'); });
  });
  window.__mw = { state: state, last: function () { return last; }, day0: day0 };
})();
