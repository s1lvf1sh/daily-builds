import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const S = createRequire(import.meta.url)('../src/snip.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url), 'utf8'));
const close = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, a + ' vs ' + b);

test('oracle: every pixel of every case matches the independent image-union mask', () => {
  let px = 0, skipped = 0, bad = [];
  cases.forEach((c, ci) => {
    const g = S.raster(c.polys, c.n, c.N);
    for (let i = 0; i < g.length; i++) {
      if (c.amb[i] === '1') { skipped++; continue; }
      px++; if (String(g[i]) !== c.mask[i]) bad.push(ci + ':' + i);
    }
  });
  assert.deepEqual(bad.slice(0, 5), []); assert.ok(px > 300000, 'pixels compared ' + px);
  console.log('pixels compared', px, 'skipped (within 1e-7 of an edge)', skipped);
});
test('oracle: piece and speck counts match union-find', () => {
  let n = 0;
  cases.forEach((c, ci) => {
    if (c.amb.includes('1')) return; n++;
    const a = S.analyse(c.polys, c.n, c.N);
    assert.equal(a.pieces, c.pieces, 'case ' + ci + ' pieces'); assert.equal(a.specks, c.specks, 'case ' + ci + ' specks');
    assert.equal(a.disc, c.disc); assert.equal(a.cut, c.cut);
  });
  assert.ok(n > 150, 'compared ' + n);
  assert.ok(cases.some(c => c.pieces > 1) && cases.some(c => c.pieces === 1) && cases.some(c => c.specks > 0), 'cases cover both outcomes and specks');
});
test('fold: known points', () => {
  const f = (x, y, n) => S.fold(x, y, n);
  let r = f(1, 0, 6); close(r[0], 1); close(r[1], 0);
  r = f(Math.cos(Math.PI / 3), Math.sin(Math.PI / 3), 6); close(r[0], 1); close(r[1], 0);       // 60 degrees is another copy of 0
  r = f(Math.cos(Math.PI / 4), Math.sin(Math.PI / 4), 6);                                      // 45 degrees: 15 into the wedge, wedge is 30 -> 15
  close(Math.atan2(r[1], r[0]), Math.PI / 12);
  r = f(Math.cos(-0.2), Math.sin(-0.2), 6); close(Math.atan2(r[1], r[0]), 0.2);               // mirror
  r = f(0.5 * Math.cos(5.5), 0.5 * Math.sin(5.5), 4); assert.ok(Math.atan2(r[1], r[0]) >= -1e-12 && Math.atan2(r[1], r[0]) <= Math.PI / 4 + 1e-12);
  close(Math.hypot(...f(0.3, 0.4, 5)), 0.5);
});
test('fold: always lands in the wedge and keeps the radius', () => {
  const r = S.rng(5);
  for (let i = 0; i < 5000; i++) {
    const n = 2 + Math.floor(r() * 11), x = r() * 2 - 1, y = r() * 2 - 1, f = S.fold(x, y, n), t = Math.atan2(f[1], f[0]);
    assert.ok(t >= -1e-12 && t <= Math.PI / n + 1e-12, 'angle ' + t + ' n ' + n); close(Math.hypot(f[0], f[1]), Math.hypot(x, y));
  }
});
test('symmetry: cut set is invariant under rotation by 2PI/n and mirroring, at random points', () => {
  const r = S.rng(11);
  for (let t = 0; t < 40; t++) {
    const n = 2 + Math.floor(r() * 11), polys = S.surprise(n, 100 + t);
    for (let i = 0; i < 200; i++) {
      const x = r() * 2 - 1, y = r() * 2 - 1, k = 1 + Math.floor(r() * n), c = Math.cos(2 * Math.PI * k / n), s = Math.sin(2 * Math.PI * k / n);
      const a = S.isCut(polys, n, x, y);
      assert.equal(S.isCut(polys, n, x * c - y * s, x * s + y * c), a, 'rotation');
      assert.equal(S.isCut(polys, n, x, -y), a, 'mirror');
    }
  }
});
test('area: one polygon cuts 2n times its area (analytic truth)', () => {
  [[3, [[0.5, 0.02], [0.8, 0.02], [0.6, 0.5]]], [6, [[0.5, 0.02], [0.7, 0.02], [0.6, 0.2]]], [8, [[0.2, 0.01], [0.9, 0.01], [0.9, 0.3], [0.5, 0.2]]], [12, [[0.3, 0.0], [0.9, 0.0], [0.9, 0.2], [0.5, 0.1]]]].forEach(([n, p]) => {
    const want = 2 * n * S.polyArea(p) / Math.PI, a = S.analyse([p], n, 600);
    assert.ok(Math.abs(a.cutFrac - want) < 0.004, n + ': ' + a.cutFrac + ' vs ' + want);
  });
});
test('area: polyArea shoelace on known shapes', () => { close(S.polyArea([[0, 0], [2, 0], [2, 3], [0, 3]]), 6); close(S.polyArea([[0, 0], [4, 0], [0, 3]]), 6); });
test('even-odd: a bowtie cuts both lobes and the pinch point is not special', () => {
  const bow = [[0, 0], [1, 1], [1, 0], [0, 1]];
  assert.equal(S.inPoly(bow, 0.9, 0.5), true); assert.equal(S.inPoly(bow, 0.1, 0.5), true);
  assert.equal(S.inPoly(bow, 0.5, 0.9), false); assert.equal(S.inPoly(bow, 0.5, 0.1), false);
  const ring = [[0, 0], [4, 0], [4, 4], [0, 4], [0, 0], [1, 1], [3, 1], [3, 3], [1, 3], [1, 1]];
  assert.equal(S.inPoly(ring, 2, 2), false); assert.equal(S.inPoly(ring, 0.5, 2), true);
});
test('pieces: known sheets', () => {
  // a full ring cut (annulus) separates the middle from the rim
  const ring = [[0.4, 0], [0.6, 0], [0.6 * Math.cos(Math.PI / 6), 0.6 * Math.sin(Math.PI / 6)], [0.4 * Math.cos(Math.PI / 6), 0.4 * Math.sin(Math.PI / 6)]];
  let a = S.analyse([ring], 6, 300); assert.equal(a.pieces, 2, 'annulus gives hub and rim');
  // one small hole in the middle of the wedge keeps one piece
  a = S.analyse([[[0.5, 0.05], [0.6, 0.05], [0.55, 0.1]]], 6, 300); assert.equal(a.pieces, 1);
  // no cuts: one piece, nothing cut
  a = S.analyse([], 6, 300); assert.equal(a.pieces, 1); assert.equal(a.cut, 0);
  // cutting the whole wedge leaves nothing
  a = S.analyse([[[0, 0], [1, 0], [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)]]], 6, 100); assert.ok(a.cutFrac > 0.95);
  // a cut from the centre to the rim along a fold line splits nothing by itself (a slit has no width); a wedge-wide slice does
  a = S.analyse([[[0.1, 0.0], [0.95, 0.0], [0.95, 0.12], [0.1, 0.06]]], 4, 300); assert.equal(a.pieces, 1);
});
test('pieces: specks are counted separately from pieces', () => {
  const a = S.analyse([[[0.2, 0], [0.6, 0], [0.6 * Math.cos(Math.PI / 6), 0.6 * Math.sin(Math.PI / 6)], [0.2 * Math.cos(Math.PI / 6), 0.2 * Math.sin(Math.PI / 6)]]], 6, 300);
  assert.ok(a.pieces >= 1); const b = S.analyse([[[0.2, 0], [0.6, 0], [0.6 * Math.cos(Math.PI / 6), 0.6 * Math.sin(Math.PI / 6)], [0.2 * Math.cos(Math.PI / 6), 0.2 * Math.sin(Math.PI / 6)]]], 6, 300, 0.5);
  assert.equal(b.pieces, 1, 'with a huge minimum only the rim counts'); assert.ok(b.specks >= 1);
});
test('clampToWedge: inside stays, outside goes to the nearest edge angle, radius capped', () => {
  let c = S.clampToWedge(0.3, 0.05, 6); close(c[0], 0.3); close(c[1], 0.05);
  c = S.clampToWedge(0.5, -0.4, 6); close(c[1], 0); close(c[0], Math.hypot(0.5, 0.4) * 1);
  c = S.clampToWedge(0, 0.7, 6); close(Math.atan2(c[1], c[0]), Math.PI / 6); close(Math.hypot(...c), 0.7);
  c = S.clampToWedge(3, 0, 6); close(c[0], 1); c = S.clampToWedge(0, 0, 6); assert.deepEqual(c, [0, 0]);
});
test('images: 2n copies, same area, first image is the polygon itself', () => {
  const p = [[0.5, 0.02], [0.8, 0.02], [0.6, 0.2]], im = S.images(p, 6);
  assert.equal(im.length, 12); im.forEach(q => close(S.polyArea(q), S.polyArea(p))); close(im[0][0][0], 0.5);
  close(im[1][0][1], -0.02);
});
test('svg: well-formed, one polygon per image, disc present', () => {
  const p = [[0.5, 0.02], [0.8, 0.02], [0.6, 0.2]], s = S.toSVG([p, p], 5, 400);
  assert.equal((s.match(/<polygon/g) || []).length, 20); assert.match(s, /<circle/); assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'));
});
test('share format: round trip and rejects hostile input', () => {
  const polys = S.surprise(7, 3), enc = S.encode(polys, 7), d = S.decode('#' + enc);
  assert.equal(d.n, 7); assert.equal(d.polys.length, polys.length);
  d.polys.forEach((p, i) => p.forEach((q, j) => { close(q[0], polys[i][j][0], 0.0011); close(q[1], polys[i][j][1], 0.0011); }));
  assert.equal(S.decode(''), null); assert.equal(S.decode('#n=1&p='), null); assert.equal(S.decode('#n=13&p='), null);
  assert.equal(S.decode('#n=6&p=<script>'), null); assert.equal(S.decode('#n=6&p=1,2;3,4'), null); assert.equal(S.decode('#n=6&p=a,b;c,d;e,f'), null);
  assert.equal(S.decode('#n=6&p=' + Array(S.MAX_POLYS + 1).fill('0,0;1,0;0.5,0.1').join('|')), null);
  assert.equal(S.decode('#n=6&p=' + Array(S.MAX_VERTS + 1).fill('0.5,0.1').join(';')), null);
  const out = S.decode('#n=6&p=9,9;-9,-9;9,-9'); out.polys[0].forEach(q => { assert.ok(Math.hypot(...q) <= 1 + 1e-9); });
  assert.deepEqual(S.decode('#n=6&p=').polys, []);
});
test('surprise: deterministic, valid, inside the wedge', () => {
  for (let n = 2; n <= 12; n++) for (let s = 0; s < 30; s++) {
    const a = S.surprise(n, s), b = S.surprise(n, s); assert.deepEqual(a, b); assert.ok(a.length >= 1);
    a.forEach(p => { assert.ok(p.length >= 3 && S.polyArea(p) > 1e-4); p.forEach(q => { const t = Math.atan2(q[1], q[0]); assert.ok(t >= -1e-9 && t <= Math.PI / n + 1e-9 && Math.hypot(...q) <= 1 + 1e-9); }); });
  }
});
test('deliberate failure check: the oracle comparison can fail', () => {
  const c = cases.find(c => c.polys.length > 0 && c.cut > 20), g = S.raster(c.polys, c.n + 1 > 12 ? c.n - 1 : c.n + 1, c.N);
  let diff = 0; for (let i = 0; i < g.length; i++) if (c.amb[i] !== '1' && String(g[i]) !== c.mask[i]) diff++;
  assert.ok(diff > 0, 'a wrong fold count must change the picture');
});

test('boundary convention: left and bottom edges are inside, right and top are not', () => {
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  assert.equal(S.inPoly(sq, 0, 0.5), true); assert.equal(S.inPoly(sq, 1, 0.5), false);
  assert.equal(S.inPoly(sq, 0.5, 0), true); assert.equal(S.inPoly(sq, 0.5, 1), false);
  const tri = [[0, 0], [2, 0], [1, 2]];
  assert.equal(S.inPoly(tri, 1, 0), true); assert.equal(S.inPoly(tri, 1, 2), false);
});
test('analyse: default raster is 300 x 300', () => { const a = S.analyse([], 6); assert.equal(a.N, 300); assert.equal(a.grid.length, 90000); });
test('svg: disc radius is 98% of the half size and shapes use even-odd', () => {
  const s = S.toSVG([[[0.5, 0.02], [0.8, 0.02], [0.6, 0.2]]], 6, 400);
  assert.match(s, /<circle cx="200" cy="200" r="196"/); assert.match(s, /fill-rule="evenodd"/); assert.doesNotMatch(s, /nonzero/);
});
test('decode: non-numbers and extra coordinates are rejected', () => {
  assert.equal(S.decode('#n=6&p=e,e;e,e;e,e'), null); assert.equal(S.decode('#n=6&p=1,2,3;1,2,3;1,2,3'), null);
  assert.equal(S.decode('#n=6&p=1e999,0;0.1,0.1;0.2,0'), null);
});
test('surprise: no sliver polygons over many seeds', () => {
  for (let n = 2; n <= 12; n++) for (let s = 0; s < 600; s++) S.surprise(n, s).forEach(p => assert.ok(S.polyArea(p) > 1e-4, n + ' ' + s));
});
