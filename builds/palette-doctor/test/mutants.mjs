// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/palette.js', import.meta.url), 'utf8');
const M = [
  ['protan matrix', '0.152286, 1.052583', '0.152286, 1.052'],
  ['deutan matrix', '0.367322, 0.860646', '0.367, 0.860646'],
  ['tritan matrix', '1.255528, -0.076749', '1.255528, 0.076749'],
  ['normal simulation', "if (kind === 'normal') return [rgb[0], rgb[1], rgb[2]];", ''],
  ['gamma threshold', 'c <= 0.04045', 'c <= 0.04'],
  ['gamma exponent', '/ 1.055, 2.4)', '/ 1.055, 2.2)'],
  ['encode threshold', 'v <= 0.0031308', 'v <= 0.003'],
  ['encode clamp low', 'v = v < 0 ? 0 : v > 1 ? 1 : v;', 'v = v > 1 ? 1 : v;'],
  ['encode clamp high', 'v = v < 0 ? 0 : v > 1 ? 1 : v;', 'v = v < 0 ? 0 : v;'],
  ['white point', 'WHITE = [0.95047, 1, 1.08883]', 'WHITE = [0.95047, 1, 1.0888]'],
  ['xyz matrix', '0.2126729 * l[0] + 0.7151522', '0.2126729 * l[0] + 0.7251522'],
  ['lab cube branch', 't > 216 / 24389', 't > 0.5'],
  ['lab b scale', '200 * (fy - fz)', '100 * (fy - fz)'],
  ['de G', '0.5 * (1 - Math.sqrt', '0.4 * (1 - Math.sqrt'],
  ['de hue wrap', 'dh > Math.PI) dh -= 2 * Math.PI', 'dh > 2 * Math.PI) dh -= 2 * Math.PI'],
  ['de hue wrap low', 'dh < -Math.PI) dh += 2 * Math.PI', 'dh < -2 * Math.PI) dh += 2 * Math.PI'],
  ['de mean hue', 'hp1 + hp2 < 2 * Math.PI', 'hp1 + hp2 < Math.PI'],
  ['de T term', '0.17 * Math.cos(hm - Math.PI / 6)', '0.17 * Math.cos(hm - Math.PI / 5)'],
  ['de Sl', '0.015 * Math.pow(Lm - 50, 2)', '0.016 * Math.pow(Lm - 50, 2)'],
  ['de Rt sign', 'var Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = -Math.sin', 'var Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = Math.sin'],
  ['de gray hue', 'if (Cp1 * Cp2 === 0) dh = 0;', 'if (false) dh = 0;'],
  ['contrast order', 'if (x < y) { var t = x; x = y; y = t; }', ''],
  ['contrast offset', '(x + 0.05) / (y + 0.05)', '(x + 0.05) / (y + 0.04)'],
  ['luma weights', '0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]', '0.2126 * l[0] + 0.7152 * l[1] + 0.0822 * l[2]'],
  ['parse short hex', "if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];", ''],
  ['parse case', 'toLowerCase()', 'toUpperCase()'],
  ['parse hash optional', '/^#?([0-9a-fA-F]{3}', '/^#([0-9a-fA-F]{3}'],
  ['parse error kept', 'errors.push(t.slice(0, 20));', ''],
  ['hex round', 'Math.round(Math.max(0, Math.min(255, v)))', 'Math.floor(Math.max(0, Math.min(255, v)))'],
  ['hex pad', "(n < 16 ? '0' : '')", "''"],
  ['analyse default threshold', 'threshold == null ? 10 : threshold', 'threshold == null ? 5 : threshold'],
  ['analyse strict', 'bad: d[w] < threshold', 'bad: d[w] <= threshold'],
  ['analyse worst kind', 'if (d[k] < d[w]) w = k;', 'if (d[k] > d[w]) w = k;'],
  ['analyse skips normal', 'for (var k = 1; k < d.length; k++) if (d[k] < d[w]) w = k;', 'for (var k = 1; k < d.length; k++) if (k > 0 && d[k] < d[w] && k !== 0) w = k; w = w === 0 ? 1 : w;'],
  ['analyse sort', 'return p.min - q.min || p.i - q.i || p.j - q.j;', 'return q.min - p.min;'],
  ['analyse ok', 'ok: bad === 0', 'ok: bad <= 1'],
  ['energy square', '(T - d[k]) * (T - d[k]);\n    }\n    return e;', '(T - d[k]);\n    }\n    return e;'],
  ['repair locked', 'if (locked[i]) continue;\n        if (!short', 'if (false) continue;\n        if (!short'],
  ['repair only failing', 'if (!short(labs, i, T)) continue;', ''],
  ['repair move penalty', 'e + 0.05 * move * move', 'e'],
  ['repair accept', 'if (e1 >= e0 - 1e-9) { labs[best.i] = oldLabs; break; }', ''],
  ['repair ok', 'ok: after.ok,', 'ok: true,'],
  ['repair iterations', 'iter < 40', 'iter < 1'],
  ['repair grid', 's < 24; s++) v.push(Math.round(s * 255 / 23))', 's < 24; s++) v.push(Math.round(s * 250 / 23))'],
  ['generate background', 'var refs = [bg].concat(fixed)', 'var refs = [].concat(fixed)'],
  ['generate fixed', '[bg].concat(fixed)', '[bg]'],
  ['generate L filter', 'labs[0][0] < 20 || labs[0][0] > 92', 'labs[0][0] < 0 || labs[0][0] > 100'],
  ['generate farthest', 'if (m > bs + 1e-12)', 'if (m < bs + 1e-12)'],
  ['generate all visions', 'labsOf(c, kinds); if (labs[0][0]', 'labsOf(c, ["normal"]); if (labs[0][0]'],
  ['default bg', "bg = bg || [255, 255, 255];", "bg = bg || [0, 0, 0];"],
];
for (const [name, from] of M) if (src.split(from).length !== 2) { console.log('BAD PATTERN', name); process.exit(1); }
const dir = fs.mkdtempSync(path.join(process.env.MUT_TMP || os.tmpdir(), 'palette-mut-')); let killed = 0; const live = [];
for (const [name, from, to] of M) {
  if (src.split(from).length !== 2) { console.log('BAD PATTERN', name); process.exit(1); }
  const f = path.join(dir, 'palette.js'); fs.writeFileSync(f, src.replace(from, to));
  const r = spawnSync('node', ['--test', new URL('./engine.test.mjs', import.meta.url).pathname], { env: { ...process.env, PALETTE_SRC: f }, encoding: 'utf8', timeout: 300000 });
  if (r.status !== 0) { killed++; console.log('killed  ', name); } else { live.push(name); console.log('SURVIVED', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (live.length) console.log('survivors:', live.join(', '));
