// Finds candidate paragraphs where ignoring the double-hyphen penalty during the search gives a worse final answer.
// The engine is only used to FIND candidates; oracle.py re-checks each one by trying every set of breaks.
// Usage: node test/find-dh.mjs > test/dh_candidates.json
import { createRequire } from 'node:module';
const B = createRequire(import.meta.url)('../src/breaker.js');
let s = 2027; const rng = () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; };
const ri = (a, b) => a + Math.floor(rng() * (b - a + 1));
const out = [];
for (let t = 0; t < 200000 && out.length < 60; t++) {
  const n = ri(6, 11), at = [];
  for (let i = 0; i < n; i++) at.push({ text: 'x', width: ri(1, 6), after: i === n - 1 ? 'end' : rng() < 0.6 ? 'soft' : 'space' });
  const sp = { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 }, L = ri(6, 16);
  const a = B.bestFit(at, L, sp), b = B.bestFit(at, L, sp, { params: { doubleHyphenDemerit: 0 } });
  const c = B.describe(at, b.lines.map((l) => l.to), L, sp, B.DEFAULTS);
  if (c.total > a.total + 1e-9 && a.total < 1e10) out.push({ atoms: at.map((x) => ({ width: x.width, after: x.after })), L });
}
console.log(JSON.stringify(out));
