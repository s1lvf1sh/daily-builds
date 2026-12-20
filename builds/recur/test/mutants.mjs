// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/recur.js', import.meta.url), 'utf8');
const M = [
  ['leap 4', 'y % 4 === 0 && y % 100 !== 0', 'y % 4 === 1 && y % 100 !== 0'],
  ['leap 100', '(y % 4 === 0 && y % 100 !== 0)', '(y % 4 === 0)'],
  ['leap 400', '|| y % 400 === 0', '|| y % 800 === 0'],
  ['feb length', '[31, isLeap(y) ? 29 : 28,', '[31, isLeap(y) ? 28 : 28,'],
  ['month lengths', '31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]', '31, 30, 31, 30, 31, 31, 30, 31, 31, 31][m - 1]'],
  ['toDay jan shift', 'y -= m <= 2 ? 1 : 0;', 'y -= m <= 1 ? 1 : 0;'],
  ['toDay epoch', 'era * 146097 + doe - 719468', 'era * 146097 + doe - 719469'],
  ['fromDay year', 'return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };', 'return { y: y + (m <= 3 ? 1 : 0), m: m, d: d };'],
  ['weekday offset', '((z + 3) % 7)', '((z + 4) % 7)'],
  ['weekday negative', '+ 7) % 7; } // 0', '); } // 0'],
  ['parseDate month', 'mo < 1 || mo > 12', 'mo < 1 || mo > 13'],
  ['parseDate day', 'd < 1 || d > monthLen(y, mo)', 'd < 1 || d > 31'],
  ['interval default', 'interval: 1, count', 'interval: 2, count'],
  ['interval max', '+v > 1000)', '+v > 1000000)'],
  ['count zero', "!/^\\d+$/.test(v) || +v < 1 || +v > 100000", "!/^\\d+$/.test(v) || +v < 0 || +v > 100000"],
  ['count and until', 'if (rule.count !== null && rule.until !== null)', 'if (false)'],
  ['bymonthday zero', 'n < lo || n > hi || (nonzero && n === 0)', 'n < lo || n > hi'],
  ['bysetpos needs by', 'if (rule.bysetpos.length && !(', 'if (false && !('],
  ['numbered day weekly', "if (rule.freq === 'WEEKLY' && rule.byday.some", "if (false && rule.byday.some"],
  ['numbered day daily', "if (rule.freq === 'DAILY' && rule.byday.some", "if (false && rule.byday.some"],
  ['weekly monthday', "if (rule.freq === 'WEEKLY' && rule.bymonthday.length)", 'if (false)'],
  ['duplicate part', 'if (seen[k])', 'if (false)'],
  ['wkst parse', 'rule.wkst = wi;', 'rule.wkst = 0;'],
  ['byday ordinal range', 'n === 0 || n > 53 || n < -53', 'n === 0'],
  ['negative monthday', 'bymonthday.indexOf(c.d - ml - 1) < 0', 'bymonthday.indexOf(c.d - ml) < 0'],
  ['month filter', 'if (bymonth.length && bymonth.indexOf(c.m) < 0) return false;', ''],
  ['from end ordinal', 'kb = Math.floor((spanHi - z) / 7) + 1', 'kb = Math.floor((spanHi - z) / 7)'],
  ['from start ordinal', 'var k = Math.floor((z - spanLo) / 7) + 1', 'var k = Math.floor((z - spanLo) / 7)'],
  ['ordinal sign', 'b.n > 0 ? k === b.n : kb === -b.n', 'b.n > 0 ? k === b.n : k === -b.n'],
  ['plain weekday', 'if (!b.n) { ok = true; break; }', 'if (!b.n) { break; }'],
  ['yearly default month', 'if (!rule.bymonth.length) d.bymonth = [sc.m]; d.bymonthday = [sc.d];', 'd.bymonthday = [sc.d];'],
  ['yearly default day', 'd.bymonthday = [sc.d]; }\n      else if (rule.freq === \'MONTHLY\')', '}\n      else if (rule.freq === \'MONTHLY\')'],
  ['monthly default day', "else if (rule.freq === 'MONTHLY') d.bymonthday = [sc.d];", ''],
  ['weekly default day', "else if (rule.freq === 'WEEKLY') d.byday = [{ n: 0, d: weekday(start) }];", ''],
  ['weekly week start', 'var ws = start - ((weekday(start) - rule.wkst + 7) % 7)', 'var ws = start - weekday(start)'],
  ['weekly interval', 'lo = ws + 7 * rule.interval * step', 'lo = ws + 7 * step'],
  ['daily interval', 'lo = hi = start + step * rule.interval', 'lo = hi = start + step'],
  ['monthly interval', 'sc.y * 12 + (sc.m - 1) + step * rule.interval', 'sc.y * 12 + (sc.m - 1) + step'],
  ['yearly interval', 'var y2 = sc.y + step * rule.interval', 'var y2 = sc.y + step'],
  ['monthly end', 'hi = toDay(yy, mm, monthLen(yy, mm)); }', 'hi = toDay(yy, mm, 28); }'],
  ['yearly end', 'hi = toDay(y2, 12, 31);', 'hi = toDay(y2, 12, 30);'],
  ['yearly ordinal in month', 'rule.freq === \'YEARLY\' && d.bymonth.length && d.byday.some', 'false && d.byday.some'],
  ['setpos negative', 'var i = p > 0 ? p - 1 : set.length + p;', 'var i = p > 0 ? p - 1 : set.length + p + 1;'],
  ['setpos positive', 'var i = p > 0 ? p - 1 : set.length + p;', 'var i = p > 0 ? p : set.length + p;'],
  ['setpos sort', 'picked.sort(function (a, b) { return a - b; });', ''],
  ['setpos dedupe', 'v !== picked[i - 1]', 'true'],
  ['before start', 'if (day < start) continue;', ''],
  ['until inclusive', 'if (day > last) { ended = true; break; }', 'if (day >= last) { ended = true; break; }'],
  ['until period', 'if (lo > last) { ended = true; break; }', 'if (lo >= last) { ended = true; break; }'],
  ['count limit', 'total >= rule.count', 'total > rule.count'],
  ['count only after start', 'total++;', 'total += 0;'],
  ['window from', 'day >= from && day <= to', 'day > from && day <= to'],
  ['window to', 'day >= from && day <= to', 'day >= from && day < to'],
  ['max output', 'out.length < maxOut) out.push', 'out.length < maxOut + 1) out.push'],
  ['truncated flag', 'truncated: out.length >= maxOut && !ended', 'truncated: false'],
  ['empty guard', 'if (empty > 4000)', 'if (empty > 4000000000)'],
  ['limit year', 'var LIMIT_YEAR = 2200;', 'var LIMIT_YEAR = 2100;'],
  ['explain interval 2', "rule.interval === 2 ? 'Every other '", "rule.interval === 2 ? 'Every second '"],
  ['explain no end', "else s += ', with no end';", "else s += '';"],
  ['explain count plural', "(rule.count > 1 ? 's' : '')", "''"],
  ['explain last', "if (n === -1) return 'last';", "if (n === -1) return '1st';"],
  ['ordinal teens', "s[(v - 20) % 10] || s[v] || s[0]", "s[v % 10] || s[0]"],
  ['explain weekly default', "parts.unshift('on ' + LONG_DAYS[weekday(start)])", "parts.unshift('')"],
  ['explain month default', "parts.unshift('on the ' + ordinal(sc.d))", "parts.unshift('')"],
  ['warn start mismatch', 'first.dates[0] !== start', 'false'],
  ['warn never', 'if (!first.dates.length)', 'if (false)'],
  ['warn short month', 'md.some(function (n) { return n > 28; })', 'md.some(function (n) { return n > 31; })'],
  ['warn leap', 'sc.m === 2 && sc.d === 29) w.push', 'sc.m === 2 && sc.d === 30) w.push'],
  ['warn wkst', "rule.interval > 1 && rule.byday.length > 1", "rule.interval > 5 && rule.byday.length > 1"],
  ['format interval', "if (rule.interval !== 1) p.push", "if (false) p.push"],
  ['format wkst', "if (rule.wkst) p.push", "if (false) p.push"],
  ['format until', "iso(rule.until).replace(/-/g, '')", "iso(rule.until)"],
  ['ics date', "'DTSTART;VALUE=DATE:' + iso(start).replace(/-/g, '')", "'DTSTART;VALUE=DATE:' + iso(start)"],
  ['ics summary escape', "replace(/[\\r\\n;,\\\\]/g, ' ')", "replace(/[\\r\\n]/g, ' ')"],
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'recur-mut-'));
fs.mkdirSync(path.join(dir, 'src')); fs.mkdirSync(path.join(dir, 'test'));
for (const f of ['engine.test.mjs', 'cases.json']) fs.copyFileSync(new URL('./' + f, import.meta.url), path.join(dir, 'test', f));
let killed = 0, survived = [], skipped = [];
for (const [name, a, b] of M) {
  if (a === b) { skipped.push(name + ' (no-op)'); continue; }
  const i = src.indexOf(a); if (i < 0) { skipped.push(name + ' (pattern not found)'); continue; }
  fs.writeFileSync(path.join(dir, 'src/recur.js'), src.replace(a, () => b));
  const r = spawnSync('node', ['--test', path.join(dir, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 120000 });
  if (r.status !== 0) killed++; else survived.push(name);
}
console.log(`${killed} of ${M.length - skipped.length} mutants killed`);
if (survived.length) console.log('SURVIVED:', survived.join('; '));
if (skipped.length) console.log('SKIPPED:', skipped.join('; '));
fs.rmSync(dir, { recursive: true, force: true });
process.exit(skipped.length ? 1 : 0);
