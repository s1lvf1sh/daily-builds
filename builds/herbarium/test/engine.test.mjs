import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const H = require(process.env.ENGINE || '../src/engine.js');
const here = fileURLToPath(new URL('.', import.meta.url));
const G = (axiom, rules, angle, iter) => H.sanitize({ axiom, rules, angle, iter });
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' vs ' + b);

test('a straight stem grows up by doubling', () => {
  const t = H.grow(G('F', { F: 'FF' }, 25, 3));
  assert.equal(t.segs.length, 8); assert.equal(t.generations, 3);
  near(t.bounds.maxy, 8); near(t.bounds.miny, 0); near(t.bounds.minx, 0); near(t.bounds.maxx, 0);
});
test('plus turns clockwise (to the right), minus anticlockwise', () => {
  let t = H.grow(G('F+F', {}, 90, 1)); near(t.segs[1][2], 1); near(t.segs[1][3], 1);
  t = H.grow(G('F-F', {}, 90, 1)); near(t.segs[1][2], -1); near(t.segs[1][3], 1);
});
test('a bracket returns the turtle to where it was, and counts depth', () => {
  const t = H.grow(G('F[+F[-F]]F', {}, 90, 1));
  assert.equal(t.segs.length, 4);
  assert.deepEqual(t.segs.map((s) => s[4]), [0, 1, 2, 0]);
  near(t.segs[3][0], 0); near(t.segs[3][1], 1); near(t.segs[3][3], 2);
  assert.equal(t.maxDepth, 2);
});
test('Heighway dragon: 2^n segments (the axiom F plus one per X or Y), until the cap', () => {
  for (let n = 1; n <= 8; n++) {
    const t = H.grow(G('FX', { X: 'X+YF+', Y: '-FX-Y' }, 90, n));
    assert.equal(t.segs.length, 2 ** n, 'n=' + n);
  }
});
test('Koch island: 8 pieces each step, ends where it started after four sides', () => {
  const t = H.grow(G('F+F+F+F', { F: 'F+F-F-FF+F+F-F' }, 90, 2));
  assert.equal(t.segs.length, 4 * 64);
  const last = t.segs[t.segs.length - 1]; near(last[2], 0); near(last[3], 0);
});
test('the string cap stops growth and says so', () => {
  const t = H.grow(G('F', { F: 'FFFFFFFF' }, 25, 8));
  assert.equal(t.generations, 4); assert.equal(t.capped, true); assert.equal(t.segs.length, 4096);
  assert.equal(H.grow(G('F', { F: 'FF' }, 25, 3)).capped, false);
});
test('symbols with no rule stay as they are; leaves are recorded', () => {
  const t = H.grow(G('FLX', { X: 'F' }, 25, 2));
  assert.equal(t.s, 'FLF'); assert.equal(t.leaves.length, 1); near(t.leaves[0][1], 1);
});
test('sanitise: legal symbols, balanced brackets, limits, and clamped numbers', () => {
  assert.equal(H.cleanString('a<script>F]]F[[X', 40), 'FF[[X]]'.replace('FF', 'F' + 'F').replace('[[X]]', '[[X]]'));
  assert.equal(H.cleanString('[[[[', 3), '[]');
  assert.equal(H.cleanString('FFFFFFFF', 5), 'FFFFF');
  assert.equal(H.cleanString('F[F[F', 4), 'F[F]');
  assert.equal(H.cleanString(null, 5), '');
  const g = H.sanitize({ axiom: '', rules: { F: 'x', Q: 'FF' }, angle: 'banana', iter: 99 });
  assert.equal(g.axiom, 'X'); assert.equal(g.angle, 25); assert.equal(g.iter, 8); assert.deepEqual(Object.keys(g.rules), ['F']);
  assert.equal(H.sanitize({ axiom: 'F', angle: 500, iter: -3 }).angle, 179);
  assert.equal(H.sanitize({ axiom: 'F', angle: 0, iter: 0 }).angle, 1);
  assert.equal(H.sanitize({ axiom: 'F', angle: 0, iter: 0 }).iter, 1);
  assert.equal(H.sanitize({ axiom: 'F', angle: 22.26, iter: 2 }).angle, 22.5);
  assert.equal(H.sanitize({ axiom: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' }).axiom.length <= 12, true);
  assert.equal(H.sanitize({ axiom: 'F', rules: { F: 'F'.repeat(100) } }).rules.F.length, 40);
});
test('codec round trip, and garbage is refused', () => {
  const g = G('X', { F: 'FF', X: 'F+[[X]-X]-F[-FX]+X' }, 22.5, 5);
  assert.deepEqual(H.decode(H.encode(g)), g);
  for (const bad of [null, undefined, 5, '', 'a|b', 'X|F|X|Y|25', 'x'.repeat(500), 'X|||||1|1|1']) assert.equal(H.decode(bad), null, String(bad));
  const h = H.decode('<img src=x onerror=alert(1)>||||25|3'); assert.ok(h && /^[FXYL+\-\[\]]+$/.test(h.axiom));
});
test('mutation is deterministic per seed, differs from the parent, and stays legal and viable', () => {
  const a = (s) => { const r = H.mulberry32(s), g = H.randomGenome(r); return [H.encode(g), H.encode(H.mutate(g, r))]; };
  assert.deepEqual(a(7), a(7));
  assert.notDeepEqual(a(7), a(8));
  const seen = new Set();
  for (let s = 1; s <= 300; s++) {
    const [p, c] = a(s); assert.notEqual(p, c);
    assert.equal(H.encode(H.decode(c)), c, 'sanitised ' + c);
    assert.ok(H.viable(H.decode(c)), 'viable ' + c); seen.add(c);
  }
  assert.ok(seen.size > 290, 'children are varied: ' + seen.size);
});
test('crossing takes each rule from a parent', () => {
  const a = G('X', { F: 'FF', X: 'F[+X]F' }, 20, 5), b = G('X', { F: 'FFF', X: 'F[-X]X' }, 30, 5);
  for (let s = 1; s <= 100; s++) {
    const c = H.cross(a, b, H.mulberry32(s));
    assert.ok(H.viable(c)); assert.equal(H.encode(H.decode(H.encode(c))), H.encode(c));
  }
  // with mutation stripped (a rng that never mutates), every rule is one of the parents'
  let found = false;
  for (let s = 1; s <= 200 && !found; s++) { const c = H.cross(a, b, H.mulberry32(s)); if (c.rules.F && [a.rules.F, b.rules.F].includes(c.rules.F) && [a.rules.X, b.rules.X].includes(c.rules.X) && [20, 30].includes(c.angle)) found = true; }
  assert.ok(found, 'some child is a pure mix');
});
test('SVG is well formed text with one path per segment and no raw markup from the genome', () => {
  const g = G('X', { F: 'FF', X: 'F[+XL]F[-X]' }, 25, 3), svg = H.toSVG(g, 300), t = H.grow(g);
  assert.equal((svg.match(/<path /g) || []).length, t.segs.length);
  assert.equal((svg.match(/<circle /g) || []).length, t.leaves.length);
  assert.ok(svg.startsWith('<svg ') && svg.endsWith('</svg>'));
  assert.ok(!/NaN|undefined|Infinity/.test(svg));
  assert.ok(!/NaN/.test(H.toSVG(G('X', {}, 25, 3), 300)), 'a plant with no stem still gives a valid image');
});
test('cap is inclusive, long strings are cut, unknown rule symbols are dropped', () => {
  assert.equal(H.expand(G('F', { F: 'FF' }, 25, 8), 16).n, 4);
  assert.equal(H.expand(G('F', { F: 'FF' }, 25, 8), 15).n, 3);
  assert.equal(H.sanitize({ axiom: 'F'.repeat(30) }).axiom.length, 12);
  assert.deepEqual(Object.keys(H.sanitize({ axiom: 'F', rules: { Z: 'FF', L: 'FF', '+': 'F' } }).rules), []);
  assert.equal(H.decode('X|' + 'F'.repeat(500) + '|||25|3'), null);
});
test('viability rejects plants with too few or too many segments', () => {
  assert.equal(H.viable(G('X', {}, 25, 3)), false);
  assert.equal(H.viable(G('FFF', {}, 25, 3)), false);
  assert.equal(H.viable(G('FFFF', {}, 25, 3)), false, 'a bare stick is not a plant');
  assert.equal(H.viable(G('F[F]FF', {}, 25, 3)), true);
  assert.equal(H.viable(G('F[F]F', {}, 25, 3)), false);
  const big = G('F[F]' + 'F'.repeat(8), { F: 'F'.repeat(40) }, 25, 2);
  assert.ok(H.grow(big).segs.length > 15000, 'segments ' + H.grow(big).segs.length); assert.equal(H.viable(big), false);
});
test('children stay near their parent: angle moves at most 3 steps of 8 degrees', () => {
  for (let s = 1; s <= 300; s++) { const r = H.mulberry32(s), g = H.randomGenome(r), c = H.mutate(g, r); assert.ok(Math.abs(c.angle - g.angle) <= 24, s); }
});
test('crossing mixes both parents and always returns a viable plant', () => {
  const a = G('X', { F: 'FF', X: 'F[+X]F' }, 20, 5), b = G('X', { F: 'FFF', X: 'F[-X]X' }, 100, 5);
  const fs = new Set(), ang = new Set();
  for (let s = 1; s <= 300; s++) { const c = H.cross(a, b, H.mulberry32(s)); fs.add(c.rules.F); ang.add(c.angle); }
  assert.ok(fs.has('FF') && fs.has('FFF'), 'both parents contribute rules');
  const mix = new Set();
  for (let s = 1; s <= 300; s++) { const c = H.cross(a, b, H.mulberry32(s)); mix.add(c.rules.F + '/' + c.rules.X); }
  assert.ok(mix.has('FF/F[-X]X') && mix.has('FFF/F[+X]F'), 'rules are mixed across parents: ' + [...mix].slice(0, 6));
  assert.ok(ang.has(20) && ang.has(100), 'both parents contribute angles');
  const dead = G('X', {}, 25, 3);
  for (let s = 1; s <= 50; s++) assert.ok(H.viable(H.cross(dead, dead, H.mulberry32(s))));
});
test('SVG: up is up, and a hostile genome cannot add markup to the title', () => {
  const svg = H.toSVG(G('F', {}, 25, 1), 300);
  const m = svg.match(/<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)"/);
  assert.ok(Number(m[4]) < Number(m[2]), 'the tip is higher on the page than the base');
  const evil = H.toSVG({ axiom: 'F', rules: { F: 'F"<b>&' }, angle: 25, iter: 1 }, 300);
  assert.ok(!/<b>/.test(evil) && !/"<b/.test(evil));
});
test('the Python oracle agrees on random genomes, hostile strings, mutants and SVG', () => {
  const r = spawnSync('python3', [here + 'oracle.py', '500'], { encoding: 'utf8', env: process.env });
  assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /failures 0/);
});
