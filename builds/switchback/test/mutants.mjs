// Mutation check: break the engine one way at a time and confirm the tests notice.
// Usage: node test/mutants.mjs   (needs test/cases.json; run `python3 test/oracle.py` first)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/gpx.js', import.meta.url), 'utf8');
const M = [
  ['earth radius', 'var R = 6371008.8', 'var R = 6371000.0 * 1.01'],
  ['haversine cos', 'Math.cos(p1) * Math.cos(p2)', 'Math.cos(p1) + Math.cos(p2)'],
  ['lat range', 'lat >= -90 && lat <= 90', 'lat >= -89 && lat <= 89'],
  ['lon range', 'lon >= -180 && lon <= 180', 'lon >= -179 && lon <= 179'],
  ['skip counter', 'skipped++; continue;', 'continue;'],
  ['strip comments', "replace(/<!--[\\s\\S]*?-->/g, '')", "replace(/<!--x-->/g, '')"],
  ['rtept fallback', "pass < 2 && !out.length", "pass < 1 && !out.length"],
  ['quote styles', "(?:\"([^\"]*)\"|\\'([^\\']*)\\')", "(?:\"([^\"]*)\")"],
  ['time parse', 'Date.parse(t)', 'Date.parse(t) + 1000'],
  ['ele null', 'e === null ? null : parseFloat(e)', 'e === null ? 0 : parseFloat(e)'],
  ['pivot up trigger', 'if (e - v[lo] >= thr && e > v[lo])', 'if (e - v[lo] > thr && e > v[lo])'],
  ['pivot down trigger', 'else if (v[hi] - e >= thr && e < v[hi])', 'else if (v[hi] - e > thr + 1 && e < v[hi])'],
  ['up reversal', 'else if (v[ext] - e >= thr) { piv.push(ext); dir = -1;', 'else if (v[ext] - e > thr) { piv.push(ext); dir = -1;'],
  ['down reversal', 'else if (e - v[ext] >= thr) { piv.push(ext); dir = 1;', 'else if (e - v[ext] > thr) { piv.push(ext); dir = 1;'],
  ['ext update up', 'if (e > v[ext]) ext = i;', 'if (e >= v[ext]) ext = i;'],
  ['final pivot', 'if (dir !== 0) piv.push(ext);', 'if (dir !== 0) piv.push(n - 1);'],
  ['loss sign', 'else loss -= dd;', 'else loss += dd;'],
  ['thr zero branch', 'if (!(thr > 0)) {', 'if (!(thr > 1)) {'],
  ['raw gain', 'if (d > 0) gain += d; else loss -= d;', 'if (d > 0) gain += d; else loss += 0;'],
  ['resample count', 'Math.floor(total / step + 1e-9)', 'Math.floor(total / step) - 1'],
  ['median window', 'var h = (w - 1) >> 1', 'var h = (w - 1) >> 2'],
  ['climb min gain', 'gain < opts.minGain', 'gain < opts.minGain * 4'],
  ['climb min grade', 'grade < opts.minGrade', 'grade < opts.minGrade * 0.1'],
  ['climb trim start', 'while (a + tw <= b', 'while (false && a + tw <= b'],
  ['climb trim end', 'while (b - tw >= a', 'while (false && b - tw >= a'],
  ['climb grade pct', 'gain / len * 100', 'gain / len'],
  ['max grade window', '(z[k + win] - z[k]) / (win * step) * 100', '(z[k + win] - z[k]) / (win * step) * 50'],
  ['split last length', 'var a = k * unit, b = Math.min(total, (k + 1) * unit);', 'var a = k * unit, b = (k + 1) * unit;'],
  ['split loop', 'while (k * unit < total - 1e-9)', 'while (k * unit < total - unit / 2)'],
  ['split grade', '(seg[seg.length - 1] - seg[0]) / (b - a) * 100', '(seg[seg.length - 1] - seg[0]) / (b - a)'],
  ['split seconds', '(t1 - t0) / 1000', '(t1 - t0)'],
  ['time interp', 'points[j].t + (points[j + 1].t - points[j].t) * f', 'points[j].t + (points[j + 1].t - points[j].t) * 0.5'],
  ['moving speed', 'ds / dt >= 0.3', 'ds / dt >= 0'],
  ['moving gap', 'dt <= 30', 'dt <= 3000'],
  ['elapsed', '(points[points.length - 1].t - points[0].t) / 1000', '(points[points.length - 1].t - points[1].t) / 1000'],
  ['missing ele warn', "res.warnings.push((points.length - haveEle)", "res.warnings.push((0)"],
  ['sensitivity thresholds', '[0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20]', '[0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20].reverse()'],
  ['default noise', 'noise: 3,', 'noise: 8,'],
  ['default dipTol', 'dipTol: 10,', 'dipTol: 2,'],
  ['default smoothing', 'medianWindow: 5', 'medianWindow: 1'],
  ['default step', 'step: 10,', 'step: 25,'],
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbm-'));
let killed = 0; const survived = [];
for (const [name, a, b] of M) {
  if (!src.includes(a)) { console.log('PATTERN MISSING:', name); survived.push(name + ' (pattern missing)'); continue; }
  const f = path.join(dir, 'gpx.js'); fs.writeFileSync(f, src.replace(a, b));
  const r = spawnSync(process.execPath, ['--test', new URL('./engine.test.mjs', import.meta.url).pathname], { env: { ...process.env, SWITCHBACK_ENGINE: f }, timeout: 60000, encoding: 'utf8' });
  if (r.status !== 0 || r.error) killed++; else { survived.push(name); console.log('SURVIVED:', name); }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`mutants: ${M.length}, killed: ${killed}, survived: ${survived.length}`);
process.exit(survived.length ? 1 : 0);
