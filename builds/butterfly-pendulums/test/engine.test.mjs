import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const P = require('../src/engine.js');
const O = JSON.parse(fs.readFileSync(new URL('./oracle.json', import.meta.url)));

test('trajectories match the Hamiltonian oracle', () => {
  let worst = 0;
  for (const c of O.traj) {
    const s = Float64Array.from(c.state); P.advance(s, c.T, 0.002);
    for (let i = 0; i < 4; i++) worst = Math.max(worst, Math.abs(s[i] - c.end[i]));
  }
  assert.ok(worst < 1e-6, 'worst difference ' + worst);
});

test('energy is conserved on a regular and a chaotic orbit', () => {
  for (const st of [[0.3, 0.2, 0, 0], [2.5, 2.0, 0, 0]]) {
    const s = Float64Array.from(st), e0 = P.energy(s);
    P.advance(s, 20, 0.002);
    assert.ok(Math.abs(P.energy(s) - e0) < 1e-5, 'drift ' + (P.energy(s) - e0));
  }
});

test('energy matches the oracle Hamiltonian', () => {
  for (const c of O.traj) {
    const s = Float64Array.from(c.state);
    assert.ok(Math.abs(P.energy(s) - c.H0) < 1e-9);
  }
});

test('small-angle normal-mode periods', () => {
  for (const m of O.modes) {
    const s = new Float64Array([1e-3, 1e-3 * m.ratio, 0, 0]);
    let t = 0, prev = s[0], zs = [];
    while (zs.length < 3 && t < 20) { P.step(s, 1e-4); t += 1e-4; if (prev > 0 && s[0] <= 0) zs.push(t); prev = s[0]; }
    const per = zs[2] - zs[1];
    assert.ok(Math.abs(per - m.period) < 2e-3, per + ' vs ' + m.period);
    assert.ok(Math.abs(m.measured - m.period) < 2e-3);
  }
});

test('butterfly: separation of nearby pairs matches the oracle', () => {
  for (const p of O.pairs) {
    const a = Float64Array.from(p.a), b = Float64Array.from(p.b);
    P.advance(a, p.T, 0.002); P.advance(b, p.T, 0.002);
    const sep = P.separation(a, b);
    assert.ok(Math.abs(sep - p.sep) / p.sep < 1e-3, sep + ' vs ' + p.sep);
  }
});

test('flip map agrees with the oracle', () => {
  const m = O.map; let flipMismatch = 0, timeMismatch = 0, both = 0;
  for (const c of m.cells) {
    const f = P.flipTime(c.t1, c.t2, m.tmax, 0.005);
    const ef = isFinite(f), of = c.flip !== null;
    if (ef !== of) { flipMismatch++; continue; }
    if (ef) { both++; if (Math.abs(f - c.flip) > 0.02) timeMismatch++; }
  }
  assert.ok(flipMismatch <= 2, 'classification mismatches ' + flipMismatch);
  assert.ok(timeMismatch <= 2, 'time mismatches ' + timeMismatch + ' of ' + both);
  console.log('map: classification mismatches', flipMismatch, 'time mismatches', timeMismatch, 'of', both);
});

test('flip map has the known structure: hanging straight down never flips; high-energy cells flip', () => {
  assert.equal(P.flipTime(0.01, 0.01, 8, 0.005), Infinity);
  assert.equal(P.flipTime(0.5, -0.5, 8, 0.005), Infinity); // energy too low to reach the top
  assert.ok(isFinite(P.flipTime(3.0, 3.0, 8, 0.005)));
});

test('growthRate recovers a known exponent and rejects sparse data', () => {
  const t = [], s = [];
  for (let i = 0; i < 50; i++) { t.push(i * 0.1); s.push(1e-6 * Math.exp(1.7 * i * 0.1)); }
  assert.ok(Math.abs(P.growthRate(t, s, 1e-9, 1) - 1.7) < 1e-9);
  assert.equal(P.growthRate([0, 1], [1e-6, 1e-5], 1e-9, 1), null);
});

test('fan: symmetric spacing, count and separation wrap', () => {
  const f = P.makeFan(5, 1, 2, 0.01);
  assert.equal(f.length, 20);
  assert.ok(Math.abs(f[0] - 0.98) < 1e-12 && Math.abs(f[16] - 1.02) < 1e-12 && f[1] === 2);
  assert.ok(Math.abs(P.wrap(3 * Math.PI) + Math.PI) < 1e-9 || Math.abs(Math.abs(P.wrap(3 * Math.PI)) - Math.PI) < 1e-9);
  assert.ok(P.separation([Math.PI - 0.01, 0, 0, 0], [-Math.PI + 0.01, 0, 0, 0]) < 0.03);
});

test('stepFan equals stepping each pendulum alone', () => {
  const f = P.makeFan(3, 2, 1, 0.1), g = Float64Array.from(f);
  P.stepFan(f, 0.01);
  for (let i = 0; i < 3; i++) { const s = g.slice(4 * i, 4 * i + 4); P.step(s, 0.01); for (let k = 0; k < 4; k++) assert.equal(f[4 * i + k], s[k]); }
});

test('advance splits T into steps no larger than dt', () => {
  const a = new Float64Array([1, 0.5, 0.2, 0]), b = Float64Array.from(a);
  P.advance(a, 0.01, 0.0075);          // must use two steps of 0.005
  P.step(b, 0.005); P.step(b, 0.005);
  for (let i = 0; i < 4; i++) assert.ok(Math.abs(a[i] - b[i]) < 1e-15);
});

test('flipTime returns the end of the first step where an arm is over the top', () => {
  for (const [t1, t2] of [[2.9, 2.9], [3.0, -2.5], [-2.8, 3.0]]) {
    const dt = 0.01, f = P.flipTime(t1, t2, 10, dt);
    assert.ok(isFinite(f));
    const s = new Float64Array([t1, t2, 0, 0]); const n = Math.round(f / dt);
    for (let i = 0; i < n - 1; i++) P.step(s, dt);
    assert.ok(Math.abs(s[0]) <= Math.PI && Math.abs(s[1]) <= Math.PI, 'already over before returned step');
    P.step(s, dt);
    assert.ok(Math.abs(s[0]) > Math.PI || Math.abs(s[1]) > Math.PI, 'not over at returned time');
  }
});

test('bob positions: straight down and horizontal', () => {
  const d = P.bobs([0, 0, 0, 0]); assert.deepEqual(d.map(x => Math.round(x * 1e9) / 1e9), [0, -1, 0, -2]);
  const h = P.bobs([Math.PI / 2, Math.PI / 2, 0, 0]); assert.ok(Math.abs(h[0] - 1) < 1e-12 && Math.abs(h[1]) < 1e-12 && Math.abs(h[2] - 2) < 1e-12);
});

test('wrap maps into (-pi, pi]', () => {
  assert.ok(Math.abs(P.wrap(-4) - (2 * Math.PI - 4)) < 1e-12);
  assert.ok(Math.abs(P.wrap(7) - (7 - 2 * Math.PI)) < 1e-12);
  assert.ok(Math.abs(P.wrap(0.3) - 0.3) < 1e-12);
});

test('growthRate ignores samples outside the stated range', () => {
  const t = [], s = [];
  for (let i = 0; i < 40; i++) { t.push(i); s.push(Math.exp(0.5 * i) * 1e-8); }   // true slope 0.5 until it saturates
  for (let i = 40; i < 60; i++) { t.push(i); s.push(10); }                         // saturated, above hi
  s[0] = 1e-12; s[1] = 1e-12; s[2] = 1e-12;                                        // junk below lo
  const r = P.growthRate(t, s, 1e-8 * 2, 1);
  assert.ok(Math.abs(r - 0.5) < 1e-9, 'slope ' + r);
});

test('flipColor: never-flipping is dark, quick flips are bright and differ from slow ones', () => {
  const dark = P.flipColor(Infinity, 10), q = P.flipColor(0.5, 10), sl = P.flipColor(9, 10);
  assert.ok(dark[0] + dark[1] + dark[2] < 100);
  assert.ok(q[0] + q[1] + q[2] > 250);
  assert.notDeepEqual(q, sl);
});
