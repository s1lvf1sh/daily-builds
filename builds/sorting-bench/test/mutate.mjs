// Run: node test/mutate.mjs   Four candidate mutants were dropped as equivalent: the all-0 and all-1 inputs always come out
// sorted so skipping them changes nothing, and the 'no gate helps' hint branch never occurred in 20,000 random networks.
// Each mutant changes one thing in src/net.js; the tests must fail on it.
import { readFileSync, writeFileSync, mkdtempSync, cpSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const real = fileURLToPath(new URL('..', import.meta.url));
// Work on a copy so that stopping this script can never leave the real source mutated.
const dir = mkdtempSync(tmpdir() + '/sb-mut-') + '/';
cpSync(real + 'src', dir + 'src', { recursive: true }); cpSync(real + 'test', dir + 'test', { recursive: true });
const file = dir + 'src/net.js';
const src = readFileSync(file, 'utf8');
const M = [
  ['comparator swaps on equal side', 'const s = v[i] > v[j];', 'const s = v[i] >= v[j];'],
  ['run never swaps wrong way', 'const s = v[i] > v[j];', 'const s = v[i] < v[j];'],
  ['trace skips swap', 'if (v[i] > v[j]) { const t = v[i]; v[i] = v[j]; v[j] = t; }\n    steps.push', 'if (v[i] < v[j]) { const t = v[i]; v[i] = v[j]; v[j] = t; }\n    steps.push'],
  ['mask swap condition reversed', "if (((m >> i) & 1) === 1 && ((m >> j) & 1) === 0) m ^=", "if (((m >> i) & 1) === 0 && ((m >> j) & 1) === 1) m ^="],
  ['sorted mask wrong side', 'return m === (((1 << ones) - 1) << (n - ones));', 'return m === ((1 << ones) - 1);'],
  ['sorted mask counts ones off by one', 'return m === (((1 << ones) - 1) << (n - ones));', 'return m === (((1 << (ones + 1)) - 1) << (n - ones - 1));'],
  ['analyze stops at half', 'for (let m = 0; m < total; m++) if', 'for (let m = 0; m < (total >> 1); m++) if'],
  ['redundant stops at half', 'for (let m = 0; m < (1 << n); m++) {\n    let x = m;', 'for (let m = 0; m < (1 << (n - 1)); m++) {\n    let x = m;'],
  ['analyze total wrong', 'const total = 1 << n;', 'const total = (1 << n) - 1;'],
  ['redundant never marks used', 'x ^= (1 << i) | (1 << j); used[k] = true; }', 'x ^= (1 << i) | (1 << j); }'],
  ['redundant tests wrong pair', "((x >> i) & 1) === 1 && ((x >> j) & 1) === 0) { x ^=", "((x >> i) & 1) === 1 && ((x >> j) & 1) === 1) { x ^="],
  ['layout starts at 1', 'const l = Math.max(free[i], free[j]);', 'const l = Math.max(free[i], free[j]) + 1;'],
  ['layout uses min', 'const l = Math.max(free[i], free[j]);', 'const l = Math.min(free[i], free[j]);'],
  ['layout forgets second wire', 'free[i] = free[j] = l + 1;', 'free[i] = l + 1;'],
  ['layout depth off', 'if (l + 1 > depth) depth = l + 1;', 'if (l > depth) depth = l;'],
  ['bestNext picks worst', 'if (!best || c < best.count) best = ', 'if (!best || c > best.count) best = '],
  ['bestNext tie-break latest', 'if (!best || c < best.count) best = ', 'if (!best || c <= best.count) best = '],
  ['bestNext ignores last pair', 'for (let b = a + 1; b < n; b++) {', 'for (let b = a + 1; b < n - 1; b++) {'],
  ['bestNext of sorter not null', 'if (base === 0) return null;', 'if (base === -1) return null;'],
  ['makeComparator keeps order', 'return a < b ? [a, b] : [b, a];', 'return [a, b];'],
  ['makeComparator allows equal', "if (a === b) throw new Error('a comparator needs two different wires');", ''],
  ['makeComparator allows n', 'a >= n || b >= n', 'a > n || b > n'],
  ['makeComparator allows negative', 'if (a < 0 || b < 0 ||', 'if ('],
  ['parse min wires', 'if (n < MIN_N || n > MAX_N)', 'if (n < 1 || n > MAX_N)'],
  ['parse max wires', 'if (n < MIN_N || n > MAX_N)', 'if (n < MIN_N || n > MAX_N + 1)'],
  ['parse gate limit', "if (net.length > 60)", "if (net.length > 61)"],
  ['serialize separator', "net.map(([a, b]) => a + '-' + b).join(' ')", "net.map(([a, b]) => a + '-' + b).join(',')"],
  ['bits order reversed', "s += (mask >> w) & 1;", "s = ((mask >> w) & 1) + s;"],
  ['bubble short', 'for (let p = n - 1; p > 0; p--)', 'for (let p = n - 2; p > 0; p--)'],
  ['odd-even too few rounds', 'for (let r = 0; r < n; r++) for (let i = r % 2;', 'for (let r = 0; r < n - 1; r++) for (let i = r % 2;'],
  ['optimal 5 broken', '[1, 3], [1, 2]],\n  6:', '[1, 3]],\n  6:'],
  ['optimal 8 swapped gate', '[1, 4], [3, 6], [1, 2], [3, 4], [5, 6]],', '[1, 4], [3, 6], [1, 2], [3, 5], [5, 6]],'],
  ['BEST size 6 wrong', '6: { size: 12', '6: { size: 13'],
  ['BEST depth 4 wrong', '4: { size: 5, depth: 3 }', '4: { size: 5, depth: 4 }'],
  ['MAX_N changed', 'export const MAX_N = 8;', 'export const MAX_N = 9;'],
];
let caught = 0; const alive = [];
try {
  for (const [name, a, b] of M) {
    const count = src.split(a).length - 1;
    if (count !== 1) { console.log(`BAD MUTANT (${count} matches): ${name}`); alive.push(name + ' [no match]'); continue; }
    writeFileSync(file, src.replace(a, b));
    const r = spawnSync('node', ['--test', dir + 'test/engine.test.mjs'], { encoding: 'utf8', timeout: 90000 });
    if (r.status !== 0) caught++; else { alive.push(name); console.log('SURVIVED:', name); }
  }
} finally { rmSync(dir, { recursive: true, force: true }); }
console.log(`${caught} of ${M.length} mutants caught` + (alive.length ? `; alive: ${alive.join('; ')}` : ''));
