// Engine tests. Run: node --test test/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const R = createRequire(import.meta.url)('../src/recur.js');
const run = (text, start, max = 60) => {
  const p = R.parseRule(text); assert.ok(p.rule, text + ' -> ' + p.error);
  return R.occurrences(p.rule, R.parseDate(start), { max }).dates.map(R.iso);
};

test('calendar arithmetic round-trips and weekdays are right', () => {
  for (let z = -800000; z < 800000; z += 997) { const c = R.fromDay(z); assert.equal(R.toDay(c.y, c.m, c.d), z); }
  assert.equal(R.toDay(1970, 1, 1), 0);
  assert.equal(R.weekday(R.toDay(1970, 1, 1)), 3);       // Thursday
  assert.equal(R.weekday(R.toDay(2026, 12, 20)), 6);     // Sunday
  assert.equal(R.weekday(R.toDay(2000, 2, 29)), 1);      // Tuesday
  assert.equal(R.iso(R.toDay(2100, 2, 28) + 1), '2100-03-01'); // 2100 is not a leap year
  assert.equal(R.iso(R.toDay(2000, 2, 28) + 1), '2000-02-29');
  assert.equal(R.monthLen(1900, 2), 28); assert.equal(R.monthLen(2000, 2), 29); assert.equal(R.monthLen(2024, 2), 29);
});
test('dates before 1970 work', () => {
  assert.equal(R.weekday(R.toDay(1969, 12, 31)), 2); // Wednesday
  assert.equal(R.weekday(R.toDay(1900, 1, 1)), 0);   // Monday
  assert.deepEqual(run('FREQ=WEEKLY;COUNT=2', '1969-12-29'), ['1969-12-29', '1970-01-05']);
});
test('parseDate accepts two forms and rejects impossible dates', () => {
  assert.equal(R.parseDate('2027-02-28'), R.parseDate('20270228'));
  assert.equal(R.parseDate('2027-02-29'), null); assert.equal(R.parseDate('2028-02-29') !== null, true);
  assert.equal(R.parseDate('2027-13-01'), null); assert.equal(R.parseDate('2027-00-10'), null); assert.equal(R.parseDate('x'), null);
  assert.equal(R.parseDate('20270301T000000Z'), R.parseDate('2027-03-01'));
});
test('daily, interval and count', () => {
  assert.deepEqual(run('FREQ=DAILY;COUNT=3', '2027-02-27'), ['2027-02-27', '2027-02-28', '2027-03-01']);
  assert.deepEqual(run('FREQ=DAILY;INTERVAL=10;COUNT=3', '2026-12-25'), ['2026-12-25', '2027-01-04', '2027-01-14']);
});
test('until is inclusive', () => {
  assert.deepEqual(run('FREQ=DAILY;UNTIL=2027-01-03', '2027-01-01'), ['2027-01-01', '2027-01-02', '2027-01-03']);
  assert.deepEqual(run('FREQ=DAILY;UNTIL=20261231', '2027-01-01'), []);
});
test('weekly defaults to the start weekday; BYDAY lists and ordering', () => {
  assert.deepEqual(run('FREQ=WEEKLY;COUNT=3', '2026-12-20'), ['2026-12-20', '2026-12-27', '2027-01-03']);
  assert.deepEqual(run('FREQ=WEEKLY;BYDAY=FR,MO;COUNT=4', '2026-12-20'), ['2026-12-21', '2026-12-25', '2026-12-28', '2027-01-01']);
});
test('WKST changes which weeks an every-other-week rule picks', () => {
  // start Sunday 20 Dec 2026, Sunday and Monday, every 2nd week
  assert.deepEqual(run('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=MO;COUNT=4', '2026-12-20'), ['2026-12-20', '2026-12-28', '2027-01-03', '2027-01-11']);
  assert.deepEqual(run('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=SU;COUNT=4', '2026-12-20'), ['2026-12-20', '2026-12-21', '2027-01-03', '2027-01-04']);
});
test('monthly: day 31 skips short months (does not clamp)', () => {
  assert.deepEqual(run('FREQ=MONTHLY;COUNT=5', '2027-01-31'), ['2027-01-31', '2027-03-31', '2027-05-31', '2027-07-31', '2027-08-31']);
  assert.deepEqual(run('FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=4', '2027-01-01'), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30']);
  assert.deepEqual(run('FREQ=MONTHLY;BYMONTHDAY=-1;COUNT=2', '2028-02-01'), ['2028-02-29', '2028-03-31']);
});
test('monthly ordinals: first, last, second-last, fifth', () => {
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=1MO;COUNT=3', '2027-01-01'), ['2027-01-04', '2027-02-01', '2027-03-01']);
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=-1FR;COUNT=3', '2027-01-01'), ['2027-01-29', '2027-02-26', '2027-03-26']);
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=-2TU;COUNT=2', '2027-01-01'), ['2027-01-19', '2027-02-16']);
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=5MO;COUNT=3', '2027-01-01'), ['2027-02-01'.replace('02-01', '03-29'), '2027-05-31', '2027-08-30']);
});
test('Friday the 13th (BYMONTHDAY and BYDAY intersect)', () => {
  assert.deepEqual(run('FREQ=MONTHLY;BYMONTHDAY=13;BYDAY=FR;COUNT=4', '2026-01-01'), ['2026-02-13', '2026-03-13', '2026-11-13', '2027-08-13']);
});
test('numbered and plain weekdays are a union (RFC 5545); dateutil intersects, so this is checked by hand', () => {
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=5MO,TU;COUNT=6', '2027-01-01'), ['2027-01-05', '2027-01-12', '2027-01-19', '2027-01-26', '2027-02-02', '2027-02-09']);
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=1MO,-1FR;COUNT=4', '2027-01-01'), ['2027-01-04', '2027-01-29', '2027-02-01', '2027-02-26']);
});
test('WEEKLY with BYSETPOS counts the whole week, not only the days from the start date', () => {
  // week Mon 14 - Sun 20 Jun 2027 holds Sat 19 and Sun 20; position 2 is Sunday even when starting on Saturday
  assert.deepEqual(run('FREQ=WEEKLY;BYDAY=SA,SU;BYSETPOS=2;COUNT=2', '2027-06-19'), ['2027-06-20', '2027-06-27']);
  assert.deepEqual(run('FREQ=WEEKLY;BYDAY=SA,SU;BYSETPOS=1;COUNT=2', '2027-06-19'), ['2027-06-19', '2027-06-26']);
});
test('BYSETPOS: last weekday of the month', () => {
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1;COUNT=3', '2027-01-01'), ['2027-01-29', '2027-02-26', '2027-03-31']);
});
test('yearly: leap day, Thanksgiving, month names, year ordinal', () => {
  assert.deepEqual(run('FREQ=YEARLY;COUNT=3', '2024-02-29'), ['2024-02-29', '2028-02-29', '2032-02-29']);
  assert.deepEqual(run('FREQ=YEARLY;BYMONTH=11;BYDAY=4TH;COUNT=3', '2026-01-01'), ['2026-11-26', '2027-11-25', '2028-11-23']);
  assert.deepEqual(run('FREQ=YEARLY;BYDAY=20MO;COUNT=2', '2026-01-01'), ['2026-05-18', '2027-05-17']); // 20th Monday of the year
  assert.deepEqual(run('FREQ=YEARLY;BYMONTH=3,9;COUNT=3', '2027-05-10'), ['2027-09-10', '2028-03-10', '2028-09-10']); // March 2027 is before the start
});
test('the start date is not forced to be an occurrence', () => {
  assert.deepEqual(run('FREQ=MONTHLY;BYDAY=-1FR;COUNT=1', '2027-01-15'), ['2027-01-29']);
  const p = R.parseRule('FREQ=MONTHLY;BYDAY=-1FR;COUNT=1'); const w = R.warnings(p.rule, R.parseDate('2027-01-15'));
  assert.ok(w.some(x => /does not match the rule/.test(x)));
  assert.ok(!R.warnings(p.rule, R.parseDate('2027-01-29')).some(x => /does not match/.test(x)));
});
test('impossible rules end instead of hanging', () => {
  const t0 = Date.now();
  assert.deepEqual(run('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30', '2027-01-01'), []);
  assert.deepEqual(run('FREQ=MONTHLY;BYMONTH=4;BYMONTHDAY=31', '2027-01-01'), []);
  assert.ok(Date.now() - t0 < 3000);
  const p = R.parseRule('FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30'); assert.ok(R.warnings(p.rule, R.parseDate('2027-01-01')).some(x => /never produces/.test(x)));
});
test('range window: from/to select without changing the count', () => {
  const p = R.parseRule('FREQ=DAILY;COUNT=10'), s = R.parseDate('2027-01-01');
  const r = R.occurrences(p.rule, s, { from: R.parseDate('2027-01-04'), to: R.parseDate('2027-01-06'), max: 100 });
  assert.deepEqual(r.dates.map(R.iso), ['2027-01-04', '2027-01-05', '2027-01-06']);
  const r2 = R.occurrences(p.rule, s, { from: R.parseDate('2027-01-09'), to: R.parseDate('2027-02-28'), max: 100 });
  assert.deepEqual(r2.dates.map(R.iso), ['2027-01-09', '2027-01-10']); // COUNT=10 still ends the series
});
test('max and truncation flags', () => {
  const p = R.parseRule('FREQ=DAILY'), r = R.occurrences(p.rule, R.parseDate('2027-01-01'), { max: 5 });
  assert.equal(r.dates.length, 5); assert.equal(r.truncated, true);
  const q = R.parseRule('FREQ=DAILY;COUNT=5'), r2 = R.occurrences(q.rule, R.parseDate('2027-01-01'), { max: 5 });
  assert.equal(r2.truncated, false);
});
test('parser rejects bad input with a reason', () => {
  const bad = { '': /Type a rule/, 'FREQ=HOURLY': /FREQ must be/, 'FREQ=DAILY;COUNT=0': /COUNT/, 'FREQ=DAILY;COUNT=3;UNTIL=2027-01-01': /cannot both/, 'FREQ=WEEKLY;BYDAY=1MO': /MONTHLY or YEARLY/,
    'FREQ=MONTHLY;BYMONTHDAY=0': /out of range/, 'FREQ=MONTHLY;BYMONTHDAY=32': /out of range/, 'FREQ=MONTHLY;BYDAY=XX': /BYDAY/, 'FREQ=MONTHLY;BYMONTH=13': /out of range/, 'BYDAY=MO': /FREQ is required/,
    'FREQ=DAILY;FREQ=WEEKLY': /twice/, 'FREQ=DAILY;BYWEEKNO=3': /not supported/, 'FREQ=DAILY;FOO=1': /Unknown/, 'FREQ=DAILY;INTERVAL=0': /INTERVAL/, 'FREQ=DAILY;UNTIL=2027-02-30': /UNTIL/,
    'FREQ=WEEKLY;BYMONTHDAY=3': /cannot be combined/, 'FREQ=MONTHLY;BYSETPOS=1': /needs another BY/, 'FREQ=DAILY;WKST=XX': /WKST/, 'FREQ=MONTHLY;BYDAY=0MO': /ordinal/, 'FREQ=HOURLY;COUNT=2': /time of day/, 'FREQDAILY': /NAME=VALUE/, 'FREQ=DAILY;INTERVAL=1001': /INTERVAL/, 'FREQ=DAILY;BYDAY=1MO': /MONTHLY or YEARLY/, 'FREQ=MONTHLY;BYDAY=54MO': /ordinal 54/ };
  for (const [t, re] of Object.entries(bad)) { const p = R.parseRule(t); assert.ok(p.error && re.test(p.error), JSON.stringify(t) + ' -> ' + JSON.stringify(p)); }
  assert.ok(R.parseRule('rrule:freq=daily;count=2').rule); // case and prefix are forgiven
  assert.ok(R.parseRule(' FREQ=DAILY ; COUNT=2 ').rule);
});
test('explain reads like English', () => {
  const ex = (t, s) => R.explain(R.parseRule(t).rule, R.parseDate(s));
  assert.equal(ex('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE', '2027-01-04'), 'Every other week on Monday and Wednesday, starting 4 January 2027, with no end.');
  assert.equal(ex('FREQ=MONTHLY;BYDAY=-1FR;COUNT=12', '2027-01-29'), 'Every month on last Friday, starting 29 January 2027, 12 times in all.');
  assert.equal(ex('FREQ=MONTHLY;BYMONTHDAY=-1', '2027-01-31'), 'Every month on the last day, starting 31 January 2027, with no end.');
  assert.equal(ex('FREQ=YEARLY', '2027-03-08'), 'Every year on 8 March, starting 8 March 2027, with no end.');
  assert.equal(ex('FREQ=DAILY;INTERVAL=3;UNTIL=2027-06-30', '2027-01-01'), 'Every 3 days, starting 1 January 2027, until 30 June 2027.');
  assert.equal(ex('FREQ=MONTHLY', '2027-01-02'), 'Every month on the 2nd, starting 2 January 2027, with no end.');
  assert.equal(ex('FREQ=WEEKLY', '2027-01-04'), 'Every week on Monday, starting 4 January 2027, with no end.');
  assert.equal(ex('FREQ=MONTHLY;BYMONTHDAY=11,12,13,21,22,23,1,2,3', '2027-01-04'), 'Every month on the 11th, 12th, 13th, 21st, 22nd, 23rd, 1st, 2nd and 3rd of the month, starting 4 January 2027, with no end.');
  assert.equal(ex('FREQ=MONTHLY;BYDAY=1MO;COUNT=1', '2027-01-04'), 'Every month on 1st Monday, starting 4 January 2027, 1 time in all.');
});
test('warnings: short months, leap day, week start', () => {
  const w = (t, s) => R.warnings(R.parseRule(t).rule, R.parseDate(s));
  assert.ok(w('FREQ=MONTHLY', '2027-01-31').some(x => /skipped, not shortened/.test(x)));
  assert.ok(!w('FREQ=MONTHLY', '2027-01-28').some(x => /skipped/.test(x)));
  assert.ok(w('FREQ=YEARLY', '2024-02-29').some(x => /leap years/.test(x)));
  assert.ok(w('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO', '2027-01-03').some(x => /WKST|weeks begin/.test(x)));
  assert.equal(w('FREQ=WEEKLY;BYDAY=SU', '2026-12-20').length, 0);
});
test('format round-trips and ics is well formed', () => {
  const t = 'FREQ=MONTHLY;INTERVAL=2;BYMONTH=1,7;BYMONTHDAY=-1,15;BYDAY=-1FR;BYSETPOS=1;WKST=SU;UNTIL=20281231';
  const p = R.parseRule(t); assert.equal(R.format(p.rule), 'FREQ=MONTHLY;INTERVAL=2;BYMONTH=1,7;BYMONTHDAY=-1,15;BYDAY=-1FR;BYSETPOS=1;WKST=SU;UNTIL=20281231');
  assert.deepEqual(R.parseRule(R.format(p.rule)).rule, p.rule);
  const s = R.ics(p.rule, R.parseDate('2027-01-29'), 'Pay; rent, now');
  assert.equal(s, 'BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270129\r\nRRULE:' + R.format(p.rule) + '\r\nSUMMARY:Pay  rent  now\r\nEND:VEVENT');
});

test('agrees with Python dateutil on every oracle case', () => {
  const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
  assert.ok(cases.length >= 1000);
  let dates = 0, empty = 0;
  for (const c of cases) {
    const got = run(c.text, c.start, 60); dates += c.dates.length; if (!c.dates.length) empty++;
    assert.deepEqual(got, c.dates, c.text + ' from ' + c.start);
  }
  console.log(`# ${cases.length} cases, ${dates} dates compared, ${empty} empty`);
});
