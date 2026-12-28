"""Independent oracle for Liars' Lodge. It never sees the engine's statement objects: it reads the English
wording of each statement, rebuilds the logic itself, and checks the engine's answers by brute force."""
import json, re, itertools, sys
NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Eli', 'Fay', 'Gus', 'Hal']
LIT = r'(\w+) is a (knight|knave)'

def lit(m):                      # returns (person index, wanted kind)
    return NAMES.index(m[0]), m[1] == 'knight'

def parse(text):
    """Return a function k -> bool (k[i] True means knight)."""
    m = re.fullmatch(r'(\w+) and (\w+) are the same kind\.', text)
    if m:
        a, b = NAMES.index(m[1]), NAMES.index(m[2]); return lambda k: k[a] == k[b]
    m = re.fullmatch(r'(\w+) and (\w+) are different kinds\.', text)
    if m:
        a, b = NAMES.index(m[1]), NAMES.index(m[2]); return lambda k: k[a] != k[b]
    m = re.fullmatch(r'Exactly (\d+) of us (?:are knaves|is a knave)\.', text)
    if m:
        n = int(m[1]); return lambda k: sum(1 for x in k if not x) == n
    m = re.fullmatch(LIT + r'\.', text)
    if m:
        a, v = lit(m.groups()); return lambda k: k[a] == v
    m = re.fullmatch(LIT + ' and ' + LIT + r'\.', text)
    if m:
        (a, v), (b, w) = lit(m.groups()[:2]), lit(m.groups()[2:]); return lambda k: k[a] == v and k[b] == w
    m = re.fullmatch('Either ' + LIT + ' or ' + LIT + r' \(or both\)\.', text)
    if m:
        (a, v), (b, w) = lit(m.groups()[:2]), lit(m.groups()[2:]); return lambda k: k[a] == v or k[b] == w
    m = re.fullmatch('If ' + LIT + ', then ' + LIT + r'\.', text)
    if m:
        (a, v), (b, w) = lit(m.groups()[:2]), lit(m.groups()[2:]); return lambda k: (k[a] != v) or k[b] == w
    raise ValueError('cannot parse: ' + text)

def solve(fs):
    n = len(fs)
    return [list(k) for k in itertools.product([False, True], repeat=n) if all(f(k) == k[i] for i, f in enumerate(fs))]

def completions(marks, fixed=None):
    free = [i for i, v in enumerate(marks) if v is None]
    for bits in itertools.product([False, True], repeat=len(free)):
        k = list(marks)
        for i, b in zip(free, bits): k[i] = b
        yield k

cases = json.load(open(sys.argv[1]))
bad, stats = [], dict(puzzles=0, unique=0, hints=0, local=0, forced=0, wrong=0, done=0, viol=0, straight=0, nostraight=0)
for c in cases:
    fs = [parse(t) for t in c['texts']]
    sols = solve(fs); stats['puzzles'] += 1
    if len(sols) == 1: stats['unique'] += 1
    else: bad.append((c['seed'], c['level'], 'solutions', len(sols)))
    if sols != c['solutions']: bad.append((c['seed'], c['level'], 'engine solutions differ'))
    for h in c['hints']:
        marks, hint = h['marks'], h['hint']; stats['hints'] += 1
        cons = [k for k in sols if all(m is None or m == k[i] for i, m in enumerate(marks))]
        if len(cons) != h['consistent']: bad.append((c['seed'], 'consistent count'))
        kind = hint['kind']; stats[kind] += 1
        if kind == 'wrong':
            if cons: bad.append((c['seed'], 'wrong but seatings exist'))
        elif kind in ('local', 'forced'):
            i = hint['person']
            if marks[i] is not None: bad.append((c['seed'], 'hint on a marked person'))
            if not cons or any(k[i] != hint['value'] for k in cons): bad.append((c['seed'], kind, 'hint value unsound'))
            if kind == 'local':     # the stated reason: the statement is constant over completions
                b = hint['because']; v = b['value']; probe = list(marks); probe[i] = v
                truths = {fs[i](k) for k in completions(probe)}
                if truths != {b['statementIs']} or v == b['statementIs'] and False: bad.append((c['seed'], 'local reason false'))
                if v == b['statementIs']: bad.append((c['seed'], 'local reason does not contradict'))
        elif kind == 'done':
            if any(m is None for m in marks) and cons and len(cons) != 1: bad.append((c['seed'], 'done early'))
            if any(m is None for m in marks) and not cons: bad.append((c['seed'], 'done but wrong'))
    for v in c['viol']:
        marks = v['marks']; want = []
        for i, m in enumerate(marks):
            if m is None: continue
            probe = list(marks)
            if all(fs[i](k) != m for k in completions(probe)): want.append(i)
        stats['viol'] += len(want)
        if want != v['viol']: bad.append((c['seed'], 'violations', want, v['viol']))
    # straight deduction, re-derived: repeat "i can only be v" over completions until no change
    marks = [None] * len(fs); ch = True
    while ch:
        ch = False
        for i in range(len(fs)):
            if marks[i] is not None: continue
            ok = []
            for v in (True, False):
                probe = list(marks); probe[i] = v
                if any(fs[i](k) == v for k in completions(probe)): ok.append(v)
            if len(ok) == 1: marks[i] = ok[0]; ch = True
    st = all(m is not None for m in marks)
    stats['straight' if st else 'nostraight'] += 1
    if st != c['straight']: bad.append((c['seed'], 'straight flag'))
print(stats)
print('mismatches:', len(bad), bad[:5])
sys.exit(1 if bad else 0)
