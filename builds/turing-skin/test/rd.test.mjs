// Run: node --test test/rd.test.mjs   (the oracle test needs python3)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import * as R from '../src/rd.js';

const here = fileURLToPath(new URL('.', import.meta.url));

function noisy(s, seed, amp = 0.3) { // noise everywhere
  const rnd = R.mulberry32(seed);
  for (let i = 0; i < s.u.length; i++) { s.v[i] = amp * rnd(); s.u[i] = 1 - amp * rnd(); }
}
function blob(s, seed, size) { // an uneven, noisy patch on an empty dish, so the pattern keeps living
  const rnd = R.mulberry32(seed);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y + 8) * s.w + x + 8; s.u[i] = 0.5 + 0.1 * rnd(); s.v[i] = 0.25 + 0.1 * rnd(); }
}

test('the empty dish (u=1, v=0) is a fixed point for every preset', () => {
  for (const p of R.PRESETS) {
    const s = R.createSim(20, 20, p.f, p.k);
    R.step(s, 200);
    assert.ok(s.u.every((x) => x === 1) && s.v.every((x) => x === 0), p.id);
  }
});

test('with no feed or kill, u + v is conserved on the torus', () => {
  const s = R.createSim(24, 18, 0, 0);
  noisy(s, 5);
  const total = () => s.u.reduce((a, b) => a + b, 0) + s.v.reduce((a, b) => a + b, 0);
  const t0 = total();
  R.step(s, 500);
  assert.ok(Math.abs(total() - t0) < 1e-9, `drift ${total() - t0}`);
  assert.ok(s.v.every((x) => x >= 0));
});

test('the analytic fixed points make the reaction terms vanish, and a uniform dish sits on them', () => {
  for (const [f, k] of [[0.03, 0.055], [0.074, 0.062], [0.02, 0.05]]) {
    for (const { u, v } of R.fixedPoints(f, k)) {
      assert.ok(Math.abs(f * (1 - u) - u * v * v) < 1e-12, 'u equation');
      assert.ok(Math.abs(u * v * v - (f + k) * v) < 1e-12, 'v equation');
      const s = R.createSim(8, 8, f, k);
      s.u.fill(u); s.v.fill(v);
      R.step(s, 60);
      assert.ok(Math.abs(s.u[10] - u) < 1e-9 && Math.abs(s.v[10] - v) < 1e-9);
    }
  }
  assert.equal(R.fixedPoints(0.03, 0.065).length, 1); // f < 4(f+k)^2: only the empty state exists
});

// Fourier amplitude of one mode (m, n) of a field.
function amp(field, w, h, m, n) {
  let a = 0, b = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const ph = 2 * Math.PI * (m * x / w + n * y / h);
    a += field[y * w + x] * Math.cos(ph); b -= field[y * w + x] * Math.sin(ph);
  }
  return Math.hypot(a, b) / (w * h);
}

test('linear stability theory: measured growth of each Fourier mode matches the dispersion relation', () => {
  const f = 0.074, k = 0.062, W = 64, H = 64;
  const fp = R.fixedPoints(f, k)[1]; // the upper non-trivial state, Turing unstable for these rates
  const J = R.jacobian(f, k, fp.u, fp.v);
  const s = R.createSim(W, H, f, k);
  const rnd = R.mulberry32(11);
  for (let i = 0; i < W * H; i++) { s.u[i] = fp.u + 1e-7 * (rnd() - 0.5); s.v[i] = fp.v + 1e-7 * (rnd() - 0.5); }
  const dv = () => Float64Array.from(s.v, (x) => x - fp.v);
  const modes = [[2, 0], [3, 0], [4, 0], [5, 0], [6, 0], [4, 3], [3, 4], [0, 5], [7, 0], [8, 0], [10, 0], [12, 0]];
  R.step(s, 150);
  const a1 = modes.map(([m, n]) => amp(dv(), W, H, m, n));
  R.step(s, 150);
  const a2 = modes.map(([m, n]) => amp(dv(), W, H, m, n));
  let fastest = -1, fastestPred = -Infinity, fastestMeas = -Infinity, signs = 0;
  modes.forEach(([m, n], i) => {
    const q = R.lapEig(m, n, W, H);
    const pred = Math.log(R.amplification(J, q));
    const meas = Math.log(a2[i] / a1[i]) / 150;
    assert.ok(Math.abs(meas - pred) < 0.0015, `mode (${m},${n}): measured ${meas.toFixed(5)} vs predicted ${pred.toFixed(5)}`);
    if ((meas > 0) === (pred > 0)) signs++;
    if (pred > fastestPred) { fastestPred = pred; fastest = i; }
    if (meas > fastestMeas) fastestMeas = meas;
  });
  assert.equal(signs, modes.length, 'every mode grows or decays as predicted');
  assert.ok(fastestPred > 0.01, 'there really is a growing band');
  assert.ok(Math.abs(fastestMeas - fastestPred) < 0.0015, 'the fastest mode grows at the predicted rate');
  assert.ok(modes[fastest][0] >= 4 && modes[fastest][0] <= 6 || modes[fastest][1] >= 4, 'fastest mode is near 2*pi/12.8');
});

test('agrees digit for digit with an independent Python integrator (3 parameter sets, 300 steps)', () => {
  for (const [f, k, seed] of [[0.035, 0.065, 1], [0.058, 0.0615, 2], [0.029, 0.057, 3]]) {
    const s = R.createSim(32, 32, f, k);
    blob(s, seed, 12);
    const input = JSON.stringify({ w: s.w, h: s.h, f, k, du: s.du, dv: s.dv, steps: 300, u: Array.from(s.u), v: Array.from(s.v) });
    const out = JSON.parse(execFileSync('python3', ['-I', here + 'oracle.py'], { input, maxBuffer: 1 << 26 }).toString());
    R.step(s, 300);
    let worst = 0, exact = 0;
    for (let i = 0; i < s.u.length; i++) {
      worst = Math.max(worst, Math.abs(out.u[i] - s.u[i]), Math.abs(out.v[i] - s.v[i]));
      if (out.u[i] === s.u[i] && out.v[i] === s.v[i]) exact++;
    }
    assert.ok(worst < 1e-12, `f=${f}: worst difference ${worst}`);
    assert.ok(Math.max(...s.v) > 0.2 && s.v.filter((x) => x > 0.15).length > 10, 'the run did something');
    console.log(`  f=${f} k=${k}: max |JS - Python| = ${worst.toExponential(1)}, ${exact}/${s.u.length} cells bit-identical`);
  }
});

test('the oracle test can fail: a perturbed rate constant is caught', () => {
  const s = R.createSim(32, 32, 0.035, 0.065);
  blob(s, 1, 12);
  const input = JSON.stringify({ w: 32, h: 32, f: 0.0351, k: 0.065, du: s.du, dv: s.dv, steps: 300, u: Array.from(s.u), v: Array.from(s.v) });
  const out = JSON.parse(execFileSync('python3', ['-I', here + 'oracle.py'], { input }).toString());
  R.step(s, 300);
  let worst = 0;
  for (let i = 0; i < s.u.length; i++) worst = Math.max(worst, Math.abs(out.v[i] - s.v[i]));
  assert.ok(worst > 1e-4, `a 0.3% change in f moved the result only ${worst}`);
});

test('translation invariance: shifting the start shifts the result exactly', () => {
  const W = 24, H = 20, dx = 7, dy = 5;
  const a = R.createSim(W, H, 0.035, 0.065), b = R.createSim(W, H, 0.035, 0.065);
  noisy(a, 9, 0.4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = ((y + dy) % H) * W + ((x + dx) % W);
    b.u[j] = a.u[y * W + x]; b.v[j] = a.v[y * W + x];
  }
  R.step(a, 150); R.step(b, 150);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const j = ((y + dy) % H) * W + ((x + dx) % W);
    assert.equal(b.v[j], a.v[y * W + x]);
  }
});

test('feature size: a sinusoid of known wavelength is measured exactly; blobs and flat fields give null', () => {
  const W = 64, H = 64;
  for (const len of [8, 16, 32 / 3 * 1]) {
    const f = new Float64Array(W * H);
    const kx = len === 16 ? 4 : len === 8 ? 8 : 6; // cycles across 64 cells
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) f[y * W + x] = 0.2 + 0.1 * Math.cos(2 * Math.PI * kx * x / W + 0.7);
    assert.ok(Math.abs(R.dominantWavelength(f, W, H) - W / kx) < 1e-9);
  }
  const diag = new Float64Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) diag[y * W + x] = Math.sin(2 * Math.PI * (4 * x + 3 * y) / W);
  assert.ok(Math.abs(R.dominantWavelength(diag, W, H) - W / 5) < 1e-9); // |(4,3)| = 5
  assert.equal(R.dominantWavelength(new Float64Array(W * H).fill(0.3), W, H), null);
  const blob = new Float64Array(W * H);
  for (let y = 24; y < 40; y++) for (let x = 24; x < 40; x++) blob[y * W + x] = 1;
  assert.equal(R.dominantWavelength(blob, W, H), null);
});

test('brush: adds a disc, wraps around the edges, and erase restores the empty state', () => {
  const s = R.createSim(32, 32, 0.035, 0.065);
  R.brush(s, 0, 0, 3, 'add');
  assert.equal(s.v[0], 0.25);
  assert.equal(s.v[31 * 32 + 31], 0.25); // wrapped to the opposite corner
  assert.equal(s.u[0], 0.5);
  assert.equal(s.v[10 * 32 + 10], 0);
  const n = s.v.filter((x) => x > 0).length;
  assert.ok(n >= 25 && n <= 37, `disc of radius 3 has ${n} cells`);
  R.brush(s, 0, 0, 3, 'erase');
  assert.ok(s.v.every((x) => x === 0) && s.u.every((x) => x === 1));
});

test('presets: from a small seed every preset forms a lasting, finite pattern (and the dish is empty before)', () => {
  for (const p of R.PRESETS) {
    const s = R.createSim(96, 96, p.f, p.k);
    assert.equal(R.classify(s), 'empty');
    R.seedCentre(s, 3, 24);
    R.step(s, 3000);
    assert.equal(R.classify(s), 'patterned', `${p.id}: ${JSON.stringify(R.stats(s))}`);
    assert.ok(s.v.every((x) => x >= 0 && x < 1) && s.u.every((x) => x >= 0 && x <= 1.0000001), `${p.id} stays in range`);
  }
});

test('the same seed gives the same dish; different seeds differ', () => {
  const run = (seed) => { const s = R.createSim(48, 48, 0.0367, 0.0649); R.seedCentre(s, seed, 16); R.step(s, 1200); return Array.from(s.v); };
  assert.deepEqual(run(4), run(4));
  assert.notDeepEqual(run(4), run(5));
});

test('classify names the states from numbers alone', () => {
  const s = R.createSim(10, 10, 0.03, 0.06);
  assert.equal(R.classify(s), 'empty');
  s.v.fill(0.05); assert.equal(R.classify(s), 'fading');
  s.v.fill(0.3); assert.equal(R.classify(s), 'flooded');
  s.v.fill(0); s.v[3] = 0.3; assert.equal(R.classify(s), 'patterned');
  s.v[4] = NaN; assert.equal(R.classify(s), 'broken');
});

test('lapEig on a non-square torus uses the right side for each direction', () => {
  assert.ok(Math.abs(R.lapEig(0, 1, 8, 16) - (2 - 2 * Math.cos(2 * Math.PI / 16))) < 1e-15);
  assert.ok(Math.abs(R.lapEig(1, 0, 8, 16) - (2 - 2 * Math.cos(2 * Math.PI / 8))) < 1e-15);
  assert.equal(R.lapEig(0, 0, 8, 16), 0);
});

test('seedCentre fills exactly a size x size square in the middle', () => {
  const s = R.createSim(40, 30, 0.035, 0.065);
  R.seedCentre(s, 2, 10);
  let n = 0, xmin = 99, xmax = -1, ymin = 99, ymax = -1;
  for (let i = 0; i < s.v.length; i++) if (s.v[i] > 0) { n++; const x = i % 40, y = (i / 40) | 0; xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymin = Math.min(ymin, y); ymax = Math.max(ymax, y); }
  assert.deepEqual([n, xmin, xmax, ymin, ymax], [100, 15, 24, 10, 19]);
});

test('a dying dish decays to exact zeros (no slow denormal floats)', () => {
  const s = R.createSim(24, 24, 0.07, 0.062);
  R.brush(s, 12, 12, 2);
  R.step(s, 6000);
  assert.ok(s.v.every((x) => x === 0), 'V should be flushed to exactly 0');
});
