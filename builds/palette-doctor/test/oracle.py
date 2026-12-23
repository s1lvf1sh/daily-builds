"""Independent oracle for Palette Doctor. Usage: python3 -I test/oracle.py test/cases.json test/expected.json
Written separately from the JavaScript: CIEDE2000 in degrees as in the paper's formulas, Lab by the CIE epsilon/kappa
rule, colour-vision matrices re-typed (they are the published Machado 2009 numbers, so this is NOT independent of them).
It recomputes: every Lab pair, every palette's pair table, the energy and minimum distance of every repair output,
the minimum distance of every generated palette, and brute-force optima for small generated palettes."""
import json, math, sys, itertools

def deg(x): return x * 180 / math.pi
def de2000(l1, l2):
    L1, a1, b1 = l1; L2, a2, b2 = l2
    C1 = math.sqrt(a1*a1 + b1*b1); C2 = math.sqrt(a2*a2 + b2*b2); Cb = (C1 + C2) / 2
    G = 0.5 * (1 - math.sqrt(Cb**7 / (Cb**7 + 25**7)))
    A1 = (1 + G) * a1; A2 = (1 + G) * a2
    Cp1 = math.sqrt(A1*A1 + b1*b1); Cp2 = math.sqrt(A2*A2 + b2*b2)
    h1 = 0.0 if (A1 == 0 and b1 == 0) else deg(math.atan2(b1, A1)) % 360
    h2 = 0.0 if (A2 == 0 and b2 == 0) else deg(math.atan2(b2, A2)) % 360
    dL = L2 - L1; dC = Cp2 - Cp1
    if Cp1 * Cp2 == 0: dh = 0.0
    elif abs(h2 - h1) <= 180: dh = h2 - h1
    elif h2 - h1 > 180: dh = h2 - h1 - 360
    else: dh = h2 - h1 + 360
    dH = 2 * math.sqrt(Cp1 * Cp2) * math.sin(math.radians(dh / 2))
    Lb = (L1 + L2) / 2; Cpb = (Cp1 + Cp2) / 2
    if Cp1 * Cp2 == 0: hb = h1 + h2
    elif abs(h1 - h2) <= 180: hb = (h1 + h2) / 2
    elif h1 + h2 < 360: hb = (h1 + h2 + 360) / 2
    else: hb = (h1 + h2 - 360) / 2
    T = (1 - 0.17*math.cos(math.radians(hb - 30)) + 0.24*math.cos(math.radians(2*hb))
         + 0.32*math.cos(math.radians(3*hb + 6)) - 0.20*math.cos(math.radians(4*hb - 63)))
    dth = 30 * math.exp(-(((hb - 275) / 25) ** 2))
    Rc = 2 * math.sqrt(Cpb**7 / (Cpb**7 + 25**7))
    Sl = 1 + 0.015 * (Lb - 50)**2 / math.sqrt(20 + (Lb - 50)**2)
    Sc = 1 + 0.045 * Cpb; Sh = 1 + 0.015 * Cpb * T
    Rt = -math.sin(math.radians(2 * dth)) * Rc
    return math.sqrt((dL/Sl)**2 + (dC/Sc)**2 + (dH/Sh)**2 + Rt * (dC/Sc) * (dH/Sh))

MAT = {
 'protan': ((0.152286, 1.052583, -0.204868), (0.114503, 0.786281, 0.099216), (-0.003882, -0.048116, 1.051998)),
 'deutan': ((0.367322, 0.860646, -0.227968), (0.280085, 0.672501, 0.047413), (-0.011820, 0.042940, 0.968881)),
 'tritan': ((1.255528, -0.076749, -0.178779), (-0.078411, 0.930809, 0.147602), (0.004733, 0.691367, 0.303900)),
}
KINDS = ['normal', 'protan', 'deutan', 'tritan']
def lin(v):
    v /= 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
def unlin(v):
    v = min(1.0, max(0.0, v))
    return 255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)
def sim(rgb, kind):
    if kind == 'normal': return list(map(float, rgb))
    l = [lin(c) for c in rgb]
    return [unlin(sum(m * x for m, x in zip(row, l))) for row in MAT[kind]]
EPS, KAP = 216 / 24389, 24389 / 27
def lab(rgb):
    r, g, b = (lin(c) for c in rgb)
    X = (0.4124564*r + 0.3575761*g + 0.1804375*b) / 0.95047
    Y = (0.2126729*r + 0.7151522*g + 0.0721750*b)
    Z = (0.0193339*r + 0.1191920*g + 0.9503041*b) / 1.08883
    f = lambda t: t ** (1/3) if t > EPS else (KAP * t + 16) / 116
    fx, fy, fz = f(X), f(Y), f(Z)
    return (116*fy - 16, 500*(fx - fy), 200*(fy - fz))
def labs(rgb): return [lab(sim(rgb, k)) for k in KINDS]
def dists(a, b): return [de2000(x, y) for x, y in zip(a, b)]
def energy(cols, T):
    L = [labs(c) for c in cols]; e = 0.0
    for i in range(len(L)):
        for j in range(i + 1, len(L)):
            for d in dists(L[i], L[j]):
                if d < T: e += (T - d) ** 2
    return e
def worst(cols):
    L = [labs(c) for c in cols]
    return min((min(dists(L[i], L[j])) for i in range(len(L)) for j in range(i + 1, len(L))), default=math.inf)

cases = json.load(open(sys.argv[1])); out = {}
out['labPairs'] = [de2000(c['a'], c['b']) for c in cases['labPairs']]
out['rgb'] = [{'lab': list(lab(c)), 'sim': {k: sim(c, k) for k in KINDS}} for c in cases['rgb']]
pal = []
for c in cases['palettes']:
    L = [labs(x) for x in c['colors']]; pairs = []
    for p in c['pairs']:
        d = dists(L[p['i']], L[p['j']]); m = min(d)
        pairs.append({'by': d, 'min': m, 'kind': KINDS[d.index(m)], 'bad': m < c['T']})
    pal.append(pairs)
out['palettes'] = pal
out['repairs'] = [{'energy': energy(c['out'], c['T']), 'startEnergy': energy(c['colors'], c['T']), 'worst': worst(c['out'])} for c in cases['repairs']]
gen = []
for c in cases['generates']:
    fx = [labs(x) for x in c.get('fixed', [])]; L = [labs(x) for x in c['out']]; bg = labs(c['bg'])
    refs = [bg] + fx
    m = min([min(dists(l, r)) for l in L for r in refs] + [min(dists(L[i], L[j])) for i in range(len(L)) for j in range(i + 1, len(L))])
    gen.append({'min': m})
out['generates'] = gen
# brute force: the best possible pair of grid colours (n = 2) against a white background, to compare with the greedy answer
v = [round(s * 255 / 11) for s in range(12)]
pool = []
for r in v:
    for g in v:
        for b in v:
            ll = labs((r, g, b))
            if 20 <= ll[0][0] <= 92: pool.append(ll)
wb = labs((255, 255, 255)); dbg = [min(dists(l, wb)) for l in pool]
best = 0.0
order = sorted(range(len(pool)), key=lambda i: -dbg[i])
for ai, i in enumerate(order):
    if dbg[i] <= best: break  # the bg distance bounds the pair's minimum, so nothing further down can win
    for j in order[ai + 1:]:
        if dbg[j] <= best: break
        m = min(dbg[i], dbg[j], min(dists(pool[i], pool[j])))
        if m > best: best = m
out['bruteN2'] = best
json.dump(out, open(sys.argv[2], 'w'))
print('oracle done: %d lab pairs, %d palettes, %d repairs, %d generated; brute-force best n=2 minimum %.3f' % (len(out['labPairs']), len(pal), len(out['repairs']), len(gen), best))
