"""Independent oracle for the Herbarium engine.
Re-derives strings with str.translate-style rewriting, turtle geometry with complex numbers,
sanitising by a different algorithm, and checks mutants/crosses by properties.
Run from anywhere: python3 oracle.py [N]   (ENGINE=path to test a mutant)"""
import json, os, random, subprocess, sys, tempfile, cmath, math, re, xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__))
ALPHA = set('FXYL+-[]')
CAP = 20000

def clean(s, mx):
    s = s.upper()
    kept, depth = [], 0
    for ch in s:
        if ch not in ALPHA: continue
        if ch == ']' and depth == 0: continue
        if ch == '[': depth += 1
        if ch == ']': depth -= 1
        kept.append(ch)
    return ''.join(kept), depth  # without capping/closing

def sanitize(axiom, rules, angle, it):
    def one(s, mx):
        k, d = clean(s, mx)
        if len(k) + d <= mx: return k + ']' * d
        return None  # overflow case: only properties are checked
    rr = {}
    for key in 'FXY':
        v = one(rules.get(key, ''), 40)
        if v is None: return None
        if v: rr[key] = v
    ax = one(axiom, 12)
    if ax is None: return None
    if not ax: ax = 'X'
    a = min(179, max(1, math.floor(float(angle) * 2 + 0.5) / 2))
    n = min(8, max(1, int(math.floor(float(it) + 0.5))))
    return ax, rr, a, n

def derive(ax, rules, it):
    s, n = ax, 0
    while n < it:
        nxt = ''.join(rules.get(c, c) for c in s)
        if len(nxt) > CAP: break
        s, n = nxt, n + 1
    return s, n

def turtle(s, angle):
    pos, head = 0j, 1j  # up
    rot = cmath.exp(-1j * math.radians(angle))  # '+' clockwise
    stack, segs, leaves, depth, md = [], [], [], 0, 0
    pts = [0j]
    for c in s:
        if c == 'F':
            np_ = pos + head
            segs.append([pos.real, pos.imag, np_.real, np_.imag, depth]); md = max(md, depth)
            pos = np_; pts.append(pos)
        elif c == '+': head *= rot
        elif c == '-': head /= rot
        elif c == '[': stack.append((pos, head)); depth += 1
        elif c == ']' and stack: pos, head = stack.pop(); depth -= 1
        elif c == 'L': leaves.append([pos.real, pos.imag, depth]); pts.append(pos)
    xs = [p.real for p in pts]; ys = [p.imag for p in pts]
    return segs, leaves, [min(xs), max(xs), min(ys), max(ys)], md

def rand_genome(rnd):
    def rule():
        return ''.join(rnd.choice('FFFXXYL++--[[]]') for _ in range(rnd.randint(0, 14)))
    rules = [rule() for _ in 'FXY']
    return '|'.join([rnd.choice(['X', 'F', 'FX', 'XY', 'F[X]']), *rules, str(rnd.choice([10, 15, 22.5, 25, 30, 60, 90, 120])), str(rnd.randint(1, 8))])

def parse(enc):
    p = enc.split('|')
    ax = p[0]; rules = {'F': p[1], 'X': p[2], 'Y': p[3]}
    return ax, rules, float(p[4]), int(p[5])

def close(a, b, tol=1e-6):
    if len(a) != len(b): return False
    return all(abs(x - y) <= tol for x, y in zip(a, b))

def main(N):
    rnd = random.Random(20261212)
    genomes = []
    for _ in range(N):
        g = rand_genome(rnd)
        if not sanitize(*parse(g)): continue
        genomes.append(g)
    known = ['F|F+F-F-FF+F+F-F|||90|3', 'X|FF|F+[[X]-X]-F[-FX]+X||25|5', 'F|FF|||45|8']
    genomes += known
    hostile = []
    for _ in range(600):
        s = ''.join(rnd.choice('FXYLfxyl+-[]]][ ab<>&;"\\\n\t0') for _ in range(rnd.randint(0, 80)))
        hostile.append({'s': s, 'max': rnd.choice([12, 40, 5, 3])})
    seeds = list(range(1, 301))
    job = {'genomes': genomes, 'hostile': hostile, 'seeds': seeds}
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        json.dump(job, f); path = f.name
    out = subprocess.run(['node', os.path.join(HERE, 'dump.mjs'), path], capture_output=True, text=True, check=True, env={**os.environ})
    os.unlink(path)
    res = json.loads(out.stdout)
    fails = []; checked = 0
    for enc, g in zip(genomes, res['growths']):
        ax, rules, ang, it = sanitize(*parse(enc))
        if g is None: fails.append(('decode none', enc)); continue
        s, n = derive(ax, rules, it)
        segs, leaves, b, md = turtle(s, ang)
        checked += 1
        if g['s'] != s or g['n'] != n or g['capped'] != (n < it): fails.append(('string', enc)); continue
        if len(g['segs']) != len(segs) or len(g['segs']) != s.count('F'): fails.append(('segcount', enc)); continue
        if not all(close(x, y, 1e-6) for x, y in zip(g['segs'], segs)): fails.append(('segs', enc)); continue
        if not all(close(x, y, 1e-6) for x, y in zip(g['leaves'], leaves)) or len(g['leaves']) != s.count('L'): fails.append(('leaves', enc)); continue
        if not close(g['b'], b, 1e-6) or g['maxDepth'] != md: fails.append(('bounds', enc)); continue
        # codec round trip: encoded form re-parses to the same sanitised genome
        if sanitize(*parse(g['enc'])) != (ax, rules, ang, it): fails.append(('codec', enc))
    # sanitiser: properties for every hostile string, exact equality when nothing overflows
    exact = 0
    for h, c in zip(hostile, res['clean']):
        if any(ch not in ALPHA for ch in c) or len(c) > h['max']: fails.append(('clean-legal', h)); continue
        d = 0; ok = True
        for ch in c:
            d += (ch == '[') - (ch == ']')
            if d < 0: ok = False
        if not ok or d != 0: fails.append(('clean-balance', h)); continue
        k, dd = clean(h['s'], h['max'])
        if len(k) + dd <= h['max']:
            exact += 1
            if c != k + ']' * dd: fails.append(('clean-exact', h))
    # children: legal, idempotent, different, viable by the oracle's own derivation, crosses viable
    nchild = 0
    for ch in res['children']:
        for key in ('parent', 'child', 'cross'):
            ax, rules, ang, it = parse(ch[key])
            sx = sanitize(ax, rules, ang, it)
            if sx is None or ch[key] != '|'.join([sx[0], sx[1].get('F', ''), sx[1].get('X', ''), sx[1].get('Y', ''), str(sx[2]).rstrip('0').rstrip('.') if sx[2] == int(sx[2]) else str(sx[2]), str(sx[3])]).replace('.0|', '|'):
                fails.append(('child-not-clean', ch)); break
        else:
            if ch['child'] == ch['parent']: fails.append(('child-same', ch))
            ax, rules, ang, it = sanitize(*parse(ch['child']))
            s, _ = derive(ax, rules, it); nseg = s.count('F')
            if not (4 <= nseg <= 15000): fails.append(('child-not-viable', ch, nseg))
            nchild += 1
    # SVG: well-formed XML, one path per F, circles per L
    for enc, svg in zip(genomes[:20], res['svgs']):
        ax, rules, ang, it = sanitize(*parse(enc)); s, _ = derive(ax, rules, it)
        try:
            root = ET.fromstring(svg)
        except Exception as e:
            fails.append(('svg-xml', enc, str(e))); continue
        ns = '{http://www.w3.org/2000/svg}'
        if len(root.findall('.//' + ns + 'path')) != s.count('F') or len(root.findall(ns + 'circle')) != s.count('L'): fails.append(('svg-count', enc))
    print(f'genomes checked {checked}, hostile strings {len(hostile)} ({exact} exact), children {nchild}, svgs 20, failures {len(fails)}')
    for f in fails[:10]: print('FAIL', f)
    return 1 if fails else 0

if __name__ == '__main__':
    sys.exit(main(int(sys.argv[1]) if len(sys.argv) > 1 else 500))
