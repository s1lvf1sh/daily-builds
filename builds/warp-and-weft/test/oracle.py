"""Independent oracle for the weaving engine. Run: python3 test/oracle.py
Computes the cloth as a boolean matrix product (not the engine's loop), floats with itertools.groupby,
the repeat from its definition, and checks the WIF the engine writes with configparser (and vice versa)."""
import json, os, random, subprocess, sys, tempfile, itertools, configparser, io
HERE = os.path.dirname(os.path.abspath(__file__))

def rand_draft(rng):
    S = rng.randint(2, 8); T = rng.randint(2, 8); E = rng.randint(2, 24); P = rng.randint(2, 24)
    mode = rng.choice(['rand', 'cyc', 'cyc'])
    if mode == 'cyc':
        a = [rng.randrange(S) for _ in range(rng.randint(2, 6))]; thr = [a[i % len(a)] for i in range(E)]
        b = [rng.randrange(T) for _ in range(rng.randint(2, 6))]; tre = [[b[j % len(b)]] for j in range(P)]
    else:
        thr = [rng.choice([-1] + list(range(S))) for _ in range(E)]
        tre = [rng.sample(range(T), rng.randint(0, min(3, T))) for _ in range(P)]
    tie = [[rng.randint(0, 1) for _ in range(S)] for _ in range(T)]
    return dict(shafts=S, treadles=T, threading=thr, tieup=tie, treadling=tre, sinking=rng.random() < .4,
                warpColors=[rng.randrange(8) for _ in range(E)], weftColors=[rng.randrange(8) for _ in range(P)])

def oracle_dd(d):
    S, T = d['shafts'], d['treadles']
    # A[i][s]=1 if end i is on shaft s ; B[t][s]=tie-up ; C[j][t]=1 if treadle t pressed on pick j
    A = [[1 if d['threading'][i] == s else 0 for s in range(S)] for i in range(len(d['threading']))]
    C = [[1 if t in tr else 0 for t in range(T)] for tr in d['treadling']]
    out = []
    for j in range(len(C)):
        row = []
        for i in range(len(A)):
            n = sum(C[j][t] * d['tieup'][t][s] * A[i][s] for t in range(T) for s in range(S))
            up = n > 0
            row.append(1 if (not up if d['sinking'] else up) else 0)
        out.append(row)
    return out

def runs(seq, val):
    best = 0
    for k, g in itertools.groupby(seq):
        if k == val: best = max(best, len(list(g)))
    return best

def oracle_rep(dd):
    P, E = len(dd), len(dd[0])
    ends = next(p for p in range(1, E + 1) if all(dd[j][i] == dd[j][i % p] for j in range(P) for i in range(E)))
    picks = next(p for p in range(1, P + 1) if all(dd[j][i] == dd[j % p][i] for j in range(P) for i in range(E)))
    return [ends, picks]

def py_wif(d):
    L = ['[WIF]', 'Version=1.1', '', '[WEAVING]', 'Shafts=%d' % d['shafts'], 'Treadles=%d' % d['treadles'],
         'Rising Shed=%s' % ('false' if d['sinking'] else 'true'), '', '[WARP]', 'Threads=%d' % len(d['threading']), '',
         '[WEFT]', 'Threads=%d' % len(d['treadling']), '', '[THREADING]']
    for i, s in enumerate(d['threading']):
        if s >= 0: L.append('%d=%d' % (i + 1, s + 1))
    L += ['', '[TIEUP]']
    for t, row in enumerate(d['tieup']):
        sh = [str(s + 1) for s, v in enumerate(row) if v]
        if sh: L.append('%d=%s' % (t + 1, ','.join(sh)))
    L += ['', '[TREADLING]']
    for j, tr in enumerate(d['treadling']):
        if tr: L.append('%d=%s' % (j + 1, ','.join(str(t + 1) for t in tr)))
    return '\n'.join(L) + '\n'

def parse_wif(text):
    cp = configparser.ConfigParser(interpolation=None, delimiters=('=',), strict=False)
    cp.optionxform = str.lower
    cp.read_string(text)
    S = int(cp['WEAVING']['shafts']); T = int(cp['WEAVING']['treadles'])
    E = int(cp['WARP']['threads']); P = int(cp['WEFT']['threads'])
    thr = [-1] * E
    for k, v in cp['THREADING'].items(): thr[int(k) - 1] = int(v) - 1
    tie = [[0] * S for _ in range(T)]
    for k, v in cp['TIEUP'].items():
        for x in v.split(','): tie[int(k) - 1][int(x) - 1] = 1
    tre = [[] for _ in range(P)]
    for k, v in cp['TREADLING'].items(): tre[int(k) - 1] = [int(x) - 1 for x in v.split(',')]
    return dict(shafts=S, treadles=T, threading=thr, tieup=tie, treadling=tre, sinking=cp['WEAVING']['rising shed'].lower() == 'false')

def main(n=600, seed=7):
    rng = random.Random(seed)
    drafts = [rand_draft(rng) for _ in range(n)]
    job = dict(drafts=drafts, pyWifs=[py_wif(d) for d in drafts])
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f: json.dump(job, f); path = f.name
    r = subprocess.run(['node', os.path.join(HERE, 'dump.mjs'), path], capture_output=True, text=True, cwd=HERE, env=dict(os.environ))
    os.unlink(path)
    if r.returncode: print(r.stderr); sys.exit(2)
    res = json.loads(r.stdout); bad = 0
    def fail(i, what, a=None, b=None):
        nonlocal bad; bad += 1
        if bad <= 8: print('MISMATCH case %d: %s' % (i, what), '' if a is None else '\n engine=%s\n oracle=%s' % (a, b))
    for i, (d, o, py) in enumerate(zip(drafts, res['out'], res['fromPy'])):
        dd = oracle_dd(d)
        if o['dd'] != dd: fail(i, 'drawdown', o['dd'][:2], dd[:2]); continue
        P, E = len(dd), len(dd[0])
        warp = [runs([dd[j][c] for j in range(P)], 1) for c in range(E)]
        weft = [runs(dd[j], 0) for j in range(P)]
        if o['warp'] != warp: fail(i, 'warp floats', o['warp'], warp)
        if o['weft'] != weft: fail(i, 'weft floats', o['weft'], weft)
        if o['maxWarp'] != max(warp) or o['maxWeft'] != max(weft): fail(i, 'max floats')
        if o['rep'] != oracle_rep(dd): fail(i, 'repeat', o['rep'], oracle_rep(dd))
        inter = sum(a ^ b for r_ in dd for a, b in zip(r_, r_[1:])) + sum(a ^ b for r1, r2 in zip(dd, dd[1:]) for a, b in zip(r1, r2))
        if o['inter'] != inter: fail(i, 'interlacements', o['inter'], inter)
        if o['used'] != len(set(s for s in d['threading'] if s >= 0)): fail(i, 'shafts used')
        # the WIF the engine wrote, read by Python's configparser, gives the same cloth
        back = parse_wif(o['wif'])
        if oracle_dd(dict(d, **back)) != dd: fail(i, 'engine WIF read by Python')
        # the WIF Python wrote, read by the engine, gives the same cloth
        if py != dd: fail(i, 'python WIF read by engine')
        if o['back'] != dd: fail(i, 'engine WIF round trip')
    print('%d drafts: %s' % (n, 'ALL AGREE' if not bad else '%d mismatches' % bad))
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main(*(int(a) for a in sys.argv[1:]))
