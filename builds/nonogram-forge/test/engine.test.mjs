import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as E from '../src/engine.js';

const oracle = JSON.parse(readFileSync(new URL('./oracle-cases.json', import.meta.url)));
const fromMask = (m, w, h) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => (m >> (y * w + x)) & 1));

test('line solver agrees with brute force on 3000 cases (including contradictions)', () => {
  let forced = 0;
  for (const c of oracle.lines) {
    const got = E.solveLine(c.clue, c.line);
    assert.deepEqual(got, c.result, JSON.stringify(c));
    if (got) forced += got.filter((v, i) => v !== -1 && c.line[i] === -1).length;
  }
  assert.ok(forced > 500, 'the cases must actually force cells, got ' + forced);
});

test('solution counts equal the size of each clue class over every small grid', () => {
  let checked = 0, logic = 0, nonLogicUnique = 0;
  for (const s of oracle.sizes) {
    assert.ok(s.cases.length >= 400);
    for (const c of s.cases) {
      const a = E.analyse({ rows: c.rows, cols: c.cols }, 1000);
      assert.equal(a.count, c.count, `${c.w}x${c.h} ${JSON.stringify(c.rows)} ${JSON.stringify(c.cols)}`);
      assert.equal(a.capped, false);
      if (c.count === 1) {
        assert.deepEqual(a.solution, fromMask(c.mask, c.w, c.h));
        if (a.byLogic) logic++; else nonLogicUnique++;
      } else {
        assert.equal(a.byLogic, false, 'logic must never claim a multi-solution puzzle');
      }
      checked++;
    }
  }
  assert.ok(checked >= 2400);
  assert.ok(logic > 500, 'logic solved ' + logic);
  assert.ok(nonLogicUnique > 0, 'need some unique puzzles that need guessing, to prove byLogic is not always true');
});

test('byLogic puzzles are exactly the unique ones propagation finishes', () => {
  const cases = oracle.sizes[1].cases.filter(c => c.count === 1);
  for (const c of cases) {
    const clues = { rows: c.rows, cols: c.cols };
    const p = E.propagate(clues);
    const done = p.ok && p.grid.flat().every(v => v !== -1);
    assert.equal(E.analyse(clues).byLogic, done);
  }
});

test('contradictory clues have zero solutions', () => {
  const a = E.analyse({ rows: [[3], [1]], cols: [[1], [1], [1]] });
  assert.equal(a.count, 0);
  assert.equal(a.byLogic, false);
});

test('clues of a grid round-trip through the solver', () => {
  const g = [[1, 0, 1], [1, 1, 1], [0, 0, 0]];
  const c = E.cluesOf(g);
  assert.deepEqual(c.rows, [[1, 1], [3], []]);
  assert.deepEqual(c.cols, [[2], [1], [2]].map((x, i) => (i === 1 ? [1] : x)));
  assert.equal(E.satisfies(c, g), true);
});

test('generator: 60 puzzles over 6 sizes are unique, logic-solvable and reproducible', () => {
  let n = 0;
  for (const [w, h] of [[5, 5], [8, 8], [10, 10], [12, 9], [15, 15], [6, 12]]) {
    for (let seed = 1; seed <= 10; seed++) {
      const g = E.generate(seed * 7919 + w, w, h);
      assert.ok(g, `no puzzle for ${w}x${h} seed ${seed}`);
      assert.equal(g.grid.length, h);
      assert.equal(g.grid[0].length, w);
      const a = E.analyse(E.cluesOf(g.grid), 2);
      assert.equal(a.count, 1);
      assert.equal(a.byLogic, true);
      assert.deepEqual(a.solution, g.grid);
      assert.deepEqual(E.generate(seed * 7919 + w, w, h).grid, g.grid);
      n++;
    }
  }
  assert.equal(n, 60);
});

test('different seeds give different puzzles', () => {
  const seen = new Set();
  for (let s = 1; s <= 20; s++) seen.add(JSON.stringify(E.generate(s, 8, 8).grid));
  assert.ok(seen.size >= 18, 'distinct ' + seen.size);
});

test('the daily seed is a pure function of the date string', () => {
  assert.equal(E.hashString('2026-12-02'), E.hashString('2026-12-02'));
  assert.notEqual(E.hashString('2026-12-02'), E.hashString('2026-12-03'));
});

test('repair turns ambiguous drawings into logic puzzles, and leaves good ones alone', () => {
  // the classic 2x2 diagonal ambiguity: two solutions
  const amb = [[1, 0], [0, 1]];
  assert.equal(E.analyse(E.cluesOf(amb), 5).count, 2);
  const r = E.repair(amb);
  assert.equal(r.byLogic, true);
  assert.ok(r.flips.length >= 1);
  assert.equal(E.analyse(E.cluesOf(r.grid), 2).byLogic, true);
  const good = E.generate(5, 8, 8).grid;
  const same = E.repair(good);
  assert.deepEqual(same.flips, []);
  assert.deepEqual(same.grid, good);
  // random noise drawings: repair must always end logic-solvable or say it did not
  let fixed = 0;
  for (let s = 1; s <= 30; s++) {
    const rand = E.rng(s);
    const g = Array.from({ length: 7 }, () => Array.from({ length: 7 }, () => (rand() < 0.5 ? 1 : 0)));
    const res = E.repair(g, 12);
    const check = E.analyse(E.cluesOf(res.grid), 2);
    assert.equal(check.byLogic, res.byLogic);
    if (res.byLogic) { fixed++; assert.equal(check.count, 1); }
  }
  assert.ok(fixed >= 25, 'repaired ' + fixed + ' of 30');
});

test('codec round-trips 200 random grids and rejects bad input', () => {
  const rand = E.rng(99);
  for (let i = 0; i < 200; i++) {
    const w = 1 + Math.floor(rand() * 25), h = 1 + Math.floor(rand() * 25);
    const g = Array.from({ length: h }, () => Array.from({ length: w }, () => (rand() < 0.5 ? 1 : 0)));
    assert.deepEqual(E.decodeGrid(E.encodeGrid(g)), g);
  }
  for (const bad of ['', 'A', 'AA', 'zzzz', 'BB!', null, undefined, 5, 'BBAAAA', 'AAA']) assert.equal(E.decodeGrid(bad), null, String(bad));
  assert.equal(E.decodeGrid('BB'), null);
  const big = Array.from({ length: 26 }, () => new Array(26).fill(1));
  assert.equal(E.decodeGrid(E.encodeGrid(big)), null, 'sizes above 25 are refused');
});

test('hint returns only forced cells, and nothing once the player is right', () => {
  const g = E.generate(3, 8, 8).grid;
  const clues = E.cluesOf(g);
  const blank = g.map(r => r.map(() => -1));
  const h = E.hint(clues, blank);
  assert.ok(h);
  assert.equal(g[h.y][h.x], h.value);
  // follow hints to the end: every step is correct, and it finishes
  const p = blank.map(r => r.slice());
  let steps = 0;
  for (let s; (s = E.hint(clues, p)); steps++) { assert.equal(g[s.y][s.x], s.value); p[s.y][s.x] = s.value; assert.ok(steps < 200); }
  assert.equal(E.satisfies(clues, p), true);
  assert.ok(steps >= 10);
  // a wrong cross on a filled cell is corrected before anything else
  const q = blank.map(r => r.slice());
  const fy = g.findIndex(r => r.includes(1)); const fx = g[fy].indexOf(1);
  q[fy][fx] = 0;
  assert.deepEqual(E.wrongCells(clues, q), [[fy, fx]]);
});

test('wrongCells flags a fill on a forced-empty cell and nothing for a correct board', () => {
  const g = E.generate(8, 8, 8).grid;
  const clues = E.cluesOf(g);
  const right = g.map(r => r.map(v => (v ? 1 : -1)));
  assert.deepEqual(E.wrongCells(clues, right), []);
  const ey = g.findIndex(r => r.includes(0)); const ex = g[ey].indexOf(0);
  right[ey][ex] = 1;
  assert.deepEqual(E.wrongCells(clues, right), [[ey, ex]]);
});

test('an alternative solution of an ambiguous puzzle counts as a win', () => {
  const clues = { rows: [[1], [1]], cols: [[1], [1]] };
  assert.equal(E.satisfies(clues, [[1, -1], [-1, 1]]), true);
  assert.equal(E.satisfies(clues, [[-1, 1], [1, -1]]), true);
  assert.equal(E.satisfies(clues, [[1, 1], [-1, -1]]), false);
});
