// Writes cases.json: random pictures (RGBA bytes), settings, and some hand-placed dots that create many exact ties.
import { writeFileSync } from 'node:fs';
import { mulberry32 } from '../src/stipple.js';
const rnd = mulberry32(20261225);
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const cases = [];
for (let c = 0; c < 160; c++) {
  const w = ri(6, 40), h = ri(6, 36), n = c % 10 === 0 ? 1 : ri(2, Math.min(40, w * h / 3 | 0));
  const kind = c % 4;
  const rgba = [];
  for (let i = 0; i < w * h; i++) {
    const x = i % w, y = (i / w) | 0;
    let r, g, b, a = 255;
    if (kind === 0) { r = ri(0, 255); g = ri(0, 255); b = ri(0, 255); }
    else if (kind === 1) { const v = Math.round(255 * Math.min(1, Math.hypot(x - w / 2, y - h / 2) / (w / 2))); r = g = b = v; }
    else if (kind === 2) { r = g = b = rnd() < 0.15 ? 0 : 255; }
    else { r = ri(0, 255); g = ri(0, 255); b = ri(0, 255); a = ri(0, 3) === 0 ? ri(0, 255) : 255; }
    rgba.push(r, g, b, a);
  }
  const lattice = c % 7 === 0;
  const pts = lattice ? Array.from({ length: n }, () => [ri(0, w), ri(0, h)]) : null; // integer coordinates: many exact distance ties
  cases.push({ w, h, n, rgba, gamma: [0.5, 1, 2, 3][c % 4], invert: c % 5 === 0, seed: ri(1, 1e6), steps: 4, points: pts });
}
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log(cases.length, 'cases');
