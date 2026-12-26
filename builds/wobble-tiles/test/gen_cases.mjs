// Writes test/cases.json: random tile states for the Python oracle. Run: node test/gen_cases.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { rng, TYPES } from '../src/tiles.js';
const r = rng(20261226), U = (a, b) => a + (b - a) * r();
const cases = [];
for (const type of ['para', 'hex', 'half']) for (let k = 0; k < 60; k++) {
  let corners;
  if (type === 'hex') { const s = U(30, 70); corners = [[s * U(.8, 1.2), U(-8, 8)], [s * U(.3, .7), s * U(.6, 1)], [-s * U(.3, .7), s * U(.6, 1)]]; }
  else { const s = U(60, 140); corners = [[s, U(-10, 10)], [U(-40, 40), s * U(.6, 1.3)]]; }
  const amp = k < 20 ? U(0.05, 0.5) : U(0.3, 2.2), len = type === 'hex' ? 50 : 100;
  const edges = TYPES[type].counts.map((n) => Array.from({ length: n }, () => [(r() - .5) * .5 * len * amp, (r() - .5) * .5 * len * amp]));
  const points = Array.from({ length: 160 }, () => [U(-180, 260), U(-180, 260)]);
  cases.push({ type, corners, edges, points });
}
writeFileSync(fileURLToPath(new URL('cases.json', import.meta.url)), JSON.stringify(cases));
console.log(cases.length, 'cases');
