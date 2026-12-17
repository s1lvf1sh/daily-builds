import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const ENGINE = process.env.SWITCHBACK_ENGINE || new URL('../src/gpx.js', import.meta.url).pathname;
const S = require(ENGINE);
const sample = require('../src/sample.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);

test('zigzag gain/loss matches the Python oracle on 1500 series', () => {
  for (const c of cases.series) {
    const r = S.gainLoss(c.v, c.thr);
    near(r.gain, c.gain, 1e-9, `gain thr=${c.thr} v=${c.v.slice(0, 12)}`);
    near(r.loss, c.loss, 1e-9, `loss thr=${c.thr}`);
  }
});

test('haversine is within 0.6% of Vincenty on the ellipsoid (404 pairs)', () => {
  let worst = 0;
  for (const c of cases.geo) {
    const h = S.haversine({ lat: c.a[0], lon: c.a[1] }, { lat: c.b[0], lon: c.b[1] });
    worst = Math.max(worst, Math.abs(h - c.metres) / c.metres);
  }
  assert.ok(worst < 0.006, 'worst relative error ' + worst);
});

test('GPX parser recovers the points the generator wrote (150 documents, 6 spellings)', () => {
  for (const c of cases.gpx) {
    const p = S.parseGpx(c.gpx).points;
    assert.equal(p.length, c.points.length);
    p.forEach((q, i) => {
      const e = c.points[i];
      assert.equal(q.lat, e.lat); assert.equal(q.lon, e.lon);
      assert.equal(q.ele, e.ele);
      assert.equal(q.t, e.time === null ? null : Date.parse(e.time));
    });
  }
});

test('parser skips invalid coordinates and counts them', () => {
  const r = S.parseGpx('<gpx><trk><trkseg><trkpt lat="95" lon="0"/><trkpt lat="x" lon="1"/><trkpt lat="10" lon="20"><ele>5</ele></trkpt></trkseg></trk></gpx>');
  assert.equal(r.points.length, 1); assert.equal(r.skipped, 2);
});

test('parser: empty or non-GPX text gives no points', () => {
  assert.equal(S.parseGpx('').points.length, 0);
  assert.equal(S.parseGpx('hello <b>world</b>').points.length, 0);
});

test('known truth: a clean sawtooth of 3 climbs of 100 m is 300 m at any floor below 100', () => {
  const v = []; for (let k = 0; k < 3; k++) { for (let i = 0; i <= 100; i++) v.push(i); for (let i = 99; i >= 50; i--) v.push(i); }
  for (const thr of [1, 5, 20, 49]) {
    const g = S.gainLoss(v, thr);
    // each cycle falls from 100 to 50 and then to the 0 that starts the next cycle: three rises of 100
    near(g.gain, 300, 1e-9, 'thr ' + thr);
  }
});

test('noise floor removes jitter but keeps the climb', () => {
  const v = []; let s = 1;
  for (let i = 0; i < 400; i++) { s = (s * 16807) % 2147483647; v.push(i * 0.5 + (s / 2147483647 - 0.5) * 4); }
  const raw = S.gainLoss(v, 0).gain, filt = S.gainLoss(v, 5).gain;
  assert.ok(raw > 300, 'raw inflated: ' + raw);
  near(filt, 200, 6, 'filtered');
});

test('monotone: a larger noise floor never increases gain', () => {
  for (const c of cases.series.slice(0, 300)) {
    const a = S.gainLoss(c.v, 2).gain, b = S.gainLoss(c.v, 6).gain;
    assert.ok(b <= a + 1e-9);
  }
});

test('every interior leg between pivots is at least the floor', () => {
  for (const c of cases.series.slice(0, 400)) {
    const p = S.pivots(c.v, c.thr);
    for (let i = 2; i < p.length; i++) assert.ok(Math.abs(c.v[p[i]] - c.v[p[i - 1]]) >= c.thr, 'leg ' + i);
  }
});

test('flat series and single point have no legs', () => {
  assert.deepEqual(S.pivots([5, 5, 5, 5], 3), []);
  assert.deepEqual(S.pivots([5], 3), []);
  assert.deepEqual(S.gainLoss([5, 6, 5, 6], 3), { gain: 0, loss: 0 });
  assert.deepEqual(S.gainLoss([], 0), { gain: 0, loss: 0 });
});

test('threshold 0 is the raw sum of rises and falls', () => {
  assert.deepEqual(S.gainLoss([0, 2, 1, 4], 0), { gain: 5, loss: 1 });
});

test('resample is linear and hits the ends', () => {
  const z = S.resample([0, 100, 200], [0, 10, 0], 50);
  assert.deepEqual(z, [0, 5, 10, 5, 0]);
});

test('median filter removes a spike and keeps a ramp', () => {
  assert.deepEqual(S.medianFilter([1, 1, 100, 1, 1], 3), [1, 1, 1, 1, 1]);
  assert.deepEqual(S.medianFilter([0, 1, 2, 3, 4], 3).slice(1, 4), [1, 2, 3]);
});

function trackFromProfile(fn, km, stepM) {
  // straight line due north; one degree of latitude is about 111195 m on the sphere used here
  const pts = []; let t = Date.UTC(2026, 0, 1);
  for (let d = 0; d <= km * 1000 + 1e-6; d += stepM) { pts.push({ lat: 40 + d / 111194.93, lon: 5, ele: fn(d), t }); t += stepM / 3 * 1000; }
  return pts;
}

test('distance of a straight 10 km track within 0.1 percent', () => {
  const r = S.analyse(trackFromProfile(() => 0, 10, 20));
  near(r.distance, 10000, 10);
});

test('a single 8% ramp of 200 m is found as one climb with the right gain, length and grade', () => {
  const r = S.analyse(trackFromProfile(d => d < 1000 ? 100 : d < 3500 ? 100 + (d - 1000) * 0.08 : 300, 5, 20));
  assert.equal(r.climbs.length, 1);
  const c = r.climbs[0];
  near(c.gain, 200, 8); near(c.length, 2500, 60); near(c.avgGrade, 8, 0.4);
  near(r.gain, 200, 8);
  assert.ok(c.maxGrade100 >= c.avgGrade - 0.01);
});

test('a dip shorter than the dip tolerance does not split a climb; a long one does', () => {
  const f = dip => d => d < 500 ? 0 : d < 1500 ? (d - 500) * 0.1 : d < 1700 ? 100 - (d - 1500) * dip / 200 : d < 2700 ? 100 - dip + (d - 1700) * 0.1 : 200 - dip;
  const one = S.analyse(trackFromProfile(f(6), 4, 10), { noise: 2 }).climbs;
  assert.equal(one.length, 1);
  const two = S.analyse(trackFromProfile(f(30), 4, 10), { noise: 2 }).climbs;
  assert.equal(two.length, 2);
});

test('rolling noise with no real climb yields no climbs', () => {
  let s = 3;
  const r = S.analyse(trackFromProfile(() => { s = (s * 16807) % 2147483647; return 100 + (s / 2147483647 - 0.5) * 6; }, 6, 15));
  assert.equal(r.climbs.length, 0);
  assert.ok(r.rawGain > 100 && r.gain < r.rawGain / 8, `raw ${r.rawGain} filtered ${r.gain}`);
});

test('splits cover the whole distance and their gains add up near the total', () => {
  const r = S.analyse(trackFromProfile(d => 50 * Math.sin(d / 800) + d * 0.02, 7.5, 20), { noise: 0 });
  const len = r.splits.reduce((a, s) => a + s.length, 0);
  near(len, r.profileLength, 1e-6);
  assert.equal(r.splits.length, 8);
  near(r.splits[7].length, r.profileLength - 7000, 1e-6);
  const g = r.splits.reduce((a, s) => a + s.gain, 0);
  near(g, S.gainLoss(r.profile, 0).gain, 2);
});

test('split times add to elapsed time on a constant-speed track', () => {
  const r = S.analyse(trackFromProfile(() => 0, 4, 20), {});
  const sum = r.splits.reduce((a, s) => a + s.seconds, 0);
  near(sum, r.elapsed, 1);
  near(r.moving, r.elapsed, 1);
});

test('missing elevation: distance only, with a warning', () => {
  const pts = trackFromProfile(() => null, 2, 50);
  const r = S.analyse(pts);
  assert.equal(r.hasEle, false); assert.ok(r.distance > 1900); assert.ok(r.warnings.length > 0);
});

test('partly missing elevation is reported', () => {
  const pts = trackFromProfile(d => d, 2, 50); pts[3].ele = null;
  const r = S.analyse(pts);
  assert.ok(r.hasEle); assert.ok(r.warnings.some(w => /lack elevation/.test(w)));
});

test('a stopped device (duplicate positions) does not break the profile', () => {
  const pts = trackFromProfile(d => d * 0.05, 3, 25);
  const dup = []; pts.forEach((p, i) => { dup.push(p); if (i % 5 === 0) dup.push({ ...p, t: p.t + 1000 }); });
  const r = S.analyse(dup);
  assert.ok(r.hasEle); near(r.distance, 3000, 5); near(r.gain, 150, 6);
});

test('fewer than two points is handled', () => {
  assert.equal(S.analyse([]).distance, 0);
  assert.equal(S.analyse([{ lat: 1, lon: 1, ele: 1, t: null }]).distance, 0);
});

test('the bundled sample parses and finds three climbs with sensible totals', () => {
  const r = S.analyse(S.parseGpx(sample.sampleGpx()).points);
  assert.equal(r.climbs.length, 3);
  near(r.distance, 20000, 100);
  assert.ok(r.rawGain > r.gain + 200, 'noise inflates the raw sum');
  assert.ok(r.gain > 540 && r.gain < 610);
});

test('sensitivity curve is non-increasing', () => {
  const r = S.analyse(S.parseGpx(sample.sampleGpx()).points);
  for (let i = 1; i < r.sensitivity.length; i++) assert.ok(r.sensitivity[i].gain <= r.sensitivity[i - 1].gain + 1e-9);
});

// ---- added after the first mutation run ----
test('parser accepts the exact coordinate limits', () => {
  const r = S.parseGpx('<gpx><trkpt lat="90" lon="180"/><trkpt lat="-90" lon="-180"/><trkpt lat="90.0001" lon="0"/><trkpt lat="0" lon="180.1"/></gpx>');
  assert.equal(r.points.length, 2); assert.equal(r.skipped, 2);
});

test('pivot index is the first point of a flat peak', () => {
  assert.deepEqual(S.pivots([0, 5, 5, 5, 0], 2), [0, 1, 4]);
});

test('with fractional data a floor of 1 m still ignores half-metre wobble', () => {
  assert.deepEqual(S.gainLoss([0, 0.5, 0, 0.5, 0], 1), { gain: 0, loss: 0 });
  assert.deepEqual(S.gainLoss([0, 0.5, 0, 0.5, 0], 0), { gain: 1, loss: 1 });
});

test('a gentle run-out before the top is trimmed from the climb', () => {
  const r = S.analyse(trackFromProfile(d => d < 500 ? 0 : d < 1500 ? (d - 500) * 0.1 : d < 3000 ? 100 + (d - 1500) * 0.003 : 104.5, 4, 10));
  assert.equal(r.climbs.length, 1);
  assert.ok(r.climbs[0].length < 1250, 'length ' + r.climbs[0].length);
  near(r.climbs[0].gain, 100, 8);
});

test('net grade of a split on a steady 5 percent slope is 5', () => {
  const r = S.analyse(trackFromProfile(d => d * 0.05, 3, 20), { noise: 0 });
  for (const s of r.splits) near(s.avgGrade, 5, 0.1);
});

test('a stop and a long gap are not moving time', () => {
  const pts = trackFromProfile(() => 0, 2, 20); // 3 m/s
  const p = pts.map(q => ({ ...q }));
  // after point 20: stand still for 10 steps of 20 s
  for (let i = 21; i < p.length; i++) { p[i].t += 200000; }
  for (let i = 21; i <= 30; i++) { p[i].lat = p[20].lat; p[i].t = p[20].t + (i - 20) * 20000; }
  for (let i = 31; i < p.length; i++) p[i].t = p[30].t + (i - 30) * 6667;
  const r = S.analyse(p);
  assert.ok(r.moving < r.elapsed - 150, `moving ${r.moving} elapsed ${r.elapsed}`);
  // a single 10-minute gap with movement across it
  const q = trackFromProfile(() => 0, 2, 20); q.splice(50, 10); // 200 m in 67 s: fast, but a recording gap
  const r2 = S.analyse(q);
  assert.ok(r2.elapsed - r2.moving > 60, `gap counted as moving: ${r2.elapsed - r2.moving}`);
});

test('the missing-elevation warning names the count', () => {
  const pts = trackFromProfile(d => d, 2, 50); pts[3].ele = null; pts[4].ele = null;
  assert.ok(S.analyse(pts).warnings[0].startsWith('2 points'));
});

test('default settings give the documented sample total', () => {
  const r = S.analyse(S.parseGpx(sample.sampleGpx()).points);
  near(r.gain, 575, 1.5); assert.equal(S.DEFAULTS.dipTol, 10);
  assert.equal(r.profileStep, 10); assert.equal(r.options.medianWindow, 5);
});
