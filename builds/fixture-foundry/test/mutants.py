"""Mutation check: copy src to a scratch dir, break one thing, run Node tests and the oracle. Killed if either fails."""
import subprocess, shutil, tempfile, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = [
 ("home rule flipped", "g.push(i % 2 === 0 ? [a, b] : [b, a]);", "g.push([a, b]);"),
 ("fixed team never alternates", "g.push(r % 2 === 0 ? [m - 1, r] : [r, m - 1]);", "g.push([m - 1, r]);"),
 ("circle offset", "const a = (r + i) % q, b = (r - i + q) % q;", "const a = (r + i) % q, b = (r - i + 1 + q) % q;"),
 ("round count", "const m = n % 2 ? n + 1 : n, q = m - 1;", "const m = n % 2 ? n + 1 : n, q = m;"),
 ("bye lost", "if (h >= n) bye = a; else if", "if (h >= n) bye = -1; else if"),
 ("double: no venue swap", "r.map(([h, a]) => [a, h])", "r.map(([h, a]) => [h, a])"),
 ("break counts byes", "if (str[i] !== '-' && str[i] === str[i - 1]) b++;", "if (str[i] === str[i - 1]) b++;"),
 ("min breaks formula", "minBreaksEven = (n) => n - 2", "minBreaksEven = (n) => n - 1"),
 ("bracket seeding", "next.push(x, s + 1 - x);", "next.push(x, s - x);"),
 ("bracket size", "while (size < n) size *= 2;", "while (size <= n) size *= 2;"),
 ("bye detection", "m[0] === null || m[1] === null", "m[0] === null && m[1] === null"),
 ("csv quote", 'replace(/"/g, \'""\')', "replace(/\"/g, '\\\\\"')"),
 ("csv formula guard", "/^[=+\\-@\\t\\r]/", "/^[=]/"),
 ("dedupe names", "out.push(c > 1 ? `${s} ${c}` : s);", "out.push(s);"),
 ("team limit", "n > MAX_TEAMS", "n > MAX_TEAMS + 5"),
 ("shuffle bias", "Math.floor(r() * (i + 1))", "Math.floor(r() * i)"),
 ("codec double flag", "double ? 'd' : 's'", "double ? 's' : 's'"),
 ("decode seed bound", "{1,10}$/.test(p[2])", "{1,20}$/.test(p[2])"),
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
