# Independent check of Wobble Tiles. Re-builds every tile outline from the raw state with its own spline code,
# then counts, at many points, how many copies of the tile (placed by its own tiling rules) contain the point.
# Run: node test/gen_cases.mjs && python3 -I test/oracle.py   (writes test/expected.json)
import json, math, os
here = os.path.dirname(os.path.abspath(__file__))
cases = json.load(open(os.path.join(here, 'cases.json')))
SEG = 8
def cr(p0, p1, p2, p3, t):
    return [0.5 * (2*p1[d] + (-p0[d]+p2[d])*t + (2*p0[d]-5*p1[d]+4*p2[d]-p3[d])*t*t + (-p0[d]+3*p1[d]-3*p2[d]+p3[d])*t**3) for d in (0, 1)]
def curve(A, B, offs):
    m = len(offs)
    c = [A] + [[A[0]+(B[0]-A[0])*(k+1)/(m+1)+offs[k][0], A[1]+(B[1]-A[1])*(k+1)/(m+1)+offs[k][1]] for k in range(m)] + [B]
    n = len(c) - 1
    out = []
    for k in range(n):
        for s in range(SEG):
            out.append(cr(c[max(0, k-1)], c[k], c[k+1], c[min(n, k+2)], s / SEG))
    return out  # excludes the last point
def sym(f):  # point-symmetric offsets about the edge midpoint
    return [f[0], f[1], [0, 0], [-f[1][0], -f[1][1]], [-f[0][0], -f[0][1]]]
def tile(cs):
    t, c, e = cs['type'], cs['corners'], cs['edges']
    P = lambda a, b: [a[0]+b[0], a[1]+b[1]]
    if t == 'hex':
        e1, e2, e3 = c
        A = [0, 0]; B = e1; C = P(e1, e2); D = P(C, e3); E = P(e2, e3); F = e3
        out = []
        out += curve(A, B, e[0]); out += curve(B, C, e[1]); out += curve(C, D, e[2])
        def rev(a, b, off):  # polyline from b back to a, excluding a
            full = curve(a, b, off) + [b]
            return full[::-1][:-1]
        out += rev(E, D, e[0]); out += rev(F, E, e[1]); out += rev(A, F, e[2])
        return out
    u, v = c
    P0 = [0, 0]; P1 = u; P2 = P(u, v); P3 = v
    if t == 'para':
        def rev(a, b, off):
            full = curve(a, b, off) + [b]
            return full[::-1][:-1]
        return curve(P0, P1, e[0]) + curve(P1, P2, e[1]) + rev(P3, P2, e[0]) + rev(P0, P3, e[1])
    V = [P0, P1, P2, P3]
    out = []
    for k in range(4): out += curve(V[k], V[(k+1) % 4], sym(e[k]))
    return out
def area(p):
    return sum(p[i][0]*p[(i+1) % len(p)][1] - p[(i+1) % len(p)][0]*p[i][1] for i in range(len(p))) / 2
def orient(a, b, c):
    v = (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    return (v > 0) - (v < 0)
def crossings(p):
    n = len(p); k = 0
    for i in range(n):
        for j in range(i+2, n):
            if i == 0 and j == n-1: continue
            a, b, c, d = p[i], p[(i+1) % n], p[j], p[(j+1) % n]
            if orient(a, b, c)*orient(a, b, d) < 0 and orient(c, d, a)*orient(c, d, b) < 0: k += 1
    return k
def inside(p, x, y):
    c = False; j = len(p)-1
    for i in range(len(p)):
        xi, yi = p[i]; xj, yj = p[j]
        if (yi > y) != (yj > y) and x < (xj-xi)*(y-yi)/(yj-yi)+xi: c = not c
        j = i
    return c
def lattice(cs):
    c = cs['corners']
    if cs['type'] == 'hex': return [c[1][0]+c[2][0], c[1][1]+c[2][1]], [c[0][0]+c[1][0], c[0][1]+c[1][1]]
    return c[0], c[1]
def count(cs, poly, x, y):
    a, b = lattice(cs)
    xs = [q[0] for q in poly]; ys = [q[1] for q in poly]
    det = a[0]*b[1]-a[1]*b[0]
    n = 0
    # try every cell in a generous window; no clever range logic shared with the engine
    for i in range(-9, 10):
        for j in range(-9, 10):
            tx, ty = i*a[0]+j*b[0], i*a[1]+j*b[1]
            if cs['type'] == 'half' and (i+j) % 2 == 1:
                # turn the tile half a turn about the middle of its cell, then move it into cell (i, j)
                cx, cy = (a[0]+b[0])/2, (a[1]+b[1])/2
                lx, ly = 2*cx - (x-tx), 2*cy - (y-ty)
            else:
                lx, ly = x-tx, y-ty
            if min(xs) <= lx <= max(xs) and min(ys) <= ly <= max(ys) and inside(poly, lx, ly): n += 1
    return n
out = []
for cs in cases:
    poly = tile(cs)
    a, b = lattice(cs)
    cnt = [count(cs, poly, x, y) for x, y in cs['points']]
    out.append({'outline': poly, 'area': abs(area(poly)), 'signed_area': area(poly), 'cell': abs(a[0]*b[1]-a[1]*b[0]), 'crossings': crossings(poly), 'counts': cnt})
json.dump(out, open(os.path.join(here, 'expected.json'), 'w'))
simple = [o for o in out if o['crossings'] == 0]
print(len(out), 'cases;', len(simple), 'simple;', sum(len(o['counts']) for o in out), 'points')
print('simple tiles with a point not covered exactly once:', sum(1 for o in simple for c in o['counts'] if c != 1))
bad = [o for o in out if o['crossings'] > 0]
print('crossing tiles with some point not covered once:', sum(1 for o in bad if any(c != 1 for c in o['counts'])), 'of', len(bad))
