"""Independent oracle for Switchback. Writes test/cases.json (seeded, reproducible).

- Vincenty inverse formula on the WGS-84 ellipsoid for distances (the engine uses a sphere).
- A separately written zigzag (reversal >= threshold) gain/loss, using explicit prefix min/max
  scans instead of the engine's single-pass state machine.
- GPX documents generated from known points in several spellings, with the expected parse.
"""
import json, math, random, sys, os

A, F = 6378137.0, 1 / 298.257223563
B = A * (1 - F)

def vincenty(lat1, lon1, lat2, lon2):
    L = math.radians(lon2 - lon1)
    U1 = math.atan((1 - F) * math.tan(math.radians(lat1)))
    U2 = math.atan((1 - F) * math.tan(math.radians(lat2)))
    sU1, cU1, sU2, cU2 = math.sin(U1), math.cos(U1), math.sin(U2), math.cos(U2)
    lam = L
    for _ in range(200):
        sl, cl = math.sin(lam), math.cos(lam)
        ss = math.sqrt((cU2 * sl) ** 2 + (cU1 * sU2 - sU1 * cU2 * cl) ** 2)
        if ss == 0:
            return 0.0
        cs = sU1 * sU2 + cU1 * cU2 * cl
        sigma = math.atan2(ss, cs)
        sa = cU1 * cU2 * sl / ss
        c2a = 1 - sa * sa
        c2sm = cs - 2 * sU1 * sU2 / c2a if c2a != 0 else 0
        C = F / 16 * c2a * (4 + F * (4 - 3 * c2a))
        prev = lam
        lam = L + (1 - C) * F * sa * (sigma + C * ss * (c2sm + C * cs * (-1 + 2 * c2sm ** 2)))
        if abs(lam - prev) < 1e-12:
            break
    u2 = c2a * (A * A - B * B) / (B * B)
    k1 = (math.sqrt(1 + u2) - 1) / (math.sqrt(1 + u2) + 1)
    AA = (1 + k1 * k1 / 4) / (1 - k1)
    BB = k1 * (1 - 3 * k1 * k1 / 8)
    ds = BB * ss * (c2sm + BB / 4 * (cs * (-1 + 2 * c2sm ** 2) - BB / 6 * c2sm * (-3 + 4 * ss ** 2) * (-3 + 4 * c2sm ** 2)))
    return B * AA * (sigma - ds)

def zigzag(v, thr):
    """Gain and loss counting only reversals >= thr. Prefix scans, no state machine."""
    n = len(v)
    j = None
    for k in range(1, n):
        if v[k] - min(v[:k + 1]) >= thr and v[k] > min(v[:k + 1]):
            j, d = k, 1; break
        if max(v[:k + 1]) - v[k] >= thr and v[k] < max(v[:k + 1]):
            j, d = k, -1; break
    if j is None:
        return 0.0, 0.0
    pre = v[:j + 1]
    start = pre.index(min(pre)) if d == 1 else pre.index(max(pre))
    pts = [start]
    cur = j
    while True:
        # extreme of the current leg so far, scanning forward until a reversal of thr
        k = cur
        best = cur
        end = None
        while k + 1 < n:
            k += 1
            if (d == 1 and v[k] > v[best]) or (d == -1 and v[k] < v[best]):
                best = k
            elif abs(v[k] - v[best]) >= thr and ((d == 1 and v[k] < v[best]) or (d == -1 and v[k] > v[best])):
                end = k; break
        pts.append(best)
        if end is None:
            break
        d = -d
        cur = end
    g = l = 0.0
    for a, b in zip(pts, pts[1:]):
        dv = v[b] - v[a]
        if dv > 0: g += dv
        else: l -= dv
    return g, l

def series_cases(rng):
    out = []
    for i in range(500):
        n = rng.randint(2, 160)
        amp = rng.choice([1, 2, 3, 5, 10, 25])
        x = rng.randint(0, 300); v = [x]
        drift = rng.choice([0, 0, 1, -1])
        for _ in range(n - 1):
            x += rng.randint(-amp, amp) + (drift if rng.random() < 0.3 else 0); v.append(x)
        for thr in rng.sample([1, 2, 3, 4, 5, 8, 12, 20], 3):
            g, l = zigzag(v, thr)
            out.append({'v': v, 'thr': thr, 'gain': g, 'loss': l})
    return out

def geo_cases(rng):
    out = []
    for i in range(400):
        lat = rng.uniform(-70, 70); lon = rng.uniform(-179, 179)
        step = rng.choice([5, 30, 200, 1000, 5000, 30000])
        brg = rng.uniform(0, 2 * math.pi)
        lat2 = lat + math.cos(brg) * step / 111320.0
        lon2 = lon + math.sin(brg) * step / (111320.0 * math.cos(math.radians(lat)))
        out.append({'a': [lat, lon], 'b': [lat2, lon2], 'metres': vincenty(lat, lon, lat2, lon2)})
    # a few famous long pairs
    for (p, q) in [((0, 0), (0, 1)), ((0, 0), (1, 0)), ((51.5, 0), (48.85, 2.35)), ((60, 10), (60, 11))]:
        out.append({'a': list(p), 'b': list(q), 'metres': vincenty(*p, *q)})
    return out

def gpx_cases(rng):
    out = []
    for i in range(150):
        n = rng.randint(2, 12)
        pts = []
        for _ in range(n):
            has_e = rng.random() < 0.85; has_t = rng.random() < 0.7
            pts.append({'lat': round(rng.uniform(-80, 80), 5), 'lon': round(rng.uniform(-179, 179), 5),
                        'ele': round(rng.uniform(-50, 3000), 1) if has_e else None,
                        'time': ('2026-06-0%dT0%d:%02d:%02dZ' % (rng.randint(1, 9), rng.randint(0, 9), rng.randint(0, 59), rng.randint(0, 59))) if has_t else None})
        style = rng.choice(['plain', 'swapped', 'single', 'ext', 'ws', 'rte'])
        tag = 'rtept' if style == 'rte' else 'trkpt'
        parts = []
        for p in pts:
            la, lo = 'lat="%s"' % p['lat'], 'lon="%s"' % p['lon']
            if style == 'single': la, lo = "lat='%s'" % p['lat'], "lon='%s'" % p['lon']
            attrs = (lo + ' ' + la) if style == 'swapped' else (la + ' ' + lo)
            inner = ''
            if p['ele'] is not None: inner += '<ele>%s</ele>' % p['ele']
            if p['time'] is not None: inner += '<time>%s</time>' % p['time']
            if style == 'ext': inner += '<extensions><gpxtpx:hr>140</gpxtpx:hr></extensions>'
            if style == 'ws': inner = '\n   ' + inner.replace('><', '>\n   <') + '\n  '
            parts.append('<%s %s>%s</%s>' % (tag, attrs, inner, tag) if inner else '<%s %s/>' % (tag, attrs))
        seg = ('<trkseg>' + '\n'.join(parts) + '</trkseg>') if tag == 'trkpt' else ''
        rte = ('<rte>' + '\n'.join(parts) + '</rte>') if tag == 'rtept' else ''
        # a commented-out point must not be parsed
        doc = '<?xml version="1.0"?><gpx><!-- <trkpt lat="1" lon="1"><ele>1</ele></trkpt> -->' + ('<trk>' + seg + '</trk>' if seg else '') + rte + '</gpx>'
        out.append({'gpx': doc, 'points': pts})
    return out

if __name__ == '__main__':
    rng = random.Random(20261217)
    data = {'series': series_cases(rng), 'geo': geo_cases(rng), 'gpx': gpx_cases(rng)}
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cases.json')
    with open(path, 'w') as f:
        json.dump(data, f)
    print('series', len(data['series']), 'geo', len(data['geo']), 'gpx', len(data['gpx']))
