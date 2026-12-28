// Mutation check: break the engine one way at a time; the engine tests plus the oracle must fail each time.
// Usage: node test/mutants.mjs   (needs python3)
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const here = path.dirname(new URL(import.meta.url).pathname);
const src = fs.readFileSync(path.join(here, '../src/lodge.js'), 'utf8');
const M = [
  ['lit', "return k[s.a] === s.v;\n      case 'same'", "return k[s.a] !== s.v;\n      case 'same'"],
  ['same', 'return k[s.a] === k[s.b];', 'return k[s.a] !== k[s.b];'],
  ['diff', 'return k[s.a] !== k[s.b];\n      case \'and\'', 'return k[s.a] === k[s.b];\n      case \'and\''],
  ['and', 'return lit(k, s.p) && lit(k, s.q);', 'return lit(k, s.p) || lit(k, s.q);'],
  ['or', 'return lit(k, s.p) || lit(k, s.q);\n      case \'imp\'', 'return lit(k, s.p) && lit(k, s.q);\n      case \'imp\''],
  ['imp', 'return !lit(k, s.p) || lit(k, s.q);', 'return lit(k, s.p) || lit(k, s.q);'],
  ['count', 'return k.filter(function (x) { return !x; }).length === s.n;', 'return k.filter(function (x) { return x; }).length === s.n;'],
  ['count text', "'Exactly 1 of us is a knave.'", "'Exactly 1 of us are knaves.'"],
  ['kind word', "{ true: 'knight', false: 'knave' }", "{ true: 'knave', false: 'knight' }"],
  ['works', 'if (evalStmt(puzzle.statements[i], k) !== k[i]) return false;', 'if (evalStmt(puzzle.statements[i], k) === k[i]) return false;'],
  ['works skip last', 'for (var i = 0; i < puzzle.n; i++) if (evalStmt', 'for (var i = 0; i < puzzle.n - 1; i++) if (evalStmt'],
  ['seatings size', 'm < (1 << n)', 'm < (1 << n) - 1'],
  ['matches', 'marks[i] !== k[i]) return false; return true; }\n  function consistent', 'marks[i] === k[i]) return false; return true; }\n  function consistent'],
  ['self reference', 'do { a = (r() * n) | 0; } while (a === notA);', 'a = (r() * n) | 0;'],
  ['pair distinct', 'while (b === a || b === me)', 'while (b === me)'],
  ['and/or/imp mix', "x < 0.50 ? 'and' : x < 0.64 ? 'or' : 'imp'", "x < 0.50 ? 'and' : 'or'"],
  ['count in range', '(r() * (n + 1)) | 0', '(r() * n) | 0'],
  ['fit check', 'if (evalStmt(s, hidden) === hidden[me]) return s;', 'return s;'],
  ['unique loop', 'if (sols === 1) return puzzle;', 'return puzzle;'],
  ['reroll keeps best', 'if (cnt < bestN)', 'if (cnt <= bestN)'],
  ['level size', "{ name: 'Hard', n: 6 }", "{ name: 'Hard', n: 5 }"],
  ['seed mix', 'r = rng(seed * 8 + level)', 'r = rng(seed * 8)'],
  ['local free skip', "j !== i && (marks[j] === null", "(marks[j] === null"],
  ['local early', 'if (sawTrue && sawFalse) return null;', 'if (sawTrue || sawFalse) return null;'],
  ['local true', 'if (sawTrue && v === false)', 'if (sawTrue && v === true)'],
  ['local false', 'if (sawFalse && v === true)', 'if (sawFalse && v === false)'],
  ['violations marked', 'marks[i] !== null && marks[i] !== undefined && localCheck', 'localCheck'],
  ['solved needs all', 'if (marks[i] === null || marks[i] === undefined) return false;', ''],
  ['hint wrong first', 'if (!sols.length) return', 'if (sols.length > 5) return'],
  ['hint local order', 'if (noKnight && !noKnave) return { kind: \'local\', person: i, value: false', 'if (noKnight && !noKnave) return { kind: \'local\', person: i, value: true'],
  ['hint skip marked', "if (marks[i] !== null && marks[i] !== undefined) continue;\n      var noKnight", "var noKnight"],
  ['hint forced value', 'value: sols[0][i] }', 'value: !sols[0][i] }'],
  ['straight', 'if (a && !b) { marks[i] = false;', 'if (a && !b) { marks[i] = true;'],
  ['straight loop', 'while (progress) {', 'while (false) {'],
  ['daily month', 'd.getMonth() + 1) * 100', 'd.getMonth()) * 100'],
  ['daily year', 'd.getFullYear() * 10000', 'd.getFullYear() * 1000'],
  ['rng mix', 'seed * 2654435761 + 12345', 'seed + 12345'],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lodge-mut-'));
fs.mkdirSync(path.join(tmp, 'src')); fs.mkdirSync(path.join(tmp, 'test'));
for (const f of ['engine.test.mjs', 'gen_cases.mjs', 'oracle.py']) fs.copyFileSync(path.join(here, f), path.join(tmp, 'test', f));
fs.writeFileSync(path.join(tmp, 'package.json'), '{}');
function run() {
  const t = spawnSync('node', ['--test', path.join(tmp, 'test/engine.test.mjs')], { encoding: 'utf8', timeout: 60000 });
  if (t.status !== 0) return 'tests';
  const g = spawnSync('node', [path.join(tmp, 'test/gen_cases.mjs')], { encoding: 'utf8', timeout: 90000 });
  if (g.status !== 0) return 'gen';
  const o = spawnSync('python3', ['-I', path.join(tmp, 'test/oracle.py'), path.join(tmp, 'test/cases.json')], { encoding: 'utf8', timeout: 90000 });
  return o.status !== 0 ? 'oracle' : null;
}
fs.writeFileSync(path.join(tmp, 'src/lodge.js'), src);
if (run()) { console.log('unmutated engine fails; fix first'); process.exit(2); }
let caught = 0; const alive = [];
for (const [name, from, to] of M) {
  if (src.split(from).length !== 2) { console.log('PATTERN NOT UNIQUE:', name); process.exit(2); }
  fs.writeFileSync(path.join(tmp, 'src/lodge.js'), src.replace(from, to));
  const by = run(); if (by) caught++; else alive.push(name);
  console.log((by ? 'caught by ' + by : 'SURVIVED').padEnd(18), name);
}
console.log(`\n${caught} of ${M.length} mutants caught`); if (alive.length) console.log('survivors:', alive.join(', '));
fs.rmSync(tmp, { recursive: true });
process.exit(alive.length ? 1 : 0);
