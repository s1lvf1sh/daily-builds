import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../src/engine.js');
const T = (s) => C.parseTarget(s);
const run = (target, teeth, o) => C.search(T(target), C.parseTeeth(teeth), o).results;

test('parseTarget: decimals, fractions and colons become exact reduced fractions', () => {
  assert.deepEqual(T('0.75'), { p: 3n, q: 4n });
  assert.deepEqual(T('22/7'), { p: 22n, q: 7n });
  assert.deepEqual(T('1:12'), { p: 1n, q: 12n });
  assert.deepEqual(T(' 3.14159 '), { p: 314159n, q: 100000n });
  assert.deepEqual(T('1.5/0.5'), { p: 3n, q: 1n });
  assert.deepEqual(T('12'), { p: 12n, q: 1n });
});
test('parseTarget refuses junk, zero, negatives and silly sizes', () => {
  for (const s of ['', 'abc', '0', '0/5', '5/0', '-2', '1e3', '3,5', '1/2/3', '0.00001', '99999', null, undefined]) assert.equal(T(s), null, String(s));
  assert.ok(T('0.0001')); assert.ok(T('10000'));
});
test('parseTeeth: lists, ranges, sorting, de-duplication and limits', () => {
  assert.deepEqual(C.parseTeeth('20-23, 40  50;22'), [20, 21, 22, 23, 40, 50]);
  assert.deepEqual(C.parseTeeth('6,400'), [6, 400]);
  for (const s of ['', 'x', '20', '5-30', '20-401', '30-20', '20-', '20,abc', '10-200']) assert.equal(C.parseTeeth(s), null, s);
  assert.ok(C.parseTeeth('10-129') === null || C.parseTeeth('10-129').length <= C.MAX_SET); // 120 values is the cap
  assert.equal(C.parseTeeth('10-130'), null); assert.ok(C.parseTeeth('10-129'));
});
test('stageRatios: one entry per reduced fraction, smallest pair kept, never a = b', () => {
  const R = C.stageRatios([20, 30, 40, 60]);
  const half = R.find((r) => r.n === 1 && r.d === 2);
  assert.equal(half.a + half.b, 60); assert.equal(half.a, 20); // 20/40 beats 30/60
  assert.ok(R.every((r) => r.a !== r.b));
  assert.deepEqual(R.map((r) => r.v), [...R.map((r) => r.v)].sort((x, y) => x - y));
  assert.equal(new Set(R.map((r) => r.n + '/' + r.d)).size, R.length);
});
test('1/12 needs two stages with teeth up to 60', () => {
  const r = run('1/12', '10-60', { maxStages: 2 })[0];
  assert.equal(r.err.abs, 0n); assert.equal(r.stages.length, 2);
  const N = r.stages.reduce((n, s) => n * s.a, 1), D = r.stages.reduce((n, s) => n * s.b, 1);
  assert.equal(N * 12, D);
});
test('single stage 1/12 is not possible below 120 teeth but is with 10 and 120', () => {
  const r = run('1/12', '10,120', { maxStages: 1 })[0];
  assert.equal(C.trainText(r.stages), '10/120'); assert.equal(r.err.abs, 0n);
});
test('pi with 15-90 teeth and two stages: best is 51/25 x 77/50 at 2.3 ppm', () => {
  const r = run('3.14159265', '15-90', { maxStages: 2, keep: 3 });
  assert.equal(C.trainText(r[0].stages), '51/25 × 77/50');
  assert.ok(Math.abs(C.errNum(r[0].err) * 1e6 - 2.3) < 0.1);
  assert.ok(C.errCmp(r[0].err, r[1].err) <= 0 && C.errCmp(r[1].err, r[2].err) <= 0);
});
test('results are distinct ratios, sorted, and at most keep long', () => {
  const r = run('2.5', '12-50', { maxStages: 2, keep: 9 });
  assert.equal(r.length, 9);
  assert.equal(new Set(r.map((c) => c.key)).size, 9);
  for (let i = 1; i < r.length; i++) assert.ok(C.better(r[i - 1], r[i]) <= 0);
});
test('every reported train really multiplies to its reported ratio, within the tooth set', () => {
  const set = C.parseTeeth('14-60');
  for (const c of C.search(T('0.618034'), set, { maxStages: 3, keep: 25 }).results) {
    let N = 1, D = 1;
    for (const s of c.stages) { assert.ok(set.includes(s.a) && set.includes(s.b) && s.a !== s.b); N *= s.a; D *= s.b; }
    assert.equal(BigInt(N) * BigInt(c.d), BigInt(D) * BigInt(c.n));
    assert.equal(c.teeth, c.stages.reduce((n, s) => n + s.a + s.b, 0));
  }
});
test('more stages never makes the best answer worse', () => {
  const best = (k) => run('1.41421356', '16-48', { maxStages: k, keep: 1 })[0].err;
  assert.ok(C.errCmp(best(2), best(1)) <= 0); assert.ok(C.errCmp(best(3), best(2)) <= 0);
  assert.ok(C.errCmp(best(3), best(1)) < 0);
});
test('three stages: refuses (truncated) when the tooth set is too large, searches when small', () => {
  const big = C.search(T('2.2'), C.parseTeeth('15-90'), { maxStages: 3 });
  assert.equal(big.info.truncated, true);
  const small = C.search(T('2.2'), C.parseTeeth('20-40'), { maxStages: 3 });
  assert.equal(small.info.truncated, false); assert.ok(small.info.pairs > 0);
});
test('coaxial mode: second stage has the same centre distance as the first', () => {
  const r = C.search(T('1/12'), C.parseTeeth('10-60'), { coaxial: true, keep: 8 }).results;
  assert.ok(r.length === 8);
  for (const c of r) if (c.stages.length === 2) assert.equal(c.stages[0].a + c.stages[0].b, c.stages[1].a + c.stages[1].b);
  assert.equal(C.trainText(r[0].stages), '10/45 × 15/40');
});
test('ties on error prefer fewer stages, then fewer teeth', () => {
  const a = { err: { abs: 0n, den: 1n }, stages: [{ a: 1, b: 2 }], teeth: 3 }, b = { err: { abs: 0n, den: 1n }, stages: [{ a: 1, b: 2 }, { a: 3, b: 4 }], teeth: 10 };
  assert.ok(C.better(a, b) < 0 && C.better(b, a) > 0);
  const c = { ...a, teeth: 9 };
  assert.ok(C.better(a, c) < 0);
});
test('shaftSpeeds flips direction at each mesh and multiplies ratios', () => {
  assert.deepEqual(C.shaftSpeeds([{ a: 10, b: 20 }, { a: 10, b: 40 }]), [1, -0.5, 0.125]);
  assert.equal(C.centre({ a: 20, b: 30 }), 25);
});
test('fmtErr units', () => {
  const t = T('1');
  assert.equal(C.fmtErr(C.errOf(1, 1, t)), 'exact');
  assert.equal(C.fmtErr(C.errOf(1000001, 1000000, t)), '1.0 ppm');
  assert.equal(C.fmtErr(C.errOf(101, 100, t)), '1.00 %');
  assert.equal(C.fmtErr(C.errOf(1000000001, 1000000000, t)), '1.000 ppm'.replace('1.000', '0.001'));
});
test('parseTeeth: 400 is the largest gear, 401 is refused, and a reversed range is refused', () => {
  assert.deepEqual(C.parseTeeth('20,400'), [20, 400]);
  assert.equal(C.parseTeeth('20,401'), null); assert.equal(C.parseTeeth('20,450'), null);
  assert.equal(C.parseTeeth('30-20, 40, 50'), null);
});
test('the same overall ratio keeps the train with the fewest stages even when a longer one has fewer teeth', () => {
  const r = run('1/12', '10,30,40,120', { maxStages: 2, keep: 1 })[0];
  assert.equal(r.stages.length, 1); assert.equal(C.trainText(r.stages), '10/120');
  assert.ok(r.teeth === 130);
});
test('fmtErr: a tiny non-zero error is not called exact, and 5000 ppm stays in ppm', () => {
  const t = T('1');
  assert.notEqual(C.fmtErr(C.errOf(10000000000001, 10000000000000, t)), 'exact');
  assert.equal(C.fmtErr(C.errOf(1005, 1000, t)), '5000 ppm');
  assert.equal(C.fmtErr(C.errOf(1009, 1000, t)), '9000 ppm');
});
