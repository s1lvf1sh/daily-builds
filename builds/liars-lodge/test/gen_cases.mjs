// Writes cases.json: seeded puzzles as English text only, plus the engine's answers, for oracle.py.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const L = createRequire(import.meta.url)('../src/lodge.js');
const cases = [];
for (let level = 0; level < 4; level++) for (let s = 0; s < 150; s++) {
  const seed = 1000 + s * 37 + level, p = L.generate(seed, level), r = L.rng(seed + 99);
  const sol = L.solutions(p);
  const c = { seed, level, n: p.n, texts: p.statements.map((x) => L.text(x)), solutions: sol, straight: L.straightDeduction(p), hints: [], viol: [] };
  for (let h = 0; h < 10; h++) {           // random partial marks: h < 6 may include wrong ones; later ones are sparse and all right
    const marks = sol[0].map((v) => { const x = r(); return h >= 6 ? (x < 0.7 ? null : v) : x < 0.45 ? null : x < 0.85 ? v : !v; });
    const hint = L.hint(p, marks);
    c.hints.push({ marks, hint, consistent: L.consistent(p, marks).length });
    c.viol.push({ marks, viol: L.violations(p, marks) });
  }
  cases.push(c);
}
fs.writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(cases));
console.log('wrote', cases.length, 'puzzles');
