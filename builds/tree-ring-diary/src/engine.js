// Tree Ring Diary engine: dates, entries, CSV, ring geometry, statistics. Plain script: browser (window.Rings) and Node (require).
// Each day has a score 1..5. A year is one ring; angle is the day of the year; ring width at that angle follows the score.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Rings = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SLOTS = 366;                       // a leap-year calendar: slot 59 is 29 February
  const MISSING_W = 0.2;                   // width of a day nobody wrote about
  const NOTE_MAX = 280;
  const MDAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

  const isLeap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const daysIn = (y) => (isLeap(y) ? 366 : 365);
  const mdays = (y, m) => (m === 2 ? (isLeap(y) ? 29 : 28) : MDAYS[m - 1]);
  const pad = (n, w) => String(n).padStart(w, '0');

  // 'YYYY-MM-DD' -> {y,m,d} or null. Only real calendar days, years 1000..9999.
  function parseDate(s) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s).trim());
    if (!m) return null;
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1000 || mo < 1 || mo > 12 || d < 1 || d > mdays(y, mo)) return null;
    return { y, m: mo, d };
  }
  const fmtDate = (y, m, d) => pad(y, 4) + '-' + pad(m, 2) + '-' + pad(d, 2);
  function dayOfYear(s) {            // 1-based
    const p = parseDate(s); if (!p) return null;
    let n = p.d; for (let m = 1; m < p.m; m++) n += mdays(p.y, m);
    return n;
  }
  function slotOf(s) {               // 0..365 in the leap calendar
    const p = parseDate(s); if (!p) return null;
    let n = p.d - 1; for (let m = 1; m < p.m; m++) n += MDAYS[m - 1];
    return n;
  }
  function slotDate(y, slot) {       // the date at a slot of year y, or null for 29 February in a common year
    let n = slot;
    for (let m = 1; m <= 12; m++) {
      if (n < MDAYS[m - 1]) { const d = n + 1; return (m === 2 && d === 29 && !isLeap(y)) ? null : fmtDate(y, m, d); }
      n -= MDAYS[m - 1];
    }
    return null;
  }
  // Day number counted from a fixed origin (for streaks and gaps).
  function ordinal(s) {
    const p = parseDate(s); if (!p) return null;
    let n = 0; for (let y = 1000; y < p.y; y++) n += daysIn(y);
    return n + dayOfYear(s);
  }
  function addDays(s, k) {
    const p = parseDate(s); if (!p) return null;
    let y = p.y, doy = dayOfYear(s) + k;
    while (doy < 1) { y--; doy += daysIn(y); }
    while (doy > daysIn(y)) { doy -= daysIn(y); y++; }
    for (let m = 1; m <= 12; m++) { const md = mdays(y, m); if (doy <= md) return fmtDate(y, m, doy); doy -= md; }
    return null;
  }

  // ---- entries -------------------------------------------------------------
  const cleanNote = (n) => String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, NOTE_MAX);
  // A store is a plain object date -> {score, note}. Returns a new store and the number of rejected rows.
  function normalise(rows) {
    const store = {}; let rejected = 0;
    for (const r of rows) {
      const date = r && r.date != null ? String(r.date).trim() : '';
      const score = Number(r && r.score);
      if (!parseDate(date) || !Number.isInteger(score) || score < 1 || score > 5) { rejected++; continue; }
      store[date] = { score, note: cleanNote(r.note) };     // a later row for the same day wins
    }
    return { store, rejected };
  }

  // ---- CSV (RFC 4180 subset): date,score,note ---------------------------------
  function toCSV(store) {
    const q = (s) => (/[",\r\n]/.test(s) || /^[=+\-@\t]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
    const guard = (s) => (/^'*[=+\-@]/.test(s) ? "'" + s : s);     // spreadsheet formula guard; fromCSV removes exactly one
    const dates = Object.keys(store).sort();
    return 'date,score,note\n' + dates.map((d) => d + ',' + store[d].score + ',' + q(guard(store[d].note))).join('\n') + (dates.length ? '\n' : '');
  }
  function parseCSVRecords(text) {
    const rows = []; let row = [], cell = '', q = false, i = 0; const n = text.length; let any = false;
    while (i < n) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i += 2; continue; } q = false; i++; continue; }
        cell += c; i++; continue;
      }
      if (c === '"' && cell === '') { q = true; any = true; i++; continue; }
      if (c === ',') { row.push(cell); cell = ''; any = true; i++; continue; }
      if (c === '\r' || c === '\n') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        i++; if (any || cell !== '' || row.length) { row.push(cell); rows.push(row); }
        row = []; cell = ''; any = false; continue;
      }
      cell += c; any = true; i++;
    }
    if (any || cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }
  function fromCSV(text) {
    text = String(text); if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
    let recs = parseCSVRecords(text);
    if (recs.length && /^date$/i.test(recs[0][0].trim())) recs = recs.slice(1);
    const rows = recs.map((r) => ({ date: r[0], score: r[1] == null ? NaN : (r[1].trim() === '' ? NaN : r[1]), note: r.slice(2).join(',').replace(/^'(?='*[=+\-@])/, '') }));
    return normalise(rows);
  }

  // ---- ring geometry -----------------------------------------------------------
  const widthOf = (score) => 0.4 + 0.3 * (score - 1);          // 0.4 .. 1.6
  // Per-year array of 366 widths, before smoothing.
  function yearWidths(store, y) {
    const w = new Array(SLOTS).fill(MISSING_W);
    for (let s = 0; s < SLOTS; s++) {
      const date = slotDate(y, s);
      if (date === null) continue;                              // 29 Feb of a common year: filled below
      const e = store[date]; if (e) w[s] = widthOf(e.score);
    }
    if (!isLeap(y)) w[59] = w[58];                              // not a real day: copy 28 February so the ring has no gap
    return w;
  }
  // Circular box average of radius k slots.
  function smooth(w, k) {
    if (!k) return w.slice();
    const n = w.length, out = new Array(n);
    for (let i = 0; i < n; i++) { let s = 0; for (let j = -k; j <= k; j++) s += w[((i + j) % n + n) % n]; out[i] = s / (2 * k + 1); }
    return out;
  }
  // Rings from the first to the last year with an entry (years between are rings of missing days).
  // R[i][s] is the outer radius of ring i at slot s; the pith has radius r0.
  function build(store, opts) {
    const o = Object.assign({ r0: 1, smooth: 6 }, opts || {});
    const dates = Object.keys(store).sort();
    if (!dates.length) return { years: [], R: [], W: [], r0: o.r0, max: o.r0 };
    const y0 = +dates[0].slice(0, 4), y1 = +dates[dates.length - 1].slice(0, 4);
    const years = [], R = [], W = []; let prev = new Array(SLOTS).fill(o.r0);
    for (let y = y0; y <= y1; y++) {
      const w = smooth(yearWidths(store, y), o.smooth);
      const r = prev.map((p, s) => p + w[s]);
      years.push(y); W.push(w); R.push(r); prev = r;
    }
    return { years, R, W, r0: o.r0, max: Math.max.apply(null, prev) };
  }
  // Area of ring i, summed over slots as annular sectors of angle 2*pi/366 each.
  function ringArea(g, i) {
    const inner = i === 0 ? new Array(SLOTS).fill(g.r0) : g.R[i - 1];
    let a = 0; for (let s = 0; s < SLOTS; s++) a += (g.R[i][s] * g.R[i][s] - inner[s] * inner[s]) / 2 * (2 * Math.PI / SLOTS);
    return a;
  }
  // Which ring and slot lies under a point (x, y) measured from the pith, y up. Angle 0 is the top, clockwise.
  function hit(g, x, y) {
    const r = Math.hypot(x, y); if (!g.years.length || r < g.r0) return null;
    let a = Math.atan2(x, y); if (a < 0) a += 2 * Math.PI;
    const s = Math.min(SLOTS - 1, Math.floor(a / (2 * Math.PI) * SLOTS));
    for (let i = 0; i < g.years.length; i++) if (r < g.R[i][s]) return { i, year: g.years[i], slot: s, date: slotDate(g.years[i], s) };
    return null;
  }

  // ---- statistics -------------------------------------------------------------
  function stats(store, today) {
    const dates = Object.keys(store).sort();
    const out = { days: dates.length, mean: null, counts: [0, 0, 0, 0, 0], longest: 0, longestEnd: null, current: 0, best7: null, worst7: null, years: {}, months: new Array(12).fill(null) };
    if (!dates.length) return out;
    let sum = 0; const ords = dates.map(ordinal);
    for (const d of dates) { sum += store[d].score; out.counts[store[d].score - 1]++; }
    out.mean = sum / dates.length;
    // streaks of consecutive days
    let run = 1; out.longest = 1; out.longestEnd = dates[0];
    for (let i = 1; i < dates.length; i++) {
      run = ords[i] === ords[i - 1] + 1 ? run + 1 : 1;
      if (run > out.longest) { out.longest = run; out.longestEnd = dates[i]; }
    }
    if (today && parseDate(today)) {                       // current streak: ends today, or yesterday if today is not yet written
      const set = new Set(ords); let t = ordinal(today); if (!set.has(t)) t--;
      let c = 0; while (set.has(t)) { c++; t--; } out.current = c;
    }
    // best and worst 7 consecutive calendar days that are all written (mean score), first start wins ties
    for (let i = 0; i + 6 < dates.length; i++) {
      if (ords[i + 6] - ords[i] !== 6) continue;
      let s = 0; for (let j = i; j < i + 7; j++) s += store[dates[j]].score;
      const m = s / 7;
      if (!out.best7 || m > out.best7.mean) out.best7 = { start: dates[i], mean: m };
      if (!out.worst7 || m < out.worst7.mean) out.worst7 = { start: dates[i], mean: m };
    }
    const ys = {}, ms = Array.from({ length: 12 }, () => [0, 0]);
    for (const d of dates) {
      const y = d.slice(0, 4), m = +d.slice(5, 7) - 1, s = store[d].score;
      (ys[y] = ys[y] || [0, 0]); ys[y][0] += s; ys[y][1]++; ms[m][0] += s; ms[m][1]++;
    }
    for (const y in ys) out.years[y] = { mean: ys[y][0] / ys[y][1], days: ys[y][1] };
    out.months = ms.map((p) => (p[1] ? p[0] / p[1] : null));
    return out;
  }
  // Ring-width index as dendrochronologists use it: each year's mean ring width divided by the mean over all years.
  function widthIndex(g) {
    if (!g.years.length) return [];
    const w = g.W.map((a) => a.reduce((s, v) => s + v, 0) / a.length);
    const mean = w.reduce((s, v) => s + v, 0) / w.length;
    return w.map((v) => v / mean);
  }

  // ---- demo data (seeded, so the same every time) -----------------------------------
  function rng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const DEMO_NOTES = ['long walk', 'slept badly', 'good talk', 'rain all day', 'finished the thing', 'tired', 'sunny', 'cooked for friends', 'nothing much', 'headache', 'swim', 'deadline'];
  function demo(endYear, nYears, seed) {
    const r = rng(seed == null ? 7 : seed); const rows = [];
    for (let y = endYear - nYears + 1; y <= endYear; y++) {
      const yearBias = (r() - 0.5) * 0.8, skipFrom = r() < 0.3 ? 20 + Math.floor(r() * 300) : -1;
      for (let s = 0; s < SLOTS; s++) {
        const date = slotDate(y, s); if (!date) continue;
        if (skipFrom >= 0 && s >= skipFrom && s < skipFrom + 12) continue;      // a gap in some years
        if (r() < 0.06) continue;                                               // a day forgotten
        const season = Math.sin((s / 366) * 2 * Math.PI - 1.2) * 0.9;           // better in summer
        let v = 3 + season + yearBias + (r() - 0.5) * 2.2;
        const score = Math.max(1, Math.min(5, Math.round(v)));
        rows.push({ date, score, note: r() < 0.12 ? DEMO_NOTES[Math.floor(r() * DEMO_NOTES.length)] : '' });
      }
    }
    return normalise(rows).store;
  }

  return { SLOTS, MISSING_W, NOTE_MAX, isLeap, daysIn, parseDate, fmtDate, dayOfYear, slotOf, slotDate, ordinal, addDays, normalise,
    toCSV, fromCSV, widthOf, yearWidths, smooth, build, ringArea, hit, stats, widthIndex, demo, rng };
});
