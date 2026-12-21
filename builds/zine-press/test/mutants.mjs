// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/press.js', import.meta.url), 'utf8');
const M = [
  ['max pages', 'var MAX_PAGES = 400;', 'var MAX_PAGES = 401;'],
  ['separator regex', '/^\\s*---\\s*$/', '/^\\s*--\\s*$/'],
  ['separator indent', '/^\\s*---\\s*$/', '/^---\\s*$/'],
  ['separator trailing', '/^\\s*---\\s*$/', '/^\\s*---$/'],
  ['crlf', ".replace(/\\r\\n?/g, '\\n')", ".replace(/\\r\\n/g, '\\n')"],
  ['trailing blanks kept', "pages[pages.length - 1].trim() === ''", "pages[pages.length - 1] === 'zzz'"],
  ['trailing trim only spaces', "pages[pages.length - 1].trim() === ''", "pages[pages.length - 1] === ''"],
  ['split size', 'Math.min(size, left)', 'Math.min(size + 1, left)'],
  ['split zero', 'per > 0 ? per : sheets', 'per > 1 ? per : sheets'],
  ['front hi', 'first + 4 * s - 1 - 2 * i, lo', 'first + 4 * s - 2 - 2 * i, lo'],
  ['front lo', 'lo = first + 2 * i;', 'lo = first + 2 * i + 1;'],
  ['back left', 'back = [lo + 1, hi - 1]', 'back = [lo + 1, hi]'],
  ['back right', 'back = [lo + 1, hi - 1]', 'back = [lo, hi - 1]'],
  ['rtl front', 'front = [front[1], front[0]]; back', 'back'],
  ['rtl back', '; back = [back[1], back[0]]', ''],
  ['rtl detect', "opts.binding === 'right'", "opts.binding === 'left'"],
  ['n floor', 'n = Math.floor(+n);', 'n = Math.round(+n);'],
  ['n lower bound', 'if (!(n >= 1))', 'if (!(n >= 0))'],
  ['n upper bound', 'n > MAX_PAGES', 'n >= MAX_PAGES'],
  ['perSig upper', 'per > 50', 'per > 51'],
  ['perSig lower', 'per < 0 ||', 'per < -1 ||'],
  ['sheet count', 'Math.ceil(n / 4)', 'Math.floor(n / 4) + 1'],
  ['blanks', 'blanks = total - n', 'blanks = total - n + 0 * 1 - (total - n > 2 ? 1 : 0)'],
  ['sig first', 'first += 4 * s;', 'first += 4 * s + 1;'],
  ['sig last', 'last: first + 4 * s - 1 }', 'last: first + 4 * s }'],
  ['content limit', 'if (label <= n && !(opts.keepBack', 'if (label < n && !(opts.keepBack'],
  ['keepBack needs blanks', 'opts.keepBack && blanks > 0 && label === n', 'opts.keepBack && label === n'],
  ['keepBack total', 'if (label === total) return n;', 'if (label === total) return null;'],
  ['keepBack shift', 'return label < n ? label : null;', 'return label <= n ? label : null;'],
  ['sheet sig number', 'sig: si + 1', 'sig: si'],
  ['sheet index', 'index: k + 1', 'index: k'],
  ['side numbering', 'sideNo++;', 'sideNo += 2;'],
  ['side names', "side(sh.back, 'back')", "side(sh.back, 'front')"],
  ['side order', 'o.push(sh.front, sh.back)', 'o.push(sh.back, sh.front)'],
  ['describe blank', "'blank' : p", "'-' : p"],
  ['describe sig', "plan.signatures.length > 1 ? ' (signature '", "plan.signatures.length > 2 ? ' (signature '"],
  ['describe join', "join(' | ')", "join(' / ')"],
  ['sides count', 'sides: out.length * 2', 'sides: out.length'],
  ['binding report', "binding: rtl ? 'right' : 'left'", "binding: 'left'"],
];
let killed = 0; const survivors = [];
for (const [name, from, to] of M) {
  const i = src.indexOf(from);
  if (i < 0) { console.log('PATTERN NOT FOUND:', name); survivors.push(name + ' (pattern missing)'); continue; }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zmut-'));
  fs.mkdirSync(dir + '/src'); fs.mkdirSync(dir + '/test');
  fs.writeFileSync(dir + '/src/press.js', src.slice(0, i) + to + src.slice(i + from.length));
  for (const f of ['engine.test.mjs', 'cases.json']) fs.copyFileSync(new URL('./' + f, import.meta.url), dir + '/test/' + f);
  const r = spawnSync(process.execPath, ['--test', dir + '/test/engine.test.mjs'], { encoding: 'utf8', timeout: 60000 });
  if (r.status !== 0) { killed++; console.log('killed  ', name); } else { survivors.push(name); console.log('SURVIVED', name); }
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(`\n${killed} of ${M.length} mutants killed`); if (survivors.length) console.log('survivors:', survivors.join(', '));
