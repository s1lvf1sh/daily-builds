# Independent oracle for Paragraph Press. It never runs the engine's code.
# For random small paragraphs (given directly as atoms) it tries EVERY set of line breaks, with exact
# fractions, and records the cheapest total and the first-fit answer written from the plain definition.
# Run from the build folder:  python3 -I test/oracle.py   (writes test/expected.json)
import json, random, itertools
from fractions import Fraction as F

BIG = 10000
OVER = 1000000
LP, HD, DHD = 10, 500, 3000

def line_cost(atoms, a, b, L, sp, last, prev_h, dhd=None):
    dhd = DHD if dhd is None else dhd
    """atoms: list of (width, after). Returns (demerits, badness, hyphen, overfull)."""
    width = sum(x[0] for x in atoms[a:b + 1])
    spaces = sum(1 for i in range(a, b) if atoms[i][1] == 'space')
    hyph = atoms[b][1] == 'soft'
    nat = F(width) + spaces * sp['space'] + (sp['hw'] if hyph else 0)
    diff = F(L) - nat
    over = False
    if diff >= 0:
        if last:
            bad = F(0)
        elif spaces == 0 or sp['stretch'] == 0:
            bad = F(0) if diff == 0 else F(BIG)
        else:
            r = diff / (spaces * sp['stretch'])
            bad = min(F(BIG), 100 * r ** 3)
    else:
        room = spaces * sp['shrink']
        if room > 0 and -diff <= room:
            r = -diff / room
            bad = 100 * r ** 3
        else:
            bad = F(OVER) + (-diff - room)
            over = True
    d = (LP + bad) ** 2
    if hyph:
        d += HD + (dhd if prev_h else 0)
    return d, bad, hyph, over

def total(atoms, ends, L, sp, dhd=None):
    t, start, prev = F(0), 0, False
    for k, e in enumerate(ends):
        d, _, h, _ = line_cost(atoms, start, e, L, sp, k == len(ends) - 1, prev, dhd)
        t += d; prev = h; start = e + 1
    return t

def brute(atoms, L, sp, allow_h, dhd=None):
    n = len(atoms)
    inner = [i for i in range(n - 1) if allow_h or atoms[i][1] != 'soft']
    best, best_ends, count = None, None, 0
    for r in range(len(inner) + 1):
        for cut in itertools.combinations(inner, r):
            ends = list(cut) + [n - 1]
            t = total(atoms, ends, L, sp, dhd); count += 1
            if best is None or t < best:
                best, best_ends = t, ends
    return best, best_ends, count

def first_fit(atoms, L, sp, allow_h):
    n, start, ends = len(atoms), 0, []
    while start < n:
        cands = [e for e in range(start, n) if allow_h or atoms[e][1] != 'soft']
        fitting = []
        for e in cands:
            width = sum(x[0] for x in atoms[start:e + 1])
            spaces = sum(1 for i in range(start, e) if atoms[i][1] == 'space')
            nat = F(width) + spaces * sp['space'] + (sp['hw'] if atoms[e][1] == 'soft' else 0)
            if nat <= L: fitting.append(e)
        # the longest prefix that fits, as long as every shorter prefix also fits (widths only grow)
        pick = max(fitting) if fitting else cands[0]
        ends.append(pick); start = pick + 1
    return ends

def make_case(rng, idx):
    n = rng.randint(1, 13)
    atoms = []
    for i in range(n):
        w = rng.randint(1, 9)
        if i == n - 1: after = 'end'
        else: after = rng.choices(['space', 'soft', 'hard'], [6, 2, 1])[0]
        atoms.append((w, after))
    mono = rng.random() < 0.4
    if mono:
        sp = {'space': F(1), 'stretch': F(1), 'shrink': F(0), 'hw': F(1)}
    else:
        sp = {'space': F(rng.choice([2, 3, 4])), 'stretch': F(rng.choice([1, 2, 3])), 'shrink': F(rng.choice([0, 1, 1])), 'hw': F(rng.choice([1, 2]))}
    L = rng.randint(6, 30)
    allow_h = rng.random() < 0.75
    return atoms, L, sp, allow_h

def fl(x): return float(x)

def main():
    rng = random.Random(20270101)
    cases, brute_count = [], 0
    for idx in range(500):
        atoms, L, sp, allow_h = make_case(rng, idx)
        best, best_ends, cnt = brute(atoms, L, sp, allow_h); brute_count += cnt
        ff = first_fit(atoms, L, sp, allow_h)
        cases.append({
            'atoms': [{'width': w, 'after': a} for w, a in atoms], 'L': L,
            'sp': {k: fl(v) for k, v in sp.items()}, 'hyphens': allow_h,
            'best': fl(best), 'best_ends': best_ends, 'first_ends': ff, 'first_total': fl(total(atoms, ff, L, sp)),
        })
    # cases where the double-hyphen penalty changes the optimum: cheapest total differs with and without it
    # Cases where the double-hyphen penalty changes the optimum. They are rare (about 1 in 250 paragraphs), so
    # test/find-dh.mjs proposes candidates and this file re-checks each by trying every set of breaks and keeps those where a penalty-blind search could land on a worse answer.
    dh = []
    for cand in json.load(open('test/dh_candidates.json')):
        atoms = [(a['width'], a['after']) for a in cand['atoms']]; n = len(atoms); L = cand['L']
        sp = {'space': F(1), 'stretch': F(1), 'shrink': F(0), 'hw': F(1)}
        memo = {}
        def lc(a, b, ph, d):
            k = (a, b, ph, d)
            if k not in memo: memo[k] = line_cost(atoms, a, b, L, sp, b == n - 1, ph, d)[0]
            return memo[k]
        rows = []
        for r in range(n):
            for cut in itertools.combinations(range(n - 1), r):
                ends = list(cut) + [n - 1]
                ta = tb = F(0); start = 0; prev = False
                for e in ends:
                    ta += lc(start, e, prev, DHD); tb += lc(start, e, prev, 0)
                    prev = atoms[e][1] == 'soft'; start = e + 1
                rows.append((ta, tb))
        brute_count += len(rows)
        with_p = min(a for a, _ in rows); without = min(b for _, b in rows)
        # keep it if some set of breaks that is cheapest WITHOUT the penalty costs more WITH it (so a search that
        # ignores the penalty can pick it, and the true optimum is a different, dearer-looking-without path)
        if any(b == without and a > with_p for a, b in rows):
            dh.append({'atoms': cand['atoms'], 'L': L, 'sp': {k: fl(v) for k, v in sp.items()}, 'hyphens': True, 'best': fl(with_p), 'without_penalty': fl(without)})
    # hand-checkable cases (exact): see engine.test.mjs for the arithmetic written out
    json.dump({'cases': cases, 'double_hyphen_cases': dh, 'brute_sets': brute_count}, open('test/expected.json', 'w'))
    print('cases', len(cases), 'double-hyphen cases', len(dh), 'break sets tried', brute_count)

if __name__ == '__main__':
    main()
