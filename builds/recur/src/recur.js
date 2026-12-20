// Recur engine: parse and expand iCalendar-style RRULEs for all-day events.
// Dates are whole days, held as a day number (days since 1970-01-01). No Date objects, no time zones.
(function (root) {
  'use strict';
  var DAY_NAMES = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  var LONG_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var LIMIT_YEAR = 2200;

  // ---- calendar arithmetic (proleptic Gregorian) ----
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function monthLen(y, m) { return [31, isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]; }
  function toDay(y, m, d) { // civil date to day number
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400), yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function fromDay(z) { // day number to {y, m, d}
    z += 719468;
    var era = Math.floor(z / 146097), doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  }
  function weekday(z) { return (((z + 3) % 7) + 7) % 7; } // 0 = Monday; 1970-01-01 was a Thursday
  function iso(z) { var c = fromDay(z); return c.y + '-' + (c.m < 10 ? '0' : '') + c.m + '-' + (c.d < 10 ? '0' : '') + c.d; }
  function parseDate(s) { // 'YYYY-MM-DD' or 'YYYYMMDD' (optionally followed by T...), or null
    var m = /^(\d{4})-?(\d{2})-?(\d{2})(?:T\d{6}Z?)?$/.exec(String(s).trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > monthLen(y, mo)) return null;
    return toDay(y, mo, d);
  }

  // ---- parsing ----
  function parseRule(text) {
    var err = [], rule = { freq: null, interval: 1, count: null, until: null, byday: [], bymonthday: [], bymonth: [], bysetpos: [], wkst: 0 };
    var s = String(text == null ? '' : text).trim().replace(/^RRULE:/i, '');
    if (!s) return { error: 'Type a rule, for example FREQ=WEEKLY;BYDAY=MO,WE' };
    var seen = {};
    s.split(';').forEach(function (part) {
      part = part.trim(); if (!part) return;
      var eq = part.indexOf('=');
      if (eq < 1) { err.push('"' + part + '" is not NAME=VALUE'); return; }
      var k = part.slice(0, eq).toUpperCase(), v = part.slice(eq + 1).trim().toUpperCase();
      if (seen[k]) { err.push(k + ' appears twice'); return; } seen[k] = true;
      var ints = function (lo, hi, nonzero) {
        var out = [];
        v.split(',').forEach(function (x) {
          if (!/^[+-]?\d+$/.test(x)) { err.push(k + ': "' + x + '" is not a number'); return; }
          var n = parseInt(x, 10);
          if (n < lo || n > hi || (nonzero && n === 0)) err.push(k + ': ' + n + ' is out of range'); else out.push(n);
        });
        return out;
      };
      if (k === 'FREQ') { if (['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].indexOf(v) < 0) err.push('FREQ must be DAILY, WEEKLY, MONTHLY or YEARLY' + (/LY$/.test(v) ? ' (' + v + ' is valid in iCalendar but needs a time of day, which this tool does not have)' : '')); else rule.freq = v; }
      else if (k === 'INTERVAL') { if (!/^\d+$/.test(v) || +v < 1 || +v > 1000) err.push('INTERVAL must be a whole number from 1 to 1000'); else rule.interval = +v; }
      else if (k === 'COUNT') { if (!/^\d+$/.test(v) || +v < 1 || +v > 100000) err.push('COUNT must be a whole number from 1 to 100000'); else rule.count = +v; }
      else if (k === 'UNTIL') { var u = parseDate(v); if (u === null) err.push('UNTIL must be a date like 2027-06-30 or 20270630'); else rule.until = u; }
      else if (k === 'BYMONTH') rule.bymonth = ints(1, 12, true);
      else if (k === 'BYMONTHDAY') rule.bymonthday = ints(-31, 31, true);
      else if (k === 'BYSETPOS') rule.bysetpos = ints(-366, 366, true);
      else if (k === 'WKST') { var wi = DAY_NAMES.indexOf(v); if (wi < 0) err.push('WKST must be MO to SU'); else rule.wkst = wi; }
      else if (k === 'BYDAY') {
        v.split(',').forEach(function (x) {
          var m = /^([+-]?\d{1,2})?(MO|TU|WE|TH|FR|SA|SU)$/.exec(x);
          if (!m) { err.push('BYDAY: "' + x + '" is not a day like MO or -1FR'); return; }
          var n = m[1] ? parseInt(m[1], 10) : 0;
          if (m[1] && (n === 0 || n > 53 || n < -53)) { err.push('BYDAY: ordinal ' + m[1] + ' is out of range'); return; }
          rule.byday.push({ n: n, d: DAY_NAMES.indexOf(m[2]) });
        });
      }
      else if (['BYWEEKNO', 'BYYEARDAY', 'BYHOUR', 'BYMINUTE', 'BYSECOND', 'RSCALE', 'SKIP'].indexOf(k) >= 0) err.push(k + ' is not supported by this tool');
      else err.push('Unknown part ' + k);
    });
    if (!rule.freq && !seen.FREQ) err.push('FREQ is required');
    if (rule.count !== null && rule.until !== null) err.push('COUNT and UNTIL cannot both be used');
    if (rule.freq === 'DAILY' && rule.byday.some(function (b) { return b.n; })) err.push('A numbered day (like 1MO) needs MONTHLY or YEARLY');
    if (rule.freq === 'WEEKLY' && rule.byday.some(function (b) { return b.n; })) err.push('A numbered day (like 1MO) needs MONTHLY or YEARLY');
    if (rule.freq === 'WEEKLY' && rule.bymonthday.length) err.push('BYMONTHDAY cannot be combined with FREQ=WEEKLY');
    if (rule.bysetpos.length && !(rule.byday.length || rule.bymonthday.length || rule.bymonth.length)) err.push('BYSETPOS needs another BY part (such as BYDAY) to pick from');
    if (err.length) return { error: err.join('. ') + '.' };
    return { rule: rule };
  }

  // ---- expansion ----
  // Does day z satisfy the BY parts? Ordinals (1MO, -1FR) count inside the span [spanLo, spanHi].
  function matchesDay(z, rule, defaults, spanLo, spanHi) {
    var c = fromDay(z), wd = weekday(z);
    var bymonth = defaults.bymonth, bymonthday = defaults.bymonthday, byday = defaults.byday;
    if (bymonth.length && bymonth.indexOf(c.m) < 0) return false;
    if (bymonthday.length) {
      var ml = monthLen(c.y, c.m);
      if (bymonthday.indexOf(c.d) < 0 && bymonthday.indexOf(c.d - ml - 1) < 0) return false;
    }
    if (byday.length) {
      var ok = false;
      for (var i = 0; i < byday.length; i++) {
        var b = byday[i]; if (b.d !== wd) continue;
        if (!b.n) { ok = true; break; }
        var k = Math.floor((z - spanLo) / 7) + 1, kb = Math.floor((spanHi - z) / 7) + 1; // 1st, 2nd... from each end
        if (b.n > 0 ? k === b.n : kb === -b.n) { ok = true; break; }
      }
      if (!ok) return false;
    }
    return true;
  }

  function occurrences(rule, start, opts) {
    opts = opts || {};
    var maxOut = opts.max || 100, from = opts.from === undefined ? start : opts.from, to = opts.to === undefined ? Infinity : opts.to;
    var sc = fromDay(start), out = [], total = 0, ended = false;
    var d = { bymonth: rule.bymonth, bymonthday: rule.bymonthday, byday: rule.byday };
    var noBy = !rule.bymonthday.length && !rule.byday.length;
    if (noBy) {
      if (rule.freq === 'YEARLY') { if (!rule.bymonth.length) d.bymonth = [sc.m]; d.bymonthday = [sc.d]; }
      else if (rule.freq === 'MONTHLY') d.bymonthday = [sc.d];
      else if (rule.freq === 'WEEKLY') d.byday = [{ n: 0, d: weekday(start) }];
    }
    var limitDay = toDay(LIMIT_YEAR, 12, 31), last = rule.until !== null ? Math.min(rule.until, limitDay) : limitDay;
    var empty = 0, step = 0;
    while (true) {
      var lo, hi;
      if (rule.freq === 'DAILY') { lo = hi = start + step * rule.interval; }
      else if (rule.freq === 'WEEKLY') { var ws = start - ((weekday(start) - rule.wkst + 7) % 7); lo = ws + 7 * rule.interval * step; hi = lo + 6; }
      else if (rule.freq === 'MONTHLY') { var mi = sc.y * 12 + (sc.m - 1) + step * rule.interval, yy = Math.floor(mi / 12), mm = mi % 12 + 1; lo = toDay(yy, mm, 1); hi = toDay(yy, mm, monthLen(yy, mm)); }
      else { var y2 = sc.y + step * rule.interval; lo = toDay(y2, 1, 1); hi = toDay(y2, 12, 31); }
      if (lo > last) { ended = true; break; }
      // ordinals count inside the month for MONTHLY, or when YEARLY names months; otherwise inside the year/period
      var set = [];
      for (var z = lo; z <= hi; z++) {
        var spanLo = lo, spanHi = hi;
        if (rule.freq === 'YEARLY' && d.bymonth.length && d.byday.some(function (b) { return b.n; })) { var c = fromDay(z); spanLo = toDay(c.y, c.m, 1); spanHi = toDay(c.y, c.m, monthLen(c.y, c.m)); }
        if (matchesDay(z, rule, d, spanLo, spanHi)) set.push(z);
      }
      if (rule.bysetpos.length) {
        var picked = [];
        rule.bysetpos.forEach(function (p) { var i = p > 0 ? p - 1 : set.length + p; if (i >= 0 && i < set.length) picked.push(set[i]); });
        picked.sort(function (a, b) { return a - b; });
        set = picked.filter(function (v, i) { return i === 0 || v !== picked[i - 1]; });
      }
      empty = set.length ? 0 : empty + 1;
      for (var i2 = 0; i2 < set.length; i2++) {
        var day = set[i2];
        if (day < start) continue;
        if (day > last) { ended = true; break; }
        total++;
        if (day >= from && day <= to && out.length < maxOut) out.push(day);
        if (rule.count !== null && total >= rule.count) { ended = true; break; }
        if (out.length >= maxOut && day >= to) { ended = true; break; }
      }
      if (ended) break;
      if (out.length >= maxOut) break;
      step++;
      if (empty > 4000) { ended = true; break; }
    }
    return { dates: out, total: total, finished: ended, truncated: out.length >= maxOut && !ended };
  }

  // ---- explanation in plain English ----
  function ordinal(n) {
    if (n === -1) return 'last'; if (n < -1) return ordinal(-n) + ' from last';
    var s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  function list(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
  function fmtLong(z) { var c = fromDay(z); return c.d + ' ' + MONTHS[c.m - 1] + ' ' + c.y; }
  function explain(rule, start) {
    var unit = { DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' }[rule.freq];
    var s = rule.interval === 1 ? 'Every ' + unit : rule.interval === 2 ? 'Every other ' + unit : 'Every ' + rule.interval + ' ' + unit + 's';
    var days = rule.byday.map(function (b) { return (b.n ? ordinal(b.n) + ' ' : '') + LONG_DAYS[b.d]; });
    var md = rule.bymonthday.map(function (n) { return n > 0 ? ordinal(n) : (n === -1 ? 'last day' : ordinal(-n) + ' day from the end'); });
    var mo = rule.bymonth.map(function (m) { return MONTHS[m - 1]; });
    var parts = [];
    if (days.length) parts.push('on ' + list(days));
    if (md.length) parts.push((days.length ? 'when it falls on the ' : 'on the ') + list(md) + (md.some(function (x) { return /day/.test(x); }) ? '' : ' of the month'));
    if (mo.length) parts.push('in ' + list(mo));
    if (rule.bysetpos.length) parts.push('keeping only the ' + list(rule.bysetpos.map(function (p) { return ordinal(p); })) + ' match' + (rule.bysetpos.length > 1 ? 'es' : '') + ' in each ' + unit);
    var noBy = !days.length && !md.length;
    if (noBy) {
      var sc = fromDay(start);
      if (rule.freq === 'WEEKLY') parts.unshift('on ' + LONG_DAYS[weekday(start)]);
      else if (rule.freq === 'MONTHLY') parts.unshift('on the ' + ordinal(sc.d));
      else if (rule.freq === 'YEARLY' && !mo.length) parts.unshift('on ' + sc.d + ' ' + MONTHS[sc.m - 1]);
      else if (rule.freq === 'YEARLY') parts.unshift('on the ' + ordinal(sc.d));
    }
    s += (parts.length ? ' ' + parts.join(', ') : '');
    s += ', starting ' + fmtLong(start);
    if (rule.count !== null) s += ', ' + rule.count + ' time' + (rule.count > 1 ? 's' : '') + ' in all';
    else if (rule.until !== null) s += ', until ' + fmtLong(rule.until);
    else s += ', with no end';
    return s + '.';
  }

  // ---- things worth warning about ----
  function warnings(rule, start, res) {
    var w = [], sc = fromDay(start);
    var first = occurrences(rule, start, { max: 1 });
    if (!first.dates.length) w.push('This rule never produces a date' + (rule.until !== null ? ' before the end date.' : ' (for example, a day that does not exist).'));
    else if (first.dates[0] !== start) w.push('Your start date (' + fmtLong(start) + ') does not match the rule, so it is not an occurrence. The first date is ' + fmtLong(first.dates[0]) + '. Some calendar apps would count the start date anyway.');
    var md = rule.bymonthday.length ? rule.bymonthday : (rule.freq === 'MONTHLY' && !rule.byday.length ? [sc.d] : []);
    if ((rule.freq === 'MONTHLY') && md.some(function (n) { return n > 28; })) {
      var big = md.filter(function (n) { return n > 28; });
      w.push('Months with fewer than ' + Math.max.apply(null, big) + ' days are skipped, not shortened. If you mean "the last day", use BYMONTHDAY=-1.');
    }
    if (rule.freq === 'YEARLY' && !rule.byday.length && !rule.bymonthday.length && !rule.bymonth.length && sc.m === 2 && sc.d === 29) w.push('29 February happens only in leap years, so this rule skips three years in four.');
    if (rule.freq === 'YEARLY' && rule.bymonth.indexOf(2) >= 0 && md.some(function (n) { return n === 29; }) && rule.bymonth.length === 1) w.push('29 February happens only in leap years.');
    if (rule.freq === 'WEEKLY' && rule.interval > 1 && rule.byday.length > 1) w.push('With an interval above 1 and several weekdays, the week you start in counts as week 1, and weeks begin on ' + LONG_DAYS[rule.wkst] + '. Change WKST and the dates can change.');
    if (rule.bysetpos.length) w.push('BYSETPOS picks from the dates of one ' + { DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' }[rule.freq] + ', before the start date is applied.');
    if (res && res.finished && res.total === 0 && !w.length) w.push('No dates before ' + LIMIT_YEAR + '.');
    return w;
  }

  function format(rule) { // canonical text
    var p = ['FREQ=' + rule.freq];
    if (rule.interval !== 1) p.push('INTERVAL=' + rule.interval);
    if (rule.bymonth.length) p.push('BYMONTH=' + rule.bymonth.join(','));
    if (rule.bymonthday.length) p.push('BYMONTHDAY=' + rule.bymonthday.join(','));
    if (rule.byday.length) p.push('BYDAY=' + rule.byday.map(function (b) { return (b.n || '') + DAY_NAMES[b.d]; }).join(','));
    if (rule.bysetpos.length) p.push('BYSETPOS=' + rule.bysetpos.join(','));
    if (rule.wkst) p.push('WKST=' + DAY_NAMES[rule.wkst]);
    if (rule.count !== null) p.push('COUNT=' + rule.count);
    if (rule.until !== null) p.push('UNTIL=' + iso(rule.until).replace(/-/g, ''));
    return p.join(';');
  }

  function ics(rule, start, title) {
    return ['BEGIN:VEVENT', 'DTSTART;VALUE=DATE:' + iso(start).replace(/-/g, ''), 'RRULE:' + format(rule), 'SUMMARY:' + String(title || 'Repeating event').replace(/[\r\n;,\\]/g, ' '), 'END:VEVENT'].join('\r\n');
  }

  var api = { toDay: toDay, fromDay: fromDay, weekday: weekday, iso: iso, parseDate: parseDate, parseRule: parseRule, occurrences: occurrences, explain: explain, warnings: warnings, format: format, ics: ics, monthLen: monthLen, isLeap: isLeap, LIMIT_YEAR: LIMIT_YEAR, DAY_NAMES: DAY_NAMES, LONG_DAYS: LONG_DAYS, MONTHS: MONTHS, fmtLong: fmtLong };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Recur = api;
})(typeof self !== 'undefined' ? self : this);
