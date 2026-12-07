// Writes cases.json: trajectories, exact small-grid averages and closed forms computed by the engine, for oracle.py to recheck.
import { writeFileSync } from 'node:fs';
import * as E from '../src/engine.js';
const out = { runs: [], exact: [], onsager: [] };
let seed = 100;
for (const L of [3, 4, 5, 8, 16, 33]) for (const T of [0.5, 1.5, 2.27, 3.5]) for (const h of [0, 0.7, -1.2]) {
  seed++;
  const rng = E.mulberry32(seed), s = E.randomLattice(L, rng);
  const start = Array.from(s).map((v) => (v > 0 ? '+' : '-')).join('');
  const sweeps = 20;
  let acc = 0; for (let i = 0; i < sweeps; i++) acc += E.sweep(s, L, T, h, rng);
  out.runs.push({ L, T, h, seed, sweeps, start, end: Array.from(s).map((v) => (v > 0 ? '+' : '-')).join(''), acc, energy: E.energy(s, L, h), m: E.magnetization(s), next: rng() });
}
for (const L of [3, 4]) for (const T of [0.6, 1.5, 2.269, 4]) for (const h of [0, 0.5, -1]) out.exact.push({ L, T, h, ...E.exactSmall(L, T, h) });
for (let T = 0.3; T < 6; T += 0.17) out.onsager.push({ T, m: E.onsagerM(T), e: E.onsagerE(T) });
out.tc = E.TC;
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(out));
console.log('runs', out.runs.length, 'exact', out.exact.length, 'onsager', out.onsager.length);
