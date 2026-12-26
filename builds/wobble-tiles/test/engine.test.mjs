import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as T from '../src/tiles.js';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
const cases = JSON.parse(readFileSync(here('cases.json'), 'utf8'));
const expected = JSON.parse(readFileSync(here('expected.json'), 'utf8'));
const st = (c) => ({ type: c.type, corners: c.corners, edges: c.edges, strokes: [] });
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));

test('oracle: outline points equal the independent Python outline', () => {
  cases.forEach((c, k) => {
    const o = T.outline(st(c)), e = expected[k].outline;
    assert.equal(o.length, e.length, `case ${k} length`);
    o.forEach((p, i) => { assert.ok(close(p[0], e[i][0]) && close(p[1], e[i][1]), `case ${k} point ${i}`); });
  });
});
test('oracle: area, cell area and crossing flag agree', () => {
  cases.forEach((c, k) => {
    const a = T.analyse(st(c)), e = expected[k];
    assert.ok(close(a.area, e.area), `area ${k}`); assert.ok(close(a.cell, e.cell), `cell ${k}`);
    assert.equal(a.crossings.length, e.crossings, `crossings ${k}`);
    assert.equal(a.valid, e.crossings === 0, `valid ${k}`);
    assert.ok(a.areaMatchesCell, `area equals one lattice cell ${k}`);
  });
});
test('oracle: copies cover each point the same number of times as the oracle (28,800 points)', () => {
  let n = 0;
  cases.forEach((c, k) => {
    const s = st(c), an = T.analyse(s);
    c.points.forEach(([x, y], i) => { assert.equal(T.coverage(s, x, y, an), expected[k].counts[i], `case ${k} point ${i}`); n++; });
  });
  assert.equal(n, 28800);
});
test('a valid tile is covered exactly once everywhere (the headline claim)', () => {
  let valid = 0;
  cases.forEach((c, k) => { if (expected[k].crossings === 0) { valid++; assert.ok(expected[k].counts.every((x) => x === 1)); } });
  assert.ok(valid >= 90);
});
test('hand case: straight parallelogram is a square, area 10000, 128 samples', () => {
  const s = T.baseState('para'), a = T.analyse(s);
  assert.equal(a.pts.length, 128); assert.ok(close(a.area, 10000)); assert.ok(a.valid);
  assert.deepEqual(a.pts[0], [0, 0]); assert.deepEqual(T.bbox(a.pts), { x0: 0, y0: 0, x1: 100, y1: 100 });
});
test('hand case: regular hexagon area 3*sqrt(3)/2 * side^2', () => {
  const s = T.baseState('hex'), a = T.analyse(s);
  assert.ok(Math.abs(a.area - 1.5 * Math.sqrt(3) * 2500) < 20, String(a.area));  // corners use 43.3 for 43.30127
  assert.ok(a.valid);
});
test('para and hex: paired edges are exact translates of each other, sample by sample', () => {
  const s = T.wobble('para', 5), [u, v] = s.corners, P = T.outline(s);
  for (let i = 0; i < 32; i++) { // bottom (0..31) and top (64..95, reversed); right (32..63) and left (96..127, reversed)
    const t = [P[64 + i][0] - P[32 - i][0], P[64 + i][1] - P[32 - i][1]]; assert.ok(close(t[0], v[0]) && close(t[1], v[1]), 'top ' + i);
    const r = [P[32 + i][0] - P[(128 - i) % 128][0], P[32 + i][1] - P[(128 - i) % 128][1]]; assert.ok(close(r[0], u[0]) && close(r[1], u[1]), 'right ' + i);
  }
  const h = T.wobble('hex', 9), Q = T.outline(h), [e1, e2, e3] = h.corners;
  const pairs = [[96, 32, [e2[0] + e3[0], e2[1] + e3[1]]], [128, 64, [e3[0] - e1[0], e3[1] - e1[1]]], [160, 96, [-(e1[0] + e2[0]), -(e1[1] + e2[1])]]];
  for (const [from, to, t] of pairs) for (let i = 0; i < 32; i++) {
    const a = Q[(from + i) % 192], b = Q[to - i];
    assert.ok(close(a[0] - b[0], t[0]) && close(a[1] - b[1], t[1]), `hex pair at ${from} sample ${i}`);
  }
  assert.ok(T.analyse(h).areaMatchesCell);
});
test('half: every edge is symmetric about its middle point', () => {
  const s = T.wobble('half', 4), P = T.outline(s), V = T.vertices(s), m = 48;
  for (let k = 0; k < 4; k++) {
    const mid = [(V[k][0] + V[(k + 1) % 4][0]) / 2, (V[k][1] + V[(k + 1) % 4][1]) / 2];
    for (let i = 1; i < m; i++) { const a = P[k * m + i], b = P[k * m + m - i]; assert.ok(close(a[0] + b[0], 2 * mid[0], 1e-9) && close(a[1] + b[1], 2 * mid[1], 1e-9), `edge ${k} sample ${i}`); }
  }
});
test('crossings: a bow-tie is caught, a square is not, touching ends are not crossings', () => {
  assert.equal(T.crossings([[0, 0], [10, 10], [10, 0], [0, 10]]).length, 1);
  assert.equal(T.crossings([[0, 0], [10, 0], [10, 10], [0, 10]]).length, 0);
  assert.equal(T.crossings([[0, 0], [10, 0], [10, 10], [5, 0], [0, 10]]).length, 0);
});
test('degenerate lattice is invalid, and a wobble with huge amplitude falls back to a valid tile', () => {
  const s = T.baseState('para'); s.corners = [[100, 0], [200, 0]];
  assert.equal(T.analyse(s).valid, false);
  for (const t of ['para', 'hex', 'half']) assert.ok(T.analyse(T.wobble(t, 11, 6)).valid, t);
});
test('wobble is deterministic per seed and differs between seeds', () => {
  assert.deepEqual(T.wobble('para', 7), T.wobble('para', 7));
  assert.notDeepEqual(T.wobble('para', 7).edges, T.wobble('para', 8).edges);
});
test('placements: half-turn copies alternate, para and hex are pure translations, view is covered', () => {
  const h = T.wobble('half', 2), box = T.bbox(T.outline(h)), ps = T.placements(h, { x0: -300, y0: -300, x1: 300, y1: 300 }, box);
  for (const { i, j, m } of ps) assert.deepEqual(m.slice(0, 4), (i + j) % 2 !== 0 ? [-1, 0, 0, -1] : [1, 0, 0, 1]);
  const p = T.wobble('para', 2), pp = T.placements(p, { x0: -300, y0: -300, x1: 300, y1: 300 }, T.bbox(T.outline(p)));
  assert.ok(pp.every(({ m }) => m[0] === 1 && m[3] === 1));
  for (const [x, y] of [[-290, -290], [290, 290], [0, 0], [-120, 250]]) assert.equal(T.coverage(p, x, y), 1);
  assert.ok(pp.some(({ i, j }) => i === 0 && j === 0));
  assert.equal(T.placements({ ...p, corners: [[1, 0], [2, 0]] }, { x0: 0, y0: 0, x1: 9, y1: 9 }, { x0: 0, y0: 0, x1: 1, y1: 1 }).length, 0);
});
test('tint: indices, negative coordinates, colours', () => {
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [-1, 0], [-3, 0]].map(([i, j]) => T.tintIndex('2', i, j)), [0, 1, 1, 1, 1]);
  assert.deepEqual([[0, 0], [1, 0], [0, 1], [-1, 0], [-2, 0]].map(([i, j]) => T.tintIndex('3', i, j)), [0, 1, 2, 2, 1]);
  assert.equal(T.tintIndex('none', 5, 7), 0);
  assert.equal(T.tintColour('#808080', 0), '#808080'); assert.equal(T.tintColour('#808080', 1), '#a4a4a4'); assert.equal(T.tintColour('#808080', 2), '#646464');
});
test('svg: uses the right number of copies, escapes hostile colours, clips strokes', () => {
  const s = T.wobble('para', 3); s.strokes = [{ color: '#ff0000', width: 4, pts: [[10, 10], [60, 70]] }, { color: '"/><script>', width: 2, pts: [[1, 1], [2, 2]] }];
  const svg = T.tilingSVG(s, { across: 3, fill: '#c0a060', tint: '2', outline: '#000' });
  assert.ok(!svg.includes('<script') && !svg.includes('stroke="\"') && svg.includes('stroke="script"'));
  assert.ok((svg.match(/<use /g) || []).length >= 9 && (svg.match(/<use /g) || []).length <= 25);
  assert.ok(svg.includes('clip-path="url(#c)"') && svg.includes('M10.0 10.0L60.0 70.0'));
  assert.ok(svg.includes('fill="#c0a060"') && svg.includes('fill="#d2bb8d"'), 'two tints');
  assert.match(T.tileSVG(s), /^<svg[^>]*viewBox="-?[\d.]+ -?[\d.]+ [\d.]+ [\d.]+"><path d="M/);
});
test('share link: round trip, junk and hostile input are rejected', () => {
  for (const t of ['para', 'hex', 'half']) {
    const s = T.wobble(t, 21); s.strokes = [{ color: '#112233', width: 3, pts: [[1, 2], [3, 4.5]] }];
    const d = T.decode(T.encode(s, { fill: '#aabbcc' }));
    assert.equal(d.st.type, t); assert.deepEqual(d.st.strokes, s.strokes); assert.equal(d.ui.fill, '#aabbcc');
    assert.ok(T.outline(d.st).every((p, i) => Math.abs(p[0] - T.outline(s)[i][0]) < 0.5 && Math.abs(p[1] - T.outline(s)[i][1]) < 0.5), 'rounded to 0.1 moves the outline by under 0.5');
    assert.ok(Math.abs(T.analyse(d.st).area - T.cellArea(d.st)) < 1e-6 * T.cellArea(d.st));
  }
  const enc = (o) => btoa(JSON.stringify(o));
  const good = JSON.parse(atob(T.encode(T.baseState('para')).replace(/-/g, '+').replace(/_/g, '/')));
  for (const bad of ['', 'not base64!', enc({}), enc({ ...good, t: 'evil' }), enc({ ...good, c: [[1, 2]] }), enc({ ...good, c: [[1e9, 0], [0, 1]] }), enc({ ...good, e: [[[0, 0]]] }), enc({ ...good, c: [[1, 0], [2, 0]] }), enc({ ...good, e: [[[0, 'x'], [0, 0], [0, 0]], good.e[1]] })]) assert.equal(T.decode(bad), null, bad);
  const hostile = T.decode(enc({ ...good, s: [{ k: 'red;x', w: 3, p: [[1, 1]] }, { k: '#ff0000', w: 3, p: [[1, 1], [2, 2]] }] }));
  assert.equal(hostile.st.strokes.length, 1);
});
test('wobble offsets stay within a quarter of the edge length times the amount', () => {
  let big = 0;
  for (let seed = 1; seed < 30; seed++) for (const o of T.wobble('para', seed, 1).edges.flat()) { assert.ok(Math.abs(o[0]) <= 25 && Math.abs(o[1]) <= 25); if (Math.abs(o[0]) > 15) big++; }
  assert.ok(big > 5);
});
test('svg geometry: view spans `across` edge lengths, tile outline has a 6-unit margin', () => {
  const s = T.baseState('para'), svg = T.tilingSVG(s, { across: 3, fill: '#336699', tint: 'none' });
  assert.match(svg, /viewBox="-100\.00 -100\.00 300\.00 300\.00"/.source ? /viewBox="-100\.00 -100\.00 300\.00 300\.00"/ : /x/);
  assert.match(T.tileSVG(s), /viewBox="-6\.00 -6\.00 112\.00 112\.00"/);
});
test('share link: an edge with the wrong number of dots is rejected', () => {
  const g = JSON.parse(atob(T.encode(T.baseState('para')).replace(/-/g, '+').replace(/_/g, '/')));
  g.e[0] = [[0, 0], [0, 0]];
  assert.equal(T.decode(btoa(JSON.stringify(g))), null);
});
