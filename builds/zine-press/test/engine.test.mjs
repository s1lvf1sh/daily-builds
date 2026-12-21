// Engine tests. Run: node --test test/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const P = createRequire(import.meta.url)('../src/press.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const opts = c => ({ binding: c.binding, perSig: c.perSig, keepBack: c.keepBack });
const pairs = plan => plan.sheets.map(s => [s.front.pages, s.back.pages]);

test('engine layout equals the physical-fold oracle for every case', () => {
  assert.ok(cases.length >= 1400);
  let panels = 0;
  for (const c of cases) {
    const plan = P.impose(c.n, opts(c));
    assert.ok(!plan.error, JSON.stringify(c.n));
    assert.deepEqual(pairs(plan), c.sheets, `n=${c.n} ${c.binding} per=${c.perSig} keep=${c.keepBack}`);
    assert.equal(plan.total, c.total); assert.equal(plan.blanks, c.blanks);
    assert.deepEqual(plan.signatures.map(s => s.sheets), c.sigs);
    panels += c.sheets.length * 4;
  }
  assert.ok(panels > 80000);
});

test('hand-worked eight-page booklet', () => {
  const p = pairs(P.impose(8, {}));
  assert.deepEqual(p, [[[8, 1], [2, 7]], [[6, 3], [4, 5]]]);
});

test('hand-worked right-bound booklet mirrors every side', () => {
  assert.deepEqual(pairs(P.impose(8, { binding: 'right' })), [[[1, 8], [7, 2]], [[3, 6], [5, 4]]]);
});

test('hand-worked two signatures of one sheet each', () => {
  assert.deepEqual(pairs(P.impose(8, { perSig: 1 })), [[[4, 1], [2, 3]], [[8, 5], [6, 7]]]);
});

test('ten pages: blanks at the end, or before the back cover', () => {
  assert.deepEqual(pairs(P.impose(10, {})), [[[null, 1], [2, null]], [[10, 3], [4, 9]], [[8, 5], [6, 7]]]);
  const end = P.impose(10, {}); assert.equal(end.blanks, 2);
  assert.deepEqual(end.sheets[0].front.pages, [null, 1]); assert.deepEqual(end.sheets[0].back.pages, [2, null]);
  const keep = P.impose(10, { keepBack: true });
  assert.deepEqual(keep.sheets[0].front.pages, [10, 1]); assert.deepEqual(keep.sheets[0].back.pages, [2, null]);
});

test('every content page appears exactly once, in every shape', () => {
  for (let n = 1; n <= 130; n++) for (const b of ['left', 'right']) for (const per of [0, 1, 3]) for (const keepBack of [false, true]) {
    const plan = P.impose(n, { binding: b, perSig: per, keepBack });
    const seen = plan.sheets.flatMap(s => [...s.front.pages, ...s.back.pages]).filter(x => x !== null).sort((a, b) => a - b);
    assert.deepEqual(seen, Array.from({ length: n }, (_, i) => i + 1));
    assert.equal(plan.sheets.length, Math.ceil(n / 4));
  }
});

test('the back cover stays last when asked (when there are blanks)', () => {
  const plan = P.impose(13, { keepBack: true });
  const flat = plan.sheets.flatMap(s => [...s.front.labels.map((l, i) => [l, s.front.pages[i]]), ...s.back.labels.map((l, i) => [l, s.back.pages[i]])]);
  const last = flat.find(([l]) => l === plan.total); assert.equal(last[1], 13);
});

test('print order is front, back, front, back', () => {
  const o = P.sideOrder(P.impose(12, {})); assert.deepEqual(o.map(s => s.name), ['front', 'back', 'front', 'back', 'front', 'back']);
  assert.deepEqual(o.map(s => s.no), [1, 2, 3, 4, 5, 6]);
});

test('parsePages splits on --- lines, keeps inner blanks, drops trailing blanks', () => {
  assert.deepEqual(P.parsePages('a\nb\n---\nc\n  ---  \n\n---\nd\n---\n\n'), ['a\nb', 'c', '', 'd']);
  assert.deepEqual(P.parsePages(''), []);
  assert.deepEqual(P.parsePages('x---y'), ['x---y']);
  assert.deepEqual(P.parsePages('a\r\n---\r\nb'), ['a', 'b']);
});

test('refuses bad input with a message', () => {
  assert.ok(P.impose(0, {}).error); assert.ok(P.impose(-3, {}).error); assert.ok(P.impose('abc', {}).error);
  assert.ok(P.impose(401, {}).error); assert.ok(!P.impose(400, {}).error);
  assert.ok(P.impose(8, { perSig: 51 }).error); assert.ok(P.impose(8, { perSig: -1 }).error);
});

test('signature split', () => {
  assert.deepEqual(P.splitSheets(7, 3), [3, 3, 1]); assert.deepEqual(P.splitSheets(7, 0), [7]); assert.deepEqual(P.splitSheets(2, 5), [2]);
  assert.deepEqual(P.impose(28, { perSig: 3 }).signatures, [{ first: 1, last: 12, sheets: 3 }, { first: 13, last: 24, sheets: 3 }, { first: 25, last: 28, sheets: 1 }]);
});

test('describe lists every sheet', () => {
  const d = P.describe(P.impose(6, {})); assert.match(d, /Sheet 1: front blank \| 1;  back 2 \| blank/); assert.equal(d.split('\n').length, 2);
});

test('fields the page relies on', () => {
  const p = P.impose(28, { perSig: 3, binding: 'right' });
  assert.equal(p.binding, 'right'); assert.equal(P.impose(4, {}).binding, 'left'); assert.equal(p.sides, 14);
  assert.deepEqual(p.sheets.map(s => [s.sig, s.index]), [[1, 1], [1, 2], [1, 3], [2, 1], [2, 2], [2, 3], [3, 1]]);
  assert.match(P.describe(p), /Sheet 4 \(signature 2\): front/); assert.doesNotMatch(P.describe(P.impose(28, {})), /signature/);
});

test('fractional counts round down; old Mac line endings split too', () => {
  assert.equal(P.impose(4.6, {}).n, 4); assert.equal(P.impose(4.6, {}).sheets.length, 1);
  assert.deepEqual(P.parsePages('a\r---\rb'), ['a', 'b']);
});

test('two signatures mention signature, one does not', () => {
  assert.match(P.describe(P.impose(16, { perSig: 2 })), /signature 2/);
  assert.doesNotMatch(P.describe(P.impose(16, { perSig: 4 })), /signature/);
});
