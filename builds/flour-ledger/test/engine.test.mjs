// Engine tests: hand-worked examples, an oracle comparison (Python exact fractions), and rules.
// Run: node --test test/engine.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const L = createRequire(import.meta.url)('../src/ledger.js');
const cases = JSON.parse(fs.readFileSync(new URL('./cases.json', import.meta.url)));
const exp = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url)));
const num = (fr) => { const [a, b] = fr.split('/'); return Number(BigInt(a)) / Number(BigInt(b)); };
const close = (a, b, msg) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);
const byKey = (lines) => Object.fromEntries(lines.map((l) => [l.key, l.g]));
const F0 = () => ({ flours: [{ name: 'Bread flour', share: 100 }], water: 70, salt: 2, yeast: 1, extras: [], pf: null });

// ---- hand-worked ------------------------------------------------------------------------------
test('a 1,000 g dough at 70% water, 2% salt, 1% yeast has 1000/1.73 g of flour', () => {
  const b = L.batch(F0(), { mode: 'total', grams: 1000 });
  close(b.flour, 1000 / 1.73, 'flour'); close(byKey(b.overall).water, 700 / 1.73, 'water'); close(b.total, 1000, 'total');
});
test('flour mode: 500 g flour gives 350 g water, 10 g salt, 5 g yeast and 865 g of dough', () => {
  const b = L.batch(F0(), { mode: 'flour', grams: 500 }), k = byKey(b.overall);
  close(k.water, 350, 'water'); close(k.salt, 10, 'salt'); close(k.yeast, 5, 'yeast'); close(b.total, 865, 'total');
});
test('pieces: 4 x 450 g with 2% loss makes 1,836 g of dough', () => {
  close(L.batch(F0(), { mode: 'pieces', n: 4, each: 450, lossPct: 2 }).total, 1836, 'total');
});
test('poolish worked by hand: 30% of the flour at 100%, all the yeast', () => {
  const f = F0(); f.pf = { name: 'Poolish', flourPct: 30, hyd: 100, yeastShare: 100 };
  const b = L.batch(f, { mode: 'flour', grams: 1000 }), p = byKey(b.pf.lines), fin = byKey(b.final);
  close(p.flour0, 300, 'pf flour'); close(p.water, 300, 'pf water'); close(p.yeast, 10, 'pf yeast');
  close(fin.flour0, 700, 'final flour'); close(fin.water, 400, 'final water'); close(fin.yeast, 0, 'final yeast'); close(fin.salt, 20, 'salt');
  close(b.finalHydration, 400 / 700 * 100, 'final hydration'); close(b.pf.total, 610, 'pf total');
});
test('rounding: three lines of 33.4 g to a 100 g sum use the largest remainders, nothing is lost', () => {
  assert.deepEqual(L.roundToSum([33.4, 33.3, 33.3], 1, 100), [34, 33, 33]);
  assert.deepEqual(L.roundToSum([0.6, 0.6, 0.8], 1, 2), [1, 0, 1]);
  assert.deepEqual(L.roundToSum([5, 5], 1, 10), [5, 5]);
});
test('rounding can also take a unit back when the target is below the floors', () => {
  assert.deepEqual(L.roundToSum([5, 5], 1, 9), [5, 4]);
  assert.deepEqual(L.roundToSum([4, 4, 1.5], 1, 8), [4, 3, 1]);
});
test('a preferment line that is exactly zero (no yeast in it) is left off the sheet', () => {
  const f = F0(); f.pf = { name: 'Poolish', flourPct: 30, hyd: 100, yeastShare: 0 };
  const s = L.cookSheet(L.batch(f, { mode: 'total', grams: 1000 }), 1);
  assert.deepEqual(s.pf.map((l) => l.kind), ['flour', 'water']);
});
test('cook sheet adds up exactly to the batch total, with and without a preferment', () => {
  const b1 = L.batch(F0(), { mode: 'total', grams: 1000 }), s1 = L.cookSheet(b1, 1);
  assert.equal(s1.mix.reduce((a, l) => a + l.g, 0), 1000);
  const f = F0(); f.pf = { name: 'Poolish', flourPct: 30, hyd: 100, yeastShare: 50 };
  const b2 = L.batch(f, { mode: 'total', grams: 1234 }), s2 = L.cookSheet(b2, 1);
  assert.equal(s2.pf.reduce((a, l) => a + l.g, 0) + s2.final.reduce((a, l) => a + l.g, 0), 1234);
  assert.equal(s2.pf.reduce((a, l) => a + l.g, 0), s2.pfTotal);
});
test('a small line is flagged by its rounding error (9.6 g of salt becomes 10 g: 4.2%)', () => {
  const f = F0(); f.salt = 2; f.yeast = 0; const s = L.cookSheet(L.batch(f, { mode: 'flour', grams: 480 }), 1);
  const salt = s.mix.find((l) => l.kind === 'salt'); assert.equal(salt.g, 10); close(salt.errPct, 0.4 / 9.6 * 100, 'error %');
});

// ---- refusals ---------------------------------------------------------------------------------
test('bad formulas and targets are refused with a reason', () => {
  const f = F0(); f.flours = [{ name: 'a', share: 60 }, { name: 'b', share: 30 }];
  assert.match(L.batch(f, { mode: 'total', grams: 1000 }).errors[0], /add up to 90%/);
  assert.match(L.batch({ ...F0(), flours: [] }, { mode: 'total', grams: 1 }).errors[0], /at least one flour/);
  assert.match(L.batch({ ...F0(), water: 0 }, { mode: 'total', grams: 1 }).errors.join(), /above 0%/);
  assert.match(L.batch({ ...F0(), salt: -1 }, { mode: 'total', grams: 1 }).errors.join(), /salt/);
  assert.match(L.batch(F0(), { mode: 'total', grams: 0 }).errors[0], /above 0 g/);
  assert.match(L.batch(F0(), { mode: 'pieces', n: 2.5, each: 100 }).errors[0], /whole number/);
  assert.match(L.batch(F0(), { mode: 'pieces', n: 2, each: 100, lossPct: 80 }).errors[0], /0 to 50/);
  assert.match(L.batch(F0(), { mode: 'nope' }).errors[0], /Unknown/);
  const g = F0(); g.pf = { name: 'x', flourPct: 50, hyd: 200, yeastShare: 0 };
  assert.match(L.batch(g, { mode: 'total', grams: 1000 }).errors[0], /more water/);
  g.pf = { name: 'x', flourPct: 0, hyd: 100, yeastShare: 0 }; assert.match(L.batch(g, { mode: 'total', grams: 1 }).errors[0], /above 0%/);
  g.pf = { name: 'x', flourPct: 10, hyd: 100, yeastShare: 120 }; assert.match(L.batch(g, { mode: 'total', grams: 1 }).errors[0], /0 to 100/);
});
test('boundaries: values just outside the allowed range are refused', () => {
  const bad = (mut, tgt) => { const f = F0(); mut(f); return L.batch(f, tgt || { mode: 'total', grams: 1000 }).ok; };
  assert.equal(bad((f) => { f.flours = [{ name: 'a', share: 99.5 }]; }), false);
  assert.equal(bad((f) => { f.flours = [{ name: 'a', share: 120 }, { name: 'b', share: -20 }]; }), false);
  assert.equal(bad((f) => { f.extras = [{ name: 'x', pct: -1 }]; }), false);
  assert.equal(bad((f) => { f.pf = { name: 'p', flourPct: 150, hyd: 0, yeastShare: 0 }; }), false);
  assert.equal(bad((f) => { f.pf = { name: 'p', flourPct: 20, hyd: -10, yeastShare: 0 }; }), false);
  assert.equal(bad((f) => { f.pf = { name: 'p', flourPct: 20, hyd: 50, yeastShare: -5 }; }), false);
  assert.equal(bad((f) => { f.pf = { name: 'p', flourPct: 100, hyd: 70, yeastShare: 100 }; }), true, 'preferment water exactly equal to the dough water is allowed');
  assert.equal(bad((f) => { f.pf = { name: 'p', flourPct: 100, hyd: 70.01, yeastShare: 0 }; }), false);
  assert.equal(bad(() => {}, { mode: 'pieces', n: 0, each: 100, lossPct: 0 }), false);
  assert.equal(bad(() => {}, { mode: 'pieces', n: 1, each: -5, lossPct: 0 }), false);
  assert.equal(bad(() => {}, { mode: 'pieces', n: 1, each: 100, lossPct: -1 }), false);
  assert.equal(bad(() => {}, { mode: 'pieces', n: 1, each: 100, lossPct: 50 }), true);
  assert.equal(bad(() => {}, { mode: 'flour', grams: 0 }), false);
});
test('a litre of water is 1000 g, and a kilogram is 1000 g', () => {
  const r = L.parseRecipe('1.5 l water\n2 kg flour'); assert.deepEqual(r.items.map((i) => i.grams), [1500, 2000]);
});
test('all flour in the preferment warns that nothing is left for the final dough', () => {
  const f = F0(); f.pf = { name: 'x', flourPct: 100, hyd: 60, yeastShare: 0 };
  const b = L.batch(f, { mode: 'total', grams: 1000 }); assert.ok(b.warnings.some((w) => /no flour left/.test(w))); assert.equal(b.finalHydration, null);
});

// ---- recipe reading ---------------------------------------------------------------------------
test('reads units: g, kg, oz, lb, fractions, ml of water', () => {
  const r = L.parseRecipe('1 1/2 kg bread flour\n16 oz whole wheat flour\n1/2 lb rye flour\n300ml water\n10g salt');
  assert.deepEqual(r.errors, []);
  assert.deepEqual(r.items.map((i) => Math.round(i.grams * 1000) / 1000), [1500, 453.592, 226.796, 300, 10]);
  assert.deepEqual(r.items.map((i) => i.kind), ['flour', 'flour', 'flour', 'water', 'salt']);
});
test('refuses cups, spoons, comma decimals, ml for non-water, missing unit, missing name', () => {
  const m = (t) => L.parseRecipe(t).errors[0]?.msg;
  assert.match(m('2 cups bread flour'), /cups and spoons/);
  assert.match(m('1 tsp salt'), /cups and spoons/);
  assert.match(m('1,5 kg flour'), /point for decimals/);
  assert.match(m('100 ml honey'), /only read for water/);
  assert.match(m('500 flour'), /Add a unit/);
  assert.match(m('flour 500 g'), /Start each line/);
  assert.match(m('0 g flour'), /above 0/);
  assert.equal(L.parseRecipe('# a note\n\n- 5 g salt').items.length, 1);
});
test('a recipe needs flour and water', () => {
  assert.match(L.formulaFromRecipe(L.parseRecipe('10 g salt\n300 g water').items).errors[0], /No flour/);
  assert.match(L.formulaFromRecipe(L.parseRecipe('500 g flour\n10 g salt').items).errors[0], /No water/);
});
test('a starter becomes the preferment, with its flour spread over the blend and a hydration warning', () => {
  const r = L.formulaFromRecipe(L.parseRecipe('400 g bread flour\n100 g rye flour\n300 g water\n10 g salt\n100 g starter').items);
  assert.ok(r.ok); assert.ok(r.warnings.some((w) => /100% hydration/.test(w)));
  close(r.formula.pf.flourPct, 50 / 550 * 100, 'pf flour %'); close(r.formula.water, 350 / 550 * 100, 'water %');
  close(r.formula.flours[0].share, 80, 'bread share'); assert.equal(r.formula.pf.hyd, 100);
});
test('round trip: grams made from a formula read back to the same percentages', () => {
  const f = F0(); f.flours = [{ name: 'Bread flour', share: 80 }, { name: 'Rye flour', share: 20 }]; f.extras = [{ name: 'Honey', pct: 5 }];
  const b = L.batch(f, { mode: 'flour', grams: 1000 });
  const text = b.overall.map((l) => `${l.g} g ${l.label}`).join('\n');
  const back = L.formulaFromRecipe(L.parseRecipe(text).items).formula;
  close(back.water, 70, 'water'); close(back.salt, 2, 'salt'); close(back.yeast, 1, 'yeast'); close(back.flours[1].share, 20, 'rye'); close(back.extras[0].pct, 5, 'honey');
});

test('details: zero lines have no NaN, names are classified, same-name flours merge, a starter holds no yeast', () => {
  const f = F0(); f.salt = 0; const sh = L.cookSheet(L.batch(f, { mode: 'total', grams: 1000 }), 1);
  assert.ok(sh.mix.every((l) => Number.isFinite(l.errPct))); assert.equal(sh.mix.find((l) => l.kind === 'salt').errPct, 0);
  assert.equal(L.classify('active levain'), 'starter'); assert.equal(L.classify('warm water'), 'water'); assert.equal(L.classify('Sea salt'), 'salt');
  assert.equal(L.classify('dry yeast'), 'yeast'); assert.equal(L.classify('rye flour'), 'flour'); assert.equal(L.classify('honey'), 'extra');
  const r = L.formulaFromRecipe(L.parseRecipe('300 g bread flour\n200 g bread flour\n350 g water\n100 g starter').items);
  assert.equal(r.formula.flours.length, 1); close(r.formula.flours[0].share, 100, 'merged'); assert.equal(r.formula.pf.yeastShare, 0);
});

// ---- water temperature ------------------------------------------------------------------------
test('water temperature: 3 x 24 - 22 - 20 - 0 = 30; with a preferment at 25 and friction 6: 4 x 24 - 22 - 20 - 6 - 25 = 23', () => {
  assert.deepEqual(L.waterTemp({ ddt: 24, room: 22, flour: 20 }), { ok: true, water: 30, factor: 3, note: null });
  const w = L.waterTemp({ ddt: 24, room: 22, flour: 20, friction: 6, pf: 25 }); assert.equal(w.water, 23); assert.equal(w.factor, 4);
});
test('water at 50 \u00b0C is flagged, and a missing flour temperature is refused', () => {
  assert.match(L.waterTemp({ ddt: 27, room: 15, flour: 16 }).note, /43/); assert.equal(L.waterTemp({ ddt: 24, room: 22, flour: NaN }).ok, false);
});
test('water temperature warns when too hot or too cold, and refuses missing numbers', () => {
  assert.match(L.waterTemp({ ddt: 30, room: 5, flour: 5 }).note, /43/);
  assert.match(L.waterTemp({ ddt: 20, room: 35, flour: 30 }).note, /below 1/);
  assert.equal(L.waterTemp({ ddt: 24, room: 22, flour: 20 }).note, null);
  assert.equal(L.waterTemp({ ddt: 24, room: NaN, flour: 20 }).ok, false);
  assert.equal(L.waterTemp({ ddt: 24, room: 22, flour: 20, pf: 'x' }).ok, false);
});

// ---- links ------------------------------------------------------------------------------------
test('share links round-trip, and hostile or broken ones are refused or cleaned', () => {
  const s = { formula: F0(), target: { mode: 'total', grams: 900 } };
  assert.deepEqual(L.decodeState(L.encodeState(s)), s);
  assert.equal(L.decodeState('%7Bnot json'), null); assert.equal(L.decodeState(encodeURIComponent('[]')), null);
  const bad = JSON.parse(JSON.stringify(s)); bad.formula.water = 'x'; assert.equal(L.decodeState(L.encodeState(bad)), null);
  const evil = JSON.parse(JSON.stringify(s)); evil.formula.flours[0].name = '<img src=x onerror=alert(1)>' + 'a'.repeat(100);
  const d = L.decodeState(L.encodeState(evil)); assert.ok(!/[<>]/.test(d.formula.flours[0].name)); assert.ok(d.formula.flours[0].name.length <= 40);
  const seven = JSON.parse(JSON.stringify(s)); seven.formula.flours = Array.from({ length: 7 }, (_, i) => ({ name: 'f' + i, share: i < 6 ? 14 : 16 })); assert.equal(L.decodeState(L.encodeState(seven)), null);
  const badT = JSON.parse(JSON.stringify(s)); badT.target = { mode: 'total', grams: -5 }; assert.equal(L.decodeState(L.encodeState(badT)), null);
  assert.equal(L.decodeState(L.encodeState({ formula: F0() })), null);
  const many = JSON.parse(JSON.stringify(s)); many.formula.extras = Array(13).fill({ name: 'x', pct: 1 }); assert.equal(L.decodeState(L.encodeState(many)), null);
});

// ---- oracle comparison -------------------------------------------------------------------------
test(`oracle: ${cases.cases.length} formulas agree with exact fractions (flour, total, every overall, preferment and final line)`, () => {
  let n = 0;
  cases.cases.forEach((c, i) => {
    const e = exp.expected[i], b = L.batch(c.formula, c.target); assert.ok(b.ok, `case ${i}: ${b.errors}`);
    close(b.flour, num(e.flour), `flour ${i}`); close(b.total, num(e.total), `total ${i}`);
    b.overall.forEach((l) => { close(l.g, num(e.overall[l.key]), `overall ${l.key} ${i}`); n++; });
    if (e.pf) {
      close(b.pf.total, num(e.pfTotal), `pf total ${i}`);
      b.pf.lines.forEach((l) => { close(l.g, num(e.pf[l.key]), `pf ${l.key} ${i}`); n++; });
      b.final.forEach((l) => { close(l.g, num(e.final[l.key]), `final ${l.key} ${i}`); n++; });
      if (e.finalHyd === null) assert.equal(b.finalHydration, null); else close(b.finalHydration, num(e.finalHyd), `final hydration ${i}`);
    } else assert.equal(b.pf, null);
  });
  console.log('   compared', n, 'amounts');
});
test('oracle: every rounded list adds up exactly, with the least possible squared error (brute force over floor/ceil)', () => {
  let n = 0, worst = 0;
  const sq = (lines, step) => lines.reduce((a, l) => a + ((l.g - l.exact) / step) ** 2, 0);
  cases.cases.forEach((c, i) => {
    const e = exp.expected[i], b = L.batch(c.formula, c.target);
    for (const step of [1, 0.1]) {
      const sh = L.cookSheet(b, step), r = e.round[step === 1 ? '1' : '10'];
      const sum = (ls) => Math.round(ls.reduce((a, l) => a + l.g, 0) / step);
      if (!b.pf) {
        assert.equal(sum(sh.mix), r.units, `units ${i}`); if (r.mixBest) { close(sq(sh.mix, step), num(r.mixBest), `mix sq ${i}`); n++; }
        sh.mix.forEach((l) => worst = Math.max(worst, Math.abs(l.g - l.exact) / step));
      } else {
        assert.equal(sum(sh.pf), r.pfUnits, `pf units ${i}`); assert.equal(sum(sh.final), r.finalUnits, `final units ${i}`);
        if (r.pfBest) { close(sq(sh.pf, step), num(r.pfBest), `pf sq ${i}`); n++; }
        if (r.finalBest) { close(sq(sh.final, step), num(r.finalBest), `final sq ${i}`); n++; }
        [...sh.pf, ...sh.final].forEach((l) => worst = Math.max(worst, Math.abs(l.g - l.exact) / step));
      }
    }
  });
  assert.ok(worst < 2, 'a line moved by ' + worst + ' grid steps');
  console.log('   brute-force rounding checks:', n, '; largest move of any line:', worst.toFixed(3), 'grid steps');
});
test(`oracle: ${cases.recipes.length} written recipes read back to the exact percentages`, () => {
  let withStarter = 0;
  cases.recipes.forEach((c, i) => {
    const e = exp.recipes[i], p = L.parseRecipe(c.text); assert.deepEqual(p.errors, [], `recipe ${i}`);
    const r = L.formulaFromRecipe(p.items); assert.ok(r.ok, `recipe ${i}`); const f = r.formula;
    close(r.totalFlourGrams, num(e.flourTotal), `flour total ${i}`); close(f.water, num(e.water), `water ${i}`);
    close(f.salt, num(e.salt), `salt ${i}`); close(f.yeast, num(e.yeast), `yeast ${i}`);
    e.flours.forEach(([n, sh], k) => { assert.equal(f.flours[k].name.length > 0, true); close(f.flours.find((x) => x.name === n).share, num(sh), `${n} ${i}`); });
    e.extras.forEach(([n, pc]) => close(f.extras.find((x) => x.name === n).pct, num(pc), `extra ${i}`));
    if (e.pfFlourPct) { withStarter++; close(f.pf.flourPct, num(e.pfFlourPct), `pf ${i}`); } else assert.equal(f.pf, null);
    assert.ok(Math.abs(f.flours.reduce((a, x) => a + x.share, 0) - 100) < 1e-9);
  });
  assert.ok(withStarter > 50); console.log('   recipes with a starter:', withStarter);
});
