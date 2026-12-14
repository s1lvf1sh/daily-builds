import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = createRequire(import.meta.url)('../src/engine.js');
const S = (rows) => R.normalise(rows).store;

test('leap years follow the Gregorian rule', () => {
  assert.deepEqual([1900, 2000, 2023, 2024, 2100].map(R.isLeap), [false, true, false, true, false]);
  assert.equal(R.daysIn(2024), 366); assert.equal(R.daysIn(2023), 365);
});
test('parseDate accepts real days only', () => {
  assert.ok(R.parseDate('2024-02-29')); assert.equal(R.parseDate('2023-02-29'), null);
  assert.equal(R.parseDate('1900-02-29'), null); assert.ok(R.parseDate('2000-02-29'));
  assert.equal(R.parseDate('2024-13-01'), null); assert.equal(R.parseDate('2024-00-10'), null);
  assert.equal(R.parseDate('2024-04-31'), null); assert.equal(R.parseDate('2024-01-00'), null); assert.equal(R.parseDate('2024-4-1'), null);
  assert.equal(R.parseDate('0999-12-31'), null); assert.ok(R.parseDate(' 2024-03-01 '));
});
test('dayOfYear, slot and ordinal', () => {
  assert.equal(R.dayOfYear('2024-12-31'), 366); assert.equal(R.dayOfYear('2023-12-31'), 365); assert.equal(R.dayOfYear('2023-03-01'), 60);
  assert.equal(R.slotOf('2023-03-01'), 60); assert.equal(R.slotOf('2024-03-01'), 60); assert.equal(R.slotOf('2024-02-29'), 59);
  assert.equal(R.ordinal('2024-03-01') - R.ordinal('2024-02-28'), 2); assert.equal(R.ordinal('2023-03-01') - R.ordinal('2023-02-28'), 1);
});
test('addDays crosses months, years and leap days both ways', () => {
  assert.equal(R.addDays('2023-12-31', 1), '2024-01-01'); assert.equal(R.addDays('2024-01-01', -1), '2023-12-31');
  assert.equal(R.addDays('2024-02-28', 1), '2024-02-29'); assert.equal(R.addDays('2023-02-28', 1), '2023-03-01');
  assert.equal(R.addDays('2024-03-01', -366), '2023-03-01'); assert.equal(R.addDays('2023-03-01', 366), '2024-03-01');
});
test('slotDate leaves a hole only for 29 February of a common year', () => {
  assert.equal(R.slotDate(2023, 59), null); assert.equal(R.slotDate(2024, 59), '2024-02-29');
  assert.equal(R.slotDate(2023, 365), '2023-12-31'); assert.equal(R.slotDate(2023, 0), '2023-01-01');
});
test('normalise rejects bad rows, keeps the last of a repeated day, cleans notes', () => {
  const { store, rejected } = R.normalise([{ date: '2024-01-01', score: 3, note: 'a' }, { date: '2024-01-01', score: 4, note: ' b\n\nc ' },
    { date: '2024-01-02', score: 0 }, { date: '2024-01-02', score: 6 }, { date: '2024-01-02', score: 2.5 }, { date: 'bad', score: 3 }, { date: '2024-01-03', score: '5' }, { date: '2024-01-04', score: '' }]);
  assert.equal(rejected, 5); assert.deepEqual(store['2024-01-01'], { score: 4, note: 'b c' }); assert.equal(store['2024-01-03'].score, 5);
  assert.equal(R.normalise([{ date: '2024-01-01', score: 1, note: 'x'.repeat(400) }]).store['2024-01-01'].note.length, 280);
});
test('CSV round trip keeps commas, quotes, newlines, apostrophes and spreadsheet guards', () => {
  const st = S([{ date: '2024-01-01', score: 3, note: 'a, b' }, { date: '2024-01-02', score: 2, note: 'say "hi"' }, { date: '2024-01-03', score: 5, note: '=SUM(A1)' },
    { date: '2024-01-04', score: 1, note: "'=x" }, { date: '2024-01-05', score: 4, note: '' }, { date: '2024-01-06', score: 4, note: '-3 degrees' }, { date: '2024-01-07', score: 4, note: 'café' }]);
  const csv = R.toCSV(st);
  assert.match(csv, /,'=SUM\(A1\)\n/); assert.match(csv, /"say ""hi"""/);
  assert.deepEqual(R.fromCSV(csv).store, st);
});
test('fromCSV handles BOM, CRLF, a missing header, blank lines and counts bad rows', () => {
  const r = R.fromCSV('﻿date,score,note\r\n2024-01-01,3,hi\r\n\r\n2024-01-02,9,no\r\nnonsense\r\n2024-01-03,4\r\n');
  assert.deepEqual(Object.keys(r.store), ['2024-01-01', '2024-01-03']); assert.equal(r.rejected, 2);
  assert.equal(Object.keys(R.fromCSV('2024-01-01,3,x').store).length, 1);
});
test('a note with a comma outside quotes is rejoined', () => {
  assert.equal(R.fromCSV('2024-01-01,3,a,b').store['2024-01-01'].note, 'a,b');
});
test('build: no entries, one entry, a gap year', () => {
  assert.deepEqual(R.build({}).years, []);
  const g = R.build(S([{ date: '2024-07-01', score: 5 }]), { smooth: 0 });
  assert.deepEqual(g.years, [2024]); assert.ok(Math.abs(g.R[0][R.slotOf('2024-07-01')] - (1 + 1.6)) < 1e-12); assert.ok(Math.abs(g.R[0][0] - 1.2) < 1e-12);
  const h = R.build(S([{ date: '2020-01-01', score: 3 }, { date: '2023-01-01', score: 3 }]), { smooth: 0 });
  assert.deepEqual(h.years, [2020, 2021, 2022, 2023]); assert.ok(Math.abs(h.R[1][100] - 1.4) < 1e-12); assert.ok(Math.abs(h.R[3][100] - 1.8) < 1e-12); assert.ok(Math.abs(h.R[3][0] - 3.4) < 1e-12);
});
test('ring radii grow outward, one width per year, and a good day is wider than a hard day', () => {
  const g = R.build(S([{ date: '2023-03-01', score: 5 }, { date: '2023-09-01', score: 1 }, { date: '2024-03-01', score: 5 }]), { smooth: 0 });
  const a = R.slotOf('2023-03-01'), b = R.slotOf('2023-09-01');
  assert.ok(Math.abs((g.R[0][a] - 1) - 1.6) < 1e-12); assert.ok(Math.abs((g.R[0][b] - 1) - 0.4) < 1e-12);
  assert.ok(Math.abs((g.R[1][a] - g.R[0][a]) - 1.6) < 1e-12);
  for (let s = 0; s < 366; s++) assert.ok(g.R[1][s] > g.R[0][s] && g.R[0][s] > 1);
});
test('29 February of a common year copies 28 February so the ring has no gap', () => {
  const w = R.yearWidths(S([{ date: '2023-02-28', score: 5 }]), 2023); assert.equal(w[59], w[58]); assert.equal(w[58], 1.6);
});
test('smoothing is a circular box average that keeps the mean', () => {
  const w = new Array(366).fill(0); w[0] = 7; const s = R.smooth(w, 1);
  assert.ok(Math.abs(s[0] - 7 / 3) < 1e-12 && Math.abs(s[365] - 7 / 3) < 1e-12 && Math.abs(s[1] - 7 / 3) < 1e-12 && s[2] === 0);
  assert.ok(Math.abs(s.reduce((a, b) => a + b, 0) - 7) < 1e-9);
});
test('ring area matches the closed form for a uniform ring', () => {
  const rows = []; for (let s = 0; s < 366; s++) rows.push({ date: R.slotDate(2024, s), score: 3 });
  const g = R.build(S(rows), { smooth: 0 });                      // width 1 everywhere: radii 1 -> 2
  assert.ok(Math.abs(R.ringArea(g, 0) - Math.PI * (4 - 1)) < 1e-9);
});
test('hit finds the ring and day under a point; the top is 1 January, east is a quarter year on', () => {
  const rows = []; for (let y = 2023; y <= 2024; y++) for (let s = 0; s < 366; s++) { const d = R.slotDate(y, s); if (d) rows.push({ date: d, score: 3 }); }
  const g = R.build(S(rows), { smooth: 0 });
  const top = R.hit(g, 0.0001, 1.5); assert.equal(top.year, 2023); assert.equal(top.date, '2023-01-01');
  const east = R.hit(g, 1.5, 0); assert.equal(east.slot, 91); assert.equal(east.date, '2023-04-01');
  assert.equal(R.hit(g, 0, 2.5).year, 2024); assert.equal(R.hit(g, 0, 0.5), null); assert.equal(R.hit(g, 0, 99), null);
  const west = R.hit(g, -1.5, 0); assert.equal(west.slot, 274);
});
test('stats: streaks, weeks, months', () => {
  const rows = []; const add = (d, s) => rows.push({ date: d, score: s });
  for (let k = 0; k < 10; k++) add(R.addDays('2024-02-25', k), 2);       // crosses the leap day: 10 in a row
  for (let k = 0; k < 7; k++) add(R.addDays('2024-06-01', k), 5);
  add('2024-06-09', 1);
  const t = R.stats(S(rows), '2024-06-09');
  assert.equal(t.days, 18); assert.equal(t.longest, 10); assert.equal(t.longestEnd, '2024-03-05'); assert.equal(t.current, 1);
  assert.deepEqual(t.best7, { start: '2024-06-01', mean: 5 }); assert.equal(t.worst7.start, '2024-02-25'); assert.equal(t.worst7.mean, 2);
  assert.deepEqual(t.counts, [1, 10, 0, 0, 7]); assert.ok(Math.abs(t.months[1] - 2) < 1e-12 && t.months[0] === null);
  assert.equal(R.stats(S(rows), '2024-06-11').current, 0);                // neither today nor yesterday written
  assert.equal(R.stats(S(rows), '2024-06-10').current, 1);                // yesterday counts when today is still blank
});
test('widthIndex averages to one', () => {
  const st = R.demo(2026, 4, 3), g = R.build(st);
  const idx = R.widthIndex(g); assert.equal(idx.length, 4); assert.ok(Math.abs(idx.reduce((a, b) => a + b, 0) / 4 - 1) < 1e-12);
  assert.deepEqual(R.widthIndex(R.build({})), []);
});
test('demo is repeatable, valid and different for another seed', () => {
  const a = R.demo(2026, 3, 7), b = R.demo(2026, 3, 7), c = R.demo(2026, 3, 8);
  assert.deepEqual(a, b); assert.notDeepEqual(a, c);
  assert.ok(Object.keys(a).length > 900 && Object.keys(a).length < 1100); assert.ok(Object.keys(a).every((d) => R.parseDate(d)));
  assert.equal(R.rng(1)(), R.rng(1)());
});

test('CSV lines come out sorted by date, and a BOM before the header is not a bad row', () => {
  const st = S([{ date: '2024-03-01', score: 1 }, { date: '2024-01-01', score: 2 }, { date: '2024-02-01', score: 3 }]);
  assert.equal(R.toCSV(st), 'date,score,note\n2024-01-01,2,\n2024-02-01,3,\n2024-03-01,1,\n');
  assert.equal(R.fromCSV('\ufeffdate,score,note\n2024-01-01,2,\n').rejected, 0);
});
test('default smoothing is a 13-day window', () => {
  const st = S([{ date: '2024-03-01', score: 5 }]); const g = R.build(st);
  assert.deepEqual(g.W[0], R.smooth(R.yearWidths(st, 2024), 6)); assert.equal(g.r0, 1);
});
test('hit: a point exactly on a ring edge belongs to the outer ring; a hair left of north is still day 366', () => {
  const rows = []; for (let y = 2023; y <= 2024; y++) for (let s = 0; s < 366; s++) { const d = R.slotDate(y, s); if (d) rows.push({ date: d, score: 3 }); }
  const g = R.build(S(rows), { smooth: 0 });
  assert.equal(R.hit(g, 0, 2).year, 2024);
  const h = R.hit(g, -1e-20, 1.5); assert.equal(h.slot, 365); assert.equal(h.date, '2023-12-31');
});
test('stats: a week made of exactly the last seven days is found', () => {
  const rows = []; for (let k = 0; k < 7; k++) rows.push({ date: R.addDays('2024-05-01', k), score: 4 });
  assert.deepEqual(R.stats(S(rows)).best7, { start: '2024-05-01', mean: 4 });
  assert.equal(R.stats(S(rows.slice(0, 6))).best7, null);
});
test('demo with no seed uses seed 7', () => { assert.deepEqual(R.demo(2025, 1), R.demo(2025, 1, 7)); });
