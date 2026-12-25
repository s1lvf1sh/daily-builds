// Break the engine in small ways; the engine tests must fail each time. Run: node test/mutants.mjs
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url));
const src = readFileSync(join(dir, '../src/stipple.js'), 'utf8');
const M = [
  ['luma red weight', '0.2126 * r', '0.3 * r'], ['luma green weight', '0.7152 * g', '0.6 * g'], ['luma blue weight', '0.0722 * b', '0.1 * b'],
  ['alpha ignored', 'const a = data[i * 4 + 3] / 255;', 'const a = 1;'], ['alpha over black', '255 * (1 - a)) / 255;\n    const g', '0 * (1 - a)) / 255;\n    const g'],
  ['floor changed', 'export const FLOOR = 0.002;', 'export const FLOOR = 0.02;'], ['floor removed', 'export const FLOOR = 0.002;', 'export const FLOOR = 0;'],
  ['invert ignored', 'const dark = invert ? luma[i] : 1 - luma[i];', 'const dark = 1 - luma[i];'], ['invert always', 'const dark = invert ? luma[i] : 1 - luma[i];', 'const dark = luma[i];'],
  ['gamma ignored', 'Math.pow(Math.min(1, Math.max(0, dark)), gamma)', 'Math.min(1, Math.max(0, dark))'],
  ['no clamp high', 'Math.min(1, Math.max(0, dark))', 'Math.max(0, dark)'],
  ['sampling ignores weight', 'if (rnd() * wmax <= weights[y * w + x])', 'if (true)'],
  ['sampling uses <', 'if (rnd() * wmax <= weights[y * w + x])', 'if (rnd() * wmax * 2 <= weights[y * w + x])'],
  ['no sub-pixel jitter', 'pts.push([x + rnd(), y + rnd()])', 'pts.push([x + 0.5, y + 0.5])'],
  ['pixel centre offset', 'const px = x + 0.5, py = y + 0.5;\n      const cx', 'const px = x, py = y;\n      const cx'],
  ['tie goes to higher index', '(d === best && i < bi)', '(d === best && i > bi)'], ['tie ignored', '|| (d === best && i < bi)', ''],
  ['search stops one ring early', 'best <= (r * s) * (r * s)', 'best <= ((r + 1) * s) * ((r + 1) * s)'],
  ['search bound too small', 'best <= (r * s) * (r * s)', 'best <= (r * s) * (r * s) * 0.5 '],
  ['bucket clamp lost', 'Math.min(gw - 1, Math.max(0, Math.floor(points[i][0] / s)))', 'Math.floor(points[i][0] / s)'],
  ['centroid unweighted x', 'sx[i] += wt * px;', 'sx[i] += px;'], ['centroid unweighted y', 'sy[i] += wt * py;', 'sy[i] += py;'],
  ['centroid divides by count', 'return [p[0], p[1]];\n    const q = [sx[i] / sw[i], sy[i] / sw[i]];', 'return [p[0], p[1]];\n    const q = [sx[i] / sw[i], sy[i] / sw[i] * 1.01];'],
  ['empty cell collapses', 'if (sw[i] <= 0) return [p[0], p[1]];', 'if (sw[i] <= 0) return [0, 0];'],
  ['energy unweighted', 'energy += wt * (dx * dx + dy * dy);', 'energy += (dx * dx + dy * dy);'], ['energy not squared', 'energy += wt * (dx * dx + dy * dy);', 'energy += wt * Math.sqrt(dx * dx + dy * dy);'],
  ['moved not averaged', 'moved: travelled / n', 'moved: travelled'],
  ['relax one step only', 'for (let s = 0; s < steps; s++) {', 'for (let s = 0; s < Math.min(steps, 1); s++) {'],
  ['relax drops moves', 'pts = r.points;', ''],
  ['tone floor kept', '(weights[y * w + x] - FLOOR) / (1 + 0)', 'weights[y * w + x] / (1 + 0)'],
  ['tone mode ignored', "if (mode !== 'tone') return size;", 'if (false) return size;'],
  ['tone not rooted', 'size * (0.5 + Math.sqrt(d))', 'size * (0.5 + d)'],
  ['svg rounding', 'Math.round(v * 100) / 100', 'Math.round(v * 10) / 10'], ['svg scale ignored', 'const W = f2(w * scale)', 'const W = f2(w)'],
  ['svg drops ink', '<g fill="${ink}">', '<g fill="#000">'], ['svg drops paper', 'fill="${paper}"/>', 'fill="#fff"/>'],
  ['svg skips last dot', 'for (let i = 0; i < points.length; i++) parts.push', 'for (let i = 0; i < points.length - 1; i++) parts.push'],
  ['seed ignored', 'let a = seed >>> 0;', 'let a = 5;'],
];
const work = mkdtempSync(join(tmpdir(), 'mut-')); mkdirSync(join(work, 'src')); mkdirSync(join(work, 'test'));
for (const f of ['cases.json', 'expected.json', 'engine.test.mjs']) copyFileSync(join(dir, f), join(work, 'test', f));
const run = () => spawnSync('node', ['--test', join(work, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 120000 });
writeFileSync(join(work, 'src/stipple.js'), src);
if (run().status !== 0) { console.log('unmutated tests FAIL; aborting'); process.exit(2); }
let killed = 0; const survivors = [];
for (const [name, a, b] of M) {
  const n = src.split(a).length - 1;
  if (n !== 1) { console.log(`BAD MUTANT (${n} matches): ${name}`); survivors.push(name + ' [no match]'); continue; }
  writeFileSync(join(work, 'src/stipple.js'), src.replace(a, b));
  const r = run(); if (r.status !== 0) killed++; else { survivors.push(name); console.log('SURVIVED', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (survivors.length) console.log('survivors:', survivors.join('; '));
