"""Mutation check: copy src to a scratch dir, break one thing, run Node tests and the oracle. Killed if either fails."""
import subprocess, shutil, tempfile, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = [
 ("energy: field sign", "return e - h * m;", "return e + h * m;"),
 ("energy: bond counted twice", "e -= v * (s[y * L + (x === L - 1 ? 0 : x + 1)] + s[(y === L - 1 ? 0 : y + 1) * L + x]);", "e -= 2 * v * (s[y * L + (x === L - 1 ? 0 : x + 1)] + s[(y === L - 1 ? 0 : y + 1) * L + x]);"),
 ("energy: right wrap", "s[y * L + (x === L - 1 ? 0 : x + 1)]", "s[y * L + (x === L - 1 ? x : x + 1)]"),
 ("nbr: left wrap", "const xm = x === 0 ? L - 1 : x - 1", "const xm = x === 0 ? 0 : x - 1"),
 ("nbr: down wrap", "yp = y === L - 1 ? 0 : y + 1;", "yp = y === L - 1 ? y : y + 1;"),
 ("sweep: dE factor", "const dE = 2 * s[i] * (nbrSum(s, L, x, y) + h);", "const dE = s[i] * (nbrSum(s, L, x, y) + h);"),
 ("sweep: field dropped", "(nbrSum(s, L, x, y) + h);", "(nbrSum(s, L, x, y));"),
 ("sweep: accepts all uphill", "if (dE <= 0 || (T > 0 && rng() < Math.exp(-dE / T)))", "if (dE <= 0 || T > 0)"),
 ("sweep: temperature scale", "Math.exp(-dE / T)", "Math.exp(-dE / (T * 1.05))"),
 ("sweep: refuses dE = 0 flips", "if (dE <= 0 ||", "if (dE < 0 ||"),
 ("sweep: fewer attempts", "const n = L * L;\n  let acc = 0;", "const n = L * L - 1;\n  let acc = 0;"),
 ("sweep: acceptance count", "s[i] = -s[i]; acc++;", "s[i] = -s[i];"),
 ("tc constant", "2 / Math.log(1 + Math.SQRT2)", "2 / Math.log(1 + Math.SQRT2) + 0.01"),
 ("onsager m exponent", "Math.pow(1 - Math.pow(Math.sinh(2 / T), -4), 1 / 8)", "Math.pow(1 - Math.pow(Math.sinh(2 / T), -4), 1 / 4)"),
 ("onsager m above Tc", "if (T >= TC) return 0;", "if (T > TC + 0.2) return 0;"),
 ("onsager e term", "(2 * th * th - 1) * kk", "(2 * th * th) * kk"),
 ("elliptic K", "return Math.PI / (2 * a);", "return Math.PI / (2 * b);"),
 ("exact: weights", "const w = Math.exp(-(E - e0) / T);", "const w = Math.exp(-(E - e0) / (T + 0.01));"),
 ("exact: |m|", "Ma += w * Math.abs(m)", "Ma += w * m"),
 ("exact: Cv", "(E2 / Z - (E1 / Z) ** 2) / (T * T * n)", "(E2 / Z - (E1 / Z) ** 2) / (T * n)"),
 ("paint: radius", "if (dx * dx + dy * dy > r * r + r) continue;", "if (dx * dx + dy * dy > r * r + r + 4) continue;"),
 ("paint: wrap", "const x = ((cx + dx) % L + L) % L, y = ((cy + dy) % L + L) % L, i = y * L + x;", "const x = (cx + dx) % L, y = (cy + dy) % L, i = (y < 0 ? 0 : y) * L + (x < 0 ? 0 : x);"),
 ("paint: heat not random", "rng() < 0.5 ? 1 : -1;\n    if (s[i] !== v)", "1;\n    if (s[i] !== v)"),
 ("preset: disc radius", "(L * L) / 9 ? -1 : 1", "(L * L) / 16 ? -1 : 1"),
 ("preset: checker", "(x + y) % 2 === 0 ? 1 : -1", "x % 2 === 0 ? 1 : -1"),
 ("rng: shift", "t ^= t + Math.imul(t ^ (t >>> 7), t | 61);", "t ^= t + Math.imul(t ^ (t >>> 7), t | 60);"),
 ("magnetization: mean", "return m / s.length; };", "return m; };"),
 ("measure: burn-in skipped", "for (let i = 0; i < burn; i++) sweep(s, L, T, h, rng);", ""),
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
        o = subprocess.run(['python3', os.path.join(d, 'test', 'oracle.py'), os.path.join(d, 'test', 'cases.json')], capture_output=True, text=True, timeout=120)
        how = 'oracle' if o.returncode else None
    print(('KILLED by ' + how) if how else 'SURVIVED', '-', name)
    if how: killed += 1
    else: surv.append(name)
print(f'{killed}/{len(M)} killed; survivors: {surv}')
