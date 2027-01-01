// Mutation check on a temporary copy: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const dir = path.dirname(new URL(import.meta.url).pathname), root = path.join(dir, '..');
const src = fs.readFileSync(path.join(root, 'src/breaker.js'), 'utf8');
const M = [
  ['BIG cap', 'var BIG = 10000;', 'var BIG = 9000;'], ['OVER value', 'var OVER = 1000000;', 'var OVER = 10000;'],
  ['line penalty', 'linePenalty: 10,', 'linePenalty: 11,'], ['hyphen demerit', 'hyphenDemerit: 500,', 'hyphenDemerit: 400,'], ['double hyphen', 'doubleHyphenDemerit: 3000', 'doubleHyphenDemerit: 2000'],
  ['split on blank', "split(/\\n[ \\t]*\\n+/)", "split(/\\n\\n/)"], ['rough min length', 'word.length < 6', 'word.length < 5'], ['rough left min', 'i >= 2 &&', 'i >= 1 &&'], ['rough right min', 'word.length - i >= 3', 'word.length - i >= 2'],
  ['rough vowel before', 'v.test(word[i - 2]) &&', '!v.test(word[i - 2]) &&'], ['rough consonants', '!v.test(word[i - 1]) && !v.test(word[i])', '!v.test(word[i - 1])'], ['rough vowel after', 'v.test(word[i + 1])', '!v.test(word[i + 1])'],
  ['rough letters only', '/^[A-Za-z]+$/', '/^.+$/'],
  ['hard hyphen split', '(?<=[A-Za-z0-9]-)(?=[A-Za-z0-9])', '(?<=[A-Za-z0-9]-)'], ['soft after hard', "ti === parts.length - 1 ? 'soft' : 'hard'", "ti === parts.length - 1 ? 'hard' : 'soft'"],
  ['userMarks off', 'if (!userMarks) w =', 'if (false) w ='], ['soft flag', 'var soft = userMarks || !!opts.rough;', 'var soft = userMarks;'],
  ['soft hyphen char', "w.replace(/\\u00AD/g, '|')", "w"],
  ['empty pieces', '.filter(Boolean);\n      pieces.forEach', ';\n      pieces.forEach'],
  ['space count', "if (i < b && at[i].after === 'space') n++;", "if (i < b) n++;"], ['hyphen width', 'if (hy) w += sp.hyphenWidth;', 'if (hy) w += 0;'], ['natural uses space', 'natural: w + n * sp.space,', 'natural: w + n,'],
  ['stretch cube', '100 * r * r * r', '100 * r * r'], ['shrink cube', '100 * -rr * -rr * -rr', '100 * -rr * -rr'], ['last line', 'if (last) return { b: 0', 'if (false) return { b: 0'],
  ['no stretch word', 'spaces === 0 || sp.stretch <= 0', 'spaces === 0'], ['exact single word', "b: diff === 0 ? 0 : BIG", "b: BIG"], ['stretch divisor', 'diff / (spaces * sp.stretch)', 'diff / sp.stretch'],
  ['shrink room', 'var room = spaces * sp.shrink;', 'var room = sp.shrink;'], ['shrink boundary', '-diff <= room && room > 0', '-diff < room && room > 0'], ['overflow amount', 'OVER + (-diff - room)', 'OVER + (-diff)'], ['over field', 'over: -diff - room }', 'over: 0 }'],
  ['hyphen demerit applied', 'if (g.hyphen) { d += params.hyphenDemerit;', 'if (g.hyphen) { d += 0;'], ['double hyphen applied', 'if (prevHyphen) d += params.doubleHyphenDemerit', 'if (false) d += params.doubleHyphenDemerit'],
  ['demerits square', '(params.linePenalty + bd.b) * (params.linePenalty + bd.b)', '(params.linePenalty + bd.b)'], 
  ['grow space', "if (e > run.a && at[e - 1].after === 'space') run.n++;", "if (e > run.a) run.n++;"], ['grow hyphen', "var hy = at[e].after === 'soft';\n    return", "var hy = false;\n    return"],
  ['first fit fit test', 'if (g.natural <= L) best = e;', 'if (g.natural < L) best = e;'], ['first fit stop', 'run.w + run.n * sp.space > L && first >= 0', 'run.w + run.n * sp.space > L + 5 && first >= 0'], ['first fit fallback', 'best = first >= 0 ? first : n - 1', 'best = n - 1'],
  ['first fit hyphens off', "if (allowH || at[e].after !== 'soft') {\n          if (first < 0) first = e;", "if (true) {\n          if (first < 0) first = e;"],
  ['dp hyphens off', "if (!allowH && at[e].after === 'soft') continue;", "if (false) continue;"], ['dp last line flag', 'costOf(g, L, sp, e === n - 1, h === 1, params)', 'costOf(g, L, sp, false, h === 1, params)'], ['dp prev hyphen', 'costOf(g, L, sp, e === n - 1, h === 1, params)', 'costOf(g, L, sp, e === n - 1, false, params)'],
  ['dp tie', 'if (t < cost[nh][e + 1])', 'if (t <= cost[nh][e + 1])'], ['dp base', 'cost[0][0] = 0;', 'cost[0][0] = 1;'],
  ['describe last', 'k === ends.length - 1, prevH', 'false, prevH'], ['describe hyphens', 'l.hyphen; }).length, overfull', 'false; }).length, overfull'],
  ['check width', 'if (!(L > 0))', 'if (!(L >= 0))'], ['check negative', 'sp.space < 0 ||', ''],
  ['text extra', 'var extra = last ? 0 : Math.max(0, L - ln.natural);', 'var extra = last ? 1 : Math.max(0, L - ln.natural);'], ['text alternate', 'k % 2 === 0 ? gi : gaps.length - 1 - gi', 'gi'], ['text remainder', 'idx < rem ? 1 : 0', 'idx <= rem ? 1 : 0'], ['text hyphen', "if (at[ln.to].after === 'soft') s += '-';", ''],
  ['text gap base', 'sp.space + per +', 'per +'], ['text per', 'Math.floor(extra / gaps.length)', 'Math.ceil(extra / gaps.length)'],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-'));
fs.mkdirSync(path.join(tmp, 'src')); fs.mkdirSync(path.join(tmp, 'test'));
fs.copyFileSync(path.join(dir, 'engine.test.mjs'), path.join(tmp, 'test/engine.test.mjs')); fs.copyFileSync(path.join(dir, 'expected.json'), path.join(tmp, 'test/expected.json'));
const run = () => spawnSync('node', ['--test', path.join(tmp, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 60000 });
fs.writeFileSync(path.join(tmp, 'src/breaker.js'), src);
const base = run(); if (base.status !== 0) { console.log('Unmutated tests fail; fix them first.'); process.exit(1); }
let caught = 0; const survivors = [];
for (const [name, from, to] of M) {
  const n = src.split(from).length - 1; if (n !== 1) { console.log('BAD MUTANT (pattern found ' + n + ' times):', name); survivors.push(name + ' (bad pattern)'); continue; }
  fs.writeFileSync(path.join(tmp, 'src/breaker.js'), src.replace(from, to));
  const r = run(); if (r.status !== 0) caught++; else survivors.push(name);
}
fs.rmSync(tmp, { recursive: true });
console.log(`caught ${caught} of ${M.length} mutants`); if (survivors.length) console.log('survivors:', survivors.join('; '));
