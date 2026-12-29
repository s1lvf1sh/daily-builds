// Mutation check: break src/engine.js one way at a time and see whether the tests notice.
// Run: node test/mutate.mjs   (takes about a minute)
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('..', import.meta.url));
const file = dir + 'src/engine.js';
const orig = readFileSync(file, 'utf8');
const swaps = [
  ["'||': 1, '&&': 2", "'||': 2, '&&': 1"], ["'|': 3, '^': 4, '&': 5", "'|': 4, '^': 3, '&': 5"], ["'==': 6, '!=': 6,", "'==': 5, '!=': 5,"],
  ["'<<': 8, '>>': 8, '>>>': 8", "'<<': 9, '>>': 9, '>>>': 9"], ["'+': 9, '-': 9, '*': 10", "'+': 10, '-': 10, '*': 10"],
  ["'<': 7, '<=': 7", "'<': 8, '<=': 7"], ["const right = binary(prec + 1);", "const right = binary(prec);"],
  ["'%': (x, y) => x % y", "'%': (x, y) => ((x % y) + y) % y"], ["'>>': (x, y) => x >> y", "'>>': (x, y) => x >>> y"],
  ["'>>>': (x, y) => x >>> y", "'>>>': (x, y) => x >> y"], ["'==': (x, y) => +(x === y)", "'==': (x, y) => +(x == y && x !== 3)"],
  ["'**': (x, y) => x ** y", "'**': (x, y) => y ** x"], ["return { n: 'bin', op: '**', a: base, b: unary() };", "return { n: 'bin', op: '**', a: base, b: power() };"],
  ["return x ? b(s) : x;", "return x ? b(s) : 0;"], ["return x ? x : b(s); }", "return x ? 1 : b(s); }"],
  ["(c(s) ? a(s) : b(s))", "(c(s) ? b(s) : a(s))"], ["return (s) => +!a(s);", "return (s) => -!a(s);"],
  ["if (n.op === '~') return (s) => ~a(s);", "if (n.op === '~') return (s) => -a(s);"],
  ["return (s) => { a(s); return b(s); };", "return (s) => { a(s); return a(s); };"],
  ["if (n.op === '=') return (s) => (s.vars[i] = rhs(s));", "if (n.op === '=') return (s) => { s.vars[i] = rhs(s); return 0; };"],
  ["const f = BINF[n.op.slice(0, -1)];", "const f = BINF['+'];"],
  ["function toByte(v) { return v & 255; }", "function toByte(v) { return Math.floor(v) & 255; }"],
  ["v > 1 ? 1 : v < -1 ? -1 : v", "v > 1 ? 1 : v < -1 ? 0 : v"], ["Number.isNaN(v) ? 0 :", ""],
  ["samples[i] = (b - 128) / 128;", "samples[i] = (b - 127) / 128;"], ["st.t = start + i;\n    const v = fn(st);\n    if (bytes)", "st.t = i;\n    const v = fn(st);\n    if (bytes)"],
  ["dv.setUint32(24, rate, true)", "dv.setUint32(24, rate + 1, true)"], ["dv.setUint32(28, rate * bps, true)", "dv.setUint32(28, rate, true)"],
  ["dv.setUint16(32, bps, true)", "dv.setUint16(32, 1, true)"], ["dv.setUint32(4, 36 + n * bps, true)", "dv.setUint32(4, 35 + n * bps, true)"],
  ["Math.round(samples[i] * 32767)", "Math.floor(samples[i] * 32767)"], ["Math.floor(400000 / rate)", "Math.floor(800000 / rate)"],
  ["Math.min(16, Math.floor", "Math.min(17, Math.floor"],
  ["if (/[A-Za-z_0-9.]/.test(src[i] || ''))", "if (false)"], ["if (op === '++' || op === '--') throw", "if (false) throw"],
  ["if (!variadic && args.length !== want)", "if (false)"], ["if (!Object.prototype.hasOwnProperty.call(FUNCS, name))", "if (false)"],
  ["if (!left.n !== 'var')", "if (false)"], ["if (left.n !== 'var') throw", "if (false) throw"],
  ["if (isOp('**')) throw new FormulaError('Put brackets", "if (false) throw new FormulaError('Put brackets"],
  ["throw new FormulaError('Type a formula using t', 0);", ";"], ["if (peek().k !== 'end') throw", "if (false) throw"],
  ["'0[xX][0-9a-fA-F]+|0[bB][01]+|", "'0[xX][0-9a-fA-F]+|"], ["(\\d+\\.?\\d*|\\.\\d+)", "(\\d+\\.?\\d*)"],
  ["new Float64Array(26)", "new Float64Array(25)"], ["case 'knob': { const k = n.name; return (s) => s.knobs[k]; }", "case 'knob': { const k = n.name; return (s) => s.knobs.A; }"],
  ["if (name === 't') return { n: 't' };", "if (name === 't') return { n: 'num', v: 0 };"],
  ["{ E: Math.E }", "{ E: Math.E }"],
];
let caught = 0, survived = [], skipped = 0;
for (const [a, b] of swaps) {
  if (a === b || !orig.includes(a)) { skipped++; console.log('skip (pattern not found):', a.slice(0, 50)); continue; }
  writeFileSync(file, orig.replace(a, b));
  const r = spawnSync('node', ['--test', dir + 'test/engine.test.mjs'], { timeout: 60000 });
  if (r.status !== 0) caught++; else survived.push(a);
}
writeFileSync(file, orig);
console.log(`caught ${caught} of ${swaps.length - skipped} mutants (${skipped} skipped)`);
for (const s of survived) console.log('SURVIVED:', s);
