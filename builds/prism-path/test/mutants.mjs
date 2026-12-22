// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/prism.js', import.meta.url), 'utf8');
const M = [
  ['up dx', 'DX = [0, 1, 0, -1]', 'DX = [0, -1, 0, 1]'],
  ['up dy', 'DY = [-1, 0, 1, 0]', 'DY = [1, 0, -1, 0]'],
  ['slash table', 'SLASH = [1, 0, 3, 2]', 'SLASH = [3, 2, 1, 0]'],
  ['backslash table', 'BACK = [3, 2, 1, 0]', 'BACK = [1, 0, 3, 2]'],
  ['slash vs s', "(ch === '/' || ch === 's')", "(ch === '/')"],
  ['splitter straight', 'outs = [d, reflect(ch, d)]', 'outs = [reflect(ch, d)]'],
  ['splitter reflect', 'outs = [d, reflect(ch, d)]', 'outs = [d]'],
  ['mirror reflect', 'outs = [reflect(ch, d)];\n      else if', 'outs = [d];\n      else if'],
  ['wall passes', "if (ch === '#' || ch === 'S') continue;", "if (ch === 'S') continue;"],
  ['source passes', "if (ch === '#' || ch === 'S') continue;", "if (ch === '#') continue;"],
  ['left edge', 'nx < 0 || ny < 0 ||', 'ny < 0 ||'],
  ['top edge', 'nx < 0 || ny < 0 ||', 'nx < 0 ||'],
  ['right edge', 'nx >= w || ny >= h', 'ny >= h'],
  ['bottom edge', 'nx >= w || ny >= h', 'nx >= w'],
  ['placed ignored', "if (ch === '.' && placed[ni]) ch = placed[ni];", ''],
  ['placed on walls', "if (ch === '.' && placed[ni]) ch = placed[ni];", "if (placed[ni]) ch = placed[ni];"],
  ['lit not recorded', 'lit.add(ni);', ''],
  ['loop guard off', 'if (seen.has(key)) continue;', ''],
  ['loop key dir', 'var key = ni * 4 + outs[k];', 'var key = ni * 4;'],
  ['target char', "board.cells[i] === 'o') t.push(i)", "board.cells[i] === 'x') t.push(i)"],
  ['solved needs all', 'if (!lit.has(t[i])) return false;', 'if (lit.has(t[i])) return true;'],
  ['solver start k', 'for (var k = 0; k <= max; k++)', 'for (var k = 1; k <= max; k++)'],
  ['solver max', 'k <= max; k++', 'k < max; k++'],
  ['solver only lit', 'board.cells[c] === \'.\' && !placed[c]; }).sort', 'board.cells[c] === \'.\' && !placed[c] && c % 2 === 0; }).sort'],
  ['solver one type', 'for (var m = 0; m < 2; m++)', 'for (var m = 0; m < 1; m++)'],
  ['solver budget', 'if (left === 0) return null;', ''],
  ['solver memo key', "var key = left + ':' +", "var key = ':' +"],
  ['gen min mirrors', 's.count < 3', 's.count < 1'],
  ['gen max mirrors', 's.count > 5', 's.count > 6'],
  ['gen budget', 'budget: s.count', 'budget: s.count + 1'],
  ['gen solve cap', 'solve(board, d, 6)', 'solve(board, d, 2)'],
  ['gen seed mix', 'seed * 2654435761 + 12345', 'seed + 12345'],
  ['gen targets', 'var want = 3 + ri(2)', 'var want = 1 + ri(2)'],
  ['daily month', 'date.getMonth() + 1) * 100', 'date.getMonth()) * 100'],
  ['daily year', 'date.getFullYear() * 10000', 'date.getFullYear() * 1000'],
  ['rng shift', 't >>> 15', 't >>> 14'],
  ['gen walls', 'var nWalls = 4 + ri(5)', 'var nWalls = 0'],
];
const dir = fs.mkdtempSync(path.join(process.env.MUT_TMP || os.tmpdir(), 'prism-mut-')); let killed = 0; const live = [];
for (const [name, from, to] of M) {
  if (src.split(from).length !== 2) { console.log('BAD PATTERN', name); process.exit(1); }
  const f = path.join(dir, 'prism.js'); fs.writeFileSync(f, src.replace(from, to));
  const r = spawnSync('node', ['--test', new URL('./engine.test.mjs', import.meta.url).pathname], { env: { ...process.env, PRISM_SRC: f }, encoding: 'utf8', timeout: 180000 });
  if (r.status !== 0) { killed++; console.log('killed  ', name); } else { live.push(name); console.log('SURVIVED', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (live.length) console.log('survivors:', live.join(', '));
