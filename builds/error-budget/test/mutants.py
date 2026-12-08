"""Mutation check: copy src to a scratch dir, break one thing, run Node tests and the oracle. Killed if either fails."""
import subprocess, shutil, tempfile, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = [
 ("mul: product rule", "g: a.g.map((x, i) => x * b.v + a.v * b.g[i]) };\n          case '/'", "g: a.g.map((x, i) => x * b.v + a.v * a.g[i]) };\n          case '/'"),
 ("div: quotient rule sign", "(x * b.v - a.v * b.g[i]) / (b.v * b.v)", "(x * b.v + a.v * b.g[i]) / (b.v * b.v)"),
 ("div: denominator", "(x * b.v - a.v * b.g[i]) / (b.v * b.v)", "(x * b.v - a.v * b.g[i]) / b.v"),
 ("sub: sign", "case '-': return { v: a.v - b.v, g: a.g.map((x, i) => x - b.g[i]) };", "case '-': return { v: a.v - b.v, g: a.g.map((x, i) => x + b.g[i]) };"),
 ("pow: exponent derivative dropped", "const db = bConst ? 0 : v * Math.log(a.v);", "const db = 0;"),
 ("pow: base derivative exponent", "b.v * Math.pow(a.v, b.v - 1)", "b.v * Math.pow(a.v, b.v)"),
 ("neg: gradient sign", "g: a.g.map((x) => -x) }", "g: a.g }"),
 ("fn: chain rule dropped", "return { v, g: a.g.map((x) => x * d) };", "return { v, g: a.g.map((x) => x) };"),
 ("fn: cos derivative", "cos: [Math.cos, (x) => -Math.sin(x)]", "cos: [Math.cos, (x) => Math.sin(x)]"),
 ("fn: sqrt derivative", "sqrt: [Math.sqrt, (x) => 0.5 / Math.sqrt(x)]", "sqrt: [Math.sqrt, (x) => 1 / Math.sqrt(x)]"),
 ("fn: log10 derivative", "(x) => 1 / (x * Math.LN10)", "(x) => 1 / x"),
 ("fn: atan derivative", "(x) => 1 / (1 + x * x)", "(x) => 1 / (1 - x * x)"),
 ("parse: unary minus binds tighter than ^", "return { k: 'neg', a: unary() };", "return { k: 'neg', a: atom() };"),
 ("parse: power left-assoc", "return { k: 'bin', op: '^', a, b: unary() };", "return { k: 'bin', op: '^', a, b: atom() };"),
 ("parse: subtraction right-assoc", "if (eat('-')) a = { k: 'bin', op: '-', a, b: prod() };", "if (eat('-')) a = { k: 'bin', op: '-', a: prod(), b: a };"),
 ("quadrature: linear sum", "const var2 = terms.reduce((a, t) => a + t.contrib, 0), sigma = Math.sqrt(var2);", "const var2 = terms.reduce((a, t) => a + Math.sqrt(t.contrib), 0) ** 2, sigma = Math.sqrt(var2);"),
 ("terms: sigma not applied", "contrib: (r.g[i] * v.unc) ** 2", "contrib: (r.g[i]) ** 2"),
 ("percent: of the wrong thing", "u = Math.abs(v) * u / 100;", "u = u / 100;"),
 ("concise: decimals", "unc: parseInt(r[3], 10) * Math.pow(10, ex - dec)", "unc: parseInt(r[3], 10) * Math.pow(10, ex)"),
 ("readings: n-1", "(n - 1))", "n)"),
 ("readings: standard error", "unc: sd / Math.sqrt(n)", "unc: sd"),
 ("round: lead digit rule", "const keep2 = sf === 2 || (sf === 0 && lead === '1');", "const keep2 = sf === 2 || (sf === 0 && lead <= '2');"),
 ("round: half up", "R = (N + d / 2n) / d;", "R = N / d;"),
 ("round: carry", "if (!keep2 && u.R === 10n) { p += 1; u = roundAt(unc, p); }", ""),
 ("round: value place", "const v = roundAt(value, p);", "const v = roundAt(value, p - 1);"),
 ("round: zero prints 00", "if (R === 0n) { s = '0'; neg = false;", "if (false) { s = '0'; neg = false;"),
 ("format: scientific threshold", "Math.max(ev, e2) >= 6 ||", "Math.max(ev, e2) >= 8 ||"),
 ("share: not normalised", "t.share = var2 > 0 ? t.contrib / var2 : 0;", "t.share = var2 > 0 ? t.contrib / sigma : 0;"),
 ("halving: factor", "var2 - top.contrib * 0.75", "var2 - top.contrib * 0.5"),
 ("flag: ratio threshold off", "Math.abs(ratio - 1) > 0.08 ||", "false ||"),
 ("flag: bias ignored", "|| Math.abs(bias) > 0.1", ""),
 ("sim: draws ignore sigma", "q.value + (q.unc > 0 ? q.unc * gauss() : 0)", "q.value + (q.unc > 0 ? gauss() : 0)"),
 ("exact vars still tracked", "idx: v.unc > 0 ? idxOf[v.name] : -1", "idx: idxOf[v.name]"),
 ("domain: NaN accepted", "if (!Number.isFinite(r.v) || r.g.some((x) => !Number.isFinite(x)))", "if (false)"),
]
killed = 0; surv = []
for name, a, b in M:
    d = tempfile.mkdtemp(prefix='mut_', dir=os.environ.get('SCRATCH'))
    shutil.copytree(os.path.join(ROOT, 'src'), os.path.join(d, 'src')); shutil.copytree(HERE, os.path.join(d, 'test'))
    f = os.path.join(d, 'src', 'engine.js'); s = open(f).read()
    if a not in s: print('PATTERN MISSING', name); sys.exit(2)
    open(f, 'w').write(s.replace(a, b, 1))
    t = subprocess.run(['node', '--test', os.path.join(d, 'test', 'engine.test.mjs')], capture_output=True, text=True, timeout=120)
    how = 'node tests' if t.returncode else None
    if not how:
        subprocess.run(['node', os.path.join(d, 'test', 'make-cases.mjs')], capture_output=True, timeout=120)
        o = subprocess.run(['python3', os.path.join(d, 'test', 'oracle.py'), os.path.join(d, 'test', 'cases.json'), os.path.join(d, 'test', 'rounding.json')], capture_output=True, text=True, timeout=300)
        how = 'oracle' if o.returncode else None
    print(('KILLED by ' + how) if how else 'SURVIVED', '-', name, flush=True)
    if how: killed += 1
    else: surv.append(name)
print(f'{killed}/{len(M)} killed; survivors: {surv}')
