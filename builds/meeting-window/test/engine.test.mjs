import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const ENGINE = process.env.MW_ENGINE || new URL('../src/zones.js', import.meta.url).pathname;
const M = require(ENGINE);
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const D = 86400000;
const P = (zone, start = 540, end = 1020, name = 'x') => ({ name, zone, start, end });

test('offsets, local minute and weekday match the Python oracle (2,053 instants, 46 zones, incl. the minute around transitions)', () => {
  for (const c of cases.offsets) {
    assert.equal(M.offsetMin(c.zone, c.ms), c.off, `${c.zone} @${c.ms}`);
    const L = M.local(c.zone, c.ms);
    assert.equal(L.min, c.min, `${c.zone} min @${c.ms}`);
    assert.equal(L.dow, c.dow, `${c.zone} dow @${c.ms}`);
  }
});

test('per-slot levels and scores match the Python oracle (300 scans, every minute of each slot)', () => {
  for (const c of cases.scans) {
    const sl = M.scan(c.people, c.day0, { weekdaysOnly: c.weekdaysOnly, shoulder: c.shoulder });
    assert.equal(sl.length, 48);
    sl.forEach((s, i) => {
      assert.deepEqual(s.lv, c.levels[i], `slot ${i} ${JSON.stringify(c.people)} day0=${c.day0}`);
      assert.equal(s.score, c.scores[i]);
    });
  }
});

test('best runs match the Python oracle (300 scans)', () => {
  for (const c of cases.scans) {
    const b = M.best(M.scan(c.people, c.day0, { weekdaysOnly: c.weekdaysOnly, shoulder: c.shoulder }), 30);
    assert.equal(b.worst, c.worst); assert.equal(b.key, c.key);
    assert.deepEqual(b.runs.map(r => [r.start, r.end]), c.runs, JSON.stringify(c.people));
  }
});

test('daylight-saving change events match the Python oracle (100 cases x 120 days)', () => {
  let total = 0;
  for (const c of cases.changes) {
    const ev = M.changes(c.people, c.from, c.days);
    assert.deepEqual(ev.map(e => e.day), c.events.map(e => e.day), JSON.stringify(c.people) + ' ' + c.from);
    ev.forEach((e, i) => {
      assert.deepEqual(e.after.runs, c.events[i].after);
      assert.deepEqual(e.before.runs, c.events[i].before);
    });
    total += ev.length;
  }
  assert.ok(total > 20, 'the cases must contain real events, got ' + total);
});

test('London and New York: 3 h common window in winter, 4 h in the weeks when only New York has changed its clocks, 3 h again in summer', () => {
  const ppl = [P('Europe/London'), P('America/New_York')];
  const win = d => M.windowsOn(ppl, Date.UTC(...d)).runs.map(r => [(r[1] - r[0]) / 3600000, new Date(r[0]).toISOString().slice(11, 16)]);
  assert.deepEqual(win([2026, 11, 16]), [[3, '14:00']]);   // Wed 16 Dec 2026, GMT / EST
  assert.deepEqual(win([2027, 2, 17]), [[4, '13:00']]);    // Wed 17 Mar 2027: New York on EDT, London still on GMT (they are 4 h apart)
  assert.deepEqual(win([2027, 5, 16]), [[3, '13:00']]);    // Wed 16 Jun 2027, BST / EDT
});

test('the change events for London and New York over 2027 are exactly the four clock-change Mondays', () => {
  const ev = M.changes([P('Europe/London'), P('America/New_York')], Date.UTC(2026, 11, 18), 365).map(e => new Date(e.day).toISOString().slice(0, 10));
  assert.deepEqual(ev, ['2027-03-15', '2027-03-29', '2027-11-01', '2027-11-08']);
});

test('a zone without daylight saving never produces change events against itself', () => {
  assert.deepEqual(M.changes([P('Asia/Tokyo'), P('Asia/Kolkata')], Date.UTC(2026, 0, 1), 365), []);
});

test('Sydney and Los Angeles share 3 weekday hours that straddle UTC midnight: Tuesday morning in Sydney is Monday afternoon in LA, and the weekend removes them', () => {
  const ppl = [P('Australia/Sydney'), P('America/Los_Angeles')];
  const hrs = d => M.windowsOn(ppl, Date.UTC(2026, 11, d)).runs.map(r => [(r[0] - Date.UTC(2026, 11, d)) / 3600000, (r[1] - Date.UTC(2026, 11, d)) / 3600000]);
  assert.deepEqual(hrs(16), [[0, 1], [22, 24]]);   // Wed 16 Dec
  assert.deepEqual(hrs(18), [[0, 1]]);             // Fri 18 Dec: the 22:00Z slot is Saturday in Sydney
  assert.equal(M.windowsOn(ppl, Date.UTC(2026, 11, 19)).worst, 2);   // Sat 19 Dec UTC is all weekend for Sydney: nothing better than level 2
});

test('weekends: with weekdaysOnly off, Sydney and Auckland overlap on any day; on, Saturday and Sunday are never "work"', () => {
  const ppl = [P('Pacific/Auckland'), P('Australia/Sydney')];
  const sat = Date.UTC(2026, 11, 19);
  assert.equal(M.windowsOn(ppl, sat, { weekdaysOnly: false }).worst, 0);
  assert.equal(M.windowsOn(ppl, sat, { weekdaysOnly: true }).worst, 2);
});

test('level(): work hours, shoulder either side, night; overnight shifts wrap midnight; start === end means always', () => {
  const o = M.DEFAULTS, p = { start: 540, end: 1020 };
  assert.equal(M.level(540, p, o), 0); assert.equal(M.level(1019, p, o), 0);
  assert.equal(M.level(1020, p, o), 1); assert.equal(M.level(1139, p, o), 1); assert.equal(M.level(1140, p, o), 2);
  assert.equal(M.level(539, p, o), 1); assert.equal(M.level(420, p, o), 1); assert.equal(M.level(419, p, o), 2);
  const n = { start: 1320, end: 360 };
  assert.equal(M.level(0, n, o), 0); assert.equal(M.level(1320, n, o), 0); assert.equal(M.level(359, n, o), 0); assert.equal(M.level(360, n, o), 1);
  assert.equal(M.level(700, { start: 0, end: 0 }, o), 0);
});

test('half-hour and quarter-hour zones: Kathmandu (+5:45) and Adelaide still produce aligned results', () => {
  assert.equal(M.offsetMin('Asia/Kathmandu', Date.UTC(2026, 5, 1)), 345);
  assert.equal(M.offsetMin('Australia/Adelaide', Date.UTC(2026, 0, 1)), 630);
  assert.equal(M.offsetMin('Australia/Adelaide', Date.UTC(2026, 6, 1)), 570);
});

test('parseHM accepts 9, 9:30, 24:00 and rejects junk', () => {
  assert.equal(M.parseHM('9'), 540); assert.equal(M.parseHM(' 17:30 '), 1050); assert.equal(M.parseHM('24:00'), 0);
  for (const bad of ['', 'abc', '25:00', '9:60', '24:30', '-1', '9:5', '9.5']) assert.equal(M.parseHM(bad), null, bad);
});

test('fmtHM pads', () => { assert.equal(M.fmtHM(0), '00:00'); assert.equal(M.fmtHM(545), '09:05'); assert.equal(M.fmtHM(1439), '23:59'); });

test('share-link encode/decode round-trips and drops hostile entries', () => {
  const ppl = [P('Europe/London', 540, 1020, 'Ana'), P('Asia/Tokyo', 600, 1140, 'Kenji')];
  assert.deepEqual(M.decode(M.encode(ppl)), ppl);
  assert.deepEqual(M.decode('a~Not/AZone~540~1020|b~UTC~9999~1|c~UTC~540|~UTC~1~2'), [{ name: '', zone: 'UTC', start: 1, end: 2 }]);
  assert.equal(M.encode([P('UTC', 1, 2, 'a~b|c\nd')]), 'a b c d~UTC~1~2');
  assert.equal(M.decode('x'.repeat(10000)).length, 0);
  assert.equal(M.decode(Array(30).fill('a~UTC~1~2').join('|')).length, 12);
  assert.deepEqual(M.decode(''), []);
});

test('validZone', () => { assert.ok(M.validZone('Europe/Paris')); assert.ok(!M.validZone('Mars/Olympus')); assert.ok(!M.validZone('')); assert.ok(!M.validZone(null)); });

test('best() of nothing is empty; a single person has their whole workday as the window', () => {
  assert.deepEqual(M.best([], 30).runs, []);
  const b = M.best(M.scan([P('UTC')], Date.UTC(2026, 11, 16)), 30);
  assert.equal(b.runs.length, 1); assert.equal((b.runs[0].end - b.runs[0].start) / 3600000, 8);
});

test('when nobody can be in work hours together, the best compromise minimises the worst level, then the total', () => {
  const ppl = [P('UTC'), P('Asia/Tokyo'), P('America/Los_Angeles')];
  const b = M.best(M.scan(ppl, Date.UTC(2026, 11, 16)), 30);
  assert.ok(b.worst >= 1); assert.ok(b.runs.length >= 1);
  const all = M.scan(ppl, Date.UTC(2026, 11, 16));
  assert.ok(all.every(s => s.worst > b.worst || (s.worst === b.worst && s.score >= all.find(x => x.t === b.runs[0].start).score)));
});

test('a fractional millisecond before a clock change is still on the old side (offsets use whole seconds, floored)', () => {
  const t = Date.UTC(2026, 9, 25, 1, 0, 0);   // London leaves BST at 01:00 UTC
  assert.equal(M.offsetMin('Europe/London', t - 400), 60);
  assert.equal(M.offsetMin('Europe/London', t), 0);
});

test('changes(): a clock change on the last day of the range, or a weekend change that lands on the next Monday, is still reported', () => {
  const lon = [P('Europe/London'), P('America/New_York')];
  const ev = M.changes(lon, Date.UTC(2027, 2, 28), 1);   // Sun 28 Mar 2027, the day UK clocks go forward
  assert.deepEqual(ev.map(e => new Date(e.day).toISOString().slice(0, 10)), ['2027-03-29']);
});

test('encode/decode edge cases: five fields, 1440, huge numbers and over-long names are refused or cut', () => {
  assert.deepEqual(M.decode('a~UTC~1~2~3'), []);
  assert.deepEqual(M.decode('a~UTC~1440~2'), []);
  assert.deepEqual(M.decode('a~UTC~1~1440'), []);
  assert.deepEqual(M.decode('a~UTC~1~99999'), []);
  assert.equal(M.decode('x'.repeat(100) + '~UTC~1~2')[0].name.length, 40);
  assert.equal(M.encode([P('UTC', 1, 2, 'y'.repeat(100))]).split('~')[0].length, 40);
});
