"""Independent oracle for Ratio Ramp. Shares no code with src/engine.js.
1. Re-computes WCAG contrast of every pair in every engine ramp from the hex strings.
2. Checks published WCAG/OKLab reference values.
3. Brute force over a stride-3 sample of the whole 8-bit sRGB cube: for sampled ramp steps,
   finds the most vivid colour within 1.5 degrees of hue and 0.5% of luminance, and compares
   the engine's chroma with it.
Usage: python3 oracle.py cases.json [--vivid]
"""
import json, math, sys

def lin(v):
    v /= 255.0
    return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

def Y(rgb):
    r, g, b = (lin(x) for x in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b

def con(a, b):
    ya, yb = Y(a), Y(b)
    return (max(ya, yb) + 0.05) / (min(ya, yb) + 0.05)

def hx(s):
    return [int(s[i:i + 2], 16) for i in (1, 3, 5)]

def oklch(rgb):
    r, g, b = (lin(x) for x in rgb)
    # via XYZ D65 then OKLab's published XYZ matrices (a different route from the engine's)
    X = 0.4124564 * r + 0.3575761 * g + 0.1804375 * b
    Yy = 0.2126729 * r + 0.7151522 * g + 0.0721750 * b
    Z = 0.0193339 * r + 0.1191920 * g + 0.9503041 * b
    l = 0.8189330101 * X + 0.3618667424 * Yy - 0.1288597137 * Z
    m = 0.0329845436 * X + 0.9293118715 * Yy + 0.0361456387 * Z
    s = 0.0482003018 * X + 0.2643662691 * Yy + 0.6338517070 * Z
    l, m, s = (math.copysign(abs(t) ** (1 / 3), t) for t in (l, m, s))
    L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s
    a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s
    bb = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    return L, math.hypot(a, bb), math.degrees(math.atan2(bb, a)) % 360

def main():
    cases = json.load(open(sys.argv[1]))
    fails = []
    # reference values
    ref = [(con([0, 0, 0], [255, 255, 255]), 21.0, 1e-9), (con([0x76, 0x76, 0x76], [255, 255, 255]), 4.54, 0.01),
           (con([0x77, 0x77, 0x77], [255, 255, 255]), 4.48, 0.01)]
    for got, want, tol in ref:
        if abs(got - want) > tol: fails.append(('reference', got, want))
    L, C, h = oklch([255, 0, 0])
    if abs(L - 0.628) > 0.002 or abs(C - 0.2577) > 0.002 or abs(h - 29.23) > 0.3: fails.append(('red oklch', L, C, h))
    n = 11; r = 21 ** (1 / (n - 1))
    worst = {}  # distance -> (min ratio of actual/designed, max ratio)
    for cs in cases:
        hexes = cs['hex']
        for i in range(n):
            for j in range(i + 1, n):
                d = j - i
                q = con(hx(hexes[i]), hx(hexes[j])) / r ** d
                lo, hi = worst.get(d, (9, 0)); worst[d] = (min(lo, q), max(hi, q))
    for d, (lo, hi) in sorted(worst.items()):
        print(f'distance {d}: actual/designed contrast in [{lo:.4f}, {hi:.4f}]')
        if lo < 0.985 or hi > 1.015: fails.append(('contrast', d, lo, hi))
    # key claims in plain terms
    m5 = min(con(hx(cs['hex'][i]), hx(cs['hex'][i + 5])) for cs in cases for i in range(6))
    m4 = min(con(hx(cs['hex'][i]), hx(cs['hex'][i + 4])) for cs in cases for i in range(7))
    m7 = min(con(hx(cs['hex'][i]), hx(cs['hex'][i + 7])) for cs in cases for i in range(4))
    print(f'min contrast at distance 4: {m4:.3f} (claim >= 3), 5: {m5:.3f} (claim >= 4.5), 7: {m7:.3f} (claim >= 7)')
    if m4 < 3 or m5 < 4.5 or m7 < 7: fails.append(('claims', m4, m5, m7))
    # ladder is monotone and ends are white and black
    for cs in cases:
        ys = [Y(hx(x)) for x in cs['hex']]
        if cs['hex'][0] != '#ffffff' or cs['hex'][-1] != '#000000' or any(a <= b for a, b in zip(ys, ys[1:])):
            fails.append(('ladder', cs['hue'], cs['chroma']))
    # chroma never exceeds the request
    for cs in cases:
        if max(cs['cOut']) > cs['chroma'] + 0.012: fails.append(('chroma over request', cs['hue'], cs['chroma'], max(cs['cOut'])))
    if '--vivid' in sys.argv:
        vivid(cases, fails)
    print('FAILS' if fails else 'ALL OK', fails[:10])
    sys.exit(1 if fails else 0)

def vivid(cases, fails):
    """Is the engine as vivid as brute force finds? Stride-3 scan of the 8-bit cube."""
    sel = [cs for cs in cases if cs['chroma'] == 0.16 and cs['hue'] % 40 == 0]
    targets = []  # (case idx, step, Yt, hue)
    for ci, cs in enumerate(sel):
        for k in range(2, 9):
            targets.append((ci, k, Y(hx(cs['hex'][k])), cs['hue']))
    best = {(t[0], t[1]): 0.0 for t in targets}
    byhue = {}
    for t in targets: byhue.setdefault(t[3], []).append(t)
    for r in range(0, 256, 3):
        for g in range(0, 256, 3):
            for b in range(0, 256, 3):
                y = Y((r, g, b))
                if y < 0.001 or y > 0.7: continue
                L, C, h = oklch((r, g, b))
                if C < 0.02: continue
                for hh, ts in byhue.items():
                    dh = abs((h - hh + 180) % 360 - 180)
                    if dh > 1.5: continue
                    for (ci, k, yt, _) in ts:
                        if abs(math.log((y + .05) / (yt + .05))) <= 0.005 and C > best[(ci, k)]:
                            best[(ci, k)] = C
    ratios = []
    for (ci, k), bc in best.items():
        if bc == 0: continue
        ratios.append(min(sel[ci]['cOut'][k], 0.16) / min(bc, 0.16))
    if ratios:
        print(f'vividness: engine chroma / best brute-force chroma (capped at request): min {min(ratios):.3f}, mean {sum(ratios)/len(ratios):.3f} over {len(ratios)} cases')
        if min(ratios) < 0.8: fails.append(('vividness', min(ratios)))
    else:
        fails.append(('vividness: no comparable cases',))

main()
