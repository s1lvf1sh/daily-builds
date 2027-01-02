# Independent oracle for Code Coach. It shares no code with src/engine.js: codes are tuples of colours,
# feedback uses multiset counting, and the coach's rule is written out by brute force from the README.
# Usage: python3 -I test/oracle.py out.json
import itertools, json, random, sys
from collections import Counter
from fractions import Fraction

def fb(guess, secret):
    black = sum(1 for a, b in zip(guess, secret) if a == b)
    common = sum((Counter(guess) & Counter(secret)).values())
    return (black, common - black)

def all_codes(p, c): return list(itertools.product(range(c), repeat=p))

def consistent(cands, hist):
    return [s for s in cands if all(fb(g, s) == f for g, f in hist)]

def pick(universe, cands):
    """smallest worst case, then could-be-the-answer, then smallest expected size, then lowest code."""
    if len(cands) <= 2: return cands[0], None
    cs = set(cands); best = None
    for g in universe:  # universe is in lexicographic order = code number order
        cnt = Counter(fb(g, s) for s in cands)
        key = (max(cnt.values()), 0 if g in cs else 1, sum(v * v for v in cnt.values()))
        if best is None or key < best[0]: best = (key, g)
    return best[1], best[0]

def main(path):
    rnd = random.Random(20270102); out = {'fb': [], 'hist': [], 'games': [], 'blame': []}
    for (p, c) in [(4, 6), (3, 5), (4, 4), (3, 8), (4, 8)]:
        for _ in range(400):
            g = tuple(rnd.randrange(c) for _ in range(p)); s = tuple(rnd.randrange(c) for _ in range(p))
            out['fb'].append({'p': p, 'c': c, 'g': g, 's': s, 'r': fb(g, s)})
    universes = {}
    def uni(p, c):
        if (p, c) not in universes: universes[(p, c)] = all_codes(p, c)
        return universes[(p, c)]
    for (p, c, n) in [(4, 6, 90), (3, 5, 60), (4, 4, 40), (3, 8, 30)]:
        U = uni(p, c)
        for _ in range(n):
            secret = rnd.choice(U); hist = []
            for _ in range(rnd.randint(1, 4)):
                g = rnd.choice(U); hist.append((g, fb(g, secret)))
            cands = consistent(U, hist)
            case = {'p': p, 'c': c, 'hist': [[list(g), list(f)] for g, f in hist], 'cands': [list(x) for x in cands]}
            if 0 < len(cands) <= 120:
                g, key = pick(U, cands)
                case['pick'] = list(g)
                if key: case['key'] = [key[0], key[1], key[2]]
                # analysis of a random guess
                q = rnd.choice(U); cnt = Counter(fb(q, s) for s in cands)
                case['an'] = {'g': list(q), 'worst': max(cnt.values()), 'sq': sum(v * v for v in cnt.values()),
                              'classes': len(cnt), 'isCand': q in set(cands)}
            out['hist'].append(case)
    # contradictory histories: blame set by brute force
    U = uni(4, 6)
    for _ in range(40):
        secret = rnd.choice(U); hist = []
        for _ in range(3):
            g = rnd.choice(U); hist.append((g, fb(g, secret)))
        i = rnd.randrange(3); g, f = hist[i]
        wrong = rnd.choice([x for x in itertools.product(range(5), range(5)) if x[0] + x[1] <= 4 and x != f and x != (3, 1)])
        hist[i] = (g, wrong)
        if consistent(U, hist): continue
        bl = [i for i in range(3) if consistent(U, [h for j, h in enumerate(hist) if j != i])]
        out['blame'].append({'hist': [[list(g), list(f)] for g, f in hist], 'blame': bl})
    # whole games by the coach rule on 4 pegs, 6 colours and on 3 pegs, 5 colours
    for (p, c, n) in [(4, 6, 60), (3, 5, 40)]:
        U = uni(p, c); first = None
        for _ in range(n):
            secret = rnd.choice(U); cands = U; guesses = []
            while True:
                if len(cands) == len(U) and first is not None: g = first
                else: g, _k = pick(U, cands)
                if len(cands) == len(U): first = g
                guesses.append(list(g))
                if g == secret: break
                r = fb(g, secret); cands = [s for s in cands if fb(g, s) == r]
            out['games'].append({'p': p, 'c': c, 'secret': list(secret), 'guesses': guesses})
    json.dump(out, open(path, 'w'))
    print('cases', len(out['fb']), len(out['hist']), len(out['blame']), len(out['games']))

main(sys.argv[1])
