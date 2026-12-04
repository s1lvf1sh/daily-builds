"""Mutation check: copy src to a scratch dir, break one thing, run Node tests and the oracle. A mutant is killed if either fails."""
import subprocess, shutil, tempfile, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = [
 ("k - 1 hits", "let a = Array.from({ length: k }, () => [1]);", "let a = Array.from({ length: Math.max(0, k - 1) }, () => [1]);"),
 ("no remainder swap", "const rest = a.length > b.length ? a.slice(m) : b.slice(m);", "const rest = b.slice(m);"),
 ("rotate direction", "p[(i - s + n) % n]", "p[(i + s) % n]"),
 ("gcd/lcm", "(a / gcd(a, b)) * b", "a * b"),
 ("bar rounding", "Math.round(i * total / n)", "Math.floor(i * total / n)"),
 ("pulse step ticks", "(rep * n + i) * stepTicks", "(rep * n + i) * stepTicks + 1"),
 ("mute ignored", "if (r.mute) return;", ""),
 ("midi channel", "e.o ? 0x99 : 0x89", "e.o ? 0x90 : 0x80"),
 ("midi tempo", "60000000 / bpm", "6000000 / bpm"),
 ("midi note map", "note: 38", "note: 40"),
 ("note off before on", "a.t - b.t || a.o - b.o", "a.t - b.t"),
 ("wav rate field", "dv.setUint32(24, sr, true)", "dv.setUint32(24, 44100, true)"),
 ("wav scale", "* 32767", "* 16000"),
 ("secs per tick", "t * 60 / (bpm * PPQ)", "t * 60 / (bpm * PPQ) * 1.01"),
 ("codec hex", "(p[i] * 8 + (p[i + 1] || 0) * 4", "(p[i] * 8 + (p[i + 1] || 0) * 2"),
 ("decode k range", "r.k > r.n ||", "r.k > r.n + 1 ||"),
 ("decode ring cap", ".slice(0, MAX_RINGS)", ".slice(0, 99)"),
 ("name rotation", "canonical(euclid(kk, nn)) === c", "euclid(kk, nn).join('') === p.join('')"),
 ("even tolerance", "Math.min(...g) <= 1", "Math.min(...g) <= 2"),
 ("hat loudness", "x = 0.5 * (w - lp)", "x = 1.0 * (w - lp)"),
 ("gaps wrap", "|| p.length);", ");"),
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
