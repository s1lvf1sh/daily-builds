// Writes cases.json: random palettes plus what the engine says about them (analysis, repair, generated palettes).
// The oracle (oracle.py) then recomputes every number independently. Seeded, so reruns give the same file.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('../src/palette.js');
let s = 12345; const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const ri = n => Math.floor(rnd() * n);
const cases = { labPairs: [], palettes: [], repairs: [], generates: [], rgb: [] };
for (let i = 0; i < 400; i++) { // random Lab pairs, including grey (zero chroma) and near-equal ones
  const lab = () => [rnd() * 100, (rnd() - .5) * 220 * (rnd() < .15 ? 0 : 1), (rnd() - .5) * 220 * (rnd() < .15 ? 0 : 1)];
  const a = lab(); const b = rnd() < .2 ? a.map(x => x + (rnd() - .5) * 2) : lab();
  cases.labPairs.push({ a, b, de: P.deltaE(a, b) });
}
for (let i = 0; i < 300; i++) cases.rgb.push([ri(256), ri(256), ri(256)]);
for (let i = 0; i < 150; i++) {
  const n = 2 + ri(7), colors = Array.from({ length: n }, () => [ri(256), ri(256), ri(256)]);
  const T = [5, 8, 10, 15][ri(4)]; const a = P.analyse(colors, T);
  cases.palettes.push({ colors, T, pairs: a.pairs.map(p => ({ i: p.i, j: p.j, by: p.by, min: p.min, kind: p.kind, bad: p.bad })), bad: a.bad });
}
for (let i = 0; i < 30; i++) {
  const n = 3 + ri(4), colors = Array.from({ length: n }, () => [ri(256), ri(256), ri(256)]);
  const locked = colors.map(() => rnd() < .25); const T = [6, 10, 12][ri(3)];
  const r = P.repair(colors, T, locked); cases.repairs.push({ colors, locked, T, out: r.colors, ok: r.ok, startEnergy: r.startEnergy, endEnergy: r.endEnergy });
}
for (const n of [1, 2, 3, 4, 5, 6, 8]) for (const bg of [[255, 255, 255], [20, 20, 30]]) cases.generates.push({ n, bg, out: P.generate(n, bg) });
for (const n of [1, 3]) { const fixed = [[255, 0, 0], [0, 128, 0]]; cases.generates.push({ n, bg: [255, 255, 255], fixed, out: P.generate(n, [255, 255, 255], fixed) }); }
fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log('cases written:', cases.labPairs.length, 'lab pairs,', cases.palettes.length, 'palettes,', cases.repairs.length, 'repairs,', cases.generates.length, 'generated');
