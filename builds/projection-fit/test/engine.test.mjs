// Run: node --test test/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROJECTIONS, PRESETS, byId, distortionAt, paramsFor, rank, score, sampleRegion, normRegion, wrap, rad, deg, destination, project } from '../src/proj.js';

const near = (x, y, tol, msg) => assert.ok(Math.abs(x - y) <= tol, `${msg || ''} ${x} vs ${y}`);
const P0 = { phi0: rad(40), phi1: rad(30), phi2: rad(50) };

test('Mercator: scale is sec(latitude) in every direction, so shapes are exact', () => {
  for (const lat of [0, 20, 45, 60, 80]) {
    const d = distortionAt(byId('mercator'), rad(30), rad(lat), P0);
    near(d.a, 1 / Math.cos(rad(lat)), 1e-6); near(d.b, d.a, 1e-6); near(d.omega, 0, 1e-6);
  }
});

test('equirectangular: meridian scale is 1, parallel scale is sec(lat)', () => {
  const d = distortionAt(byId('equirect'), 0.3, rad(60), P0);
  near(d.a, 2, 1e-6); near(d.b, 1, 1e-6);
});

test('equal-area projections keep a*b constant; conformal ones keep a = b', () => {
  const pts = [[0, 0], [0.4, 0.6], [-0.8, -0.3], [1.2, 0.9], [-1.5, 0.2]];
  const eq = ['cea', 'sinusoidal', 'mollweide', 'equalearth', 'albers', 'laea'], conf = ['mercator', 'tmerc', 'lcc', 'stereo'];
  for (const id of eq) { const v = pts.map(([l, f]) => { const d = distortionAt(byId(id), l, f, P0); return d.a * d.b; }); for (const x of v) near(x / v[0], 1, 2e-4, id); }
  for (const id of conf) for (const [l, f] of pts) { const d = distortionAt(byId(id), l, f, P0); near(d.a / d.b, 1, 2e-4, id); }
});

test('azimuthal equidistant: distance from the centre is true', () => {
  const p = { phi0: rad(10), phi1: 0, phi2: 0 };
  const out = project(byId('aeqd'), 0, 10, { ...p, lam0: 0 });
  near(out[0], 0, 1e-12); near(out[1], 0, 1e-12);
  const [lo, la] = destination(0, 10, 1.0, rad(40));
  const q = project(byId('aeqd'), lo, la, { ...p, lam0: 0 });
  near(Math.hypot(q[0], q[1]), rad(40), 1e-9);
});

test('published shapes: Mollweide is 2:1, Equal Earth 2.05:1, Winkel tripel 1.637:1', () => {
  const ratio = (id) => { const w = byId(id).f(Math.PI, 0, P0)[0], h = byId(id).f(0, Math.PI / 2, P0)[1]; return w / h; };
  near(ratio('mollweide'), 2, 1e-9); near(ratio('equalearth'), 2.05, 0.005); near(ratio('winkel'), 1.637, 0.001);
});

test('a projection that cannot show a region is left out of the ranking, not scored', () => {
  const r = rank({ w: -180, s: -85, e: 180, n: 85 });
  const gone = r.unavailable.map((o) => o.proj.id);
  for (const id of ['mercator', 'lcc', 'stereo']) assert.ok(gone.includes(id), id);
  assert.ok(r.ranked.every((o) => o.s.ok && isFinite(o.s.balanced)));
  assert.equal(r.ranked.length + r.unavailable.length, PROJECTIONS.length);
});

test('conic projections refuse a region on the equator (cone too flat)', () => {
  const r = rank({ w: 95, s: -11, e: 141, n: 6 });
  assert.deepEqual(r.unavailable.map((o) => o.proj.id).sort(), ['albers', 'eqdconic', 'lcc']);
});

test('the winner makes sense for textbook regions', () => {
  const top = (reg, crit) => rank(reg, crit).ranked[0].proj;
  const usa = PRESETS.find((p) => p.name.startsWith('Contiguous'));
  assert.ok(['lcc', 'albers', 'eqdconic'].includes(top(usa, 'balanced').id), 'USA wants a conic');
  const chile = PRESETS.find((p) => p.name.startsWith('Chile'));
  assert.ok(['tmerc', 'mercator'].includes(top(chile, 'shape').id) || rank(chile, 'shape').ranked[0].s.shape < 0.01);
});

test('scores do not depend on where on the globe a region sits in longitude, or on which side of the equator', () => {
  const base = { w: 10, s: 20, e: 60, n: 55 };
  const a = rank(base).ranked.map((o) => [o.proj.id, o.s.balanced]);
  const shifted = rank({ w: 10 + 137, s: 20, e: 60 + 137, n: 55 }).ranked.map((o) => [o.proj.id, o.s.balanced]);
  const mirror = rank({ w: 10, s: -55, e: 60, n: -20 }).ranked.map((o) => [o.proj.id, o.s.balanced]);
  assert.deepEqual(a.map((x) => x[0]), shifted.map((x) => x[0]));
  assert.deepEqual(a.map((x) => x[0]), mirror.map((x) => x[0]));
  a.forEach(([id, v], i) => { near(v, shifted[i][1], 1e-9, id); near(v, mirror[i][1], 1e-9, id); });
});

test('a region crossing the antimeridian scores the same as its twin elsewhere', () => {
  const x = rank({ w: 160, s: 50, e: -130, n: 72 }).ranked.map((o) => [o.proj.id, o.s.balanced]);
  const y = rank({ w: 0, s: 50, e: 70, n: 72 }).ranked.map((o) => [o.proj.id, o.s.balanced]);
  assert.deepEqual(x.map((v) => v[0]), y.map((v) => v[0]));
  x.forEach(([id, v], i) => near(v, y[i][1], 1e-9, id));
  const reg = normRegion({ w: 160, s: 50, e: -130, n: 72 });
  assert.equal(reg.span, 70);
});

test('a shrinking region has shrinking distortion for every projection (distortion is local)', () => {
  for (const proj of PROJECTIONS) {
    const big = score(proj, { w: 5, s: 30, e: 45, n: 60 }), small = score(proj, { w: 24, s: 44, e: 26, n: 46 });
    if (!big.ok || !small.ok) continue;
    assert.ok(small.balanced < big.balanced, proj.id);
  }
});

test('region helpers', () => {
  near(wrap(Math.PI * 3), Math.PI, 1e-12); near(wrap(-Math.PI), Math.PI, 1e-12);
  const p = paramsFor({ w: 160, s: 50, e: -130, n: 72 });
  near(deg(p.lam0), 195, 1e-9); near(deg(p.phi0), 61, 1e-9);
  near(deg(p.phi1), 50 + 22 / 6, 1e-9); near(deg(p.phi2), 72 - 22 / 6, 1e-9);
  assert.equal(sampleRegion({ w: 0, s: 0, e: 10, n: 10 }).length, 169);
});

test('destination() is a great-circle step of the requested length', () => {
  const [lo, la] = destination(10, 20, 0.7, rad(5));
  const c = Math.sin(rad(20)) * Math.sin(rad(la)) + Math.cos(rad(20)) * Math.cos(rad(la)) * Math.cos(rad(lo - 10));
  near(Math.acos(c), rad(5), 1e-9);
});

test('ties in the chosen criterion are broken by the balanced score', () => {
  const order = rank({ w: -76, s: -56, e: -66, n: -17 }, 'shape').ranked.filter((o) => o.s.shape < 1e-4).map((o) => o.s.balanced);
  assert.deepEqual(order, [...order].sort((p, q) => p - q));
});
