// Writes cases.json: random formulas and variable sets (seeded) plus hand-picked ones, with this engine's answers.
// The independent Python oracle (oracle.py) recomputes every one of them its own way.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { analyze, rng, formatResult } from '../src/engine.js';
const here = fileURLToPath(new URL('.', import.meta.url));
const R = rng(20261208), pick = (a) => a[Math.floor(R() * a.length)];
const names = ['a', 'b', 'c', 'd'];
function genVars() {
  const n = 2 + Math.floor(R() * 3), lines = [];
  for (let i = 0; i < n; i++) {
    const v = +(0.4 + R() * 12).toFixed(2), u = +(v * (0.002 + R() * 0.04)).toPrecision(2), form = R();
    if (form < 0.55) lines.push(`${names[i]} = ${v} ± ${u}`);
    else if (form < 0.7) lines.push(`${names[i]} = ${v} +- ${(100 * u / v).toFixed(1)}%`);
    else if (form < 0.85) lines.push(`${names[i]} = [${[0, 1, 2, 3, 4].map(() => +(v * (1 + (R() - 0.5) * 0.04)).toFixed(3)).join(', ')}]`);
    else lines.push(`${names[i]} = ${v}(${1 + Math.floor(R() * 30)})`);
  }
  return lines.join('\n');
}
function genExpr(vs, depth) {
  if (depth === 0 || R() < 0.2) return R() < 0.75 ? pick(vs) : String(+(0.5 + R() * 4).toFixed(2));
  const r = R();
  if (r < 0.14) return `${pick(['sin', 'cos', 'atan', 'exp', 'ln', 'sqrt', 'cbrt', 'tanh', 'log10'])}(${genExpr(vs, depth - 1)})`;
  if (r < 0.26) return `(${genExpr(vs, depth - 1)})^${pick(['2', '3', '0.5', '-1', '1.5', '(1/3)'])}`;
  if (r < 0.31) return `-(${genExpr(vs, depth - 1)})`;
  if (r < 0.36) return `${pick(vs)}^${pick(vs)}`;
  return `(${genExpr(vs, depth - 1)} ${pick(['+', '-', '*', '/', '*', '/'])} ${genExpr(vs, depth - 1)})`;
}
const cases = [];
const add = (vars, expr, tag) => {
  const wantSim = tag !== 'random' || cases.filter((c) => c.js.sim).length < 40;
  const r = analyze(vars, expr, { simulate: wantSim, seed: 5 });
  cases.push({ tag, vars, expr, js: r.error ? { error: true } : { value: r.value, sigma: r.sigma, sim: r.sim && r.sigma > 0 && r.sigma < 0.2 * Math.abs(r.value) ? { mean: r.sim.mean, sd: r.sim.sd, n: r.sim.n } : undefined, text: r.fmt.text, valStr: r.fmt.valStr, uncStr: r.fmt.uncStr, k: r.fmt.k, terms: r.terms.map((t) => ({ name: t.name, value: t.value, unc: t.unc, partial: t.partial, share: t.share })) } });
};
// hand-picked
add('L = 0.500 ± 0.002\nT = 1.42 ± 0.01', 'g = 4*pi^2*L/T^2', 'pendulum');
add('x = 3.0 ± 0.1\ny = 2.0 ± 0.2', 'x*y', 'product');
add('V = 5.02 ± 0.05\nI = 0.251 ± 0.004', 'V/I', 'ohm');
add('m = 12.5(3)\nr = 1.20 ± 2%', 'm/(4/3*pi*r^3)', 'density');
add('u = 30.0 ± 0.5\nv = 60.0 ± 1.0', '1/(1/u + 1/v)', 'lens');
add('T = [20.1, 20.3, 19.9, 20.2, 20.0]\nk = 2', 'k*T', 'readings');
add('x = 0.5 ± 0.1', 'sin(x)^2 + cos(x)^2', 'identity-zero-sigma');
add('x = 2 ± 0.1', 'x^x', 'x-to-the-x');
add('x = 4 ± 0.1', '-x^2', 'neg-power');
add('x = 2 ± 0.1\ny = 3 ± 0.1', '2^x^0.5 + y', 'right-assoc');
add('x = 0 ± 0.1', '1/x', 'divide-by-zero');
add('x = -4 ± 0.1', 'sqrt(x)', 'root-of-negative');
add('x = 1 ± 0.1', 'y + x', 'unknown-variable');
add('x = 1 ± 0.1', '2 x', 'missing-star');
add('x = 1 ± 0.1', '(x + 2', 'open-bracket');
add('x = 5', 'x*2', 'exact-only');
add('x = 123456 ± 1234', 'x', 'round-lead-1');
add('x = 9.81 ± 0.096', 'x', 'round-carry');
add('x = 9.81 ± 0.0996', 'x', 'round-carry-2');
add('x = 6.02e23 ± 3e21', 'x/1e23', 'sci');
add('x = 0.000123 ± 0.0000045', 'x', 'tiny');
add('x = 1.005 ± 0.12', 'x', 'tie-half-up');
for (let i = 0; i < 300; i++) { const vars = genVars(), vs = vars.split('\n').map((l) => l.split(' ')[0]); add(vars, genExpr(vs, 3), 'random'); }
writeFileSync(here + 'cases.json', JSON.stringify(cases));
const bad = cases.filter((c) => c.js.error).length;
console.log(`${cases.length} cases written, ${bad} are errors (expected for domain failures and the hand-picked error cases)`);
// a block of pure rounding cases
const rnd = [];
for (let i = 0; i < 1500; i++) { const e = Math.floor(R() * 14) - 7, v = (R() * 10 - 3) * 10 ** e * 3, u = (0.01 + R() * 9.99) * 10 ** (e - Math.floor(R() * 4)); if (u > 0 && Number.isFinite(v)) { const f = formatResult(v, u); rnd.push({ v, u, sf: 0, text: f.text, valStr: f.valStr, uncStr: f.uncStr, k: f.k }); } }
for (const [v, u] of [[1.5, 0.25], [2.5, 0.05], [0.5, 0.15], [1234.5, 0.5], [0.95, 0.095], [99.95, 9.95], [1e-5, 1e-6], [10, 1], [10, 0.99], [10, 0.999]]) { const f = formatResult(v, u); rnd.push({ v, u, sf: 0, text: f.text, valStr: f.valStr, uncStr: f.uncStr, k: f.k }); }
writeFileSync(here + 'rounding.json', JSON.stringify(rnd));
console.log(rnd.length, 'rounding cases written');
