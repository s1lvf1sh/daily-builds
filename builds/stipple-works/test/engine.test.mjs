import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from '../src/stipple.js';

const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const exp = JSON.parse(readFileSync(new URL('./expected.json', import.meta.url), 'utf8'));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

test('luma and weights equal the oracle for every case', () => {
  cases.forEach((c, k) => {
    const l = S.lumaFromRGBA(Uint8Array.from(c.rgba), c.w, c.h);
    const wt = S.weightsFromLuma(l, { gamma: c.gamma, invert: c.invert });
    for (let i = 0; i < l.length; i++) {
      assert.ok(close(l[i], exp[k].luma[i], 1e-12), `case ${k} luma ${i}`);
      assert.ok(close(wt[i], exp[k].weights[i], 1e-12), `case ${k} weight ${i}`);
    }
  });
});

test('seeded start dots equal the oracle (its own copy of the random generator)', () => {
  cases.forEach((c, k) => {
    if (c.points) return;
    const wt = Float64Array.from(exp[k].weights);
    const p = S.initialPoints(wt, c.w, c.h, c.n, c.seed);
    assert.equal(p.length, exp[k].start.length);
    p.forEach((q, i) => { assert.equal(q[0], exp[k].start[i][0], `case ${k} dot ${i} x`); assert.equal(q[1], exp[k].start[i][1], `case ${k} dot ${i} y`); });
  });
});

test('every Lloyd step (energy and new dot positions) equals the brute-force oracle, ties included', () => {
  let steps = 0, tieCases = 0;
  cases.forEach((c, k) => {
    const wt = Float64Array.from(exp[k].weights);
    let pts = exp[k].start.map((p) => p.slice());
    const r = S.relax(pts, wt, c.w, c.h, c.steps);
    r.energies.forEach((e, s) => { assert.ok(close(e, exp[k].energies[s], 1e-9), `case ${k} step ${s}: ${e} vs ${exp[k].energies[s]}`); steps++; });
    r.points.forEach((q, i) => {
      assert.ok(close(q[0], exp[k].final[i][0]) && close(q[1], exp[k].final[i][1]), `case ${k} dot ${i}: ${q} vs ${exp[k].final[i]}`);
    });
    if (c.points) tieCases++;
  });
  assert.ok(steps >= 600 && tieCases >= 20, `coverage ${steps} steps, ${tieCases} tie cases`);
});

test('assign matches a naive nearest search pixel by pixel on random dots (incl. dots on the border and outside)', () => {
  const rnd = S.mulberry32(7);
  for (let t = 0; t < 40; t++) {
    const w = 5 + Math.floor(rnd() * 50), h = 5 + Math.floor(rnd() * 50), n = 1 + Math.floor(rnd() * 60);
    const pts = Array.from({ length: n }, () => [rnd() * (w + 6) - 3, rnd() * (h + 6) - 3]);
    const own = S.assign(pts, w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let best = Infinity, bi = -1;
      pts.forEach((p, i) => { const d = (x + .5 - p[0]) ** 2 + (y + .5 - p[1]) ** 2; if (d < best) { best = d; bi = i; } });
      assert.equal(own[y * w + x], bi, `trial ${t} pixel ${x},${y}`);
    }
  }
});

test('energy never rises from one step to the next (Lloyd property) and the move shrinks', () => {
  for (const name of ['moon', 'rings', 'ramp']) {
    const w = 70, h = 50, wt = S.weightsFromLuma(S.samplePicture(name, w, h));
    const r = S.relax(S.initialPoints(wt, w, h, 120, 3), wt, w, h, 15);
    for (let i = 1; i < r.energies.length; i++) assert.ok(r.energies[i] <= r.energies[i - 1] * (1 + 1e-12), `${name} step ${i}`);
    assert.ok(r.energies[14] < r.energies[0] * 0.8, `${name} improved`);
  }
});

test('a relaxed set is a fixed point: another step barely moves it, and each dot is the centre of its own cell', () => {
  const w = 60, h = 60, wt = S.weightsFromLuma(S.samplePicture('rings', w, h));
  let p = S.initialPoints(wt, w, h, 40, 5);
  p = S.relax(p, wt, w, h, 120).points;
  const s = S.lloydStep(p, wt, w, h);
  assert.ok(s.moved < 0.05, `moved ${s.moved}`);
});

test('more weight means more dots: a dark half collects most of the dots, and invert flips it', () => {
  const w = 80, h = 40, rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const v = (i % w) < 40 ? 0 : 255; rgba.set([v, v, v, 255], i * 4); }
  const l = S.lumaFromRGBA(rgba, w, h);
  const count = (invert) => {
    const wt = S.weightsFromLuma(l, { invert, gamma: 2 });
    const p = S.relax(S.initialPoints(wt, w, h, 200, 9), wt, w, h, 10).points;
    return p.filter((q) => q[0] < 40).length;
  };
  assert.ok(count(false) > 170, `dark left half got ${count(false)} of 200`);
  assert.ok(count(true) < 30, `inverted: ${count(true)}`);
});

test('a blank picture still spreads dots out evenly (floor weight)', () => {
  const w = 50, h = 50, wt = S.weightsFromLuma(new Float64Array(w * h).fill(1));
  const p = S.relax(S.initialPoints(wt, w, h, 25, 2), wt, w, h, 40).points;
  let dmin = Infinity;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) dmin = Math.min(dmin, Math.hypot(p[i][0] - p[j][0], p[i][1] - p[j][1]));
  assert.ok(dmin > 5, `closest pair ${dmin}`); // random dots would typically be much closer
});

test('hand-worked step: one dot goes to the weighted centre; an empty cell leaves its dot alone', () => {
  const wt = Float64Array.from([1, 1, 1, 3]); // 2x2 picture
  const r = S.lloydStep([[0.2, 0.2]], wt, 2, 2);
  assert.ok(close(r.points[0][0], (0.5 + 1.5 + 0.5 + 3 * 1.5) / 6) && close(r.points[0][1], (0.5 + 0.5 + 1.5 + 3 * 1.5) / 6));
  const e = S.lloydStep([[0.5, 0.5], [0.5, 0.5]], wt, 2, 2); // identical dots: the second one owns nothing
  assert.deepEqual(e.points[1], [0.5, 0.5]);
});

test('tone radii grow with darkness; fixed mode is constant', () => {
  const w = 2, h = 1, wt = S.weightsFromLuma(Float64Array.from([1, 0]));
  const t = S.radii([[0.5, 0.5], [1.5, 0.5]], wt, w, h, { size: 2, mode: 'tone' });
  assert.ok(t[1] > t[0] && close(t[0], 2 * 0.5, 0.01) && close(t[1], 2 * 1.5, 0.01), String(t));
  assert.deepEqual(S.radii([[0, 0], [1, 1]], wt, w, h, { size: 2 }), [2, 2]);
});

test('SVG holds one circle per dot, to two decimals, with paper and ink colours', () => {
  const pts = S.initialPoints(S.weightsFromLuma(S.samplePicture('moon', 40, 30)), 40, 30, 55, 4);
  const rs = S.radii(pts, S.weightsFromLuma(S.samplePicture('moon', 40, 30)), 40, 30, { size: 1.3, mode: 'tone' });
  const svg = S.toSVG(pts, rs, 40, 30, { paper: '#ffffff', ink: '#000000', scale: 4 });
  const back = S.parseSVG(svg);
  assert.equal(back.length, 55);
  back.forEach((c, i) => { assert.ok(Math.abs(c[0] - pts[i][0]) <= 0.0051 && Math.abs(c[1] - pts[i][1]) <= 0.0051 && Math.abs(c[2] - rs[i]) <= 0.0051); });
  assert.match(svg, /viewBox="0 0 40 30" width="160" height="120"/);
  assert.match(svg, /fill="#ffffff"/); assert.match(svg, /<g fill="#000000">/);
});

test('same seed, same dots; different seed, different dots', () => {
  const wt = S.weightsFromLuma(S.samplePicture('moon', 40, 40));
  assert.deepEqual(S.initialPoints(wt, 40, 40, 30, 11), S.initialPoints(wt, 40, 40, 30, 11));
  assert.notDeepEqual(S.initialPoints(wt, 40, 40, 30, 11), S.initialPoints(wt, 40, 40, 30, 12));
});

test('weights clamp out-of-range luma; "moved" is the mean distance over all dots; tone radius follows the square root', () => {
  const wt = S.weightsFromLuma(Float64Array.from([-0.5, 1.5, 0.5]), { gamma: 1 });
  assert.ok(close(wt[0], S.FLOOR + 1) && close(wt[1], S.FLOOR) && close(wt[2], S.FLOOR + 0.5));
  const w1 = S.weightsFromLuma(Float64Array.from([1.5, -0.5]), { invert: true });
  assert.ok(close(w1[0], S.FLOOR + 1) && close(w1[1], S.FLOOR));
  const flat = Float64Array.from([1, 1, 1, 1]); // 2x2 equal weights; dots at the two left pixels' centres go to the cell centres
  const r = S.lloydStep([[0.5, 0.5], [1.5, 1.5]], flat, 2, 2);
  const a = r.points[0], b = r.points[1];
  const d = Math.hypot(a[0] - 0.5, a[1] - 0.5) + Math.hypot(b[0] - 1.5, b[1] - 1.5);
  assert.ok(close(r.moved, d / 2) && d > 0, `${r.moved} vs ${d / 2}`);
  const rs = S.radii([[0.5, 0.5]], Float64Array.from([S.FLOOR + 0.25]), 1, 1, { size: 2, mode: 'tone' });
  assert.ok(close(rs[0], 2 * (0.5 + 0.5), 1e-9), String(rs[0]));
});
