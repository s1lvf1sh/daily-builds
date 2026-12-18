// Mutation check: break the engine one way at a time and confirm the tests notice.
// Three mutants survive and are judged equivalent: "hour 24 fold" (h23 never yields 24), "change sort" (events already come in date order
// except in contrived cases) and "validZone empty" (Intl already throws on an empty zone).
// Usage: node test/mutants.mjs   (needs test/cases.json; run `python3 test/oracle.py` first)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/zones.js', import.meta.url), 'utf8');
const M = [
  ['month index', 'p.month - 1', 'p.month'],
  ['hour 24 fold', 'p.hour % 24', 'p.hour'],
  ['seconds dropped', 'p.minute, p.second)', 'p.minute, 0)'],
  ['offset sign', 'return (asUtc - secs * 1000) / MIN;', 'return (secs * 1000 - asUtc) / MIN;'],
  ['floor seconds', 'Math.floor(ms / 1000)', 'Math.round(ms / 1000)'],
  ['weekday epoch', '((day % 7) + 11) % 7', '((day % 7) + 10) % 7'],
  ['local minute floor', 'Math.floor(ms / MIN) + off', 'Math.round(ms / MIN) + off'],
  ['work start inclusive', '(m >= s && m < e)', '(m > s && m < e)'],
  ['work end exclusive', '(m >= s && m < e)', '(m >= s && m <= e)'],
  ['overnight wrap', '(m >= s || m < e)', '(m >= s && m < e)'],
  ['always when s==e', 's === e ? true', 's === e ? false'],
  ['shoulder before', 'before >= 1 && before <= sh', 'before >= 1 && before < sh'],
  ['shoulder after', 'after >= 0 && after < sh', 'after >= 1 && after < sh'],
  ['shoulder after end', 'after >= 0 && after < sh', 'after >= 0 && after <= sh'],
  ['night level', 'return 2;\n  }\n  function personLevel', 'return 1;\n  }\n  function personLevel'],
  ['sunday off', 'L.dow === 0 || L.dow === 6', 'L.dow === 6'],
  ['saturday off', 'L.dow === 0 || L.dow === 6', 'L.dow === 0'],
  ['weekend flag', 'opts.weekdaysOnly && (L.dow', 'opts.weekdaysOnly || (L.dow'],
  ['slot end minute', 'day0 + k * step * MIN, tEnd = t + (step - 1) * MIN', 'day0 + k * step * MIN, tEnd = t'],
  ['slot worst of ends', 'Math.max(personLevel(p, t, oa, o), personLevel(p, tEnd, ob, o))', 'personLevel(p, t, oa, o)'],
  ['flat offset shortcut', 'offs[i].flat ? offs[i].a : offsetMin(p.zone, t)', 'offs[i].a'],
  ['flat end offset', 'offs[i].flat ? offs[i].a : offsetMin(p.zone, tEnd)', 'offs[i].a'],
  ['flat detection', 'return { a: a, flat: a === b };', 'return { a: a, flat: true };'],
  ['slot count', 'n = Math.round(1440 / step)', 'n = Math.floor(1440 / step) - 1'],
  ['score weights', 'weights: [0, 1, 4]', 'weights: [0, 1, 1]'],
  ['score sum', 'score += o.weights[v]', 'score = o.weights[v]'],
  ['worst track', 'if (v > worst) worst = v;', 'worst = v;'],
  ['key worst first', 's.worst * 1e6 + s.score', 's.worst + s.score'],
  ['best run merge', 'if (cur) cur.end = slots[i].t + step * MIN;', 'if (false) cur.end = slots[i].t + step * MIN;'],
  ['best run reset', '} else cur = null;', '}'],
  ['best run end', 'end: slots[i].t + step * MIN, lv', 'end: slots[i].t, lv'],
  ['best worst', 'return key(s) === min ? s.worst : a;', 'return 0;'],
  ['sig worst', "return w.worst + ':'", "return ''"],
  ['sig runs', "(r[0] - w.day0) / MIN + '-' + (r[1] - w.day0) / MIN", "(r[0] - w.day0) / MIN + '-'"],
  ['change week offset', 'win(u - 7 * DAY)', 'win(u - 6 * DAY)'],
  ['change lookahead', 'for (i = 0; i < 7; i++)', 'for (i = 0; i < 1; i++)'],
  ['change transition detect', 'if (endOffs(t) === endOffs(t - DAY)) continue;', 'if (false) continue;'],
  ['change dedupe', 'if (!seen[u]) { seen[u] = 1;', 'if (true) {'],
  ['change sort', 'out.sort(function (x, y) { return x.day - y.day; });', ''],
  ['change days bound', 'for (d = 0; d < days; d++) {', 'for (d = 0; d < days - 1; d++) {'],
  ['parseHM 24', 'h > 24 || mi > 59 || (h === 24 && mi > 0)', 'h > 24 || mi > 59'],
  ['parseHM minutes', 'mi > 59', 'mi > 60'],
  ['parseHM wrap', '% 1440;\n  }\n  function fmtHM', ';\n  }\n  function fmtHM'],
  ['fmtHM pad min', "(m < 10 ? '0' : '') + m", 'm'],
  ['fmtHM pad hour', "(h < 10 ? '0' : '') + h", 'h'],
  ['clean strips separators', '/[~|\\u0000-\\u001f]/g', '/[\\u0000-\\u001f]/g'],
  ['clean length', '.slice(0, 40)', '.slice(0, 4000)'],
  ['decode person cap', '.slice(0, 12)', '.slice(0, 120)'],
  ['decode field count', 'f.length !== 4', 'f.length < 3'],
  ['decode start range', 's >= 0 && s < 1440', 's >= 0 && s <= 1440'],
  ['decode end range', 'e >= 0 && e < 1440', 'e >= 0'],
  ['decode zone check', '!validZone(f[1]) ||', 'false ||'],
  ['validZone empty', 'typeof zone !== \'string\' || !zone', 'typeof zone !== \'string\''],
  ['default step', 'step: 30,', 'step: 60,'],
  ['default shoulder', 'shoulder: 120,', 'shoulder: 60,'],
  ['default weekends', 'weekdaysOnly: true,', 'weekdaysOnly: false,'],
];
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mwm-'));
let killed = 0; const survived = [];
for (const [name, a, b] of M) {
  if (!src.includes(a)) { console.log('PATTERN MISSING:', name); survived.push(name + ' (pattern missing)'); continue; }
  const f = path.join(dir, 'zones.js'); fs.writeFileSync(f, src.replace(a, b));
  const r = spawnSync(process.execPath, ['--test', new URL('./engine.test.mjs', import.meta.url).pathname], { env: { ...process.env, MW_ENGINE: f }, timeout: 120000, encoding: 'utf8' });
  if (r.status !== 0 || r.error) killed++; else { survived.push(name); console.log('SURVIVED:', name); }
}
fs.rmSync(dir, { recursive: true, force: true });
console.log(`mutants: ${M.length}, killed: ${killed}, survived: ${survived.length}`);
