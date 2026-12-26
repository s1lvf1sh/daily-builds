// Break the engine in small ways; the engine tests must fail each time. Run: node test/mutants.mjs
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const src = readFileSync(join(dir, '../src/tiles.js'), 'utf8');
const M = [
  ['spline segments 8->7', 'export const SEG = 8;', 'export const SEG = 7;'],
  ['catmull coefficient', '(2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2', '(2 * p0[d] - 4 * p1[d] + 4 * p2[d] - p3[d]) * t2'],
  ['catmull cubic sign', '(-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3', '(p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3'],
  ['spline start clamp', 'ctrl[Math.max(0, k - 1)]', 'ctrl[Math.max(0, k - 2)]'],
  ['spline end clamp', 'ctrl[Math.min(n, k + 2)]', 'ctrl[Math.min(n, k + 1)]'],
  ['spline end point', 'out.push([ctrl[n][0], ctrl[n][1]]);', 'out.push([ctrl[0][0], ctrl[0][1]]);'],
  ['edge fractions', 'const t = (k + 1) / (m + 1);', 'const t = (k + 1) / (m + 2);'],
  ['edge offset x', 'A[0] + (B[0] - A[0]) * t + off[k][0]', 'A[0] + (B[0] - A[0]) * t'],
  ['edge offset y', 'A[1] + (B[1] - A[1]) * t + off[k][1]', 'A[1] + (B[1] - A[1]) * t - off[k][1]'],
  ['half symmetry sign', '[-free[1][0], -free[1][1]], [-free[0][0], -free[0][1]]', '[free[1][0], free[1][1]], [free[0][0], free[0][1]]'],
  ['half order', 'return [free[0], free[1], [0, 0],', 'return [free[1], free[0], [0, 0],'],
  ['hex vertex D', 'add(add(c0, c1), c2), add(c1, c2), c2]', 'add(add(c0, c1), c2), add(c0, c2), c2]'],
  ['hex lattice a', 'if (st.type === \'hex\') return [add(c1, c2), add(c0, c1)];', 'if (st.type === \'hex\') return [add(c1, c2), add(c0, c2)];'],
  ['para top edge', 'rev(spline(edgeCtrl(P3, P2, B)))', 'rev(spline(edgeCtrl(P3, P2, L)))'],
  ['para right edge', 'spline(edgeCtrl(P1, P2, L))', 'spline(edgeCtrl(P1, P2, B))'],
  ['para left not reversed', 'rev(spline(edgeCtrl(P0, P3, L)))', 'spline(edgeCtrl(P0, P3, L))'],
  ['hex DE uses wrong offsets', 'rev(spline(edgeCtrl(Ee, D, E[0])))', 'rev(spline(edgeCtrl(Ee, D, E[1])))'],
  ['hex EF uses wrong offsets', 'rev(spline(edgeCtrl(F, Ee, E[1])))', 'rev(spline(edgeCtrl(F, Ee, E[2])))'],
  ['hex FA uses wrong offsets', 'rev(spline(edgeCtrl(A, F, E[2])))', 'rev(spline(edgeCtrl(A, F, E[0])))'],
  ['outline keeps duplicate', 'for (let i = 0; i < p.length - 1; i++) pts.push(p[i]);', 'for (let i = 0; i < p.length; i++) pts.push(p[i]);'],
  ['area halved wrongly', 'return s / 2; }\nexport function cellArea', 'return s; }\nexport function cellArea'],
  ['cell area abs', 'return Math.abs(cross(a, b)); }', 'return cross(a, b); }'],
  ['crossing skip', 'if (i === 0 && j === n - 1) continue;', ''],
  ['crossing adjacency', 'for (let j = i + 2; j < n; j++) {', 'for (let j = i + 1; j < n; j++) {'],
  ['crossing needs both', 'if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0)', 'if (o(a, b, c) * o(a, b, d) < 0)'],
  ['valid ignores crossings', 'valid: x.length === 0 && cell > 1e-6', 'valid: cell > 1e-6'],
  ['valid ignores degenerate', 'valid: x.length === 0 && cell > 1e-6', 'valid: x.length === 0'],
  ['area tolerance', '<= 1e-9 * Math.max(1, cell)', '<= 1e9 * Math.max(1, cell)'],
  ['half parity', "((i + j) % 2 !== 0)) out.push", "((i + j) % 2 === 0)) out.push"],
  ['half rotation centre', 'tx + u[0] + v[0], ty + u[1] + v[1]]', 'tx + u[0], ty + u[1]]'],
  ['half only type', "if (st.type === 'half' &&", "if (st.type !== 'para' &&"],
  ['lattice coords', '(a[0] * p[1] - a[1] * p[0]) / det]', '(a[1] * p[1] - a[0] * p[0]) / det]'],
  ['placement range', 'Math.floor(Math.min(...ext.map((e) => e[0]))) - 1', 'Math.floor(Math.min(...ext.map((e) => e[0]))) + 1'],
  ['placement j range', 'Math.ceil(Math.max(...ext.map((e) => e[1]))) + 1', 'Math.ceil(Math.max(...ext.map((e) => e[1]))) - 1'],
  ['degenerate placements', 'if (Math.abs(det) < 1e-9) return [];', ''],
  ['inside rule', 'x < ((xj - xi) * (y - yi)) / (yj - yi) + xi', 'x > ((xj - xi) * (y - yi)) / (yj - yi) + xi'],
  ['coverage inverse', 'const lx = (m[3] * dx - m[2] * dy) / det', 'const lx = (m[3] * dx + m[2] * dy) / det'],
  ['wobble amplitude', '(r() - 0.5) * 0.5 * len * amount; o[1]', '(r() - 0.5) * 0.9 * len * amount; o[1]'],
  ['wobble retries', 'amount *= 0.93;', 'amount *= 1;'],
  ['tint two', "if (mode === '2') return (((i + j) % 2) + 2) % 2;", "if (mode === '2') return (i + j) % 2;"],
  ['tint three', "return (((i - j) % 3) + 3) % 3;", "return (((i + j) % 3) + 3) % 3;"],
  ['tint light', 'const f = [0, 0.28, -0.22][idx] || 0;', 'const f = [0, 0.2, -0.22][idx] || 0;'],
  ['tint dark', 'f >= 0 ? c + (255 - c) * f : c * (1 + f)', 'f >= 0 ? c + (255 - c) * f : c * (1 - f)'],
  ['svg escape', "String(s).replace(/[^#\\w.-]/g, '')", 'String(s)'],
  ['svg clip', '<g clip-path="url(#c)">', '<g>'],
  ['svg across', 'Math.hypot(...v)) * opt.across', 'Math.hypot(...v)) * (opt.across + 1)'],
  ['tile svg margin', 'm = 6;', 'm = 0;'],
  ['decode type check', 'if (!TYPES[o.t]) return null;', ''],
  ['decode corner count', 'o.c.length !== nc', 'false'],
  ['decode edge shape', 'e.length === cnt[k] &&', ''],
  ['decode degenerate', 'if (cellArea(st) < 1) return null;', ''],
  ['decode stroke colour', '/^#[0-9a-f]{6}$/i.test(s.k) &&', ''],
  ['decode range', 'Math.abs(x) <= 2000', 'true'],
  ['encode rounding', 'Math.round(x * 10) / 10', 'Math.round(x)'],
];
const work = mkdtempSync(join(tmpdir(), 'mut-')); mkdirSync(join(work, 'src')); mkdirSync(join(work, 'test'));
for (const f of ['cases.json', 'expected.json', 'engine.test.mjs']) copyFileSync(join(dir, f), join(work, 'test', f));
const run = () => spawnSync('node', ['--test', join(work, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 120000 });
writeFileSync(join(work, 'src/tiles.js'), src);
if (run().status !== 0) { console.log('unmutated tests FAIL; aborting'); process.exit(2); }
let killed = 0; const survivors = [];
for (const [name, a, b] of M) {
  const n = src.split(a).length - 1;
  if (n !== 1) { console.log(`BAD MUTANT (${n} matches): ${name}`); survivors.push(name + ' [no match]'); continue; }
  writeFileSync(join(work, 'src/tiles.js'), src.replace(a, b));
  const r = run(); if (r.status !== 0) killed++; else { survivors.push(name); console.log('SURVIVED', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (survivors.length) console.log('survivors:', survivors.join('; '));
