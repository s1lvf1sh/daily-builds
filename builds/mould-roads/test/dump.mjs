// Writes random cases with the engine's answers to a JSON file: node test/dump.mjs out.json [count]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const here = fileURLToPath(new URL('.', import.meta.url));
const M = require(process.env.ENGINE || here + '../src/engine.js');
const out = process.argv[2], count = +(process.argv[3] || 120);
const rnd = M.mulberry32(20261216);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const cases = [];
for (let c = 0; c < count; c++) {
  const W = ri(3, 9), H = ri(3, 7), seed = ri(0, 1e6), jitter = rnd() < 0.2 ? 0 : +(rnd() * 0.4).toFixed(3);
  const g = M.buildGraph(W, H, seed, jitter), s = M.createSim(g, { gamma: +(1 + rnd()).toFixed(3), dt: +(0.2 + rnd() * 0.7).toFixed(3) });
  const nb = Math.floor(rnd() * 0.2 * g.n);
  for (let i = 0; i < nb; i++) s.blocked[ri(0, g.n - 1)] = 1;
  const nf = ri(2, 5);
  while (s.foods.length < nf) { const f = ri(0, g.n - 1); if (!s.foods.includes(f)) s.foods.push(f); }
  s.foods.forEach((f) => { s.blocked[f] = 0; });
  const steps = ri(1, 40), rets = [];
  for (let i = 0; i < steps; i++) rets.push(M.advance(s));
  const mt = M.metrics(s);
  cases.push({ W, H, seed, jitter, gamma: s.gamma, dt: s.dt, blocked: [...s.blocked], foods: s.foods, steps,
    x: [...g.x], y: [...g.y], edges: g.edges, len: [...g.len], D: [...s.D], k: s.k, rets, metrics: mt,
    active: M.activeEdges(s, 0.03) });
}
writeFileSync(out, JSON.stringify(cases));
console.log('wrote', cases.length, 'cases');
