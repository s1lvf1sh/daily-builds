// Writes test/cases.json: random boards and random placements (inputs only). Run: node test/gen_cases.mjs
import fs from 'node:fs'; import { createRequire } from 'node:module';
const P = createRequire(import.meta.url)('../src/prism.js');
const r = P.rng(777), ri = n => Math.floor(r() * n);
function board(w, h, nt) {
  const c = Array(w * h).fill('.');
  for (let i = 0, n = ri(Math.floor(w * h / 5) + 1); i < n; i++) c[ri(w * h)] = '#';
  for (let i = 0, n = ri(3); i < n; i++) c[ri(w * h)] = r() < .5 ? 's' : 'z';
  for (let i = 0; i < nt; i++) c[ri(w * h)] = 'o';
  const si = ri(w * h); c[si] = 'S';
  return { w, h, cells: c.join(''), source: { x: si % w, y: (si / w) | 0 } };
}
const trace = [], solve = [];
for (let i = 0; i < 600; i++) {
  const w = 3 + ri(7), h = 3 + ri(7), b = board(w, h, 1 + ri(3)), placed = {};
  const empt = [...b.cells].map((ch, k) => ch === '.' ? k : -1).filter(k => k >= 0);
  for (let j = 0, n = ri(10); j < n && empt.length; j++) placed[empt[ri(empt.length)]] = r() < .5 ? '/' : '\\';
  trace.push({ board: b, dir: ri(4), placed });
}
for (let i = 0; i < 250; i++) { const b = board(5, 5, 1 + ri(3)); solve.push({ board: b, dir: ri(4), max: 3 }); }
fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify({ trace, solve }));
console.log('cases', trace.length, solve.length);
