"""Independent oracle for Flour Ledger. Seeded. Uses exact fractions (no floats) and a different route:
every ingredient is a ratio of the flour, rounding is checked by brute force over floor/ceil choices,
and recipe expectations are built from exact formulas. Writes test/cases.json and test/expected.json.
Run: python3 test/oracle.py"""
import json, random, itertools, re
from fractions import Fraction as Fr
random.seed(20261227)
LB = Fr(45359237, 100000)                 # exact grams per pound (0.45359237 kg)
OZ = LB / 16                              # exact grams per ounce
UNIT = {'g': Fr(1), 'kg': Fr(1000), 'oz': OZ, 'lb': LB}

def fr(x): return Fr(str(x))
def s(x): return f"{x.numerator}/{x.denominator}"

def batch(f, t):
    fl = [fr(x['share']) for x in f['flours']]
    extras = [fr(x['pct']) for x in f['extras']]
    water, salt, yeast = fr(f['water']), fr(f['salt']), fr(f['yeast'])
    others = water + salt + yeast + sum(extras, Fr(0))
    if t['mode'] == 'flour': F = fr(t['grams'])
    elif t['mode'] == 'total': F = fr(t['grams']) / (1 + others / 100)
    else: F = fr(t['n']) * fr(t['each']) * (1 + fr(t['lossPct']) / 100) / (1 + others / 100)
    total = F * (1 + others / 100)
    parts = {}
    for i, sh in enumerate(fl): parts[f'flour{i}'] = F * sh / 100
    parts['water'] = F * water / 100; parts['salt'] = F * salt / 100; parts['yeast'] = F * yeast / 100
    for i, e in enumerate(extras): parts[f'extra{i}'] = F * e / 100
    out = {'flour': F, 'total': total, 'overall': parts}
    pf = f.get('pf')
    if pf:
        pfF = F * fr(pf['flourPct']) / 100; pfW = pfF * fr(pf['hyd']) / 100; pfY = parts['yeast'] * fr(pf['yeastShare']) / 100
        pp = {f'flour{i}': pfF * sh / 100 for i, sh in enumerate(fl)}
        pp['water'] = pfW; pp['yeast'] = pfY
        out['pf'] = pp; out['pfTotal'] = pfF + pfW + pfY
        out['final'] = {k: v - pp.get(k, 0) for k, v in parts.items()}
        out['finalHyd'] = (parts['water'] - pfW) / (F - pfF) * 100 if F != pfF else None
    return out

def sq_best(vals, step, units):
    """Brute force: minimum sum of squared errors over every floor/ceil choice that adds to `units`."""
    u = [v / step for v in vals]; best = None
    for pick in itertools.product(*[(v.__floor__(), v.__floor__() + 1) if v.denominator != 1 else (int(v),) for v in u]):
        if sum(pick) != units: continue
        e = sum((Fr(p) - x) ** 2 for p, x in zip(pick, u))
        if best is None or e < best: best = e
    return best

def rand_formula():
    nf = random.choice([1, 1, 2, 3]); cuts = sorted(random.sample(range(1, 100), nf - 1)) if nf > 1 else []
    shares = [b - a for a, b in zip([0] + cuts, cuts + [100])]
    f = {'flours': [{'name': f'flour {i}', 'share': sh} for i, sh in enumerate(shares)],
         'water': random.choice([55, 60, 62.5, 65, 68, 70, 72.5, 75, 80, 85, 90, 100]),
         'salt': random.choice([0, 1.8, 2, 2.2, 2.5]), 'yeast': random.choice([0, 0.2, 0.4, 0.5, 1, 2]),
         'extras': [{'name': f'x{i}', 'pct': random.choice([1, 2.5, 5, 10, 20, 33])} for i in range(random.choice([0, 0, 1, 2, 3]))], 'pf': None}
    if random.random() < 0.55:
        hyd = random.choice([0, 50, 60, 100, 125]); fp = random.choice([5, 10, 20, 30, 40, 50, 100])
        if fp * hyd / 100 > f['water']: hyd = 50
        f['pf'] = {'name': 'pf', 'flourPct': fp, 'hyd': hyd, 'yeastShare': random.choice([0, 25, 50, 100])}
    return f

def rand_target():
    m = random.choice(['total', 'flour', 'pieces'])
    if m == 'total': return {'mode': 'total', 'grams': random.choice([500, 800, 1000, 1234, 2500, 4200, 10000])}
    if m == 'flour': return {'mode': 'flour', 'grams': random.choice([250, 500, 777, 1000, 5000])}
    return {'mode': 'pieces', 'n': random.randint(1, 12), 'each': random.choice([60, 90, 120, 450, 800]), 'lossPct': random.choice([0, 1, 2, 5])}

cases = []; expected = []
for _ in range(600):
    f, t = rand_formula(), rand_target()
    cases.append({'formula': f, 'target': t}); b = batch(f, t)
    e = {'flour': s(b['flour']), 'total': s(b['total']), 'overall': {k: s(v) for k, v in b['overall'].items()}}
    if 'pf' in b:
        e['pf'] = {k: s(v) for k, v in b['pf'].items()}; e['pfTotal'] = s(b['pfTotal']); e['final'] = {k: s(v) for k, v in b['final'].items()}
        e['finalHyd'] = None if b['finalHyd'] is None else s(b['finalHyd'])
    e['round'] = {}
    for step in (Fr(1), Fr(1, 10)):
        tu = int((b['total'] / step + Fr(1, 2)).__floor__())
        if 'pf' in b:
            pf_lines = [v for v in b['pf'].values() if v != 0]
            pfu = int((b['pfTotal'] / step + Fr(1, 2)).__floor__())
            rest = [v for v in b['final'].values() if v != 0]
            e['round'][str(step.denominator)] = {'pfBest': s(sq_best(pf_lines, step, pfu)) if len(pf_lines) <= 8 else None,
                                     'finalBest': s(sq_best(rest, step, tu - pfu)) if len(rest) <= 8 and tu - pfu >= 0 else None,
                                     'pfUnits': pfu, 'finalUnits': tu - pfu}
        else:
            vals = [v for v in b['overall'].values() if v != 0]
            e['round'][str(step.denominator)] = {'mixBest': s(sq_best(vals, step, tu)) if len(vals) <= 8 else None, 'units': tu}
    expected.append(e)

# --- recipe reading: build recipes from exact quantities in mixed units, expect exact percentages ---
recipes = []
for _ in range(300):
    names = random.sample(['bread flour', 'whole wheat flour', 'rye flour', 'semolina'], random.choice([1, 1, 2]))
    fl = [(n, Fr(random.randint(50, 900))) for n in names]
    items = [(n, g, random.choice(['g', 'g', 'kg', 'oz', 'lb'])) for n, g in fl]
    items += [('water', Fr(random.randint(200, 800)), random.choice(['g', 'oz'])), ('fine salt', Fr(random.randint(5, 20)), 'g'),
              ('instant yeast', Fr(random.randint(1, 8)), 'g')]
    if random.random() < .3: items.append(('honey', Fr(random.randint(10, 60)), 'g'))
    if random.random() < 0.4:
        h = random.choice([50, 60, 75, 100, 125]); items.append((f'starter ({h}% hydration)', Fr(random.randint(40, 300)), 'g'))
    text, printed = [], []
    for n, g, u in items:
        q = f"{float(g / UNIT[u]):.10g}"; style = random.randint(0, 1)
        text.append(f"{q} {u} {n}" if style == 0 else f"{q}{u} {n}")
        printed.append((n, Fr(q) * UNIT[u]))
    random.shuffle(text)
    flours = [(n, g) for n, g in printed if 'flour' in n or n == 'semolina']
    W = sum(g for n, g in printed if n == 'water'); S = sum(g for n, g in printed if 'salt' in n); Y = sum(g for n, g in printed if 'yeast' in n)
    X = [(n, g) for n, g in printed if n == 'honey']
    dry = sum(g for _, g in flours); sf = sw = Fr(0)
    for n, g in printed:
        if n.startswith('starter'):
            h = Fr(int(n.split('(')[1].split('%')[0])); sf += g / (1 + h / 100); sw += g - g / (1 + h / 100)
    F = dry + sf
    recipes.append({'text': '\n'.join(text), 'expected': {
        'water': s((W + sw) / F * 100), 'salt': s(S / F * 100), 'yeast': s(Y / F * 100), 'flourTotal': s(F),
        'flours': [[n, s((g + sf * g / dry) / F * 100)] for n, g in flours], 'extras': [[n, s(g / F * 100)] for n, g in X],
        'pfFlourPct': s(sf / F * 100) if sf else None}})

json.dump({'cases': cases, 'recipes': [{'text': r['text']} for r in recipes]}, open('test/cases.json', 'w'))
json.dump({'expected': expected, 'recipes': [r['expected'] for r in recipes]}, open('test/expected.json', 'w'))
print('cases', len(cases), 'with preferment', sum(1 for c in cases if c['formula']['pf']), 'recipes', len(recipes),
      'with starter', sum(1 for r in recipes if 'starter' in r['text']))
print('brute-force rounding checks', sum(1 for e in expected for v in e['round'].values() for k in v if k.endswith('Best') and v[k] is not None))
