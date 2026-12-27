// Mutation check: break the engine one way at a time; the engine tests must fail each time.
// Usage: node test/mutants.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const src = fs.readFileSync(new URL('../src/ledger.js', import.meta.url), 'utf8');
const M = [
  ['oz constant', '28.349523125', '28.35'], ['lb constant', 'lb: 453.59237', 'lb: 453.6'], ['kg constant', 'kg: 1000', 'kg: 100'],
  ['ml is 1 g', 'ml: 1, l: 1000', 'ml: 1.1, l: 1000'], ['litre', 'l: 1000 }; //', 'l: 100 }; //'],
  ['share sum tolerance', 'Math.abs(sum - 100) > 1e-6', 'Math.abs(sum - 100) > 5'],
  ['negative share', "!isNum(x.share) || x.share < 0", "!isNum(x.share)"],
  ['water above zero', 'f.water <= 0', 'f.water < 0'],
  ['negative salt', "!isNum(f[k]) || f[k] < 0", "!isNum(f[k])"],
  ['extra negative', "!isNum(x.pct) || x.pct < 0", "!isNum(x.pct)"],
  ['pf flour range', 'p.flourPct <= 0 || p.flourPct > 100', 'p.flourPct < 0 || p.flourPct > 100'],
  ['pf flour max', 'p.flourPct > 100)', 'p.flourPct > 1000)'],
  ['pf hyd negative', '!isNum(p.hyd) || p.hyd < 0', '!isNum(p.hyd)'],
  ['pf yeast share max', 'p.yeastShare > 100', 'p.yeastShare > 1000'],
  ['pf yeast share min', 'p.yeastShare < 0 ||', 'false ||'],
  ['pf water limit', "p.flourPct * p.hyd / 100 > f.water + 1e-9", "p.flourPct * p.hyd / 100 > f.water * 2"],
  ['pf water limit equal', "f.water + 1e-9", "f.water - 1e-9"],
  ['pieces whole', 'Math.floor(t.n) !== t.n', 'false'], ['pieces min', 't.n < 1 ||', 't.n < 0 ||'],
  ['piece weight', "!isNum(t.each) || t.each <= 0", "!isNum(t.each)"],
  ['loss max', 't.lossPct > 50', 't.lossPct > 500'], ['loss negative', 't.lossPct < 0 ||', 'false ||'],
  ['total amount', "isNum(t.grams) && t.grams > 0 ? []", "isNum(t.grams) ? []"],
  ['flour mode total', 'total: t.grams * (1 + s / 100) }', 'total: t.grams }'],
  ['loss factor', '(1 + (t.lossPct || 0) / 100)', '(1 - (t.lossPct || 0) / 100)'],
  ['sum includes salt', 'f.water + f.salt + f.yeast +', 'f.water + f.yeast +'],
  ['sum includes extras', "(f.extras || []).reduce(function (a, x) { return a + x.pct; }, 0);\n    if (t.mode", "0;\n    if (t.mode"],
  ['flour share', 'g: F * x.share / 100 })', 'g: F * x.share / 50 })'],
  ['pf water', 'pfWater = pfFlour * f.pf.hyd / 100', 'pfWater = pfFlour * f.pf.hyd / 10'],
  ['pf yeast', 'lines[f.flours.length + 2].g * f.pf.yeastShare / 100', 'lines[f.flours.length + 2].g * f.pf.yeastShare / 200'],
  ['pf flour split', 'pfFlour * x.share / 100 });', 'pfFlour / f.flours.length });'],
  ['final subtract', 'g: l.g - (byKey[l.key] || 0)', 'g: l.g'],
  ['final hydration', '(lines[f.flours.length].g - pfWater) / finalFlour * 100', 'lines[f.flours.length].g / finalFlour * 100'],
  ['final hydration guard', 'finalFlour > 1e-12 ?', 'true ?'], ['no flour left warning', 'if (finalFlour <= 1e-12)', 'if (false)'],
  ['round tie order', 'rem[b] - rem[a] || a - b', 'rem[b] - rem[a] || b - a'],
  ['round remainder order', 'rem[b] - rem[a]', 'rem[a] - rem[b]'],
  ['round take back', 'if (fl[i] > 0) { fl[i]--; diff++; }', 'if (false) { fl[i]--; diff++; }'],
  ['round half up', 'Math.floor(x + 0.5 + 1e-9)', 'Math.floor(x)'],
  ['total units', 'roundHalfUp(b.total / step)', 'Math.floor(b.total / step)'],
  ['pf units', 'roundHalfUp(b.pf.total / step)', 'Math.floor(b.pf.total / step)'],
  ['final units', 'var finalUnits = totalUnits - pfUnits;', 'var finalUnits = totalUnits;'],
  ['zero lines dropped pf', 'l.g > 1e-12; }), pfUnits', 'true; }), pfUnits'],
  ['err pct', 'Math.abs(g - l.g) / l.g * 100', 'Math.abs(g - l.g) / l.g'],
  ['err zero', 'l.g > 0 ? Math.abs', 'l.g >= 0 ? Math.abs'],
  ['quantity mixed number', '+m[1] + m[2] / m[3]', '+m[1] + m[3] / m[2]'], ['quantity fraction', '+m[1] / +m[2]', '+m[2] / +m[1]'],
  ['classify starter', 'starter|levain', 'starter'], ['classify water', '(\\w+ )?water', 'water'],
  ['classify salt', "/salt/.test(n)) return 'salt'", "/sea salt/.test(n)) return 'salt'"],
  ['classify yeast', "/yeast/.test(n)) return 'yeast'", "/instant yeast/.test(n)) return 'yeast'"],
  ['classify flour', 'flour|semolina|farina', 'flour'],
  ['ml only for water', "if (kind !== 'water') {", 'if (false) {'],
  ['unit required', 'if (!unit) {', 'if (false) {'], ['zero amount', 'if (g <= 0)', 'if (false)'],
  ['comma message', '/\\d,\\d/.test(line)', 'false'],
  ['starter default hyd', 'opts.starterHyd : 100', 'opts.starterHyd : 50'],
  ['starter split', 's.grams / (1 + h / 100)', 's.grams / (h / 100)'],
  ['starter hyd parse', 'h = name.match(/(\\d+(?:\\.\\d+)?)\\s*%/)', 'h = name.match(/(\\d+)\\s*%x/)'],
  ['starter flour spread', 'sFlour * i.grams / dry', 'sFlour / flours.length'],
  ['no flour error', 'if (!flours.length)', 'if (false)'], ['no water error', 'if (water + sWater <= 0)', 'if (false)'],
  ['pf yeast share from recipe', 'yeastShare: 0 };\n      if (sFlour', 'yeastShare: 100 };\n      if (sFlour'],
  ['merge flours', 'merged[x.name].share += x.share; return false;', 'return false;'],
  ['temp factor', 'withPf ? 4 : 3', 'withPf ? 3 : 3'], ['temp friction', '- friction -', '+ friction -'],
  ['temp pf', '(withPf ? o.pf : 0)', '0'], ['temp low', 'if (w < 1)', 'if (w < -10)'], ['temp high', 'w > 43', 'w > 60'],
  ['temp friction default', 'isNum(o.friction) ? o.friction : 0', 'isNum(o.friction) ? o.friction : 3'],
  ['temp needs numbers', "['ddt', 'room', 'flour']", "['ddt', 'room']"],
  ['link flours cap', 'f.flours.length > 6', 'f.flours.length > 600'], ['link extras cap', 'f.extras.length > 12', 'f.extras.length > 1200'],
  ['link name clean', '[\\u0000-\\u001f<>]', '[\\u0000-\\u001f]'], ['link name length', '.slice(0, 40)', '.slice(0, 400)'],
  ['link validate', 'if (validate(f).length || validateTarget(s.target).length) return null;', 'if (validate(f).length) return null;'],
  ['link shape', '!s.formula) return null;', 'false) return null;'],
];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ledger-mut-'));
fs.mkdirSync(tmp + '/src'); fs.mkdirSync(tmp + '/test');
for (const f of ['engine.test.mjs', 'cases.json', 'expected.json']) fs.copyFileSync(new URL('./' + f, import.meta.url), tmp + '/test/' + f);
const run = () => spawnSync('node', ['--test', 'test/engine.test.mjs'], { cwd: tmp, encoding: 'utf8', timeout: 60000 });
fs.writeFileSync(tmp + '/src/ledger.js', src);
if (run().status !== 0) { console.log('the unmutated engine fails its own tests; fix that first'); process.exit(2); }
let killed = 0; const survivors = [];
for (const [name, a, b] of M) {
  const n = src.split(a).length - 1;
  if (n !== 1) { console.log(`BAD MUTANT ${name}: pattern found ${n} times`); process.exit(2); }
  fs.writeFileSync(tmp + '/src/ledger.js', src.replace(a, () => b));
  if (run().status !== 0) killed++; else { survivors.push(name); console.log('SURVIVED', name); }
}
console.log(`${killed} of ${M.length} mutants killed`); if (survivors.length) console.log('survivors:', survivors.join(', '));
fs.rmSync(tmp, { recursive: true });
