// Writes test/cases.json: ramps from the engine for a grid of hues and chromas.
import { writeFileSync } from 'node:fs';
import { makeRamp } from '../src/engine.js';
const cases = [];
for (let h = 0; h < 360; h += 10) for (const c of [0, 0.04, 0.1, 0.16, 0.25, 0.35]) {
  cases.push({ hue: h, chroma: c, hex: makeRamp({ hue: h, chroma: c }).map((s) => s.hex), cOut: makeRamp({ hue: h, chroma: c }).map((s) => s.C) });
}
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log(cases.length, 'ramps');
