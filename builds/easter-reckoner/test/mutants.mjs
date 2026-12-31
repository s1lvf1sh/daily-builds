// Mutation check on a temporary copy: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const dir = path.dirname(new URL(import.meta.url).pathname), root = path.join(dir, '..');
const src = fs.readFileSync(path.join(root, 'src/easter.js'), 'utf8');
const M = [
  ['golden number', '(y % 19) + 1', '(y % 19)'], ['moon cycle a', 'var a = y % 19, b = Math.floor(y / 100), d', 'var a = y % 18, b = Math.floor(y / 100), d'],
  ['century leap term', 'd = Math.floor(b / 4);', 'd = Math.floor(b / 3);'], ['moon correction f', 'Math.floor((b + 8) / 25)', 'Math.floor((b + 7) / 25)'],
  ['moon correction g', 'Math.floor((b - f + 1) / 3)', 'Math.floor((b - f) / 3)'], ['h modulus', '+ 15) % 30;\n    var moon', '+ 15) % 31;\n    var moon'],
  ['exception h=29', 'h === 29 ? 1', 'h === 29 ? 0'], ['exception h=28', 'h === 28 && a > 10', 'h === 28 && a > 11'], ['exception h=28 off', 'h === 28 && a > 10 ? 1', 'h === 28 && a > 10 ? 2'],
  ['21 March base', 'gregToJdn(y, 3, 21) + moon', 'gregToJdn(y, 3, 22) + moon'], ['next Sunday western', 'pfm + 7 - ((weekday(pfm) + 7) % 7)', 'pfm + 7 - ((weekday(pfm) + 6) % 7)'],
  ['sunday same day', 'pfm + 7 - ((weekday(pfm) + 7) % 7)', 'pfm + 7 - (weekday(pfm) % 7) - 7 * (weekday(pfm) === 0 ? 1 : 0)'],
  ['julian table', '(19 * c + 15) % 30', '(19 * c + 14) % 30'], ['julian 21 March', 'julToJdn(y, 3, 21) + (19', 'julToJdn(y, 3, 22) + (19'], ['julian sunday', 'easter: pfm + 7 - weekday(pfm) }', 'easter: pfm + 6 - weekday(pfm) }'],
  ['weekday', '(j + 1) % 7', '(j + 2) % 7'], ['greg jdn leap', '+ Math.floor(yy / 400) - 32045', '+ 0 - 32045'], ['julian jdn const', '- 32083', '- 32082'],
  ['jdn to greg', 'b = Math.floor((4 * a + 3) / 146097)', 'b = Math.floor((4 * a + 2) / 146097)'], ['jdn to jul', 'c = j + 32082', 'c = j + 32081'],
  ['proleptic flag', 'y < GREG_START', 'y <= GREG_START'], ['gap sign', 'gap: o.easter - w.easter', 'gap: w.easter - o.easter'], ['sameDay', 'o.easter === w.easter', 'o.easter >= w.easter'],
  ['ash wed', "['Ash Wednesday', -46]", "['Ash Wednesday', -47]"], ['palm', "['Palm Sunday', -7]", "['Palm Sunday', -6]"], ['good friday', "['Good Friday', -2]", "['Good Friday', -3]"], ['ascension', "['Ascension Day', 39]", "['Ascension Day', 40]"], ['pentecost', "['Pentecost', 49]", "['Pentecost', 50]"],
  ['orthodox feasts base', "church === 'orthodox' ? e.orthodox.jdn", "church === 'orthodox' ? e.western.jdn"],
  ['year min', 'y < MIN_YEAR', 'y < 0'], ['year max', 'y > MAX_YEAR', 'y > MAX_YEAR + 1'], ['year integer', 'Math.floor(y) !== y', 'false'], ['year type', "typeof y !== 'number' ||", ''],  // equivalent: isFinite/floor already refuse the other types, so it may survive
  ['dist range', 'if (to < from) throw new RangeError(\'The last year must not be before the first.\');\n    if (church', 'if (church'],
  ['dist church check', "church !== 'western' && church !== 'orthodox'", 'false'], ['dist western slot', 'counts[westernParts(y).easter - gregToJdn(y, 3, 22)]++;\n      else counts[julianParts(y).easter - julToJdn(y, 3, 22)]++;\n    }\n    return { counts: counts, years: to', 'counts[westernParts(y).easter - gregToJdn(y, 3, 23)]++;\n      else counts[julianParts(y).easter - julToJdn(y, 3, 22)]++;\n    }\n    return { counts: counts, years: to'],
  ['dist orthodox slot', 'counts[julianParts(y).easter - julToJdn(y, 3, 22)]++;\n    }\n    return { counts: counts, years: to', 'counts[julianParts(y).easter - gregToJdn(y, 3, 22)]++;\n    }\n    return { counts: counts, years: to'],
  ['dist years', 'years: to - from + 1, church', 'years: to - from, church'], ['cycle length', 'GREG_CYCLE = 5700000', 'GREG_CYCLE = 5699999'], ['julian cycle', 'JUL_CYCLE = 532', 'JUL_CYCLE = 531'],
  ['coincidence gap', 'var g = julianParts(y).easter - westernParts(y).easter;', 'var g = julianParts(y).easter - westernParts(y).easter + (y === 2030 ? 7 : 0);'], ['coincidence years', 'years: to - from + 1 };\n  }\n\n  // Years in', 'years: to - from };\n  }\n\n  // Years in'],
  ['find month', 'd.m === month && d.d === day', 'd.m === month'], ['find day', 'd.m === month && d.d === day', 'd.d === day'], ['find validation', "!(month >= 1 && month <= 12) ||", ''], ['find day validation', "!(day >= 1 && day <= 31) ||", ''], ['find integer', "Math.floor(month) !== month || Math.floor(day) !== day", "false"],
  ['find orthodox', "church === 'orthodox' ? e.orthodox.date : e.western.date", 'e.western.date'], ['slot name', "d <= 31 ? d + ' March'", "d <= 30 ? d + ' March'"],
  ['range check', "if (to < from) throw new RangeError('The last year must not be before the first.');\n    var same", "var same"],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));
fs.mkdirSync(path.join(tmp, 'src')); fs.mkdirSync(path.join(tmp, 'test'));
fs.copyFileSync(path.join(dir, 'engine.test.mjs'), path.join(tmp, 'test/engine.test.mjs')); fs.copyFileSync(path.join(dir, 'expected.json'), path.join(tmp, 'test/expected.json'));
const run = () => spawnSync('node', ['--test', path.join(tmp, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 120000 });
fs.writeFileSync(path.join(tmp, 'src/easter.js'), src);
const base = run(); if (base.status !== 0) { console.log('Unmutated tests fail; fix them first.'); process.exit(1); }
let caught = 0; const survivors = [];
for (const [name, from, to] of M) {
  const n = src.split(from).length - 1; if (n !== 1) { console.log('BAD MUTANT (pattern found ' + n + ' times):', name); survivors.push(name + ' (bad pattern)'); continue; }
  fs.writeFileSync(path.join(tmp, 'src/easter.js'), src.replace(from, to));
  const r = run(); if (r.status !== 0) caught++; else survivors.push(name);
}
fs.rmSync(tmp, { recursive: true });
console.log(`caught ${caught} of ${M.length} mutants`); if (survivors.length) console.log('survivors:', survivors.join('; '));
