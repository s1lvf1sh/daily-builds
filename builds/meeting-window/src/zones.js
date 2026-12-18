// Meeting Window engine: time-zone offsets, who is awake when, common windows, and when daylight saving moves them.
// Plain script: works in the browser (global MeetingWindow) and in Node (module.exports).
(function (root) {
  'use strict';
  var MIN = 60000, DAY = 86400000;
  var DEFAULTS = { step: 30, shoulder: 120, weekdaysOnly: true, weights: [0, 1, 4] };

  // ---- zone offsets -------------------------------------------------------
  var fmtCache = {};
  function fmt(zone) {
    if (!fmtCache[zone]) {
      fmtCache[zone] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric',
        day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    }
    return fmtCache[zone];
  }
  function validZone(zone) {
    if (typeof zone !== 'string' || !zone) return false;
    try { fmt(zone); return true; } catch (e) { return false; }
  }
  // Minutes east of UTC at the instant ms (whole seconds are ignored).
  function offsetMin(zone, ms) {
    var secs = Math.floor(ms / 1000), p = {}, parts = fmt(zone).formatToParts(new Date(secs * 1000));
    for (var i = 0; i < parts.length; i++) if (parts[i].type !== 'literal') p[parts[i].type] = parseInt(parts[i].value, 10);
    var asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second);
    return (asUtc - secs * 1000) / MIN;
  }
  // Local clock for an instant: minute of day (0..1439) and weekday (0 = Sunday).
  function local(zone, ms, off) {
    if (off === undefined) off = offsetMin(zone, ms);
    var lm = Math.floor(ms / MIN) + off;
    var day = Math.floor(lm / 1440);
    return { min: lm - day * 1440, dow: ((day % 7) + 11) % 7 };
  }

  // ---- how awake is someone? ----------------------------------------------
  // 0 = in work hours, 1 = within the shoulder either side, 2 = night or day off.
  function level(m, p, opts) {
    var s = p.start, e = p.end, sh = opts.shoulder;
    var inWork = s === e ? true : (s < e ? (m >= s && m < e) : (m >= s || m < e));
    if (inWork) return 0;
    var before = ((s - m) % 1440 + 1440) % 1440, after = ((m - e) % 1440 + 1440) % 1440;
    if ((before >= 1 && before <= sh) || (after >= 0 && after < sh)) return 1;
    return 2;
  }
  function personLevel(p, ms, off, opts) {
    var L = local(p.zone, ms, off), lv = level(L.min, p, opts);
    if (opts.weekdaysOnly && (L.dow === 0 || L.dow === 6)) return 2;
    return lv;
  }

  // ---- scanning a day -----------------------------------------------------
  // Slots of `step` minutes from day0 (a UTC instant). A slot's level for a person is the worse of its first and last minute.
  function scan(people, day0, options) {
    var o = merge(options), step = o.step, n = Math.round(1440 / step), slots = [], k, i;
    var offs = people.map(function (p) {
      var a = offsetMin(p.zone, day0), b = offsetMin(p.zone, day0 + DAY - MIN);
      return { a: a, flat: a === b };
    });
    for (k = 0; k < n; k++) {
      var t = day0 + k * step * MIN, tEnd = t + (step - 1) * MIN, lv = [], worst = 0, score = 0;
      for (i = 0; i < people.length; i++) {
        var p = people[i], oa = offs[i].flat ? offs[i].a : offsetMin(p.zone, t), ob = offs[i].flat ? offs[i].a : offsetMin(p.zone, tEnd);
        var v = Math.max(personLevel(p, t, oa, o), personLevel(p, tEnd, ob, o));
        lv.push(v); if (v > worst) worst = v; score += o.weights[v];
      }
      slots.push({ t: t, lv: lv, worst: worst, score: score });
    }
    return slots;
  }
  function key(s) { return s.worst * 1e6 + s.score; }
  // The best runs: consecutive slots that share the lowest (worst level, total score).
  function best(slots, step) {
    if (!slots.length) return { key: null, worst: null, runs: [] };
    var min = Infinity, i;
    for (i = 0; i < slots.length; i++) min = Math.min(min, key(slots[i]));
    var runs = [], cur = null;
    for (i = 0; i < slots.length; i++) {
      if (key(slots[i]) === min) {
        if (cur) cur.end = slots[i].t + step * MIN; else { cur = { start: slots[i].t, end: slots[i].t + step * MIN, lv: slots[i].lv, score: slots[i].score }; runs.push(cur); }
      } else cur = null;
    }
    return { key: min, worst: slots.reduce(function (a, s) { return key(s) === min ? s.worst : a; }, 0), runs: runs };
  }

  // ---- when daylight saving changes the common window ----------------------
  // For each day in [from, from + days), the best common windows; then the days whose windows differ from the same weekday a week earlier.
  function windowsOn(people, day0, options) {
    var o = merge(options), b = best(scan(people, day0, o), o.step);
    return { worst: b.worst, runs: b.runs.map(function (r) { return [r.start, r.end]; }) };
  }
  function sig(w) {
    return w.worst + ':' + w.runs.map(function (r, i) { return (r[0] - w.day0) / MIN + '-' + (r[1] - w.day0) / MIN; }).join(',');
  }
  // A clock change on day t only matters if it alters the windows. Compare the windows with the same weekday a week earlier,
  // starting at t and looking up to a week ahead (a change that lands on a weekend shows on the next working day).
  function changes(people, from, days, options) {
    var o = merge(options), cache = {}, out = [], seen = {}, d, i;
    function win(day0) { if (!cache[day0]) { var w = windowsOn(people, day0, o); w.day0 = day0; cache[day0] = w; } return cache[day0]; }
    function endOffs(day0) { return people.map(function (p) { return offsetMin(p.zone, day0 + DAY - MIN); }).join(','); }
    for (d = 0; d < days; d++) {
      var t = from + d * DAY;
      if (endOffs(t) === endOffs(t - DAY)) continue;
      for (i = 0; i < 7; i++) {
        var u = t + i * DAY, a = win(u - 7 * DAY), b = win(u);
        if (sig(a) !== sig(b)) { if (!seen[u]) { seen[u] = 1; out.push({ day: u, before: a, after: b }); } break; }
      }
    }
    out.sort(function (x, y) { return x.day - y.day; });
    return out;
  }

  // ---- inputs ----------------------------------------------------------------
  function parseHM(s) {
    var m = /^\s*(\d{1,2})(?::(\d{2}))?\s*$/.exec(String(s));
    if (!m) return null;
    var h = parseInt(m[1], 10), mi = m[2] === undefined ? 0 : parseInt(m[2], 10);
    if (h > 24 || mi > 59 || (h === 24 && mi > 0)) return null;
    return (h * 60 + mi) % 1440;
  }
  function fmtHM(min) { var h = Math.floor(min / 60), m = min % 60; return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  function merge(o) { var r = {}, k; for (k in DEFAULTS) r[k] = DEFAULTS[k]; if (o) for (k in o) if (o[k] !== undefined) r[k] = o[k]; return r; }

  // Share links: people are packed as name~zone~start~end joined by '|'. Names may not hold ~ | or control characters.
  function clean(s) { return String(s).replace(/[~|\u0000-\u001f]/g, ' ').trim().slice(0, 40); }
  function encode(people) {
    return people.map(function (p) { return [clean(p.name), p.zone, p.start, p.end].join('~'); }).join('|');
  }
  function decode(str) {
    var out = [];
    String(str || '').split('|').slice(0, 12).forEach(function (chunk) {
      var f = chunk.split('~');
      if (f.length !== 4) return;
      var s = parseInt(f[2], 10), e = parseInt(f[3], 10);
      if (!validZone(f[1]) || !(s >= 0 && s < 1440) || !(e >= 0 && e < 1440)) return;
      out.push({ name: clean(f[0]), zone: f[1], start: s, end: e });
    });
    return out;
  }

  var api = { offsetMin: offsetMin, local: local, level: level, scan: scan, best: best, windowsOn: windowsOn, changes: changes,
    parseHM: parseHM, fmtHM: fmtHM, encode: encode, decode: decode, validZone: validZone, DEFAULTS: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MeetingWindow = api;
})(typeof self !== 'undefined' ? self : this);
