"""Independent oracle for the double pendulum.
Different formulation from the engine: Hamiltonian (angles + canonical momenta), RK4 with a much smaller step,
own flip-time detector. Writes oracle.json, which the Node tests compare against.
Usage: python3 oracle.py   (about 30 s)"""
import json, math, random
G = 9.81

def rhs(q1, q2, p1, p2):
    d = q1 - q2; c = math.cos(d); s = math.sin(d)
    D = 2 - c * c
    N = p1 * p1 + 2 * p2 * p2 - 2 * p1 * p2 * c
    dN = 2 * p1 * p2 * s
    dD = 2 * c * s
    dHd = (dN * D - N * dD) / (2 * D * D)
    return ((p1 - p2 * c) / D, (2 * p2 - p1 * c) / D,
            -dHd - 2 * G * math.sin(q1), dHd - G * math.sin(q2))

def rk4(y, h):
    a = rhs(*y)
    b = rhs(*[y[i] + .5 * h * a[i] for i in range(4)])
    c = rhs(*[y[i] + .5 * h * b[i] for i in range(4)])
    d = rhs(*[y[i] + h * c[i] for i in range(4)])
    return [y[i] + h / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) for i in range(4)]

def to_h(t1, t2, w1, w2):
    c = math.cos(t1 - t2)
    return [t1, t2, 2 * w1 + w2 * c, w2 + w1 * c]

def from_h(y):
    q1, q2, p1, p2 = y
    c = math.cos(q1 - q2); D = 2 - c * c
    return [q1, q2, (p1 - p2 * c) / D, (2 * p2 - p1 * c) / D]

def hamiltonian(y):
    q1, q2, p1, p2 = y
    c = math.cos(q1 - q2); D = 2 - c * c
    return (p1 * p1 + 2 * p2 * p2 - 2 * p1 * p2 * c) / (2 * D) - 2 * G * math.cos(q1) - G * math.cos(q2)

def run(state, T, h):
    y = to_h(*state); n = round(T / h)
    for _ in range(n): y = rk4(y, h)
    return from_h(y)

def flip(t1, t2, tmax, h):
    y = to_h(t1, t2, 0, 0); n = round(tmax / h)
    for i in range(n):
        y = rk4(y, h)
        if abs(y[0]) > math.pi or abs(y[1]) > math.pi: return (i + 1) * h
    return None

def wrap(a):
    return (a + math.pi) % (2 * math.pi) - math.pi

def sep(a, b):
    return math.sqrt(wrap(a[0]-b[0])**2 + wrap(a[1]-b[1])**2 + ((a[2]-b[2])**2 + (a[3]-b[3])**2) / G)

rnd = random.Random(20261210)
out = {}
# 1. trajectories at several times, fine step; and a convergence check against a step twice as large.
traj = []; worst_conv = 0
for _ in range(60):
    st = [rnd.uniform(-3, 3), rnd.uniform(-3, 3), rnd.uniform(-2, 2), rnd.uniform(-2, 2)]
    T = rnd.choice([0.5, 1.0, 2.0])
    a = run(st, T, 2e-4); b = run(st, T, 4e-4)
    worst_conv = max(worst_conv, max(abs(a[i] - b[i]) for i in range(4)))
    traj.append({"state": st, "T": T, "end": a, "H0": hamiltonian(to_h(*st)), "H1": hamiltonian(to_h(*a))})
out["traj"] = traj; out["oracle_step_convergence"] = worst_conv
# 2. pair separation growth (the 'butterfly')
pairs = []
for _ in range(20):
    st = [rnd.uniform(-2.5, 2.5), rnd.uniform(-2.5, 2.5), 0, 0]
    eps = 1e-6
    st2 = [st[0] + eps, st[1], 0, 0]
    T = 3.0
    pairs.append({"a": st, "b": st2, "T": T, "sep": sep(run(st, T, 2e-4), run(st2, T, 2e-4))})
out["pairs"] = pairs
# 3. flip-time map, 24 x 24 over [-pi, pi]^2 (cell centres), tmax 8
N = 24; tmax = 8.0; grid = []
for j in range(N):
    for i in range(N):
        t1 = -math.pi + (i + .5) * 2 * math.pi / N; t2 = -math.pi + (j + .5) * 2 * math.pi / N
        grid.append({"t1": t1, "t2": t2, "flip": flip(t1, t2, tmax, 5e-4)})
out["map"] = {"N": N, "tmax": tmax, "cells": grid}
# 4. small-angle period: normal-mode frequencies w^2 = g(2 +- sqrt2) from the linearised Hamiltonian, by FFT-free zero crossing
modes = []
for sign in (+1, -1):
    # eigenvector of the linearised system: for w^2 = g(2 + s*sqrt2), theta2/theta1 = -s*sqrt2 ... (from det) -> derive numerically instead
    pass
# numeric: start tiny at slow-mode shape and measure period by zero crossings
def period(r):
    st = [1e-3, 1e-3 * r, 0, 0]; y = to_h(*st); h = 1e-4; t = 0; prev = y[0]; zs = []
    while len(zs) < 3 and t < 20:
        y = rk4(y, h); t += h
        if prev > 0 >= y[0]: zs.append(t)
        prev = y[0]
    return zs[2] - zs[1]
# linear modes: M a = -K x with M=[[2,1],[1,1]], K=diag(2g,g). eigen: det(K - w^2 M)=0
# (2g-2w2)(g-w2) - w2^2 = 0 -> w2^2 - 4 g w2 + 2 g^2 = 0 -> w2 = g(2 +- sqrt2); shape x2/x1 = (2g-2w2)/w2
for s in (-1, +1):
    w2 = G * (2 + s * math.sqrt(2)); r = (2 * G - 2 * w2) / w2
    modes.append({"ratio": r, "period": 2 * math.pi / math.sqrt(w2), "measured": period(r)})
out["modes"] = modes
# 5. the page's growth readout: replay the page's sampling (60 pendulums, gap 1e-6, start 2.4/2.0, every 0.05 s to 6 s)
gap = 1e-6; n = 60; t1, t2 = 2.4, 2.0
ya = to_h(t1 - gap * (n - 1) / 2, t2, 0, 0); yb = to_h(t1 + gap * (n - 1) / 2, t2, 0, 0)
ts = []; ss = []; h = 5e-4
for k in range(1, 121):
    for _ in range(100): ya = rk4(ya, h); yb = rk4(yb, h)
    ts.append(k * 0.05); ss.append(sep(from_h(ya), from_h(yb)))
lo, hi = gap * (n - 1) * 1.5, 0.05
pts = [(t, math.log(v)) for t, v in zip(ts, ss) if lo < v < hi]
m = len(pts); sx = sum(p[0] for p in pts); sy = sum(p[1] for p in pts); sxx = sum(p[0]**2 for p in pts); sxy = sum(p[0] * p[1] for p in pts)
out["lyap"] = {"slope": (m * sxy - sx * sy) / (m * sxx - sx * sx), "points": m, "final_sep": ss[-1]}
json.dump(out, open(__import__("os").path.join(__import__("os").path.dirname(__import__("os").path.abspath(__file__)), "oracle.json"), "w"), separators=(",", ":"))
print("traj", len(traj), "conv", worst_conv, "pairs", len(pairs), "map flips", sum(1 for c in grid if c["flip"] is not None), "of", len(grid))
print("modes", modes)
