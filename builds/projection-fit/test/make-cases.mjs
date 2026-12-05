// Writes test/cases.json: regions and the engine's scores, for the Python oracle to recompute.
import { writeFileSync } from 'node:fs';
import { PRESETS, PROJECTIONS, rank, paramsFor, sampleRegion, score } from '../src/proj.js';

let seed = 20261205;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const regions = PRESETS.map((p) => ({ name: p.name, w: p.w, s: p.s, e: p.e, n: p.n }));
for (let i = 0; i < 44; i++) {
  const span = 2 + rnd() * rnd() * 170, lat = 2 + rnd() * rnd() * 100;
  const s = -88 + rnd() * (176 - Math.min(lat, 170)), w = -180 + rnd() * 360;
  let e = w + span; if (e > 180) e -= 360;
  const r = (x) => Math.round(x * 10) / 10;
  regions.push({ name: 'random ' + i, w: r(w), s: r(s), e: r(e), n: r(Math.min(89, s + lat)) });
}
const cases = regions.map((reg) => {
  const samples = sampleRegion(reg);
  const out = {};
  for (const proj of PROJECTIONS) { const s = score(proj, reg, samples); out[proj.id] = s.ok ? { shape: s.shape, area: s.area, distance: s.distance, balanced: s.balanced, omegaMaxDeg: s.omegaMaxDeg, areaRatio: s.areaRatio } : null; }
  return { region: reg, params: paramsFor(reg), scores: out, order: rank(reg, 'balanced', samples).ranked.map((o) => o.proj.id) };
});
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log(cases.length, 'regions,', cases.length * PROJECTIONS.length, 'scores');
