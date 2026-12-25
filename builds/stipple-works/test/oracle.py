"""Independent oracle for the stippling engine. Brute force, pure Python, no grid, written from the definitions.
Reads cases.json, writes expected.json. Run: python3 oracle.py"""
import json, math, sys, os

M32 = 0xFFFFFFFF
class Mulberry:
    def __init__(self, seed): self.a = seed & M32
    def __call__(self):
        self.a = (self.a + 0x6D2B79F5) & M32
        t = self.a
        t = ((t ^ (t >> 15)) * (t | 1)) & M32
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & M32)) & M32
        return ((t ^ (t >> 14)) & M32) / 4294967296.0

def luma(rgba, w, h):
    out = []
    for i in range(w * h):
        a = rgba[4*i+3] / 255
        r, g, b = [(rgba[4*i+k] * a + 255 * (1 - a)) / 255 for k in range(3)]
        out.append(0.2126 * r + 0.7152 * g + 0.0722 * b)
    return out

def weights(l, gamma, invert):
    out = []
    for v in l:
        d = v if invert else 1 - v
        d = min(1, max(0, d))
        out.append(0.002 + d ** gamma)
    return out

def init_points(wt, w, h, n, seed):
    rnd = Mulberry(seed); wmax = max(wt); pts = []
    while len(pts) < n:
        x = math.floor(rnd() * w); y = math.floor(rnd() * h)
        if rnd() * wmax <= wt[y * w + x]:
            pts.append([x + rnd(), y + rnd()])
    return pts

def step(pts, wt, w, h):
    n = len(pts); sw = [0.0]*n; sx = [0.0]*n; sy = [0.0]*n; energy = 0.0
    for y in range(h):
        for x in range(w):
            px, py = x + 0.5, y + 0.5
            best, bi = None, -1
            for i, (qx, qy) in enumerate(pts):          # first minimum wins = lowest index on ties
                d = (px - qx) ** 2 + (py - qy) ** 2
                if best is None or d < best: best, bi = d, i
            k = wt[y*w+x]
            sw[bi] += k; sx[bi] += k * px; sy[bi] += k * py; energy += k * best
    new = [[sx[i]/sw[i], sy[i]/sw[i]] if sw[i] > 0 else list(pts[i]) for i in range(n)]
    return new, energy

def main():
    here = os.path.dirname(os.path.abspath(__file__))
    cases = json.load(open(os.path.join(here, 'cases.json')))
    res = []
    for c in cases:
        w, h = c['w'], c['h']
        l = luma(c['rgba'], w, h); wt = weights(l, c['gamma'], c['invert'])
        pts = c['points'] if c['points'] else init_points(wt, w, h, c['n'], c['seed'])
        start = [list(map(float, p)) for p in pts]
        energies, cur = [], start
        for _ in range(c['steps']):
            cur, e = step(cur, wt, w, h); energies.append(e)
        res.append({'luma': l, 'weights': wt, 'start': start, 'energies': energies, 'final': cur})
    json.dump(res, open(os.path.join(here, 'expected.json'), 'w'))
    print(len(res), 'cases written')
main()
