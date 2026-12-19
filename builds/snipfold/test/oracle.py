"""Independent oracle for Snipfold. Writes test/cases.json.
It never folds a point: it builds all 2n images of every polygon with complex numbers and asks
whether the pixel centre is inside any image (even-odd per polygon). Pieces come from union-find."""
import json, math, random, os, sys, cmath
HERE = os.path.dirname(os.path.abspath(__file__))
rnd = random.Random(20261219)

def inside(poly, px, py):
    c = False
    j = len(poly) - 1
    for i in range(len(poly)):
        (xi, yi), (xj, yj) = poly[i], poly[j]
        if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
            c = not c
        j = i
    return c

def seg_dist(px, py, a, b):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay
    L = dx * dx + dy * dy
    t = 0 if L == 0 else max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)

def images(poly, n):
    out = []
    for k in range(n):
        rot = cmath.exp(2j * math.pi * k / n)
        out.append([((complex(x, y)) * rot) for x, y in poly])
        out.append([((complex(x, -y)) * rot) for x, y in poly])
    return [[(z.real, z.imag) for z in im] for im in out]

def rand_poly(n):
    a = math.pi / n
    k = rnd.randint(3, 6)
    pts = []
    for _ in range(k):
        r = math.sqrt(rnd.random()) * 1.0
        th = rnd.random() * a
        if rnd.random() < 0.15: th = 0.0
        elif rnd.random() < 0.15: th = a
        pts.append((r * math.cos(th), r * math.sin(th)))
    return pts

def case(N):
    n = rnd.randint(2, 12)
    polys = [rand_poly(n) for _ in range(rnd.randint(0, 4))]
    ims = [(images(p, n)) for p in polys]
    mask = []; amb = []
    for j in range(N):
        for i in range(N):
            x = -1 + (2 * i + 1) / N; y = -1 + (2 * j + 1) / N
            if x * x + y * y > 1: mask.append('0'); amb.append('0'); continue
            cut = False; close = False
            for p, group in zip(polys, ims):
                for im in group:
                    if inside(im, x, y): cut = True
                    for u in range(len(im)):
                        if seg_dist(x, y, im[u], im[u - 1]) < 1e-7: close = True
            mask.append('2' if cut else '1'); amb.append('1' if close else '0')
    # pieces by union-find
    par = list(range(N * N))
    def find(a):
        while par[a] != a:
            par[a] = par[par[a]]; a = par[a]
        return a
    for j in range(N):
        for i in range(N):
            if mask[j * N + i] != '1': continue
            if i + 1 < N and mask[j * N + i + 1] == '1': par[find(j * N + i)] = find(j * N + i + 1)
            if j + 1 < N and mask[(j + 1) * N + i] == '1': par[find(j * N + i)] = find((j + 1) * N + i)
    sizes = {}
    for s in range(N * N):
        if mask[s] == '1': r = find(s); sizes[r] = sizes.get(r, 0) + 1
    disc = sum(1 for m in mask if m != '0')
    minpx = max(1, math.ceil(0.001 * disc))
    big = sum(1 for v in sizes.values() if v >= minpx); specks = len(sizes) - big
    area = lambda p: abs(sum(p[i - 1][0] * p[i][1] - p[i][0] * p[i - 1][1] for i in range(len(p)))) / 2
    return {'n': n, 'N': N, 'polys': polys, 'mask': ''.join(mask), 'amb': ''.join(amb),
            'pieces': big, 'specks': specks, 'disc': disc, 'cut': mask.count('2'), 'areas': [area(p) for p in polys]}

if __name__ == '__main__':
    N = 40; cases = [case(N) for _ in range(int(sys.argv[1]) if len(sys.argv) > 1 else 300)]
    json.dump(cases, open(os.path.join(HERE, 'cases.json'), 'w'))
    print(len(cases), 'cases;', sum(c['pieces'] > 1 for c in cases), 'fall apart;', sum(c['amb'].count('1') for c in cases), 'ambiguous pixels')
