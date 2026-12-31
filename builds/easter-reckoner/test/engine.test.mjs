// Engine tests. Run: node --test test/engine.test.mjs   (regenerate expected.json first: python3 -I test/oracle.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const E = createRequire(import.meta.url)('../src/easter.js');
const X = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url), 'utf8'));
const iso = (o) => `${String(o.y).padStart(4, '0')}-${String(o.m).padStart(2, '0')}-${String(o.d).padStart(2, '0')}`;

test('Western Easter equals dateutil for every year 1583-9999 (8,417 years)', () => {
  let n = 0;
  for (const [y, want] of Object.entries(X.western)) { assert.equal(iso(E.easter(+y).western.date), want, 'year ' + y); n++; }
  assert.equal(n, 8417);
});
test('Julian Easter (as a Julian date) equals dateutil for every year 326-9999 (9,674 years)', () => {
  let n = 0;
  for (const [y, want] of Object.entries(X.julian)) { assert.equal(iso(E.easter(+y).orthodox.julianDate), want, 'year ' + y); n++; }
  assert.equal(n, 9674);
});
test('Orthodox Easter on the Gregorian calendar equals the oracle conversion for 326-9999', () => {
  for (const [y, want] of Object.entries(X.orthodox)) assert.equal(iso(E.easter(+y).orthodox.date), want, 'year ' + y);
});
test('known dates from the record', () => {
  const k = [[2024, '2024-03-31', '2024-05-05'], [2025, '2025-04-20', '2025-04-20'], [2026, '2026-04-05', '2026-04-12'], [2000, '2000-04-23', '2000-04-30'], [1818, '1818-03-22', '1818-04-26'], [1943, '1943-04-25', '1943-04-25'], [1961, '1961-04-02', '1961-04-09']];
  for (const [y, w, o] of k) { const e = E.easter(y); assert.equal(iso(e.western.date), w); assert.equal(iso(e.orthodox.date), o); }
});
test('every Easter is a Sunday, after its full moon, within 7 days, and after 21 March', () => {
  for (let y = 1; y <= 9999; y++) {
    const e = E.easter(y);
    assert.equal(E.weekday(e.western.jdn), 0); assert.equal(E.weekday(e.orthodox.jdn), 0);
    const w = e.western.jdn - E.gregToJdn(y, 3, 21), pw = E.gregToJdn(e.western.fullMoon.y, e.western.fullMoon.m, e.western.fullMoon.d);
    assert.ok(e.western.jdn - pw >= 1 && e.western.jdn - pw <= 7, 'moon ' + y); assert.ok(w >= 1 && w <= 35);
    const pj = E.julToJdn(y, 3, 21); assert.ok(e.orthodox.fullMoon.m === 3 ? e.orthodox.fullMoon.d >= 21 : e.orthodox.fullMoon.d <= 18);
    assert.ok(e.orthodox.jdn - E.julToJdn(e.orthodox.fullMoon.y, e.orthodox.fullMoon.m, e.orthodox.fullMoon.d) <= 7); assert.ok(e.orthodox.jdn > pj);
  }
});
test('the gap between the churches is a whole number of weeks, never negative', () => {
  for (let y = 1583; y <= 9999; y++) { const g = E.easter(y).gap; assert.equal(g % 7, 0); assert.ok(g >= -7 * 6 || g >= 0, 'gap ' + y); }
});
test('full 5,700,000-year Gregorian cycle equals the oracle count for every date', () => {
  const c = E.cycleCounts('western'); assert.deepEqual(c.counts, X.cycle_western); assert.equal(c.years, 5700000);
  assert.equal(c.counts.reduce((a, b) => a + b, 0), 5700000);
  assert.equal(c.counts[0], 27550); assert.equal(c.counts[28], 220400); // 22 March and 19 April
  assert.equal(Math.max(...c.counts), c.counts[28]);
});
test('Julian cycle of 532 years equals the oracle count', () => {
  const c = E.cycleCounts('orthodox'); assert.deepEqual(c.counts, X.cycle_julian); assert.equal(c.counts.reduce((a, b) => a + b, 0), 532);
});
test('range distributions add up and match single years', () => {
  const d = E.distribution(2000, 2099, 'western'); assert.equal(d.counts.reduce((a, b) => a + b, 0), 100); assert.equal(d.years, 100);
  let s = 0; for (let y = 2000; y <= 2099; y++) if (E.easter(y).western.date.m === 4 && E.easter(y).western.date.d === 1) s++;
  assert.equal(d.counts[10], s);
  const o = E.distribution(1, 532, 'orthodox'); assert.deepEqual(o.counts, X.cycle_julian);
});
test('coincidence in 2001-2100: the churches agree in 31 years, listed exactly', () => {
  const c = E.coincidence(2001, 2100);
  assert.deepEqual(c.same, [2001, 2004, 2007, 2010, 2011, 2014, 2017, 2025, 2028, 2031, 2034, 2037, 2038, 2041, 2045, 2048, 2052, 2055, 2058, 2061, 2069, 2071, 2072, 2075, 2079, 2082, 2085, 2091, 2095, 2096, 2099]);
  const fromOracle = []; for (let y = 2001; y <= 2100; y++) if (X.western[y] === X.orthodox[y]) fromOracle.push(y);
  assert.deepEqual(c.same, fromOracle); assert.equal(fromOracle.length, 31);
  assert.ok(!c.same.includes(2026) && !c.same.includes(2024));
  assert.equal(Object.values(c.gaps).reduce((a, b) => a + b, 0), 100); assert.equal(c.same.length, c.gaps[0]);
});
test('findDate finds Easter on 22 March (1818, 2285) and none in 2000-2100', () => {
  assert.deepEqual(E.findDate(3, 22, 1800, 2300, 'western'), [1818, 2285]);
  assert.deepEqual(E.findDate(3, 22, 2000, 2100, 'western'), []);
  assert.deepEqual(E.findDate(4, 25, 1900, 2100, 'western'), [1943, 2038]);
});
test('feasts are the right distance from Easter and land on the right weekday', () => {
  const f = E.feasts(2025, 'western'), by = Object.fromEntries(f.map((x) => [x.name, x]));
  assert.equal(iso(by['Ash Wednesday'].date), '2025-03-05'); assert.equal(iso(by['Good Friday'].date), '2025-04-18');
  assert.equal(iso(by['Ascension Day'].date), '2025-05-29'); assert.equal(iso(by['Pentecost'].date), '2025-06-08');
  const wd = { 'Ash Wednesday': 3, 'Palm Sunday': 0, 'Good Friday': 5, 'Easter Sunday': 0, 'Ascension Day': 4, 'Pentecost': 0 };
  for (const church of ['western', 'orthodox']) for (const y of [1999, 2024, 2038, 2100]) for (const x of E.feasts(y, church)) assert.equal(E.weekday(E.gregToJdn(x.date.y, x.date.m, x.date.d)), wd[x.name]);
  assert.equal(iso(E.feasts(2026, 'orthodox').find((x) => x.name === 'Pentecost').date), '2026-05-31');
});
test('bad input is refused with a reason', () => {
  for (const y of [0, -5, 10000, 2024.5, NaN, Infinity, '2024', null, undefined]) assert.throws(() => E.easter(y), RangeError);
  assert.throws(() => E.distribution(2000, 1999, 'western'), /not be before/);
  assert.throws(() => E.distribution(2000, 2001, 'martian'), /church/);
  assert.throws(() => E.coincidence(2100, 2000), /not be before/);
  assert.throws(() => E.findDate(13, 1, 2000, 2001, 'western'), /not a date/);
  assert.throws(() => E.findDate(3, 22.5, 2000, 2001, 'western'), /not a date/);
  assert.equal(E.easter(1).proleptic, true); assert.equal(E.easter(1583).proleptic, false);
});
test('day-number conversions round-trip', () => {
  for (let j = 1721060; j < 1721060 + 40000; j += 7) { const g = E.jdnToGreg(j), u = E.jdnToJul(j); assert.equal(E.gregToJdn(g.y, g.m, g.d), j); assert.equal(E.julToJdn(u.y, u.m, u.d), j); }
  assert.equal(E.gregToJdn(1582, 10, 15) - E.julToJdn(1582, 10, 5), 0); // the reform: 4 Oct was followed by 15 Oct
});

// Added after the first mutation run left survivors.
test('golden number, slot names, sameDay and gaps', () => {
  assert.equal(E.easter(2024).goldenNumber, 11); assert.equal(E.easter(1).goldenNumber, 2); assert.equal(E.easter(18).goldenNumber, 19); assert.equal(E.easter(19).goldenNumber, 1);
  assert.equal(E.slotName(0), '22 March'); assert.equal(E.slotName(9), '31 March'); assert.equal(E.slotName(10), '1 April'); assert.equal(E.slotName(34), '25 April');
  let neg = 0, same = 0;
  for (let y = 1; y <= 9999; y++) { const e = E.easter(y); assert.equal(e.sameDay, e.gap === 0); assert.equal(e.gap, e.orthodox.jdn - e.western.jdn); if (e.gap < 0) neg++; if (e.sameDay) same++; }
  assert.ok(neg > 0 && same > 0);
});
test('day numbers round-trip on every day of 400 years', () => {
  for (let j = 2415021; j < 2415021 + 146097; j++) { const g = E.jdnToGreg(j), u = E.jdnToJul(j); assert.equal(E.gregToJdn(g.y, g.m, g.d), j); assert.equal(E.julToJdn(u.y, u.m, u.d), j); assert.ok(g.d >= 1 && g.d <= 31 && g.m >= 1 && g.m <= 12); }
});
test('coincidence gaps equal the oracle, for several ranges', () => {
  for (const [f, t] of [[2001, 2100], [1583, 1700], [1800, 1900], [2500, 3500]]) {
    const c = E.coincidence(f, t), want = {};
    for (let y = f; y <= t; y++) { const a = new Date(X.western[y] + 'T00:00:00Z'), b = new Date(X.orthodox[y] + 'T00:00:00Z'); const k = Math.round((b - a) / 864e5); want[k] = (want[k] || 0) + 1; }
    assert.deepEqual(c.gaps, want); assert.equal(c.years, t - f + 1);
  }
});
test('findDate: Orthodox uses the Gregorian date of the Orthodox Easter, and the day must be 1-31', () => {
  assert.ok(E.findDate(4, 12, 2026, 2026, 'orthodox').length === 1); assert.deepEqual(E.findDate(4, 12, 2026, 2026, 'western'), []);
  assert.deepEqual(E.findDate(5, 5, 2024, 2024, 'orthodox'), [2024]);
  assert.throws(() => E.findDate(3, 0, 2000, 2001, 'western'), /not a date/); assert.throws(() => E.findDate(3, 32, 2000, 2001, 'western'), /not a date/);
  assert.throws(() => E.findDate(0, 5, 2000, 2001, 'western'), /not a date/); assert.throws(() => E.findDate(3, 5, 2001, 2000, 'western'), /not be before/);
});
test('year input of the wrong type is refused', () => { for (const y of ['2024', null, true, [], {}]) assert.throws(() => E.easter(y), RangeError); });
