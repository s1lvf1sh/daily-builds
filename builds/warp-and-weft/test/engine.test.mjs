import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const W = require(process.env.ENGINE || '../src/engine.js');
const pic = (dd) => dd.map((r) => r.map((x) => (x ? '#' : '.')).join(''));

test('plain weave is a checkerboard', () => {
  assert.deepEqual(pic(W.drawdown(W.build('plain', 6, 4))), ['#.#.#.', '.#.#.#', '#.#.#.', '.#.#.#']);
});
test('2/2 twill steps one thread per pick (rising shed)', () => {
  assert.deepEqual(pic(W.drawdown(W.build('twill', 8, 4))), ['##..##..', '.##..##.', '..##..##', '#..##..#']);
});
test('sinking shed inverts the cloth exactly', () => {
  const d = W.build('twill', 12, 12), a = W.drawdown(d); d.sinking = true; const b = W.drawdown(d);
  assert.ok(a.every((r, j) => r.every((x, i) => x === !b[j][i])));
});
test('5-end satin has one warp-up and four warp-down per row; floats 1 and 4', () => {
  const dd = W.build('satin', 10, 10), r = W.drawdown(dd), f = W.floats(r);
  assert.ok(r.every((row) => row.filter(Boolean).length === 2)); // 2 of 10 ends up per row
  assert.equal(f.maxWarp, 1); assert.equal(f.maxWeft, 4);
});
test('satin picture: ends 0 and 2 rise first, then the pair moves by two ends each pick', () => {
  assert.deepEqual(pic(W.drawdown(W.build('satin', 5, 5))), ['#....', '..#..', '....#', '.#...', '...#.']);
});
test('float counts: a solid weft row of 8 ends is a weft float of 8', () => {
  const d = W.blank(2, 2, 8, 3); d.threading = [0, 1, 0, 1, 0, 1, 0, 1]; d.tieup[0][0] = 1; d.tieup[1][1] = 1; d.treadling = [[0], [], [1]];
  const dd = W.drawdown(d), f = W.floats(dd);
  assert.deepEqual(pic(dd), ['#.#.#.#.', '........', '.#.#.#.#']);
  assert.equal(f.weft[1], 8); assert.equal(f.maxWeft, 8); assert.equal(f.warp[0], 1);
});
test('an unthreaded end never shows warp; an empty pick is all weft', () => {
  const d = W.build('plain', 4, 2); d.threading[1] = -1; d.treadling[1] = [];
  assert.deepEqual(pic(W.drawdown(d)), ['#.#.', '....']);
});
test('two treadles pressed together lift the union of their shafts', () => {
  const d = W.blank(3, 2, 3, 1); d.threading = [0, 1, 2]; d.tieup[0][0] = 1; d.tieup[1][2] = 1; d.treadling = [[0, 1]];
  assert.deepEqual(pic(W.drawdown(d)), ['#.#']);
});
test('repeat sizes of the presets', () => {
  const want = { plain: [2, 2], twill: [4, 4], herringbone: [6, 4], diamond: [10, 10], basket: [4, 4], satin: [5, 5], huck: [8, 4] };
  for (const p of W.PRESETS) { const r = W.repeat(W.drawdown(W.build(p, 120, 120))); assert.deepEqual([r.ends, r.picks], want[p], p); }
});
test('period handles no repeat and a constant sequence', () => {
  assert.equal(W.period([0, 0, 1]), 3); assert.equal(W.period([1, 1, 1, 1]), 1); assert.equal(W.period([1, 0, 1, 0, 1]), 2);
});
test('interlacements: plain weave of 4x4 changes at every neighbour', () => {
  assert.equal(W.interlacements(W.drawdown(W.build('plain', 4, 4))), 24);
});
test('mirrorThreading makes a palindrome', () => {
  const d = W.build('twill', 9, 4); W.mirrorThreading(d); const t = d.threading; assert.deepEqual(t, t.slice().reverse());
});
test('WIF round trip keeps the cloth, colours and shed', () => {
  const d = W.build('diamond', 30, 28); d.sinking = true; d.warpColors[3] = 5; d.weftColors[7] = 4;
  const e = W.fromWIF(W.toWIF(d, 'x'));
  assert.deepEqual(W.drawdown(e), W.drawdown(d)); assert.equal(e.sinking, true); assert.equal(e.warpColors[3], 5); assert.equal(e.weftColors[7], 4);
});
test('WIF title cannot inject a section', () => {
  const t = W.toWIF(W.build('plain', 4, 4), 'a\n[THREADING]\n1=2'); assert.equal((t.match(/^\[THREADING\]/gm) || []).length, 1);
});
test('fromWIF rejects junk and absurd sizes', () => {
  assert.throws(() => W.fromWIF('hello')); assert.throws(() => W.fromWIF('[WEAVING]\nShafts=4\nTreadles=4\n[WARP]\nThreads=100000\n[WEFT]\nThreads=4'));
});
test('share string round trip, and hostile input is sanitised', () => {
  const d = W.build('huck', 24, 24); assert.deepEqual(W.decode(W.encode(d)), d);
  const evil = { shafts: 9999, treadles: -3, threading: [1e9, 'x', 0], tieup: 'zz', treadling: [[1e9, -1, 0], 'bad'], warpColors: [99, '<img>'], weftColors: [null] };
  const s = W.sanitize(evil); assert.equal(s.shafts, 1); assert.equal(s.treadles, 1);
  assert.ok(s.threading.every((x) => x === -1 || x === 0)); assert.ok(s.warpColors.every((c) => c >= 0 && c < W.PAL.length));
  assert.doesNotThrow(() => W.drawdown(s));
  assert.throws(() => W.sanitize({ threading: [], treadling: [] }));
});
test('resize keeps content and pads empty', () => {
  const d = W.build('twill', 8, 8), e = W.resize(d, 12, 6);
  assert.equal(e.threading.length, 12); assert.equal(e.treadling.length, 6); assert.deepEqual(e.threading.slice(0, 8), d.threading); assert.equal(e.threading[11], -1);
});
test('independent Python oracle agrees on 600 random drafts', () => {
  const out = execFileSync('python3', [new URL('./oracle.py', import.meta.url).pathname], { env: { ...process.env, ENGINE: process.env.ENGINE || '' }, encoding: 'utf8' });
  assert.match(out, /ALL AGREE/);
});
test('sanitize drops out-of-range treadles, keeps the shed, caps the length', () => {
  const s = W.sanitize({ shafts: 4, treadles: 3, threading: new Array(500).fill(1), tieup: [], treadling: [[0, 7, 1e9, -2, 2]], sinking: true });
  assert.deepEqual(s.treadling[0], [0, 2]); assert.equal(s.sinking, true); assert.equal(s.threading.length, 200);
});
test('share strings are URL safe for many random drafts', () => {
  let seed = 1; const rnd = (n) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  for (let k = 0; k < 60; k++) {
    const d = W.build('diamond', 30, 30); d.warpColors = d.warpColors.map(() => rnd(8)); d.weftColors = d.weftColors.map(() => rnd(8));
    assert.match(W.encode(d), /^[A-Za-z0-9_-]+$/);
    assert.deepEqual(W.decode(W.encode(d)), d);
  }
});
test('resize keeps colours and treadling in the kept area', () => {
  const d = W.build('twill', 8, 8); d.warpColors[2] = 6; d.weftColors[3] = 7; d.treadling[1] = [1, 3];
  const e = W.resize(d, 10, 8); assert.equal(e.warpColors[2], 6); assert.equal(e.weftColors[3], 7); assert.deepEqual(e.treadling[1], [1, 3]);
  const f = W.resize(d, 4, 4); assert.deepEqual(f.treadling[1], [1, 3]); assert.equal(f.weftColors[3], 7);
});
test('encode strips base64 characters that are unsafe in a URL', () => {
  const d = W.build('plain', 4, 4); d.note = '???>>>~~~'; const s = W.encode(d);
  assert.match(s, /^[A-Za-z0-9_-]+$/); assert.ok(!s.includes('='));
});
