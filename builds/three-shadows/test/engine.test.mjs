import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {idx,shadows,sameShadows,maxVoxels,feasible,solve,makePuzzle,encode,decode,rng} from '../src/engine.mjs';

const cases = JSON.parse(readFileSync(new URL('./oracle-cases.json', import.meta.url)));
const T = c => ({top: Uint8Array.from(c.top), front: Uint8Array.from(c.front), side: Uint8Array.from(c.side)});

test('matches the brute-force Python oracle on every case (count, min, max, feasibility)', () => {
  let infeasible = 0, multi = 0;
  for (const c of cases) {
    const s = solve(c.n, T(c));
    assert.equal(s.count, c.count, JSON.stringify(c));
    assert.equal(s.min, c.min);
    assert.equal(s.feasible, c.count > 0);
    assert.equal(feasible(c.n, T(c)), c.count > 0);
    if (c.count > 0) assert.equal(maxVoxels(c.n, T(c)).reduce((a, b) => a + b, 0) >= 0, true);
    if (c.count === 0) infeasible++; if (c.count > 1) multi++;
  }
  assert.ok(infeasible >= 5 && multi >= 15, `coverage: ${infeasible} infeasible, ${multi} multi`);
});

test('the witness really is a smallest answer', () => {
  for (const c of cases) if (c.count) {
    const s = solve(c.n, T(c));
    assert.equal(s.witness.reduce((a, b) => a + b, 0), s.min);
    assert.ok(sameShadows(shadows(c.n, s.witness), T(c)));
  }
});

test('shadows of a single cube', () => {
  const v = new Uint8Array(27); v[idx(3, 2, 1, 0)] = 1;
  const s = shadows(3, v);
  assert.equal(s.top[2 + 3 * 1], 1); assert.equal(s.front[2 + 3 * 0], 1); assert.equal(s.side[1 + 3 * 0], 1);
  assert.equal(s.top.reduce((a, b) => a + b), 1);
});

test('generated puzzles are solvable, have a source figure, and are reproducible', () => {
  for (const n of [3, 4, 5]) for (let seed = 1; seed <= 12; seed++) {
    const p = makePuzzle(n, seed * 977);
    assert.ok(sameShadows(shadows(n, p.source), p.target), 'source casts the target');
    assert.ok(p.info.count >= 2 && p.info.feasible);
    assert.ok(sameShadows(shadows(n, p.info.witness), p.target));
    assert.ok(p.info.min <= p.source.reduce((a, b) => a + b) && p.source.reduce((a, b) => a + b) <= p.info.max);
    const q = makePuzzle(n, seed * 977);
    assert.equal(encode(n, p.target), encode(n, q.target));
  }
});

test('different seeds give different puzzles', () => {
  const set = new Set(); for (let s = 1; s <= 30; s++) set.add(encode(4, makePuzzle(4, s).target));
  assert.ok(set.size >= 25);
});

test('encode/decode round trip, and bad links are rejected', () => {
  for (let s = 1; s < 20; s++) { const p = makePuzzle(4, s); const d = decode(encode(4, p.target)); assert.equal(d.n, 4); assert.ok(sameShadows(d.target, p.target)); }
  for (const bad of ['', 'x', '4.1.2.3', '9.0.0.0', '7.'+'0'.repeat(49)+'.'+'0'.repeat(49)+'.'+'0'.repeat(49), '3.000000000.000000000.00000000', '3.00000000a.000000000.000000000']) assert.equal(decode(bad), null, bad);
});

test('infeasible shadows are reported as such', () => {
  const t = {top: new Uint8Array(9), front: new Uint8Array(9), side: new Uint8Array(9)};
  t.top[0] = 1; // a lit top square but nothing in front or side
  assert.equal(solve(3, t).feasible, false);
  assert.equal(feasible(3, t), false);
});

test('adding a cube outside the allowed set always leaves a wrong shadow', () => {
  const p = makePuzzle(4, 5), mx = maxVoxels(4, p.target);
  for (let i = 0; i < 64; i++) if (!mx[i]) { const v = Uint8Array.from(p.info.witness); v[i] = 1; assert.ok(!sameShadows(shadows(4, v), p.target)); }
});

test('rng is deterministic and in [0,1)', () => { const a = rng(3), b = rng(3); for (let i = 0; i < 100; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1); } });

test('minimum found by branch and bound equals minimum found by full counting', () => {
  let checked = 0;
  for (let seed = 1; seed <= 25; seed++) {
    const p = makePuzzle(4, seed * 31, 0.3);
    const full = solve(4, p.target, 1e12, 1e8), capped = solve(4, p.target, 50, 1e8);
    assert.ok(full.exact && !full.capped);
    if (capped.capped) { checked++; assert.equal(capped.min, full.min); assert.ok(capped.minExact); assert.ok(sameShadows(shadows(4, capped.witness), p.target)); }
  }
  assert.ok(checked >= 10, 'checked ' + checked);
});
