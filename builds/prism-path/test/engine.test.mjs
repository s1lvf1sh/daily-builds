// Run: node --test test/engine.test.mjs   (the oracle's answers are in test/expected.json)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)(process.env.PRISM_SRC || '../src/prism.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
const exp = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url)));
const B = rows => P.parse(rows);

const sorted = set => [...set].sort((a, c) => a - c);
test('a "\\" mirror turns a beam going right downwards (hand-worked)', () => {
  const b = B(['S..', '...', '.o.']);
  assert.deepEqual(sorted(P.trace(b, 1, {}).lit), [1, 2]);
  assert.deepEqual(sorted(P.trace(b, 1, { 2: '\\' }).lit), [1, 2, 5, 8]);
  assert.equal(P.solved(b, 1, { 2: '\\' }), false);
  assert.equal(P.solved(b, 1, { 2: '\\', 8: '/' }), true); // down into "/" turns left, onto cell 7
});
test('"/" turns a beam going right upwards', () => {
  const b = B(['...', 'S..', '...']);
  assert.deepEqual(sorted(P.trace(b, 1, { 4: '/' }).lit), [1, 4]);
});
test('walls stop the beam and the source blocks it', () => {
  assert.deepEqual(sorted(P.trace(B(['S.#.', '....']), 1, {}).lit), [1]);
  assert.deepEqual(sorted(P.trace(B(['S...']), 3, {}).lit), []);
  assert.deepEqual(sorted(P.trace(B(['.S.']), 1, {}).lit), [2]);
});
test('a half mirror splits the beam: it goes on and reflects', () => {
  const b = B(['..o', 'S.s', '...']);
  assert.deepEqual(sorted(P.trace(b, 1, {}).lit), [2, 4, 5]);
  const c = B(['...', 'S.s', '...']); // "s" is "/": right becomes up, and straight leaves the grid
  assert.deepEqual(sorted(P.trace(c, 1, {}).lit), [2, 4, 5]);
  const d = B(['...', 'S.z', '...']); // "z" is "\\": right becomes down
  assert.deepEqual(sorted(P.trace(d, 1, {}).lit), [4, 5, 8]);
});
test('beams that loop terminate', () => {
  const b = B(['S.s', '...', 'z..']);
  const r = P.trace(b, 1, { 4: '\\', 3: '/' }); assert.ok(r.lit.size > 0);
});
test('trace equals the independent oracle on 600 random boards', () => {
  let n = 0;
  cases.trace.forEach((c, i) => { assert.deepEqual([...P.trace(c.board, c.dir, c.placed).lit].sort((a, b) => a - b), exp.trace[i], 'case ' + i); n++; });
  assert.equal(n, 600);
});
test('solver minimum equals brute force over every placement on 250 boards', () => {
  let found = 0, none = 0;
  cases.solve.forEach((c, i) => {
    const s = P.solve(c.board, c.dir, c.max);
    assert.equal(s ? s.count : null, exp.solve[i], 'case ' + i);
    if (s) { found++; assert.ok(P.solved(c.board, c.dir, s.placed), 'solution must light all targets'); assert.equal(Object.keys(s.placed).length, s.count); } else none++;
  });
  assert.ok(found > 100 && none > 50);
});
test('generated levels: solvable, budget is the true minimum, 3 to 5, repeatable', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const g = P.generate(seed); assert.ok(g, 'seed ' + seed);
    assert.ok(g.budget >= 3 && g.budget <= 5);
    const s = P.solve(g.board, g.dir, g.budget); assert.equal(s.count, g.budget);
    assert.ok(P.solved(g.board, g.dir, s.placed));
    assert.equal(P.solve(g.board, g.dir, g.budget - 1), null, 'one fewer must fail, seed ' + seed);
    assert.deepEqual(P.generate(seed), g);
    assert.ok(P.targets(g.board).length >= 3);
  }
});
test('the daily seed is the date as YYYYMMDD', () => { assert.equal(P.dailySeed(new Date(2026, 11, 22)), 20261222); assert.equal(P.dailySeed(new Date(2027, 0, 5)), 20270105); });
test('a mirror "placed" on a wall, ring, lamp or half mirror is ignored', () => {
  const ring = B(['S.o', '...']); assert.deepEqual(sorted(P.trace(ring, 1, { 2: '\\' }).lit), [1, 2]);
  const half = B(['S.s', '...']); assert.deepEqual(sorted(P.trace(half, 1, { 2: '\\' }).lit), sorted(P.trace(half, 1, {}).lit));
  const wall = B(['S.#', '...']); assert.deepEqual(sorted(P.trace(wall, 1, { 2: '/' }).lit), [1]);
  const lamp = B(['.S.', '...']); assert.deepEqual(sorted(P.trace(lamp, 1, { 1: '\\' }).lit), [2]);
});
test('golden levels: the same number must always give the same puzzle (shared by date)', () => {
  const g7 = P.generate(7), gd = P.generate(20261222);
  assert.equal(g7.board.cells, '.#.o.................#...#o..#..##....#.....#o...............S..');
  assert.equal(gd.board.cells, '.............#..........#...o....#o...##....o..............#...S');
  assert.deepEqual([g7.dir, g7.budget, gd.dir, gd.budget], [0, 3, 0, 3]);
});
