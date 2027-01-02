// Mutation check: copies the engine and tests to a temp dir, breaks one line at a time, expects the tests to fail.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const M = [
  ['a === b) black++', 'a !== b) black++'], ['black++; else', 'black--; else'], ['Math.min(cg[c], cs[c])', 'Math.max(cg[c], cs[c])'],
  ['cg[a]++; cs[b]++', 'cg[a]++; cs[a]++'], ['black * (P + 1) + white', 'black * P + white'], ['f % (sp.pegs + 1)', 'f % sp.pegs'],
  ['black + white > sp.pegs', 'black + white > sp.pegs + 1'], ['black === sp.pegs - 1 && white === 1', 'black === sp.pegs - 1 && white === 0'],
  ['black < 0 || white < 0', 'black < 0'], ['pegs > LIMITS.maxPegs', 'pegs > 5'], ['colours < LIMITS.minColours', 'colours < 3'], ['colours > LIMITS.maxColours', 'colours > 9'],
  ['(v - (v % colours)) / colours', '(v - (v % colours)) / colours + 1'], ['arr.reduce((v, d) => v * sp.colours + d, 0)', 'arr.reduce((v, d) => v * sp.colours + d + 1, 0)'],
  ['=== h.fb)', '!== h.fb)'], ['if (c > worst) worst = c; sq', 'if (c < worst) worst = c; sq'], ['sq += c * c; const p', 'sq += c; const p'],
  ['ent -= p * Math.log2(p)', 'ent += p * Math.log2(p)'], ['cands.includes(guess)', 'true'], ['cands.length <= 2) return cands[0]', 'cands.length <= 1) return cands[0]'],
  ['if (bk && worst > bk[0]) continue;', 'if (bk && worst >= bk[0]) continue;'], ['inSet.has(g) ? 0 : 1', 'inSet.has(g) ? 1 : 0'], ['[worst, inSet.has(g) ? 0 : 1, sq, g]', '[worst, inSet.has(g) ? 0 : 1, -sq, g]'],
  ['cmp(k, bk) < 0', 'cmp(k, bk) <= 0'], ['cands.length === sp.n && sp.firstGuess !== null', 'false'], ['if (g === secret) return', 'if (g === secret + 1) return'],
  ['t = 0; t < limit', 't = 0; t < 2'], ['filter((_, j) => j !== i)', 'filter((_, j) => j !== 0)'], ['if (candidates(sp, history).length) return [];', ''],
  ['Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * sp.n)', 'Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * sp.n / 2)'], ['h = Math.imul(h ^ text.charCodeAt(i), 3432918353)', 'h = Math.imul(h ^ 7, 3432918353)'],
  ['if (!cands.length) return null;', ''], ['for (let g = 0; g < sp.n; g++) {\n    const counts', 'for (let g = 1; g < sp.n; g++) {\n    const counts'],
];
const dir = mkdtempSync(tmpdir() + '/coach-mut-'); cpSync(root + 'src', dir + '/src', { recursive: true }); cpSync(root + 'test', dir + '/test', { recursive: true });
execFileSync('python3', ['-I', root + 'test/oracle.py', dir + '/cases.json'], { stdio: 'ignore' }); process.env.CASES_JSON = dir + '/cases.json';
const orig = readFileSync(dir + '/src/engine.js', 'utf8'); let killed = 0; const survivors = [];
const only = process.env.MUT_ONLY; // substring filter to re-run a few mutants
for (const [a, b] of M) {
  if (only && !a.includes(only) && !b.includes(only)) continue;
  const n = orig.split(a).length - 1; if (n !== 1) { console.log('pattern count', n, a); survivors.push('BAD PATTERN ' + a); continue; }
  writeFileSync(dir + '/src/engine.js', orig.replace(a, b));
  try { execFileSync('node', ['--test', '--test-name-pattern=^(?!the coach solves all)', dir + '/test/engine.test.mjs'], { stdio: 'ignore', timeout: 240000 }); survivors.push(a + '  ->  ' + b); }
  catch { killed++; }
}
console.log(`killed ${killed} of ${M.length}`); for (const s of survivors) console.log('SURVIVED:', s);
