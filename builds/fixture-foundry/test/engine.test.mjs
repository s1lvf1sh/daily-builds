import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../src/engine.js';

test('4 teams: the circle method gives the textbook three rounds', () => {
  const s = e.roundRobin(4);
  assert.equal(s.rounds.length, 3);
  const pairs = s.rounds.map((r) => r.map(([h, a]) => [h, a].sort().join('v')).sort().join(' '));
  assert.deepEqual(pairs, ['0v3 1v2', '0v2 1v3', '0v1 2v3']);
});
test('every pair meets exactly once, everyone plays once a round (2..32 teams)', () => {
  for (let n = 2; n <= 32; n++) {
    const s = e.roundRobin(n);
    assert.equal(s.rounds.length, n % 2 ? n : n - 1);
    const seen = new Set();
    s.rounds.forEach((games, r) => {
      const busy = new Set();
      for (const [h, a] of games) {
        assert.notEqual(h, a); assert.ok(h < n && a < n);
        for (const t of [h, a]) { assert.ok(!busy.has(t), `n=${n} r=${r} team ${t} twice`); busy.add(t); }
        const k = [h, a].sort((x, y) => x - y).join('-'); assert.ok(!seen.has(k)); seen.add(k);
      }
      if (n % 2) { assert.equal(busy.size, n - 1); assert.ok(!busy.has(s.byes[r])); } else assert.equal(s.byes[r], -1);
    });
    assert.equal(seen.size, n * (n - 1) / 2);
  }
});
test('odd n: each team rests exactly once', () => {
  for (const n of [3, 5, 9, 15, 31]) {
    const s = e.roundRobin(n), c = new Array(n).fill(0);
    s.byes.forEach((b) => c[b]++);
    assert.ok(c.every((x) => x === 1), `n=${n}`);
  }
});
test('even n reaches the minimum n - 2 breaks; odd n has none', () => {
  for (let n = 4; n <= 32; n += 2) assert.equal(e.totalBreaks(e.roundRobin(n)), e.minBreaksEven(n), `n=${n}`);
  for (let n = 3; n <= 31; n += 2) assert.equal(e.totalBreaks(e.roundRobin(n)), 0, `n=${n}`);
});
test('home games differ by at most one between teams (single round-robin)', () => {
  for (let n = 3; n <= 32; n++) {
    const h = e.venueStrings(e.roundRobin(n)).map((v) => [...v].filter((c) => c === 'H').length);
    assert.ok(Math.max(...h) - Math.min(...h) <= 1, `n=${n} ${h}`);
  }
});
test('double round-robin: each ordered pair once, equal home counts', () => {
  for (const n of [2, 3, 4, 5, 8, 11]) {
    const s = e.doubleRoundRobin(n), seen = new Set();
    for (const g of s.rounds) for (const [h, a] of g) { const k = h + '>' + a; assert.ok(!seen.has(k)); seen.add(k); }
    assert.equal(seen.size, n * (n - 1));
    const hs = e.venueStrings(s).map((v) => [...v].filter((c) => c === 'H').length);
    assert.ok(hs.every((x) => x === n - 1));
  }
});
test('breaksOf: a bye resets the run', () => {
  assert.equal(e.breaksOf('HHAAH'), 2);
  assert.equal(e.breaksOf('H-HA'), 0);
  assert.equal(e.breaksOf('HAHA'), 0);
});
test('bracket order is the standard seeding', () => {
  assert.deepEqual(e.bracketOrder(8), [1, 8, 4, 5, 2, 7, 3, 6]);
  assert.deepEqual(e.bracketOrder(2), [1, 2]);
});
test('bracket: byes go to the top seeds, counts add up', () => {
  const b = e.bracket(6);
  assert.equal(b.size, 8); assert.deepEqual(b.byes.sort(), [1, 2]); assert.equal(b.played, 2);
  for (let n = 2; n <= 64; n++) {
    const k = e.bracket(n);
    assert.equal(k.byes.length, k.size - n); assert.equal(k.played + k.byes.length, k.size / 2);
    assert.deepEqual(k.byes.slice().sort((x, y) => x - y), Array.from({ length: k.size - n }, (_, i) => i + 1));
  }
});
test('shuffle is a deterministic permutation', () => {
  const a = e.shuffled([...Array(20).keys()], 7), b = e.shuffled([...Array(20).keys()], 7), c = e.shuffled([...Array(20).keys()], 8);
  assert.deepEqual(a, b); assert.notDeepEqual(a, c); assert.deepEqual(a.slice().sort((x, y) => x - y), [...Array(20).keys()]);
});
test('names: trimmed, deduplicated, control characters removed', () => {
  assert.deepEqual(e.cleanNames(' Reds \nreds\n\nBlues\u0007\n'), ['Reds', 'reds 2', 'Blues']);
});
test('csv quoting and formula protection', () => {
  assert.equal(e.csvCell('a,b'), '"a,b"'); assert.equal(e.csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(e.csvCell('=SUM(A1)'), "'=SUM(A1)"); assert.equal(e.csvCell('plain'), 'plain');
  const csv = e.toCsv(e.roundRobin(3), ['A', 'B', 'C']);
  assert.ok(csv.startsWith('Round,Home,Away\r\n')); assert.equal(csv.trim().split('\r\n').length, 1 + 3 + 3); // 3 games + 3 byes
});
test('share codec round-trips and rejects junk', () => {
  const x = { mode: 'rr', double: true, seed: 12345, names: ['A b', 'C&d', 'é'] };
  assert.deepEqual(e.decode(e.encode(x)), x);
  assert.equal(e.decode('x~y'), null); assert.equal(e.decode('r~s~1~onlyone'), null); assert.equal(e.decode('r~s~99999999999~a~b'), null);
});
test('bad sizes throw', () => {
  assert.throws(() => e.roundRobin(1)); assert.throws(() => e.roundRobin(33)); assert.throws(() => e.bracket(1)); assert.throws(() => e.roundRobin(2.5));
});
test('breaksOf: rest rounds in a row are not breaks', () => { assert.equal(e.breaksOf('H--A'), 0); assert.equal(e.breaksOf('--HH'), 1); });
test('csv: every formula-starting character is guarded', () => {
  for (const c of ['=', '+', '-', '@']) assert.equal(e.csvCell(c + 'x'), "'" + c + 'x');
});
test('shuffle: all 6 orders of 3 items appear over many seeds (uniform enough)', () => {
  const seen = new Map();
  for (let s = 0; s < 3000; s++) { const k = e.shuffled([0, 1, 2], s).join(''); seen.set(k, (seen.get(k) || 0) + 1); }
  assert.equal(seen.size, 6);
  for (const v of seen.values()) assert.ok(v > 400 && v < 600, [...seen].join());
});
