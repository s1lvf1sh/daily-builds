"""Mutation test: break the engine on purpose, one small change at a time, and see if a test notices.
Each mutant runs the Node unit tests; survivors then face the full oracle (54 regions, about 6 s).
Usage: SCRATCH=<empty dir> python3 test/mutants.py   (from builds/projection-fit)
"""
import os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SCRATCH = os.environ.get('SCRATCH')
if not SCRATCH: sys.exit('set SCRATCH to an empty directory')

M = [  # (name, old, new, note)
 ('area weights ignored', "Math.cos(rad(Math.min(89.5, Math.abs(lat))))", "1", ''),
 ('conic flatness limit removed', "if (Math.abs(c.n) < 0.12) return null;", "", ''),
 ('LCC parallels swapped', "Math.log(Math.cos(phi1) / Math.cos(phi2))", "Math.log(Math.cos(phi2) / Math.cos(phi1))", ''),
 ('Albers constant', "Math.cos(phi1) ** 2 + 2 * n * Math.sin(phi1)", "Math.cos(phi1) ** 2 + n * Math.sin(phi1)", ''),
 ('Mercator argument', "const mercY = (phi) => Math.log(Math.tan(PI / 4 + phi / 2));", "const mercY = (phi) => Math.log(Math.tan(PI / 4 + phi / 3));", ''),
 ('Miller factor', "1.25 * mercY(0.8 * f)", "1.2 * mercY(0.8 * f)", ''),
 ('Gall factor', "(1 + Math.SQRT2 / 2) * Math.tan", "(1 + Math.SQRT2 / 3) * Math.tan", ''),
 ('Equal Earth A2 sign', "A2 = -0.081106", "A2 = 0.081106", ''),
 ('Mollweide width', "(2 * Math.SQRT2 / PI) * l", "(Math.SQRT2 / PI) * l", ''),
 ('Winkel width term', "0.5 * (l * (2 / PI)", "0.5 * (l * 1", ''),
 ('stereographic scale', "k = 2 / (1 + cosc);", "k = 2 / (2 + cosc);", ''),
 ('Lambert azimuthal scale', "k = Math.sqrt(2 / (1 + cosc));", "k = 2 / (1 + cosc);", ''),
 ('azimuthal equidistant scale', "k = c < 1e-9 ? 1 : c / Math.sin(c);", "k = 1;", ''),
 ('Jacobian ignores cos(lat)', "(a[0] - b[0]) / (2 * h * c)", "(a[0] - b[0]) / (2 * h)", ''),
 ('angle formula halves wrong', "2 * Math.asin(Math.min(1, (big - small) / (big + small)))", "Math.asin(Math.min(1, (big - small) / (big + small)))", ''),
 ('area spread not centred', "(la + lb - meanArea) ** 2", "(la + lb) ** 2", ''),
 ('distance not centred', "((la - meanLog) ** 2 + (lb - meanLog) ** 2) / 2", "((la) ** 2 + (lb) ** 2) / 2", ''),
 ('shape score halved', "sShape += r.w * (la - lb) ** 2;", "sShape += r.w * (la - lb) ** 2 / 4;", ''),
 ('balanced drops distance', "Math.sqrt(shape * shape + area * area + distance * distance)", "Math.sqrt(shape * shape + area * area)", ''),
 ('standard parallels at the edges', "let p1 = rad(r.s + range / 6), p2 = rad(r.n - range / 6);", "let p1 = rad(r.s), p2 = rad(r.n);", ''),
 ('central meridian at west edge', "const lam0 = rad(r.w + r.span / 2);", "const lam0 = rad(r.w);", ''),
 ('antimeridian span not wrapped', "span = span <= 0 ? span + 360 : span;", "span = span;", ''),
 ('tie-break removed', "tie(x.s[criterion]) - tie(y.s[criterion]) || x.s.balanced - y.s.balanced || x.proj.name.localeCompare(y.proj.name)", "tie(x.s[criterion]) - tie(y.s[criterion])", ''),
 ('Mercator pole limit raised', "Math.abs(f) > rad(85) ? null : [l, mercY(f)]", "Math.abs(f) > rad(89.9) ? null : [l, mercY(f)]", 'equivalent-ish: may survive'),
 ('transverse Mercator axis', "Math.atan2(Math.sin(f), Math.cos(f) * Math.cos(l))", "Math.atan2(Math.sin(f), Math.cos(f) * Math.cos(l)) * 0.9", ''),
 ('sample grid 13 to 3', "nLat = 13, nLon = 13", "nLat = 3, nLon = 3", ''),
]

def run(cmd, cwd, timeout=300):
    try:
        return subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout).returncode
    except subprocess.TimeoutExpired:
        return 'timeout'

killed = 0; rows = []
for i, (name, old, new, note) in enumerate(M):
    d = os.path.join(SCRATCH, f'm{i}'); os.makedirs(d, exist_ok=True)
    for sub in ('src', 'test'):
        shutil.copytree(os.path.join(ROOT, sub), os.path.join(d, sub), dirs_exist_ok=True)
    f = os.path.join(d, 'src', 'proj.js'); src = open(f).read()
    if old not in src: rows.append((name, 'PATTERN MISSING')); print(name, '-> PATTERN MISSING'); continue
    open(f, 'w').write(src.replace(old, new, 1))
    if run(['node', '--test', 'test/engine.test.mjs'], d) != 0:
        rows.append((name, 'killed by unit tests')); killed += 1; print(name, '-> killed by unit tests'); continue
    run(['node', 'test/make-cases.mjs'], d)
    rc = run(['python3', 'test/oracle.py', 'test/cases.json'], d)
    if rc != 0:
        rows.append((name, 'killed by oracle' if rc != 'timeout' else 'oracle timed out')); killed += 1
    else: rows.append((name, 'SURVIVED' + (' (' + note + ')' if note else '')))
    print(name, '->', rows[-1][1])
print(f'\n{killed} of {len(M)} mutants caught')
for n, r in rows:
    if r.startswith(('SURV', 'PATT')): print('  not caught:', n, r)
