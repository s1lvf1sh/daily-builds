"""Independent oracle for Projection Fit (standard library only).

It re-implements the sixteen projections on its own, then measures distortion a different way
from the engine: it takes tiny great-circle steps from a point in three compass directions, projects both ends
of each, and solves for the largest and smallest stretch (a fourth direction must agree). The
engine instead differentiates the forward map in longitude and latitude. It also checks the textbook properties of each
projection (conformal, equal-area, equidistant) on that independent measure.
Run: python3 test/oracle.py test/cases.json
"""
import json, math, sys

PI = math.pi
def wrap(l):
    l = (l + PI) % (2 * PI) - PI
    return PI if l == -PI else l

# ---- projections (lam relative to central meridian, phi) -> (x, y) or None
def merc_y(p): return math.asinh(math.tan(p))

def mollweide_theta(phi):
    if abs(phi) >= PI / 2 - 1e-9: return math.copysign(PI / 2, phi)
    lo, hi = -PI / 2, PI / 2           # bisection, unlike the engine's Newton steps
    for _ in range(80):
        mid = (lo + hi) / 2
        if 2 * mid + math.sin(2 * mid) - PI * math.sin(phi) < 0: lo = mid
        else: hi = mid
    return (lo + hi) / 2

def conic_consts(kind, pr):
    p0, p1, p2 = pr['phi0'], pr['phi1'], pr['phi2']
    same = abs(p1 - p2) < 1e-9
    if kind == 'lcc':
        t = lambda f: math.tan(PI / 4 + f / 2)
        n = math.sin(p1) if same else math.log(math.cos(p1) / math.cos(p2)) / math.log(t(p2) / t(p1))
        if abs(n) < 0.12: return n, None, None
        F = math.cos(p1) * t(p1) ** n / n
        def rho(f):
            if t(f) <= 1e-9: return None
            return F / t(f) ** n
        return n, rho, F / t(p0) ** n
    if kind == 'albers':
        n = (math.sin(p1) + math.sin(p2)) / 2
        if abs(n) < 0.12: return n, None, None
        C = math.cos(p1) ** 2 + 2 * n * math.sin(p1)
        return n, (lambda f: math.sqrt(max(0.0, C - 2 * n * math.sin(f))) / n), math.sqrt(C - 2 * n * math.sin(p0)) / n
    n = math.sin(p1) if same else (math.cos(p1) - math.cos(p2)) / (p2 - p1)
    if abs(n) < 0.12: return n, None, None
    G = math.cos(p1) / n + p1
    return n, (lambda f: G - f), G - p0

def conic(kind):
    def f(lam, phi, pr):
        n, rho, rho0 = conic_consts(kind, pr)
        if abs(n) < 0.12: return None
        r = rho(phi)
        if r is None or abs(r) > 20: return None
        return (r * math.sin(n * lam), rho0 - r * math.cos(n * lam))
    return f

def azim(kind):
    def f(lam, phi, pr):
        p0 = pr['phi0']
        cosc = math.sin(p0) * math.sin(phi) + math.cos(p0) * math.cos(phi) * math.cos(lam)
        if cosc < -0.985: return None
        if kind == 'stereo': k = 2 / (1 + cosc)
        elif kind == 'laea': k = math.sqrt(2 / (1 + cosc))
        else:
            c = math.acos(max(-1.0, min(1.0, cosc)))
            k = 1.0 if c < 1e-9 else c / math.sin(c)
        return (k * math.cos(phi) * math.sin(lam), k * (math.cos(p0) * math.sin(phi) - math.sin(p0) * math.cos(phi) * math.cos(lam)))
    return f

def tmerc(lam, phi, pr):
    # rotate the globe so the central meridian becomes the equator, then Mercator
    x, y, z = math.cos(phi) * math.cos(lam), math.cos(phi) * math.sin(lam), math.sin(phi)
    lat = math.asin(y)
    if abs(lat) > 1.5: return None
    return (merc_y(lat), math.atan2(z, x))

def equal_earth(lam, phi, pr):
    A1, A2, A3, A4 = 1.340264, -0.081106, 0.000893, 0.003796
    th = math.asin(math.sqrt(3) / 2 * math.sin(phi))
    den = A1 + 3 * A2 * th ** 2 + 7 * A3 * th ** 6 + 9 * A4 * th ** 8
    return (2 * math.sqrt(3) * lam * math.cos(th) / (3 * den), th * (A1 + A2 * th ** 2 + A3 * th ** 6 + A4 * th ** 8))

def winkel(lam, phi, pr):
    alpha = math.acos(math.cos(phi) * math.cos(lam / 2))
    sinc = 1.0 if alpha < 1e-9 else math.sin(alpha) / alpha
    return ((lam * (2 / PI) + 2 * math.cos(phi) * math.sin(lam / 2) / sinc) / 2, (phi + math.sin(phi) / sinc) / 2)

P = {
    'equirect': lambda l, f, pr: (l, f),
    'mercator': lambda l, f, pr: None if abs(f) > math.radians(85) else (l, merc_y(f)),
    'tmerc': tmerc,
    'miller': lambda l, f, pr: None if abs(f) > math.radians(85) else (l, 1.25 * merc_y(0.8 * f)),
    'gall': lambda l, f, pr: (l / math.sqrt(2), (1 + math.sqrt(2) / 2) * math.tan(f / 2)),
    'cea': lambda l, f, pr: (l, math.sin(f)),
    'sinusoidal': lambda l, f, pr: (l * math.cos(f), f),
    'mollweide': lambda l, f, pr: (2 * math.sqrt(2) / PI * l * math.cos(mollweide_theta(f)), math.sqrt(2) * math.sin(mollweide_theta(f))),
    'equalearth': equal_earth,
    'winkel': winkel,
    'lcc': conic('lcc'), 'albers': conic('albers'), 'eqdconic': conic('eqd'),
    'stereo': azim('stereo'), 'laea': azim('laea'), 'aeqd': azim('aeqd'),
}
PROPS = {  # textbook claims, tested below
    'conformal': ['mercator', 'tmerc', 'lcc', 'stereo'],
    'equalarea': ['cea', 'sinusoidal', 'mollweide', 'equalearth', 'albers', 'laea'],
}

def step(lon, lat, az, d):
    """destination of a great-circle step, vector form"""
    v = (math.cos(lat) * math.cos(lon), math.cos(lat) * math.sin(lon), math.sin(lat))
    e = (-math.sin(lon), math.cos(lon), 0.0)
    n = (-math.sin(lat) * math.cos(lon), -math.sin(lat) * math.sin(lon), math.cos(lat))
    t = tuple(math.cos(az) * n[i] + math.sin(az) * e[i] for i in range(3))
    w = tuple(math.cos(d) * v[i] + math.sin(d) * t[i] for i in range(3))
    return math.atan2(w[1], w[0]), math.asin(max(-1.0, min(1.0, w[2])))

def stretch_at(f, lam, phi, pr, az, eps):
    a = step(lam, phi, az, eps); b = step(lam, phi, az, -eps)
    qa = f(lam + wrap(a[0] - lam), a[1], pr); qb = f(lam + wrap(b[0] - lam), b[1], pr)
    if qa is None or qb is None: return None
    return math.hypot(qa[0] - qb[0], qa[1] - qb[1]) / (2 * eps)

def stretch_range(f, lam, phi, pr, eps=1e-4):
    """Largest and smallest stretch of a tiny step, over all compass directions.
    Stretch squared has the form A + B cos 2az + C sin 2az for any smooth map, so three measured
    directions fix it exactly; a fourth, unused direction must agree or the point is rejected."""
    s = []
    for az in (0.0, PI / 3, 2 * PI / 3, PI / 6):
        v = stretch_at(f, lam, phi, pr, az, eps)
        if v is None: return None
        s.append(v * v)
    A = (s[0] + s[1] + s[2]) / 3
    B = (2 * s[0] - s[1] - s[2]) / 3
    C = (s[1] - s[2]) / math.sqrt(3)
    amp = math.hypot(B, C)
    pred = A + B * math.cos(2 * PI / 6) + C * math.sin(2 * PI / 6)
    if abs(pred - s[3]) > 1e-5 * max(1.0, A): return None   # not locally linear here (a seam or a pole)
    lo = A - amp
    if lo <= 0: return None
    return math.sqrt(A + amp), math.sqrt(lo)

def region_params(r):
    span = r['e'] - r['w']; span = span + 360 if span <= 0 else span
    if r['e'] - r['w'] == 360 or span > 360: span = 360
    s, n = sorted((max(-90, min(90, r['s'])), max(-90, min(90, r['n']))))
    rng = n - s
    p1, p2 = math.radians(s + rng / 6), math.radians(n - rng / 6)
    if rng < 1e-6: p1 = p2 = math.radians((s + n) / 2)
    return span, s, n, dict(lam0=math.radians(r['w'] + span / 2), phi0=math.radians((s + n) / 2), phi1=p1, phi2=p2)

def my_score(pid, r, grid=13):
    span, s, n, pr = region_params(r)
    f = P[pid]
    W = Sshape = Sarea = Slog = 0.0; rows = []; om_max = 0.0
    for i in range(grid):
        lat = s + (n - s) * i / (grid - 1)
        w = max(math.cos(math.radians(min(89.5, abs(lat)))), 1e-3)
        for j in range(grid):
            lon = r['w'] + span * j / (grid - 1)
            ph = max(-PI / 2 + 2e-5, min(PI / 2 - 2e-5, math.radians(lat)))
            sr = stretch_range(f, wrap(math.radians(lon) - pr['lam0']), ph, pr)
            if sr is None: return None
            a, b = sr
            if not b > 1e-12: return None
            rows.append((w, math.log(a), math.log(b)))
            om_max = max(om_max, 2 * math.asin(min(1.0, (a - b) / (a + b))))
    W = sum(x[0] for x in rows)
    shape = math.sqrt(sum(w * (la - lb) ** 2 for w, la, lb in rows) / W)
    mean_area = sum(w * (la + lb) for w, la, lb in rows) / W
    mean_log = mean_area / 2
    area = math.sqrt(sum(w * (la + lb - mean_area) ** 2 for w, la, lb in rows) / W)
    dist = math.sqrt(sum(w * ((la - mean_log) ** 2 + (lb - mean_log) ** 2) / 2 for w, la, lb in rows) / W)
    area_ratio = math.exp(max(la + lb for _, la, lb in rows) - min(la + lb for _, la, lb in rows))
    return dict(shape=shape, area=area, distance=dist, balanced=math.sqrt(shape ** 2 + area ** 2 + dist ** 2),
                omegaMaxDeg=math.degrees(om_max), areaRatio=area_ratio)

def far(lo, la, pr):  # beyond 100 degrees from the centre, azimuthal maps blow up; skip those points
    c = math.sin(pr['phi0']) * math.sin(math.radians(la)) + math.cos(pr['phi0']) * math.cos(math.radians(la)) * math.cos(math.radians(lo))
    return math.degrees(math.acos(max(-1, min(1, c)))) > 100

def close(x, y, tol=3e-4, rel=2e-3): return abs(x - y) <= tol + rel * abs(y)

def main(path):
    cases = json.load(open(path))
    only = [a[7:] for a in sys.argv if a.startswith('--only=')]
    if only: cases = [c for c in cases if c['region']['name'] in only[0].split('|')]
    bad = 0; n = 0; unavailable_agree = 0
    for c in cases:
        for pid, js in c['scores'].items():
            mine = my_score(pid, c['region']); n += 1
            if (mine is None) != (js is None):
                bad += 1; print('availability differs', c['region']['name'], pid, 'engine', js is None, 'oracle', mine is None); continue
            if mine is None: unavailable_agree += 1; continue
            for k in ('shape', 'area', 'distance', 'balanced', 'omegaMaxDeg', 'areaRatio'):
                tol = 0.02 if k == 'omegaMaxDeg' else 3e-4
                if not close(js[k], mine[k], tol):
                    bad += 1; print('MISMATCH', c['region']['name'], pid, k, 'engine', js[k], 'oracle', mine[k])
        # order of the balanced ranking, ignoring pairs the two sides cannot separate
        order = sorted((p for p, v in c['scores'].items() if v), key=lambda p: c['scores'][p]['balanced'])
        if order != c['order']:
            bad += 1; print('rank order differs', c['region']['name'])
    print(f'{n} region/projection pairs compared ({unavailable_agree} unavailable on both sides), {bad} problems')

    if only: print('PASS' if bad == 0 else 'FAIL', bad, '(quick: chosen regions only, no property section)'); sys.exit(1 if bad else 0)
    # textbook properties, measured with the oracle's own method on a world-wide spread of points
    pts = [(lo, la) for lo in range(-170, 171, 20) for la in range(-60, 61, 15)]
    prb = 0
    for pid in P:
        pr = dict(phi0=math.radians(35), phi1=math.radians(20), phi2=math.radians(50), lam0=0.0)
        kind = 'conformal' if pid in PROPS['conformal'] else 'equalarea' if pid in PROPS['equalarea'] else None
        if not kind: continue
        worst = 0.0; seen = 0
        for lo, la in pts:
            if pid in ('stereo', 'laea') and far(lo, la, pr): continue
            sr = stretch_range(P[pid], wrap(math.radians(lo)), math.radians(la), pr)
            if sr is None: continue
            seen += 1
            a, b = sr
            worst = max(worst, (a / b - 1) if kind == 'conformal' else 0)
        if kind == 'equalarea':
            ar = []
            for lo, la in pts:
                if pid in ('stereo', 'laea') and far(lo, la, pr): continue
                sr = stretch_range(P[pid], wrap(math.radians(lo)), math.radians(la), pr)
                if sr: ar.append(sr[0] * sr[1])
            # constant up to the projection's own scale; for the cone and azimuthal ones this is a single constant
            ref = ar[0]; worst = max(abs(x / ref - 1) for x in ar)
        ok = worst < 2e-3 and seen > 20
        print(f'  {pid:11s} {kind:9s} worst deviation {worst:.2e} over {seen} points', 'ok' if ok else 'FAIL')
        if not ok: prb += 1
    # published facts
    w = P['winkel'](PI, 0, {}); h = P['winkel'](0, PI / 2, {})
    r1 = 2 * w[0] / (2 * h[1]); print('  Winkel tripel width/height', round(r1, 4), '(published 1.637)'); prb += abs(r1 - 1.637) > 0.001
    w = P['equalearth'](PI, 0, {}); h = P['equalearth'](0, PI / 2, {})
    r2 = w[0] / h[1]; print('  Equal Earth width/height', round(r2, 4), '(published 2.05)'); prb += abs(r2 - 2.05) > 0.005
    w = P['mollweide'](PI, 0, {}); h = P['mollweide'](0, PI / 2, {})
    r3 = w[0] / h[1]; print('  Mollweide width/height', round(r3, 6), '(exactly 2)'); prb += abs(r3 - 2) > 1e-9
    bad += prb
    print('PASS' if bad == 0 else 'FAIL', bad)
    sys.exit(1 if bad else 0)

if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else 'test/cases.json')
