// Run: node --test test/engine.test.mjs   (needs python3 for the independent oracle)
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as N from '../src/net.js';

const here = fileURLToPath(new URL('.', import.meta.url));
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function randomNet(r, n, len) {
  const net = [];
  for (let k = 0; k < len; k++) { const a = Math.floor(r() * n); let b = Math.floor(r() * (n - 1)); if (b >= a) b++; net.push(N.makeComparator(a, b, n)); }
  return net;
}
function perturbed(r, n, base) { // a good network with a few comparators dropped or added: close calls
  const net = base.filter(() => r() > 0.12);
  if (r() < 0.5) net.splice(Math.floor(r() * (net.length + 1)), 0, randomNet(r, n, 1)[0]);
  return net;
}

test('ready-made networks sort, with the known sizes and depths', () => {
  for (let n = 2; n <= 8; n++) {
    assert.equal(N.analyze(n, N.OPTIMAL[n]).count, 0, `optimal ${n}`);
    assert.equal(N.OPTIMAL[n].length, N.BEST[n].size, `size ${n}`);
    assert.equal(N.analyze(n, N.bubble(n)).count, 0, `bubble ${n}`);
    assert.equal(N.analyze(n, N.oddEven(n)).count, 0, `odd-even ${n}`);
    assert.equal(N.bubble(n).length, n * (n - 1) / 2);
  }
  for (const n of [2, 3, 4, 6, 7, 8]) assert.equal(N.layout(n, N.OPTIMAL[n]).depth, N.BEST[n].depth, `depth ${n}`);
  assert.equal(N.layout(5, N.OPTIMAL[5]).depth, 6); // size-best and depth-best (5) cannot both hold at n = 5
});

test('a network one comparator short of optimal fails for n = 4..7', () => {
  for (let n = 4; n <= 7; n++) for (let k = 0; k < N.OPTIMAL[n].length; k++) {
    const cut = N.OPTIMAL[n].filter((_, i) => i !== k);
    assert.ok(N.analyze(n, cut).count > 0, `n=${n} without #${k} still sorts, so it was not optimal`);
  }
});

test('engine agrees with the permutation oracle on 600 networks', () => {
  const r = rng(20261230);
  const cases = [];
  for (let c = 0; c < 600; c++) {
    const n = 2 + Math.floor(r() * 7);
    const net = c % 3 === 0 ? perturbed(r, n, N.OPTIMAL[n]) : c % 3 === 1 ? randomNet(r, n, Math.floor(r() * 26)) : perturbed(r, n, N.oddEven(n));
    cases.push({ n, net });
  }
  const dir = mkdtempSync(join(tmpdir(), 'sb-'));
  const file = join(dir, 'cases.json');
  writeFileSync(file, JSON.stringify(cases));
  const want = JSON.parse(execFileSync('python3', ['-I', join(here, 'oracle.py'), file], { maxBuffer: 1 << 28 }));
  let sorting = 0, failing = 0, redundantSeen = 0;
  cases.forEach(({ n, net }, c) => {
    const w = want[c], a = N.analyze(n, net), tag = `case ${c} n=${n}`;
    assert.equal(a.sorts, w.sorts, tag + ' sorts');
    assert.equal(a.count, w.bad01, tag + ' 0/1 failures');
    assert.equal(a.sorts, w.unsortedPerms === 0, tag + ' 0-1 principle');
    assert.deepEqual(N.redundant(n, net), w.redundant, tag + ' redundant');
    const L = N.layout(n, net);
    assert.equal(L.depth, w.depth, tag + ' depth');
    assert.deepEqual(L.layer, w.layer, tag + ' layers');
    const nx = N.bestNext(n, net);
    if (w.next === null) assert.equal(nx, null, tag + ' bestNext of a sorter');
    else { assert.deepEqual(nx.comparator, w.next.comparator, tag + ' hint'); assert.equal(nx.count, w.next.count, tag + ' hint count'); }
    if (a.sorts) sorting++; else failing++;
    redundantSeen += w.redundant.filter(Boolean).length;
  });
  assert.ok(sorting >= 50 && failing >= 50, `sweep must hold both outcomes (${sorting} sort, ${failing} fail)`);
  assert.ok(redundantSeen >= 100, 'sweep must contain redundant comparators');
});

test('deleting every redundant comparator leaves the same function on all permutations of 1..6', () => {
  const r = rng(7);
  for (let c = 0; c < 60; c++) {
    const n = 6, net = randomNet(r, n, 22), red = N.redundant(n, net), slim = net.filter((_, i) => !red[i]);
    const perm = [0, 1, 2, 3, 4, 5];
    for (let t = 0; t < 40; t++) {
      for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
      assert.deepEqual(N.run(slim, perm).out, N.run(net, perm).out);
    }
  }
});

test('trace shows each comparator as one step and ends where run ends', () => {
  const net = N.OPTIMAL[5];
  const t = N.trace(net, [4, 2, 5, 1, 3]);
  assert.equal(t.length, net.length + 1);
  assert.deepEqual(t[0], [4, 2, 5, 1, 3]);
  assert.deepEqual(t[t.length - 1], [1, 2, 3, 4, 5]);
  assert.deepEqual(t[1], [2, 4, 5, 1, 3]); // comparator 0-1 swaps 4 and 2
  assert.deepEqual(N.run(net, [4, 2, 5, 1, 3]).swaps.slice(0, 2), [true, false]);
});

test('a bad input is named exactly: one comparator on 3 wires', () => {
  const a = N.analyze(3, [[0, 1]]);
  assert.equal(a.count, 3);
  assert.deepEqual(a.bad.map((m) => N.maskToBits(m, 3)), ['100', '010', '110']); // wire 0 first
});

test('serialize and parse round-trip, and bad text is refused with a reason', () => {
  const r = rng(3);
  for (let c = 0; c < 200; c++) { const n = 2 + Math.floor(r() * 7), net = randomNet(r, n, Math.floor(r() * 30)); assert.deepEqual(N.parse(N.serialize(n, net)), { n, net }); }
  assert.equal(N.serialize(5, [[0, 1], [3, 4]]), '5:0-1 3-4');
  assert.deepEqual(N.parse('4:'), { n: 4, net: [] });
  assert.deepEqual(N.parse(' 3: 2-0 1-2 '), { n: 3, net: [[0, 2], [1, 2]] });
  assert.throws(() => N.parse('9:0-1'), /wires must be 2 to 8/);
  assert.throws(() => N.parse('1:'), /wires must be 2 to 8/);
  assert.throws(() => N.parse('3:0-3'), /out of range/);
  assert.throws(() => N.parse('3:1-1'), /two different wires/);
  assert.throws(() => N.parse('3:0-1 x'), /cannot read "x"/);
  assert.throws(() => N.parse('hello'), /expected/);
  assert.throws(() => N.parse('4:' + Array(61).fill('0-1').join(' ')), /at most 60/);
});

test('limits: 8 wires checks 256 inputs, hint is null once sorted', () => {
  assert.equal(N.analyze(8, []).total, 256);
  assert.equal(N.analyze(2, []).count, 1);
  assert.equal(N.bestNext(4, N.OPTIMAL[4]), null);
  assert.equal(N.analyze(8, []).count, 256 - 9);
  assert.deepEqual(N.bestNext(2, []), { comparator: [0, 1], count: 0, before: 1 });
  assert.equal(N.isSortedMask(0b1100, 4), true);
  assert.equal(N.isSortedMask(0b0101, 4), false);
});

test('equal values do not count as a swap; wires below 0 are refused', () => {
  assert.deepEqual(N.run([[0, 1]], [3, 3]).swaps, [false]);
  assert.deepEqual(N.run([[0, 1]], [3, 2]), { out: [2, 3], swaps: [true] });
  assert.throws(() => N.makeComparator(-1, 2, 4), /out of range/);
  assert.throws(() => N.makeComparator(1, -2, 4), /out of range/);
  assert.throws(() => N.makeComparator(0, 1.5, 4), /whole numbers/);
});
