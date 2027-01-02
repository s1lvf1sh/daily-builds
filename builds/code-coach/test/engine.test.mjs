// Run: node --test test/engine.test.mjs   (needs python3; the oracle shares no code with the engine)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as E from '../src/engine.js';

const dir = mkdtempSync(tmpdir() + '/coach-');
const oracle = fileURLToPath(new URL('./oracle.py', import.meta.url));
let casesFile = process.env.CASES_JSON; // set by test/mutate.mjs so the oracle runs once
if (!casesFile) { casesFile = dir + '/cases.json'; console.log(execFileSync('python3', ['-I', oracle, casesFile], { encoding: 'utf8', timeout: 600000 }).trim()); }
const O = JSON.parse(readFileSync(casesFile, 'utf8'));
const spaces = {}; const space = (p, c) => spaces[p + '/' + c] ||= E.makeSpace(p, c);
const fbOf = (sp, [b, w]) => E.joinFb(sp, b, w);

test('feedback agrees with the oracle on 2000 random pairs', () => {
  for (const t of O.fb) {
    const sp = space(t.p, t.c);
    assert.deepEqual(Object.values(E.splitFb(sp, E.feedback(sp, E.toIndex(sp, t.g), E.toIndex(sp, t.s)))), t.r, JSON.stringify(t));
  }
});

test('hand-checked feedback', () => {
  const sp = space(4, 6), f = (g, s) => E.splitFb(sp, E.feedback(sp, E.toIndex(sp, g), E.toIndex(sp, s)));
  assert.deepEqual(f([0, 0, 1, 1], [0, 0, 1, 1]), { black: 4, white: 0 });
  assert.deepEqual(f([0, 0, 1, 1], [1, 1, 0, 0]), { black: 0, white: 4 });
  assert.deepEqual(f([0, 0, 0, 0], [0, 1, 2, 3]), { black: 1, white: 0 }, 'repeats in the guess score once');
  assert.deepEqual(f([0, 1, 1, 2], [1, 0, 1, 3]), { black: 1, white: 2 });
});

test('remaining codes equal the oracle for every random history', () => {
  for (const t of O.hist) {
    const sp = space(t.p, t.c);
    const hist = t.hist.map(([g, f]) => ({ guess: E.toIndex(sp, g), fb: fbOf(sp, f) }));
    const got = E.candidates(sp, hist).map((i) => E.toArray(sp, i));
    assert.deepEqual(got, t.cands, JSON.stringify(t.hist));
  }
});

test("the coach's pick and its split numbers equal the oracle", () => {
  let n = 0;
  for (const t of O.hist) {
    if (!t.pick) continue; n++;
    const sp = space(t.p, t.c);
    const cands = t.cands.map((a) => E.toIndex(sp, a));
    assert.deepEqual(E.toArray(sp, E.coachPick(sp, cands)), t.pick, JSON.stringify(t.hist));
    const a = E.analyse(sp, E.toIndex(sp, t.an.g), cands);
    assert.equal(a.worst, t.an.worst); assert.equal(a.classes, t.an.classes); assert.equal(a.isCandidate, t.an.isCand);
    assert.equal(Math.round(a.expected * cands.length), t.an.sq);
  }
  assert.ok(n > 150, 'enough pick cases: ' + n);
});

test('whole games by the coach match the oracle guess for guess', () => {
  for (const t of O.games) {
    const sp = space(t.p, t.c);
    const r = E.coachGame(sp, E.toIndex(sp, t.secret));
    assert.deepEqual(r.guesses.map((g) => E.toArray(sp, g)), t.guesses);
  }
});

test('blame finds exactly the rows whose removal restores a consistent history', () => {
  assert.ok(O.blame.length >= 20, 'cases: ' + O.blame.length);
  for (const t of O.blame) {
    const sp = space(4, 6);
    const hist = t.hist.map(([g, f]) => ({ guess: E.toIndex(sp, g), fb: fbOf(sp, f) }));
    assert.deepEqual(E.blame(sp, hist), t.blame);
  }
  const sp = space(4, 6); assert.deepEqual(E.blame(sp, []), []);
});

test('the coach solves all 1296 codes in at most 5 guesses (the published result for this rule family)', () => {
  const sp = space(4, 6); const hist = {}; let total = 0;
  for (let s = 0; s < sp.n; s++) { const r = E.coachGame(sp, s); assert.ok(r.solved); hist[r.guesses.length] = (hist[r.guesses.length] || 0) + 1; total += r.guesses.length; }
  console.log('guesses needed:', JSON.stringify(hist), 'mean', (total / sp.n).toFixed(3));
  assert.ok(Math.max(...Object.keys(hist).map(Number)) <= 5);
  assert.equal(Object.values(hist).reduce((a, b) => a + b, 0), 1296);
});

test('the first guess is 1122 (codes 0,0,1,1), the classic opening', () => {
  const sp = E.makeSpace(4, 6); assert.deepEqual(E.toArray(sp, E.coachPick(sp, E.allCodes(sp))), [0, 0, 1, 1]);
});

test('possible replies and limits', () => {
  const sp = space(4, 6);
  assert.equal(E.possibleFb(sp, 3, 1), false); assert.equal(E.possibleFb(sp, 4, 0), true);
  assert.equal(E.possibleFb(sp, 3, 0), true); assert.equal(E.possibleFb(sp, 2, 3), false);
  assert.equal(E.possibleFb(sp, -1, 0), false); assert.equal(E.possibleFb(sp, 1.5, 0), false);
  const all = []; for (let b = 0; b <= 4; b++) for (let w = 0; w <= 4; w++) if (E.possibleFb(sp, b, w)) all.push([b, w]);
  assert.equal(all.length, 14, 'a 4-peg code has 14 possible replies');
  const seen = new Set(); for (let s = 0; s < sp.n; s += 7) seen.add(E.feedback(sp, 0, s)); // reachable replies are a subset of the possible ones
  for (const f of seen) { const { black, white } = E.splitFb(sp, f); assert.ok(E.possibleFb(sp, black, white)); }
  assert.throws(() => E.makeSpace(5, 6)); assert.throws(() => E.makeSpace(4, 9)); assert.throws(() => E.makeSpace(2, 6)); assert.throws(() => E.makeSpace(4, 3));
});

test('seeded secret is stable, in range, and varies by date', () => {
  const sp = space(4, 6);
  assert.equal(E.seededSecret(sp, '2027-01-02'), E.seededSecret(sp, '2027-01-02'));
  const seen = new Set(); for (let d = 1; d <= 60; d++) { const v = E.seededSecret(sp, '2027-01-' + d); assert.ok(v >= 0 && v < sp.n); seen.add(v); }
  assert.ok(seen.size > 50, 'distinct: ' + seen.size);
});

test('analysis numbers for a known split', () => {
  const sp = space(4, 6), all = E.allCodes(sp);
  const a = E.analyse(sp, E.toIndex(sp, [0, 0, 1, 1]), all);
  assert.equal(a.worst, 256); assert.equal(a.classes, 13, "1122 cannot give 1 black 3 white"); assert.equal(a.isCandidate, true);
  assert.equal(a.counts.get(E.joinFb(sp, 0, 0)), 256, 'no reply of 0-0 leaves 4^4 codes');
});

test('entropy, empty sets, code 0 as a pick, and blame on a consistent history', () => {
  const sp = space(3, 4), all = E.allCodes(sp);
  // two equal halves give exactly one bit; a single class gives none
  const one = E.analyse(sp, 0, [0, 63]); assert.equal(one.classes, 2); assert.equal(one.entropy, 1);
  assert.equal(E.analyse(sp, 0, [0]).entropy, 0);
  const a = E.analyse(sp, 0, all); let h = 0; for (const c of a.counts.values()) h -= (c / 64) * Math.log2(c / 64);
  assert.ok(Math.abs(a.entropy - h) < 1e-12 && a.entropy > 1);
  assert.equal(E.coachPick(sp, []), null);
  assert.equal(E.coachPick(sp, [0, 1, 5]), 0, 'code 0 is a legal pick');
  const sp6 = space(4, 6), hist = [{ guess: 0, fb: E.feedback(sp6, 0, 100) }];
  assert.deepEqual(E.blame(sp6, hist), [], 'a consistent history blames nothing');
  assert.equal(E.possibleFb(sp6, 0, -1), false); assert.equal(E.possibleFb(sp6, -2, 1), false);
  let hi = 0; for (let d = 1; d <= 200; d++) hi = Math.max(hi, E.seededSecret(sp6, '2027-02-' + d)); assert.ok(hi > 1296 * 0.8, 'the daily code reaches the top of the range: ' + hi);
});
