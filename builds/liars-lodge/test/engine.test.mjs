import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const L = createRequire(import.meta.url)('../src/lodge.js');
const K = true, N = false;
const P = (statements) => ({ n: statements.length, statements });

test('statements evaluate as written', () => {
  assert.equal(L.evalStmt({ t: 'lit', a: 1, v: N }, [K, N]), true);
  assert.equal(L.evalStmt({ t: 'same', a: 0, b: 1 }, [K, N]), false);
  assert.equal(L.evalStmt({ t: 'diff', a: 0, b: 1 }, [K, N]), true);
  assert.equal(L.evalStmt({ t: 'and', p: { a: 0, v: K }, q: { a: 1, v: K } }, [K, N]), false);
  assert.equal(L.evalStmt({ t: 'or', p: { a: 0, v: N }, q: { a: 1, v: N } }, [K, N]), true);
  assert.equal(L.evalStmt({ t: 'imp', p: { a: 0, v: K }, q: { a: 1, v: K } }, [K, N]), false);
  assert.equal(L.evalStmt({ t: 'imp', p: { a: 0, v: N }, q: { a: 1, v: K } }, [K, N]), true);
  assert.equal(L.evalStmt({ t: 'count', n: 1 }, [K, N, K]), true);
  assert.equal(L.evalStmt({ t: 'count', n: 2 }, [K, N, K]), false);
});
test('wording', () => {
  assert.equal(L.text({ t: 'lit', a: 1, v: N }), 'Bo is a knave.');
  assert.equal(L.text({ t: 'imp', p: { a: 0, v: K }, q: { a: 2, v: N } }), 'If Ada is a knight, then Cy is a knave.');
  assert.equal(L.text({ t: 'count', n: 1 }), 'Exactly 1 of us is a knave.');
  assert.equal(L.text({ t: 'count', n: 3 }), 'Exactly 3 of us are knaves.');
});
test('a classic two-person puzzle has the one seating worked by hand', () => {
  // Ada: "Bo is a knave."  Bo: "Ada and I are the same kind."  -> Ada knight, Bo knave.
  const p = P([{ t: 'lit', a: 1, v: N }, { t: 'same', a: 1, b: 0 }]);
  assert.deepEqual(L.solutions(p), [[K, N]]);
  assert.equal(L.straightDeduction(p), false);   // each statement mentions the other, so one guess is needed
});
test('a lone guest saying "exactly 1 of us is a knave" is a paradox: no seating works', () => {
  assert.deepEqual(L.solutions(P([{ t: 'count', n: 1 }])), []);   // knight: 0 knaves, so false; knave: 1 knave, so true
});
test('generator: unique solution at every level, deterministic, hidden seating differs by seed', () => {
  for (let lv = 0; lv < 4; lv++) for (let s = 1; s <= 25; s++) {
    const p = L.generate(s, lv), q = L.generate(s, lv);
    assert.equal(L.solutions(p).length, 1); assert.deepEqual(p, q); assert.equal(p.n, L.LEVELS[lv].n);
    assert.equal(p.statements.length, p.n);
  }
  assert.notDeepEqual(L.generate(1, 1).statements, L.generate(2, 1).statements);
});
test('nobody refers to themselves except in counts', () => {
  for (let s = 1; s <= 60; s++) { const p = L.generate(s, 3); p.statements.forEach((x, i) => {
    const refs = x.t === 'lit' ? [x.a] : x.t === 'same' || x.t === 'diff' ? [x.a, x.b] : x.t === 'count' ? [] : [x.p.a, x.q.a];
    assert.ok(!refs.includes(i)); }); }
});
test('every statement type shows up', () => {
  const seen = new Set(); for (let s = 1; s <= 80; s++) for (const x of L.generate(s, 3).statements) seen.add(x.t);
  assert.deepEqual([...seen].sort(), ['and', 'count', 'diff', 'imp', 'lit', 'or', 'same']);
});
test('isSolved only for the one true seating, and needs every mark', () => {
  const p = L.generate(5, 1), s = L.solutions(p)[0];
  assert.equal(L.isSolved(p, s), true);
  assert.equal(L.isSolved(p, s.map((v, i) => (i === 0 ? null : v))), false);
  assert.equal(L.isSolved(p, s.map((v, i) => (i === 0 ? !v : v))), false);
});
test('violations: only marks that break their own statement however the rest go', () => {
  const p = P([{ t: 'lit', a: 1, v: N }, { t: 'same', a: 1, b: 0 }]);
  assert.deepEqual(L.violations(p, [N, null]), []);            // Ada knave: Bo could still be a knight
  assert.deepEqual(L.violations(p, [N, K]), [1]);              // Ada's false statement suits a knave; knight Bo says 'same kind' but they differ
});
test('hints: forced person is sound; wrong marks are reported; solved gives done', () => {
  for (let s = 1; s <= 30; s++) for (let lv = 0; lv < 4; lv++) {
    const p = L.generate(s, lv), sol = L.solutions(p)[0], marks = sol.map(() => null);
    const order = [...sol.keys()];
    for (const i of order) {
      const h = L.hint(p, marks);
      assert.ok(h.kind === 'local' || h.kind === 'forced'); assert.equal(sol[h.person], h.value);
      marks[h.person] = h.value;
      if (marks.every((x) => x !== null)) break;
    }
    assert.ok(marks.every((x, i) => x === sol[i]));
    assert.equal(L.hint(p, marks).kind, 'done');
    const wrong = sol.map((v, i) => (i === 0 ? !v : null)); const w = L.consistent(p, wrong).length;
    assert.equal(L.hint(p, wrong).kind === 'wrong', w === 0);
  }
});
test('daily seed is the date as YYYYMMDD', () => {
  assert.equal(L.dailySeed(new Date(2026, 11, 28)), 20261228);
  assert.equal(L.dailySeed(new Date(2027, 0, 5)), 20270105);
});

test('level sizes are 4, 5, 6 and 7 guests', () => { assert.deepEqual(L.LEVELS.map((l) => l.n), [4, 5, 6, 7]); assert.deepEqual([0, 1, 2, 3].map((lv) => L.generate(3, lv).n), [4, 5, 6, 7]); });
test('pair statements name two different people, counts reach every value up to everyone', () => {
  const counts = new Set();
  for (let s = 1; s <= 200; s++) for (const x of L.generate(s, 0).statements) {
    if (x.t === 'same' || x.t === 'diff') assert.notEqual(x.a, x.b);
    if (x.t === 'and' || x.t === 'or' || x.t === 'imp') assert.notEqual(x.p.a, x.q.a);
    if (x.t === 'count') counts.add(x.n);
  }
  assert.deepEqual([...counts].sort(), [0, 1, 2, 3, 4]);
});
test('with nothing marked there is nothing to violate', () => { const p = L.generate(9, 2); assert.deepEqual(L.violations(p, p.statements.map(() => null)), []); });
test('forced hints (no single statement decides) are true in every fitting seating', () => {
  let forced = 0;
  for (let s = 1; s <= 60; s++) { const p = L.generate(s, 1), sol = L.solutions(p)[0];
    const h = L.hint(p, sol.map(() => null)); if (h.kind !== 'forced') continue; forced++;
    assert.equal(h.value, sol[h.person]); }
  assert.ok(forced > 5, 'forced hints should occur: ' + forced);
});
