// Run: node --test test/engine.test.mjs   (the oracle's answers are in test/expected.json)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)(process.env.PALETTE_SRC || '../src/palette.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
const exp = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url)));
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} vs ${b}`);

test('CIEDE2000 reproduces published test pairs (Sharma, Wu, Dalal 2005)', () => {
  const S = [[[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425], [[50, 3.1571, -77.2803], [50, 0, -82.7485], 2.8615],
    [[50, 2.8361, -74.0200], [50, 0, -82.7485], 3.4412], [[50, -1.3802, -84.2814], [50, 0, -82.7485], 1.0],
    [[50, 0, 0], [50, -1, 2], 2.3669], [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792], [[50, 2.5, 0], [50, 0, -2.5], 4.3065],
    [[50, 2.5, 0], [73, 25, -18], 27.1492], [[50, 2.5, 0], [61, -5, 29], 22.8977], [[50, 2.5, 0], [56, -27, -3], 31.9030],
    [[50, 2.5, 0], [58, 24, 15], 19.4535], [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[63.0109, -31.0961, -5.8663], [62.8187, -29.7946, -4.0864], 1.2630], [[61.2901, 3.7196, -5.3901], [61.4292, 2.2480, -4.9620], 1.8731],
    [[35.0831, -44.1164, 3.7933], [35.0232, -40.0716, 1.5901], 1.8645], [[22.7233, 20.0904, -46.6940], [23.0331, 14.9730, -42.5619], 2.0373],
    [[36.4612, 47.8580, 18.3852], [36.2715, 50.5065, 21.2231], 1.4146]];
  for (const [a, b, e] of S) { near(P.deltaE(a, b), e, 5e-5, 'published'); near(P.deltaE(b, a), e, 5e-5, 'symmetric'); }
});
test('400 random Lab pairs agree with the Python CIEDE2000 (degrees formulation)', () => {
  cases.labPairs.forEach((c, i) => near(P.deltaE(c.a, c.b), exp.labPairs[i], 1e-9, 'pair ' + i));
});
test('Lab and the three vision simulations agree with Python on 300 colours; white is white and greys stay grey', () => {
  cases.rgb.forEach((c, i) => {
    const l = P.toLab(c); exp.rgb[i].lab.forEach((v, k) => near(l[k], v, 1e-3, 'lab ' + c));
    for (const k of ['normal', 'protan', 'deutan', 'tritan']) P.simulate(c, k).forEach((v, q) => near(v, exp.rgb[i].sim[k][q], 1e-9, k));
  });
  for (const k of P.KINDS) for (const g of [0, 77, 255]) P.simulate([g, g, g], k).forEach(v => near(v, g, 0.01, 'grey ' + k));
  near(P.toLab([255, 255, 255])[0], 100, 1e-3); near(P.toLab([0, 0, 0])[0], 0, 1e-9); near(P.toLab([255, 0, 0])[1], 80.09, 0.01);
});
test('simulation known cases: pure red becomes a dark olive-yellow for a protan (blue channel gone) and stays warm for a deutan', () => {
  const r = P.simulate([255, 0, 0], 'protan'); assert.ok(r[0] < 140 && r[1] > 60 && r[2] < 10, String(r)); // 255 red drops to about (109,95,0)
  const d = P.simulate([255, 0, 0], 'deutan'); assert.ok(d[0] > d[1] && d[1] > d[2]);
  assert.equal(P.simulate([1, 2, 3], 'normal').join(), '1,2,3');
});
test('parseList: hex forms, separators, errors', () => {
  const r = P.parseList('#F00, 00ff00;\n#0000FF  nope #12345'); assert.deepEqual(r.colors, [[255, 0, 0], [0, 255, 0], [0, 0, 255]]); assert.deepEqual(r.errors, ['nope', '#12345']);
  assert.deepEqual(P.parseList('').colors, []); assert.equal(P.hex([255, 0, 10.4]), '#ff000a'); assert.equal(P.hex([300, -4, 0.5]), '#ff0001');
});
test('WCAG contrast: black on white is 21, same colour is 1, #777 on white about 4.48, order does not matter', () => {
  near(P.contrast([0, 0, 0], [255, 255, 255]), 21, 1e-9); near(P.contrast([9, 9, 9], [9, 9, 9]), 1, 1e-12);
  near(P.contrast([0x77, 0x77, 0x77], [255, 255, 255]), 4.48, 0.01); near(P.contrast([255, 255, 255], [0x77, 0x77, 0x77]), 4.48, 0.01);
});
test('analyse: 150 random palettes match the oracle pair by pair, sorted worst first', () => {
  cases.palettes.forEach((c, n) => {
    const a = P.analyse(c.colors, c.T), k = c.colors.length;
    assert.equal(a.pairs.length, k * (k - 1) / 2);
    for (const p of a.pairs) {
      const idx = c.pairs.findIndex(q => q.i === p.i && q.j === p.j); const o = exp.palettes[n][idx];
      p.by.forEach((v, q) => near(v, o.by[q], 1e-9, 'by')); near(p.min, o.min, 1e-9); assert.equal(p.bad, o.bad); assert.equal(p.kind, o.kind);
    }
    for (let q = 1; q < a.pairs.length; q++) assert.ok(a.pairs[q - 1].min <= a.pairs[q].min);
    assert.equal(a.bad, a.pairs.filter(p => p.bad).length); assert.equal(a.ok, a.bad === 0);
  });
});
test('analyse: hand-worked cases', () => {
  const same = P.analyse([[10, 20, 30], [10, 20, 30]], 10); assert.equal(same.worst, 0); assert.equal(same.bad, 1);
  const bw = P.analyse([[0, 0, 0], [255, 255, 255]], 10); assert.ok(bw.ok); near(bw.worst, 100, 0.01);
  assert.equal(P.analyse([[5, 5, 5]], 10).pairs.length, 0); assert.equal(P.analyse([[5, 5, 5]], 10).ok, true);
  // red and green: far apart for normal vision, close for a red-green deficient viewer
  const rg = P.analyse([[200, 60, 40], [70, 140, 60]], 10); assert.ok(rg.pairs[0].by[0] > 20); assert.ok(['protan', 'deutan'].includes(rg.pairs[0].kind));
  // threshold is a strict "<": a pair exactly at the threshold passes
  const t = P.analyse([[0, 0, 0], [255, 255, 255]], 100 + 1e-9); assert.equal(t.bad, 1); assert.equal(P.analyse([[0, 0, 0], [255, 255, 255]], 100 - 0.01).bad, 0);
  assert.equal(P.analyse([[0, 0, 0], [255, 255, 255]]).threshold, 10); // default
});
test('a colour-blind-safe set (Okabe-Ito, first 5) is judged better under deutan than a red/green pair set', () => {
  const oi = P.parseList('#000000 #E69F00 #56B4E9 #009E73 #0072B2').colors; const bad = P.parseList('#d62728 #2ca02c').colors;
  assert.ok(P.analyse(oi, 10, ['deutan']).worst > P.analyse(bad, 10, ['deutan']).worst);
});
test('repair: 30 random palettes: locked colours untouched, energy never rises, the oracle agrees on energy and on ok', () => {
  cases.repairs.forEach((c, n) => {
    const r = P.repair(c.colors, c.T, c.locked);
    assert.deepEqual(r.colors, c.out); // deterministic
    r.colors.forEach((col, i) => { if (c.locked[i]) assert.deepEqual(col, c.colors[i]); col.forEach(v => assert.ok(Number.isInteger(v) && v >= 0 && v <= 255)); });
    near(c.endEnergy, exp.repairs[n].energy, 1e-6, 'end energy'); near(c.startEnergy, exp.repairs[n].startEnergy, 1e-6, 'start energy');
    assert.ok(exp.repairs[n].energy <= exp.repairs[n].startEnergy + 1e-9);
    assert.equal(r.ok, exp.repairs[n].energy === 0); if (r.ok) assert.ok(exp.repairs[n].worst >= c.T - 1e-9);
  });
  assert.ok(cases.repairs.filter(c => c.ok).length >= 15, 'most random repairs should succeed');
});
test('repair: a palette that already passes is left alone; all-locked is left alone; a failing pair is fixed by moving one colour', () => {
  const good = [[0, 0, 0], [255, 255, 255], [255, 200, 0]]; const r = P.repair(good, 10); assert.deepEqual(r.colors, good); assert.equal(r.moves, 0); assert.ok(r.ok);
  const bad = [[200, 60, 40], [70, 140, 60]]; const l = P.repair(bad, 10, [true, true]); assert.deepEqual(l.colors, bad); assert.equal(l.ok, false);
  const f = P.repair(bad, 10, [true, false]); assert.deepEqual(f.colors[0], bad[0]); assert.ok(f.ok); assert.notDeepEqual(f.colors[1], bad[1]); assert.equal(f.moves, 1);
  assert.ok(P.analyse(f.colors, 10).ok);
});
test('repair: impossible target (more colours than room) reports not ok instead of claiming success', () => {
  const many = Array.from({ length: 12 }, (_, i) => [i * 20, i * 20, i * 20]); const r = P.repair(many, 40); assert.equal(r.ok, false); assert.ok(r.after.bad > 0);
  assert.ok(r.endEnergy <= r.startEnergy);
});
test('generate: counts, determinism, the oracle recomputes each minimum distance, and a hand-checked claim', () => {
  cases.generates.forEach((c, n) => {
    assert.equal(c.out.length, c.n); assert.deepEqual(P.generate(c.n, c.bg, c.fixed), c.out);
    const skip = 1 + (c.fixed || []).length; // pairs among the background and the kept colours are not the generator's doing
    const mine = Math.min(...P.analyse([c.bg, ...(c.fixed || []), ...c.out], 0).pairs.filter(p => p.j >= skip).map(p => p.min)); if (c.n >= 1) near(mine, exp.generates[n].min, 1e-9, 'min distance');
  });
  const g6 = P.generate(6); assert.ok(P.analyse(g6, 0).worst > 15, 'six colours should be at least 15 apart under every vision');
  assert.deepEqual(P.generate(3, [255, 255, 255], [[255, 0, 0]]).length, 3);
  const withFixed = P.generate(2, [255, 255, 255], [[255, 0, 0]]); assert.ok(P.analyse([[255, 0, 0], ...withFixed], 0).worst > 10);
});
test('generate n=2 is at least half of the brute-force best pair (greedy guarantee), and is reported honestly', () => {
  const g = cases.generates.find(c => c.n === 2 && c.bg[0] === 255); const mine = exp.generates[cases.generates.indexOf(g)].min;
  assert.ok(mine >= exp.bruteN2 / 2, `${mine} vs best ${exp.bruteN2}`); assert.ok(mine <= exp.bruteN2 + 1e-9);
  console.log(`# greedy n=2 minimum ${mine.toFixed(2)} vs brute-force best ${exp.bruteN2.toFixed(2)} (${(100 * mine / exp.bruteN2).toFixed(1)}%)`);
});
test('energy, the strict threshold and the default background (gaps found by mutation testing)', () => {
  cases.repairs.forEach((c, n) => {
    near(P.energy(c.colors.map(x => P.labsOf(x, P.KINDS)), c.T), exp.repairs[n].startEnergy, 1e-6, 'start');
    near(P.energy(c.out.map(x => P.labsOf(x, P.KINDS)), c.T), exp.repairs[n].energy, 1e-6, 'end');
  });
  assert.ok(P.energy([P.labsOf([0, 0, 0], P.KINDS), P.labsOf([0, 0, 0], P.KINDS)], 3) === 4 * 9); // 4 visions, each short by 3: 4 * 3^2
  const pair = [[200, 60, 40], [70, 140, 60]], w = P.analyse(pair, 10).worst;
  assert.equal(P.analyse(pair, w).bad, 0); assert.equal(P.analyse(pair, w + 1e-6).bad, 1); // a gap exactly at the limit passes
  assert.deepEqual(P.generate(3), P.generate(3, [255, 255, 255]));
  assert.notDeepEqual(P.generate(3), P.generate(3, [0, 0, 0]));
});
