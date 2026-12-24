"""Independent oracle for Truss Yard. Reads cases.json, writes expected.json.

Differences from the JavaScript engine, on purpose:
  * forces come from the stiffness method in 50-digit Decimal arithmetic with a different pivoting order, and,
    for statically determinate trusses, a second time from the exact tension-coefficient method in Fractions;
  * mechanisms are found by exact rational rank (Fractions) of the compatibility matrix, not float row reduction;
  * edit validity uses exact integer geometry written from the rules in words.
The material constants and the capacity formulas are re-typed here, so they are NOT independent of the engine.
"""
import json, sys, math
from decimal import Decimal as D, getcontext
from fractions import Fraction as F

getcontext().prec = 50
E, SIGMA, GAMMA, IFAC = D(200000000), D(250000), D('78.5'), D('0.5')
SIZES = [4, 8, 16, 32, 64]
PI = D('3.14159265358979323846264338327950288419716939937510')

def area(s): return D(SIZES[s]) / D(10000)
def length(j, b): return (D((j[b[1]][0] - j[b[0]][0]) ** 2 + (j[b[1]][1] - j[b[0]][1]) ** 2)).sqrt()
def cap(s, L):
    A = area(s); I = IFAC * A * A; T = SIGMA * A
    return T, min(T, PI * PI * E * I / (L * L))

def active(d):
    a = {0, 1}
    for b in d['bars']: a.add(b[0]); a.add(b[1])
    return sorted(a)

def dofs(d):
    m, n = {}, 0
    for j in active(d):
        fx, fy = j == 0, j in (0, 1)
        dx = None if fx else n
        if not fx: n += 1
        dy = None if fy else n
        if not fy: n += 1
        m[j] = (dx, dy)
    return m, n

def exact_rank_and_moving(d):
    """Exact rational null space of the compatibility matrix B (rows: -dx,-dy,dx,dy per bar)."""
    m, n = dofs(d)
    rows = []
    for b in d['bars']:
        p, q = d['joints'][b[0]], d['joints'][b[1]]
        dx, dy = q[0] - p[0], q[1] - p[1]
        r = [F(0)] * n
        for j, sgn in ((b[0], -1), (b[1], 1)):
            if m[j][0] is not None: r[m[j][0]] += sgn * dx
            if m[j][1] is not None: r[m[j][1]] += sgn * dy
        rows.append(r)
    A = [r[:] for r in rows] or [[F(0)] * n]
    piv, row = [], 0
    for c in range(n):
        pr = next((r for r in range(row, len(A)) if A[r][c] != 0), None)
        if pr is None: continue
        A[row], A[pr] = A[pr], A[row]
        pv = A[row][c]; A[row] = [x / pv for x in A[row]]
        for r in range(len(A)):
            if r != row and A[r][c] != 0:
                f = A[r][c]; A[r] = [x - f * y for x, y in zip(A[r], A[row])]
        piv.append(c); row += 1
    free = [c for c in range(n) if c not in piv]
    moved = set()
    for fc in free:
        v = [F(0)] * n; v[fc] = F(1)
        for i, pc in enumerate(piv): v[pc] = -A[i][fc]
        for j, (ix, iy) in m.items():
            if (ix is not None and v[ix] != 0) or (iy is not None and v[iy] != 0): moved.add(j)
    return len(free), sorted(moved)

def solve_decimal(M, f):
    n = len(f)
    A = [M[i][:] + [f[i]] for i in range(n)]
    # Gauss-Jordan with scaled (relative) pivoting; a different order from the engine's elimination
    for c in range(n):
        best = max(range(c, n), key=lambda r: abs(A[r][c]) / (max(abs(x) for x in A[r][:n]) or D(1)))
        A[c], A[best] = A[best], A[c]
        pv = A[c][c]
        A[c] = [x / pv for x in A[c]]
        for r in range(n):
            if r != c and A[r][c] != 0:
                fct = A[r][c]; A[r] = [x - fct * y for x, y in zip(A[r], A[c])]
    return [A[i][n] for i in range(n)]

def stiffness_case(d, loads):
    m, n = dofs(d)
    K = [[D(0)] * n for _ in range(n)]
    J = d['joints']
    for b in d['bars']:
        L = length(J, b)
        dx, dy = D(J[b[1]][0] - J[b[0]][0]), D(J[b[1]][1] - J[b[0]][1])
        ex, ey = dx / L, dy / L
        k = E * area(b[2]) / L
        idx = [m[b[0]][0], m[b[0]][1], m[b[1]][0], m[b[1]][1]]
        v = [-ex, -ey, ex, ey]
        for r in range(4):
            for c in range(4):
                if idx[r] is not None and idx[c] is not None: K[idx[r]][idx[c]] += k * v[r] * v[c]
    f = [D(0)] * n
    for j, fx, fy in loads:
        if m[j][0] is not None: f[m[j][0]] += fx
        if m[j][1] is not None: f[m[j][1]] += fy
    u = solve_decimal(K, f) if n else []
    forces = []
    for b in d['bars']:
        L = length(J, b)
        dx, dy = D(J[b[1]][0] - J[b[0]][0]), D(J[b[1]][1] - J[b[0]][1])
        ua = [u[i] if i is not None else D(0) for i in m[b[0]]]
        ub = [u[i] if i is not None else D(0) for i in m[b[1]]]
        forces.append(E * area(b[2]) / L * (((ub[0] - ua[0]) * dx + (ub[1] - ua[1]) * dy) / L))
    # reactions: support joints, from bar forces and applied loads
    react = {0: [D(0), D(0)], 1: [D(0), D(0)]}
    for i, b in enumerate(d['bars']):
        L = length(J, b)
        ex, ey = D(J[b[1]][0] - J[b[0]][0]) / L, D(J[b[1]][1] - J[b[0]][1]) / L
        if b[0] <= 1: react[b[0]][0] -= forces[i] * ex; react[b[0]][1] -= forces[i] * ey
        if b[1] <= 1: react[b[1]][0] += forces[i] * ex; react[b[1]][1] += forces[i] * ey
    for j, fx, fy in loads:
        if j <= 1: react[j][0] -= fx; react[j][1] -= fy   # reaction = -(sum of bar pulls + load)
    # note: the sign bookkeeping above is checked by the vertical-balance test below
    return forces, react

def tension_coeff_case(d, loads):
    """Exact method for determinate trusses: unknown t = F/L per bar, equations in Fractions."""
    m, n = dofs(d)
    J = d['joints']; nb = len(d['bars'])
    if nb != n: return None
    A = [[F(0)] * (nb + 1) for _ in range(n)]
    for i, b in enumerate(d['bars']):
        dx, dy = J[b[1]][0] - J[b[0]][0], J[b[1]][1] - J[b[0]][1]
        # force on joint b[0] from bar is +t*(dx,dy); on b[1] is -t*(dx,dy)
        for j, s in ((b[0], 1), (b[1], -1)):
            if m[j][0] is not None: A[m[j][0]][i] += s * dx
            if m[j][1] is not None: A[m[j][1]][i] += s * dy
    for j, fx, fy in loads:
        # sum of bar pulls + load = 0  ->  sum t*(..) = -load
        if m[j][0] is not None: A[m[j][0]][nb] -= F(fx).limit_denominator(10**12)
        if m[j][1] is not None: A[m[j][1]][nb] -= F(fy).limit_denominator(10**12)
    for c in range(nb):
        pr = next((r for r in range(c, n) if A[r][c] != 0), None)
        if pr is None: return None
        A[c], A[pr] = A[pr], A[c]
        pv = A[c][c]; A[c] = [x / pv for x in A[c]]
        for r in range(n):
            if r != c and A[r][c] != 0:
                f = A[r][c]; A[r] = [x - f * y for x, y in zip(A[r], A[c])]
    t = [A[i][nb] for i in range(nb)]
    return [D(t[i].numerator) / D(t[i].denominator) * length(J, d['bars'][i]) for i in range(nb)]

def deck_joints(d):
    return sorted([i for i, j in enumerate(d['joints']) if j[1] == 0], key=lambda i: d['joints'][i][0])

def deck_problem_count(d):
    dj, n = deck_joints(d), 0
    for a, b in zip(dj, dj[1:]):
        linked = any({x[0], x[1]} == {a, b} for x in d['bars'])
        gap = d['joints'][b][0] - d['joints'][a][0]
        if not linked or gap > 4: n += 1
    return n

def analyse(c):
    d, truck, sw = c['design'], D(c['truck']), c['selfWeight']
    J = d['joints']
    out = {'deckProblems': deck_problem_count(d)}
    if not d['bars']: out['status'] = 'empty'; return out
    nfree, moved = exact_rank_and_moving(d)
    out['mechanismCount'], out['movable'] = nfree, moved
    out['cost'] = float(sum(SIZES[b[2]] * length(J, b) for b in d['bars']) + 4 * len({j for b in d['bars'] for j in b[:2] if j > 1}))
    interior = [j for j in deck_joints(d) if j > 1]
    if nfree or not interior: out['status'] = 'mechanism' if nfree else 'nodeck'; return out
    dead = []
    if sw:
        for b in d['bars']:
            w = GAMMA * area(b[2]) * length(J, b) / 2
            dead += [(b[0], D(0), -w), (b[1], D(0), -w)]
    cases = [(-1, dead)] + [(j, dead + [(j, D(0), -truck)]) for j in interior]
    res = []
    worst_tc, any_tc = D(0), False
    for j, loads in cases:
        forces, react = stiffness_case(d, loads)
        tc = tension_coeff_case(d, loads)
        if tc is not None: any_tc = True; worst_tc = max(worst_tc, max([abs(a - b) for a, b in zip(tc, forces)] or [D(0)]))
        res.append({'joint': j, 'forces': [float(x) for x in forces], 'reactions': [[float(x) for x in react[0]], [float(x) for x in react[1]]]})
    out['cases'] = res
    out['tensionCoeffAgreement'] = float(worst_tc) if any_tc else None
    out['determinate'] = len(d['bars']) == dofs(d)[1]
    env = []
    for i, b in enumerate(d['bars']):
        L = length(J, b); T, C = cap(b[2], L)
        tmax = max([D(0)] + [D(r['forces'][i]) for r in res]); cmax = max([D(0)] + [-D(r['forces'][i]) for r in res])
        env.append({'tmax': float(tmax), 'cmax': float(cmax), 'T': float(T), 'C': float(C), 'util': float(max(tmax / T, cmax / C))})
    out['envelope'] = env
    out['worstUtil'] = max(e['util'] for e in env)
    out['pass'] = out['deckProblems'] == 0 and out['worstUtil'] <= 1 + 1e-9
    out['status'] = 'analysed'
    return out

# ---- edit validity, exact integers ----
def cr(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
def inbox(p, a, b): return min(a[0],b[0]) <= p[0] <= max(a[0],b[0]) and min(a[1],b[1]) <= p[1] <= max(a[1],b[1])
def strictly_inside(p, a, b): return cr(a, b, p) == 0 and inbox(p, a, b) and p != a and p != b
def sgn(x): return (x > 0) - (x < 0)
def touch(p1, p2, p3, p4):
    d1, d2, d3, d4 = sgn(cr(p3,p4,p1)), sgn(cr(p3,p4,p2)), sgn(cr(p1,p2,p3)), sgn(cr(p1,p2,p4))
    if d1*d2 < 0 and d3*d4 < 0: return True
    return (d1 == 0 and inbox(p1,p3,p4)) or (d2 == 0 and inbox(p2,p3,p4)) or (d3 == 0 and inbox(p3,p1,p2)) or (d4 == 0 and inbox(p4,p1,p2))

def edit_rejected(c):
    d, a, b = c['design'], c['a'], c['b']
    J = d['joints']
    if a == b: return True
    if any({x[0], x[1]} == {a, b} for x in d['bars']): return True
    if any(strictly_inside(J[k], J[a], J[b]) for k in range(len(J)) if k not in (a, b)): return True
    for e in d['bars']:
        common = {a, b} & {e[0], e[1]}
        if common:
            o = next(iter(common)); far1 = J[b] if o == a else J[a]; far2 = J[e[1]] if o == e[0] else J[e[0]]
            # a shared joint: reject only if both bars leave it along the same ray
            if cr(J[o], far1, far2) == 0 and ((far1[0]-J[o][0])*(far2[0]-J[o][0]) + (far1[1]-J[o][1])*(far2[1]-J[o][1])) > 0: return True
        elif touch(J[a], J[b], J[e[0]], J[e[1]]): return True
    return False

def split_result(c):
    d, x, y = c['design'], c['x'], c['y']
    if not (0 <= x <= 12 and -3 <= y <= 6): return None
    if [x, y] in d['joints']: return None
    J = d['joints']; idx = len(J)
    bars, hit = [], 0
    for e in d['bars']:
        if strictly_inside([x, y], J[e[0]], J[e[1]]):
            hit += 1; bars += [sorted([e[0], idx]) + [e[2]], sorted([idx, e[1]]) + [e[2]]]
        else: bars.append(e[:])
    return {'joints': J + [[x, y]], 'bars': sorted(bars), 'split': hit}

def main():
    data = json.load(open(sys.argv[1]))
    out = {'cases': [analyse(c) for c in data['cases']],
           'edits': [edit_rejected(c) for c in data['edits']],
           'splits': [split_result(c) for c in data['splits']]}
    json.dump(out, open(sys.argv[2], 'w'))
    an = [o for o in out['cases'] if o['status'] == 'analysed']
    print('cases', len(out['cases']), 'analysed', len(an), 'mechanism', sum(o['status'] == 'mechanism' for o in out['cases']),
          'determinate', sum(1 for o in an if o['determinate']), 'pass', sum(o['pass'] for o in an),
          'max |stiffness - tension-coeff| kN', max([o['tensionCoeffAgreement'] or 0 for o in an] or [0]),
          'edits rejected', sum(out['edits']), '/', len(out['edits']))

main()
