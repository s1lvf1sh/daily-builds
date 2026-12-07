import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/engine.js';

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b} (tol ${tol})`);

test('critical temperature and Onsager closed forms', () => {
  near(E.TC, 2.269185314213022, 1e-12, 'Tc');
  near(E.onsagerE(E.TC), -Math.SQRT2, 1e-6, 'e at Tc is -sqrt 2');
  near(E.onsagerM(2), 0.9113193778, 1e-9, 'm(2)');
  assert.equal(E.onsagerM(E.TC), 0); assert.equal(E.onsagerM(3), 0); assert.equal(E.onsagerM(0), 1);
  near(E.onsagerE(0.3), -2, 1e-4, 'low-T energy');
  near(E.onsagerE(1), -2 + 8 * Math.exp(-8), 3e-4, 'e(1) against the low-temperature series -2 + 8 exp(-8/T)');
  near(E.onsagerE(100), -0.02, 2e-3, 'high-T energy ~ -2/T... small');
  near(E.ellipticK(0), Math.PI / 2, 1e-12, 'K(0)');
});

test('energy counts each bond once and the field term', () => {
  const L = 4, up = E.makeLattice(L, 1);
  assert.equal(E.energy(up, L), -32);
  assert.equal(E.energy(up, L, 0.5), -32 - 8);
  const ck = E.preset('checker', L, null); assert.equal(E.energy(ck, L), 32);
  const one = E.makeLattice(L, 1); one[5] = -1; assert.equal(E.energy(one, L), -32 + 8);
  assert.equal(E.magnetization(one), 14 / 16);
});

test('neighbours wrap around the edges', () => {
  const L = 5, s = E.makeLattice(L, -1); s[0 * L + 4] = 1; s[4 * L + 0] = 1;
  assert.equal(E.nbrSum(s, L, 0, 0), -4 + 4);
  assert.equal(E.nbrSum(s, L, 2, 2), -4);
});

test('zero temperature never raises the energy; a ground state is frozen', () => {
  const rng = E.mulberry32(3), L = 16, s = E.randomLattice(L, rng);
  let prev = E.energy(s, L, 0);
  for (let i = 0; i < 30; i++) { E.sweep(s, L, 0, 0, rng); const e = E.energy(s, L, 0); assert.ok(e <= prev); prev = e; }
  const up = E.makeLattice(L, 1); const before = Array.from(up);
  E.sweep(up, L, 0, 0, rng); assert.deepEqual(Array.from(up), before);
});

test('sampling follows the Boltzmann distribution on a 3x3 grid (all 512 states)', () => {
  const L = 3, T = 3, h = 0.3, rng = E.mulberry32(11), s = E.randomLattice(L, rng);
  const w = new Float64Array(512); let Z = 0;
  const tmp = new Int8Array(9);
  for (let st = 0; st < 512; st++) { for (let i = 0; i < 9; i++) tmp[i] = (st >> i) & 1 ? 1 : -1; w[st] = Math.exp(-E.energy(tmp, L, h) / T); Z += w[st]; }
  const cnt = new Float64Array(512), N = 300000;
  for (let i = 0; i < 100; i++) E.sweep(s, L, T, h, rng);
  for (let k = 0; k < N; k++) { E.sweep(s, L, T, h, rng); let st = 0; for (let i = 0; i < 9; i++) if (s[i] > 0) st |= 1 << i; cnt[st]++; }
  let tv = 0; for (let st = 0; st < 512; st++) tv += Math.abs(cnt[st] / N - w[st] / Z) / 2;
  assert.ok(tv < 0.012, `total variation distance ${tv}`);
});

test('a 4x4 grid matches its exact enumeration', () => {
  const L = 4, rng = E.mulberry32(5);
  for (const [T, h] of [[2.5, 0], [1.5, 0], [3, 0.4]]) {
    const ex = E.exactSmall(L, T, h), s = E.randomLattice(L, rng);
    const r = E.measure(s, L, T, h, rng, 500, 60000);
    near(r.e, ex.e, 0.02, `e at T=${T} h=${h}`);
    near(r.absM, ex.absM, 0.02, `|m| at T=${T} h=${h}`);
    if (h) near(r.m, ex.m, 0.02, `m at T=${T} h=${h}`);
  }
});

test('exact enumeration: known limits', () => {
  const lo = E.exactSmall(4, 0.2, 0); near(lo.e, -2, 1e-3, 'ground-state energy'); near(lo.absM, 1, 1e-3, '|m|=1');
  const hi = E.exactSmall(4, 1000, 0); near(hi.e, 0, 0.01, 'hot energy');
  assert.ok(Math.abs(E.exactSmall(3, 2, 0).m) < 1e-12, 'no field, symmetric: m=0');
  assert.ok(E.exactSmall(3, 2, 0.5).m > 0);
  assert.throws(() => E.exactSmall(5, 2));
});

test('a larger grid reproduces Onsager away from the critical point', () => {
  const L = 32, rng = E.mulberry32(21);
  let s = E.makeLattice(L, 1), r = E.measure(s, L, 1.5, 0, rng, 200, 300);
  near(r.absM, E.onsagerM(1.5), 0.01, '|m| at 1.5'); near(r.e, E.onsagerE(1.5), 0.01, 'e at 1.5');
  s = E.randomLattice(L, rng); r = E.measure(s, L, 3.5, 0, rng, 200, 300);
  near(r.e, E.onsagerE(3.5), 0.02, 'e at 3.5'); assert.ok(r.absM < 0.15, 'disordered above Tc');
  s = E.makeLattice(L, 1); r = E.measure(s, L, 2.0, 0, rng, 300, 500);
  near(r.absM, E.onsagerM(2.0), 0.03, '|m| at 2.0'); near(r.e, E.onsagerE(2.0), 0.02, 'e at 2.0');
});

test('a field pulls the magnets its way', () => {
  const L = 16, rng = E.mulberry32(8);
  let s = E.randomLattice(L, rng); assert.ok(E.measure(s, L, 3, 1, rng, 100, 100).m > 0.8);
  s = E.randomLattice(L, rng); assert.ok(E.measure(s, L, 3, -1, rng, 100, 100).m < -0.8);
});

test('brush paints a round patch, wraps, and heat is random', () => {
  const L = 16, s = E.makeLattice(L, -1), rng = E.mulberry32(2);
  const n = E.paint(s, L, 8, 8, 2, 'up', rng);
  assert.ok(n >= 13 && n <= 21, 'about a disc of radius 2: ' + n);
  assert.equal(s[8 * L + 8], 1); assert.equal(s[8 * L + 12], -1);
  const w = E.makeLattice(L, -1); E.paint(w, L, 0, 0, 1, 'up', rng);
  assert.equal(w[0], 1); assert.equal(w[15], 1); assert.equal(w[15 * L], 1);
  const h = E.makeLattice(L, 1); E.paint(h, L, 8, 8, 3, 'heat', rng);
  const mixed = new Set(Array.from(h)); assert.equal(mixed.size, 2);
  const d = E.makeLattice(L, 1); E.paint(d, L, 8, 8, 2, 'down', rng); assert.equal(d[8 * L + 8], -1);
});

test('presets and determinism', () => {
  const L = 8;
  assert.equal(E.magnetization(E.preset('up', L)), 1); assert.equal(E.magnetization(E.preset('down', L)), -1);
  assert.equal(E.magnetization(E.preset('checker', L)), 0);
  assert.equal(E.magnetization(E.preset('stripes', L)), 0);
  const d = E.preset('disc', 32); const m = E.magnetization(d); assert.ok(m > 0.25 && m < 0.35, 'disc (1 - 2 pi/9 = 0.30): ' + m);
  assert.throws(() => E.preset('nope', L));
  const a = E.randomLattice(L, E.mulberry32(9)), b = E.randomLattice(L, E.mulberry32(9));
  assert.deepEqual(Array.from(a), Array.from(b));
  const r1 = E.mulberry32(4), r2 = E.mulberry32(4); for (let i = 0; i < 100; i++) assert.equal(r1(), r2());
  const x = E.mulberry32(1)(); assert.ok(x >= 0 && x < 1);
});

test('measure discards the burn-in: a hot run from an ordered start reports the hot state', () => {
  const L = 32, rng = E.mulberry32(6), s = E.makeLattice(L, 1);
  const r = E.measure(s, L, 4, 0, rng, 100, 5);
  assert.ok(r.absM < 0.2, 'absM ' + r.absM);
  near(r.e, E.onsagerE(4), 0.05, 'e at T=4 after burn-in');
});
