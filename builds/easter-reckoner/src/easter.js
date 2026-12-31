// Easter Reckoner engine. Plain script: a browser global (EasterEngine) and require()-able.
(function (root) {
  'use strict';
  var MIN_YEAR = 1, MAX_YEAR = 9999, GREG_START = 1583, GREG_CYCLE = 5700000, JUL_CYCLE = 532;
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SLOTS = 35; // Easter's 35 possible dates, 22 March .. 25 April, in the calendar that defines them

  function checkYear(y) {
    if (typeof y !== 'number' || !isFinite(y) || Math.floor(y) !== y) throw new RangeError('The year must be a whole number.');
    if (y < MIN_YEAR || y > MAX_YEAR) throw new RangeError('The year must be between ' + MIN_YEAR + ' and ' + MAX_YEAR + '.');
  }

  // Day numbers (Julian Day Number) for the two calendars.
  function gregToJdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
  }
  function julToJdn(y, m, d) {
    var a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
    return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - 32083;
  }
  function jdnToGreg(j) {
    var a = j + 32044, b = Math.floor((4 * a + 3) / 146097), c = a - Math.floor(146097 * b / 4);
    var d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: 100 * b + d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function jdnToJul(j) {
    var c = j + 32082, d = Math.floor((4 * c + 3) / 1461), e = c - Math.floor(1461 * d / 4), m = Math.floor((5 * e + 2) / 153);
    return { y: d - 4800 + Math.floor(m / 10), m: m + 3 - 12 * Math.floor(m / 10), d: e - Math.floor((153 * m + 2) / 5) + 1 };
  }
  function weekday(j) { return (j + 1) % 7; } // 0 = Sunday

  // Gregorian computus. h = days from 21 March to the paschal full moon (before its two exceptions);
  // Easter is the first Sunday after that full moon.
  function westernParts(y) {
    var a = y % 19, b = Math.floor(y / 100), d = Math.floor(b / 4);
    var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30;
    var moon = h - (h === 29 ? 1 : (h === 28 && a > 10 ? 1 : 0)); // the two corrections of the Gregorian tables
    var pfm = gregToJdn(y, 3, 21) + moon;
    var easter = pfm + 7 - ((weekday(pfm) + 7) % 7); // next Sunday strictly after the full moon
    return { pfm: pfm, easter: easter };
  }
  // Julian computus: the full-moon table is fixed (19-year cycle), the weekday rule is the same.
  function julianParts(y) {
    var c = y % 19, pfm = julToJdn(y, 3, 21) + (19 * c + 15) % 30;
    return { pfm: pfm, easter: pfm + 7 - weekday(pfm) };
  }

  function easter(y) {
    checkYear(y);
    var w = westernParts(y), o = julianParts(y);
    return {
      year: y, goldenNumber: (y % 19) + 1, proleptic: y < GREG_START,
      western: { jdn: w.easter, date: jdnToGreg(w.easter), fullMoon: jdnToGreg(w.pfm) },
      orthodox: { jdn: o.easter, date: jdnToGreg(o.easter), julianDate: jdnToJul(o.easter), fullMoon: jdnToJul(o.pfm), fullMoonGregorian: jdnToGreg(o.pfm) },
      gap: o.easter - w.easter, sameDay: o.easter === w.easter
    };
  }

  var OFFSETS = [['Ash Wednesday', -46], ['Palm Sunday', -7], ['Good Friday', -2], ['Easter Sunday', 0], ['Ascension Day', 39], ['Pentecost', 49]];
  function feasts(y, church) {
    var e = easter(y), base = church === 'orthodox' ? e.orthodox.jdn : e.western.jdn;
    return OFFSETS.map(function (p) { var g = jdnToGreg(base + p[1]); return { name: p[0], offset: p[1], date: g }; });
  }

  function fmt(o) { return o.d + ' ' + MONTHS[o.m - 1] + ' ' + o.y; }
  function fmtShort(o) { return o.d + ' ' + MONTHS[o.m - 1].slice(0, 3); }
  function slotName(i) { var d = 22 + i; return d <= 31 ? d + ' March' : (d - 31) + ' April'; }

  // How often Easter lands on each of its 35 possible dates (22 Mar..25 Apr), for years from..to.
  // 'western': Gregorian dates. 'orthodox': Julian dates (the calendar the rule is written in).
  function distribution(from, to, church) {
    checkYear(from); checkYear(to);
    if (to < from) throw new RangeError('The last year must not be before the first.');
    if (church !== 'western' && church !== 'orthodox') throw new RangeError('church must be western or orthodox');
    var counts = new Array(SLOTS).fill(0);
    for (var y = from; y <= to; y++) {
      if (church === 'western') counts[westernParts(y).easter - gregToJdn(y, 3, 22)]++;
      else counts[julianParts(y).easter - julToJdn(y, 3, 22)]++;
    }
    return { counts: counts, years: to - from + 1, church: church };
  }
  // The same for any number of years starting at 'from', unbounded by MAX_YEAR (used for whole cycles).
  function cycleCounts(church) {
    var counts = new Array(SLOTS).fill(0), n = church === 'western' ? GREG_CYCLE : JUL_CYCLE;
    for (var y = 1; y <= n; y++) {
      if (church === 'western') counts[westernParts(y).easter - gregToJdn(y, 3, 22)]++;
      else counts[julianParts(y).easter - julToJdn(y, 3, 22)]++;
    }
    return { counts: counts, years: n, church: church };
  }

  // Years in from..to when the two churches keep Easter on the same day, plus the gap spread.
  function coincidence(from, to) {
    checkYear(from); checkYear(to);
    if (to < from) throw new RangeError('The last year must not be before the first.');
    var same = [], gaps = {};
    for (var y = from; y <= to; y++) {
      var g = julianParts(y).easter - westernParts(y).easter;
      gaps[g] = (gaps[g] || 0) + 1; if (g === 0) same.push(y);
    }
    return { same: same, gaps: gaps, years: to - from + 1 };
  }

  // Years in from..to on which Easter falls on a given day of a given month (Gregorian for western,
  // the Gregorian date of the Orthodox Easter for orthodox).
  function findDate(month, day, from, to, church) {
    checkYear(from); checkYear(to);
    if (to < from) throw new RangeError('The last year must not be before the first.');
    if (!(month >= 1 && month <= 12) || !(day >= 1 && day <= 31) || Math.floor(month) !== month || Math.floor(day) !== day) throw new RangeError('That is not a date.');
    var out = [];
    for (var y = from; y <= to; y++) {
      var e = easter(y), d = church === 'orthodox' ? e.orthodox.date : e.western.date;
      if (d.m === month && d.d === day) out.push(y);
    }
    return out;
  }

  root.EasterEngine = {
    MIN_YEAR: MIN_YEAR, MAX_YEAR: MAX_YEAR, GREG_START: GREG_START, GREG_CYCLE: GREG_CYCLE, JUL_CYCLE: JUL_CYCLE, SLOTS: SLOTS, MONTHS: MONTHS,
    easter: easter, feasts: feasts, fmt: fmt, fmtShort: fmtShort, slotName: slotName, distribution: distribution, cycleCounts: cycleCounts,
    coincidence: coincidence, findDate: findDate, checkYear: checkYear, weekday: weekday,
    gregToJdn: gregToJdn, julToJdn: julToJdn, jdnToGreg: jdnToGreg, jdnToJul: jdnToJul
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.EasterEngine;
})(typeof globalThis !== 'undefined' ? globalThis : this);
