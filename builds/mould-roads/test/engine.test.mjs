// Run: node --test test/engine.test.mjs   (set ENGINE=path to test a mutated copy)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const here = fileURLToPath(new URL('.', import.meta.url));
const M = require(process.env.ENGINE || here + '../src/engine.js');
const near = (a, b, t = 1e-9) => assert.ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(a), Math.abs(b)), a + ' vs ' + b);
const allEdges = (g) => [...g.edges.keys()];

test('lattice has the right node, edge and neighbour counts', () => {
  for (const [W, H] of [[2, 2], [3, 3], [5, 4], [8, 7], [24, 15]]) {
    const g = M.buildGraph(W, H, 3);
    assert.equal(g.n, W * H);
    // horizontal: H(W-1); each row pair: even rows give 2W-1 links, odd rows give 2W-1 links
    assert.equal(g.edges.length, H * (W - 1) + (H - 1) * (2 * W - 1), W + 'x' + H);
    const seen = new Set();
    for (const [a, b] of g.edges) { assert.ok(a !== b); const k = Math.min(a, b) + ',' + Math.max(a, b); assert.ok(!seen.has(k)); seen.add(k); }
    for (let e = 0; e < g.edges.length; e++) near(g.len[e], Math.hypot(g.x[g.edges[e][0]] - g.x[g.edges[e][1]], g.y[g.edges[e][0]] - g.y[g.edges[e][1]]));
    for (let e = 0; e < g.edges.length; e++) assert.ok(g.len[e] > 0.3 && g.len[e] < 2, 'jitter keeps lengths sane');
  }
  const g = M.buildGraph(24, 15, 11); // interior node of a triangular lattice has 6 neighbours
  assert.equal(g.inc[7 * 24 + 10].length, 6);
  assert.equal(g.inc[0].length >= 2, true);
});
test('same seed gives the same lattice, different seeds differ', () => {
  const a = M.buildGraph(6, 5, 9), b = M.buildGraph(6, 5, 9), c = M.buildGraph(6, 5, 10);
  assert.deepEqual([...a.x], [...b.x]); assert.notDeepEqual([...a.x], [...c.x]);
  const z = M.buildGraph(4, 4, 1, 0); near(z.len[0], 1); near(z.x[1] - z.x[0], 1);
});

test('solve: unit current in at the source, out at the sink, conserved at every other node', () => {
  const g = M.buildGraph(9, 7, 5), s = M.createSim(g);
  for (let e = 0; e < g.edges.length; e++) s.D[e] = 0.2 + ((e * 37) % 11) / 5;
  const r = M.solve(s, 3, 50);
  const net = new Float64Array(g.n);
  for (let e = 0; e < g.edges.length; e++) { net[g.edges[e][0]] += r.Q[e]; net[g.edges[e][1]] -= r.Q[e]; }
  for (let i = 0; i < g.n; i++) near(net[i] + 0, i === 3 ? 1 : i === 50 ? -1 : 0, 1e-9);
  assert.ok(r.resid < 1e-10);
  // Ohm's law on each edge
  for (let e = 0; e < g.edges.length; e++) near(r.Q[e], s.D[e] / g.len[e] * (r.p[g.edges[e][0]] - r.p[g.edges[e][1]]));
});
test('solve on a hand-built circuit: two parallel roads share current by conductance', () => {
  // 2x2 lattice with zero jitter: nodes 0,1 / 2,3. Use sim with unit lengths; set D so that path 0-1-3 has twice the flow of 0-2-3
  const g = M.buildGraph(2, 2, 1, 0), s = M.createSim(g);
  s.D.fill(1e-12);
  const id = (a, b) => g.edges.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
  const e01 = id(0, 1), e13 = id(1, 3), e02 = id(0, 2), e23 = id(2, 3);
  // route 0-1-3 has series conductance 2/2=1 (D=2 each, len 1 -> 2 each, series 1); route 0-2-3 has D=1 -> series 0.5
  s.D[e01] = s.D[e13] = 2; s.D[e02] = s.D[e23] = 1;
  const r = M.solve(s, 0, 3);
  near(r.Q[e01], 2 / 3, 1e-6); near(r.Q[e02], 1 / 3, 1e-6); near(r.Q[e13], 2 / 3, 1e-6); near(r.Q[e23], 1 / 3, 1e-6);
});
test('solve refuses impossible pairs and never sends current through blocked nodes', () => {
  const g = M.buildGraph(7, 5, 2), s = M.createSim(g);
  assert.equal(M.solve(s, 4, 4), null);
  s.blocked[10] = 1; assert.equal(M.solve(s, 10, 20), null); assert.equal(M.solve(s, 20, 10), null);
  // wall of blocked nodes across column 3 splits the map
  const w = M.createSim(g);
  for (let r = 0; r < 5; r++) { w.blocked[r * 7 + 3] = 1; w.blocked[r * 7 + 4] = 1; }
  assert.equal(M.solve(w, 0, 6), null);
  assert.equal(M.stepPair(w, 0, 6), -1);
  const b = M.createSim(g); b.blocked[17] = 1; b.blocked[16] = 1;
  const r = M.solve(b, 14, 20);
  for (let e = 0; e < g.edges.length; e++) if (b.blocked[g.edges[e][0]] || b.blocked[g.edges[e][1]]) assert.equal(r.Q[e], 0);
});

function activeSet(s, frac) { return new Set(M.activeEdges(s, frac)); }
function pathOf(g, set, a, b) { // is the active set a simple path from a to b?
  const deg = new Map();
  for (const e of set) for (const v of g.edges[e]) deg.set(v, (deg.get(v) || 0) + 1);
  return deg.get(a) === 1 && deg.get(b) === 1 && [...deg].every(([v, d]) => v === a || v === b ? d === 1 : d === 2);
}
test('one pair, trunk bias 1.5: the network converges to exactly the shortest path', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const g = M.buildGraph(14, 10, seed), s = M.createSim(g, { gamma: 1.5 });
    const a = 14 * 1 + 1 + seed, b = 14 * 8 + 11 - seed;
    for (let i = 0; i < 500; i++) M.stepPair(s, a, b);
    const act = activeSet(s, 0.03);
    const sp = M.dijkstra(g, g.n, allEdges(g), a)[b];
    let L = 0; for (const e of act) L += g.len[e];
    assert.ok(pathOf(g, act, a, b), 'seed ' + seed + ' is a path');
    near(L, sp, 1e-9);
  }
});
test('one pair, trunk bias 1: the widest roads are exactly the shortest path, and the rest keep thinning', () => {
  const g = M.buildGraph(14, 10, 4), s = M.createSim(g, { gamma: 1 });
  const a = 20, b = 14 * 8 + 9;
  let prev = Infinity;
  for (let i = 1; i <= 1500; i++) {
    M.stepPair(s, a, b);
    if (i % 500 === 0) { const n = M.activeEdges(s, 0.03).length; assert.ok(n <= prev); prev = n; }
  }
  const strong = activeSet(s, 0.5), sp = M.dijkstra(g, g.n, allEdges(g), a)[b];
  let L = 0; for (const e of strong) L += g.len[e];
  near(L, sp, 1e-9); assert.ok(pathOf(g, strong, a, b));
});
test('a lake forces the shortest path around it, and the mould finds that detour', () => {
  const g = M.buildGraph(12, 9, 2, 0), s = M.createSim(g, { gamma: 1.5 });
  const a = 4 * 12 + 0, b = 4 * 12 + 11;
  for (const c of [4, 5, 6, 7]) for (const r of [2, 3, 4, 5, 6]) s.blocked[r * 12 + c + (r & 1 ? 0 : 0)] = 1;
  const free = M.createSim(g); const direct = M.dijkstra(g, g.n, allEdges(g), a)[b];
  for (let i = 0; i < 600; i++) M.stepPair(s, a, b);
  const act = M.activeEdges(s, 0.03); let L = 0; for (const e of act) L += g.len[e];
  const around = M.dijkstra(g, g.n, allEdges(g).filter((e) => M.usable(s, e)), a)[b];
  assert.ok(around > direct + 0.5, 'the lake costs something: ' + around + ' vs ' + direct);
  near(L, around, 1e-9);
  for (const e of act) assert.ok(M.usable(s, e));
  assert.ok(free);
});
test('growth rule: with unit current D moves toward |Q|^gamma by dt, floor applied', () => {
  const g = M.buildGraph(5, 4, 8), s = M.createSim(g, { gamma: 1.7, dt: 0.3 });
  const before = Float64Array.from(s.D);
  const r = M.solve(s, 1, 17);
  M.stepPair(s, 1, 17);
  for (let e = 0; e < g.edges.length; e++) {
    const want = Math.max(M.FLOOR, before[e] + 0.3 * (Math.pow(Math.abs(r.Q[e]), 1.7) - before[e]));
    near(s.D[e], want, 1e-12);
  }
  const t = M.createSim(g, { gamma: 1, dt: 1 });
  M.stepPair(t, 1, 17); // dt = 1 sets D to |Q|, floored
  const r2 = M.solve(M.createSim(g), 1, 17);
  for (let e = 0; e < g.edges.length; e++) near(t.D[e], Math.max(M.FLOOR, Math.abs(r2.Q[e])), 1e-12);
});
test('pair schedule visits every pair once per round, in index order', () => {
  assert.deepEqual(M.pairList([9, 3, 5]), [[3, 5], [3, 9], [5, 9]]);
  assert.deepEqual(M.pairList([4]), []);
  const g = M.buildGraph(6, 5, 1), s = M.createSim(g); s.foods = [20, 3, 11];
  const seen = [];
  const orig = s.D; for (let i = 0; i < 6; i++) { seen.push(s.k); M.advance(s); }
  assert.deepEqual(seen, [0, 1, 2, 3, 4, 5]); assert.equal(s.k, 6);
  const none = M.createSim(g); assert.equal(M.advance(none), -1); assert.ok(orig);
});
test('advance with one town does nothing; unreachable pairs report -1 but still count a step', () => {
  const g = M.buildGraph(6, 5, 1), s = M.createSim(g); s.foods = [3];
  assert.equal(M.advance(s), -1); assert.equal(s.k, 0);
});

test('metrics on a hand-built road: 3 towns in a row joined by a chain', () => {
  const g = M.buildGraph(4, 2, 1, 0), s = M.createSim(g);
  s.D.fill(1e-6);
  const id = (a, b) => g.edges.findIndex(([p, q]) => (p === a && q === b) || (p === b && q === a));
  for (const [a, b] of [[0, 1], [1, 2], [2, 3]]) s.D[id(a, b)] = 1;
  s.foods = [0, 2, 3];
  const m = M.metrics(s);
  assert.equal(m.roads, 3); near(m.length, 3); near(m.mst, 3);
  near(m.ratio, 1); assert.equal(m.pairs, 3); assert.equal(m.linked, 3);
  near(m.meanDetour, 1); near(m.maxDetour, 1);
  s.foods = [0, 5]; // node 5 is off the chain
  const m2 = M.metrics(s); assert.equal(m2.linked, 0); assert.equal(m2.meanDetour, null);
  s.D[id(0, 1)] = 1e-6; // break the chain: threshold is relative to the widest road
  assert.equal(M.metrics(s).roads, 2);
});
test('active threshold is relative: 3% of the widest', () => {
  const g = M.buildGraph(3, 2, 1, 0), s = M.createSim(g); s.D.fill(0.01);
  s.D[0] = 1; s.D[1] = 0.03; s.D[2] = 0.0299;
  const a = new Set(M.activeEdges(s, 0.03)); assert.ok(a.has(0) && a.has(1) && !a.has(2));
  s.blocked[g.edges[1][0]] = 1; assert.ok(!new Set(M.activeEdges(s)).has(1));
});
test('mst length and nearest node', () => {
  const g = M.buildGraph(4, 2, 1, 0);
  near(M.mstLength(g, [0, 1, 2, 3]), 3); near(M.mstLength(g, [0]), 0);
  near(M.mstLength(g, [0, 3]), 3);
  assert.equal(M.nearest(g, 2.05, 0.05, 0.7), 2); assert.equal(M.nearest(g, 30, 30), -1);
  assert.equal(M.nearest(g, 0.6, 0.5, 0.3), -1);
});
test('regrowing (resetD) restores an even web and the step counter', () => {
  const g = M.buildGraph(5, 4, 1), s = M.createSim(g); s.foods = [0, 19];
  for (let i = 0; i < 5; i++) M.advance(s);
  assert.ok(s.D.some((v) => v !== 1)); M.resetD(s);
  assert.ok(s.D.every((v) => v === 1)); assert.equal(s.k, 0);
});
test('more trunk bias never gives a longer network on the same towns (typical case)', () => {
  const g = M.buildGraph(16, 11, 6);
  const foods = [17, 30, 90, 150, 170];
  const len = (gamma) => { const s = M.createSim(g, { gamma }); s.foods = foods; for (let i = 0; i < 1500; i++) M.advance(s); return M.metrics(s).length; };
  assert.ok(len(1.8) <= len(1.0) + 1e-9, 'sparser at 1.8');
});

test('defaults, step return value, floor on a zeroed web, maxD ignoring blocked roads, nearest default radius and boundary', () => {
  const g = M.buildGraph(6, 5, 3), s = M.createSim(g);
  assert.equal(s.gamma, 1); assert.equal(s.dt, 0.5); assert.ok(s.D.every((v) => v === 1));
  const before = Float64Array.from(s.D); const ch = M.stepPair(s, 2, 25);
  let want = 0; for (let e = 0; e < s.D.length; e++) want = Math.max(want, Math.abs(s.D[e] - before[e]));
  near(ch, want, 1e-12); assert.ok(ch > 0.01);
  const z = M.createSim(g); z.D.fill(0);
  const r = M.solve(z, 2, 25); assert.ok(r && r.iters > 0 && r.p.every(Number.isFinite) && r.resid < 1e-9, 'a web of zeros still carries current through the floor');
  const f = M.createSim(g); f.D.fill(M.FLOOR);
  const r2 = M.solve(f, 2, 25); for (let e = 0; e < r.Q.length; e++) near(r.Q[e], r2.Q[e], 1e-9);
  const b = M.createSim(g); b.D.fill(1); b.blocked[8] = 1; for (const e of g.inc[8]) b.D[e] = 50;
  near(M.maxD(b), 1); assert.equal(M.activeEdges(b).length, g.edges.length - g.inc[8].length);
  const z0 = M.buildGraph(4, 2, 1, 0);
  assert.equal(M.nearest(z0, -1.5, 0), -1, 'default radius is 0.7');
  assert.equal(M.nearest(z0, -0.7, 0), 0, 'a point exactly at the radius counts');
  assert.equal(M.nearest(z0, -0.71, 0), -1);
});
