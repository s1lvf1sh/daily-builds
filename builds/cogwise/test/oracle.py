"""Independent oracle for the Cogwise search. Brute force: enumerate EVERY train of gear pairs with Python Fractions,
group by reduced overall ratio, rank by exact error, and compare with what the JavaScript engine reports.
Run: python3 test/oracle.py [cases]   (needs node)"""
import json, os, random, subprocess, sys, itertools
from fractions import Fraction
HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
rnd = random.Random(20261215)
MAXERR = None  # no cut-off: every ratio is a candidate

def parse_teeth(spec):
    out = set()
    for tok in spec.replace(';', ',').split(','):
        tok = tok.strip()
        if '-' in tok: lo, hi = tok.split('-'); out.update(range(int(lo), int(hi) + 1))
        else: out.add(int(tok))
    return sorted(out)

def brute(target, teeth, stages, keep, coaxial):
    pairs = [(a, b) for a in teeth for b in teeth if a != b]
    best = {}  # reduced ratio -> (stagecount, teeth, text, train)
    def add(train):
        r = Fraction(1)
        for a, b in train: r *= Fraction(a, b)
        key = (len(train), sum(a + b for a, b in train), ','.join('%d:%d' % t for t in train))
        if r not in best or key < best[r][0]: best[r] = (key, train)
    for p in pairs: add((p,))
    if coaxial:
        for p in pairs:
            for q in pairs:
                if p[0] + p[1] == q[0] + q[1]: add((p, q))
    else:
        if stages >= 2:
            for p in pairs:
                for q in pairs: add((p, q))
        if stages >= 3:
            for p in pairs:
                for q in pairs:
                    for r in pairs: add((p, q, r))
    ranked = sorted(best.items(), key=lambda kv: (abs(kv[0] - target) / target, kv[1][0]))
    return ranked[:keep]

def make_case():
    mode = rnd.random()
    if mode < 0.5: target = '%.*f' % (rnd.randint(1, 6), rnd.uniform(0.05, 40))
    elif mode < 0.8: target = '%d/%d' % (rnd.randint(1, 400), rnd.randint(1, 400))
    else: target = '%d:%d' % (rnd.randint(1, 60), rnd.randint(1, 60))
    if rnd.random() < 0.5:
        lo = rnd.randint(6, 40); teeth = '%d-%d' % (lo, lo + rnd.randint(3, 17))
    else:
        teeth = ','.join(str(x) for x in rnd.sample(range(6, 130), rnd.randint(4, 16)))
    n = len(parse_teeth(teeth))
    stages = rnd.choice([1, 2, 2, 3]) if n <= 8 else rnd.choice([1, 2, 2])
    return dict(target=target, teeth=teeth, stages=stages, keep=rnd.choice([1, 3, 8, 15]), coaxial=rnd.random() < 0.2)

def frac(t):
    if '/' in t or ':' in t:
        a, b = t.replace(':', '/').split('/'); return Fraction(a) / Fraction(b)
    return Fraction(t)

cases = []
while len(cases) < N:
    c = make_case()
    tgt = frac(c['target'])
    if not (Fraction(1, 10000) <= tgt <= 10000) or tgt <= 0: continue
    cases.append(c)
out = subprocess.run(['node', os.path.join(HERE, 'dump.mjs')], input=json.dumps(cases), capture_output=True, text=True, check=True).stdout
res = json.loads(out)
cmp = 0; bad = []
for c, r in zip(cases, res):
    tgt = frac(c['target']); teeth = parse_teeth(c['teeth'])
    if r.get('bad'): bad.append((c, 'engine rejected a valid case')); continue
    if r['set'] != teeth: bad.append((c, 'tooth set differs')); continue
    want = brute(tgt, teeth, c['stages'], c['keep'], c['coaxial'])
    got = r['results']
    if len(got) != len(want): bad.append((c, 'length %d vs %d' % (len(got), len(want)))); continue
    for g, (ratio, (key, train)) in zip(got, want):
        cmp += 1
        gr = Fraction(g['n'], g['d'])
        gtrain = tuple(tuple(s) for s in g['stages'])
        if gr != ratio or gtrain != train or g['teeth'] != key[1]:
            bad.append((c, 'got %s %s want %s %s' % (gr, gtrain, ratio, train))); break
        prod = Fraction(1)
        for a, b in gtrain: prod *= Fraction(a, b)
        if prod != gr: bad.append((c, 'train does not multiply to its ratio')); break
print('cases', len(cases), 'comparisons', cmp, 'mismatches', len(bad))
for c, why in bad[:8]: print(' ', c, why)
sys.exit(1 if bad else 0)
