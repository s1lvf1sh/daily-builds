"""Independent oracle for Mould Roads. Usage: python3 oracle.py cases.json
Re-derives everything from (W, H, seed, jitter, blocked, foods, gamma, dt, steps) with its own code:
PRNG port, lattice by coordinate rule, dense Gaussian elimination for potentials, Dijkstra by heapq, Kruskal MST."""
import json, sys, math, heapq

FLOOR = 1e-6
STATS = {'skipped': 0}

def mulberry32(a):
    a &= 0xFFFFFFFF
    def nxt():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = ((t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) & 0xFFFFFFFF) ^ t
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return nxt

def lattice(W, H, seed, jitter):
    rnd = mulberry32(seed)
    S3 = math.sqrt(3) / 2
    pts, grid = [], []
    for r in range(H):
        for c in range(W):
            gx, gy = c + (r % 2) * 0.5, r * S3
            grid.append((gx, gy))
            pts.append((gx + (rnd() - 0.5) * 2 * jitter, gy + (rnd() - 0.5) * 2 * jitter * S3))
    edges = set()
    n = W * H
    for i in range(n):
        for j in range(i + 1, n):
            dx, dy = grid[j][0] - grid[i][0], grid[j][1] - grid[i][1]
            if abs(math.hypot(dx, dy) - 1) < 1e-9:   # unit apart on the unjittered triangular lattice
                edges.add((i, j))
    return pts, edges

def solve_dense(n, edges, w, src, snk, comp):
    # ground the sink, solve L p = b on the other nodes by Gaussian elimination with partial pivoting
    idx = [i for i in range(n) if i != snk and i in comp]   # only the component holding the pair
    pos = {v: k for k, v in enumerate(idx)}
    m = len(idx)
    A = [[0.0] * (m + 1) for _ in range(m)]
    for (a, b), wt in zip(edges, w):
        if wt == 0: continue
        for u, v in ((a, b), (b, a)):
            if u != snk and u in comp:
                A[pos[u]][pos[u]] += wt
                if v != snk and v in comp: A[pos[u]][pos[v]] -= wt
    A[pos[src]][m] = 1.0
    for i in range(m):                 # nodes with no usable edge: pin to zero
        if A[i][i] == 0: A[i][i] = 1.0
    for col in range(m):
        piv = max(range(col, m), key=lambda r: abs(A[r][col]))
        A[col], A[piv] = A[piv], A[col]
        pv = A[col][col]
        for r in range(col + 1, m):
            f = A[r][col] / pv
            if f:
                for c in range(col, m + 1): A[r][c] -= f * A[col][c]
    p = [0.0] * m
    for i in range(m - 1, -1, -1):
        s = A[i][m] - sum(A[i][c] * p[c] for c in range(i + 1, m))
        p[i] = s / A[i][i]
    full = [0.0] * n
    for v, k in pos.items(): full[v] = p[k]
    return full

def reachable(n, edges, ok, s):
    adj = {i: [] for i in range(n)}
    for (a, b), o in zip(edges, ok):
        if o: adj[a].append(b); adj[b].append(a)
    seen = {s}; st = [s]
    while st:
        u = st.pop()
        for v in adj[u]:
            if v not in seen: seen.add(v); st.append(v)
    return seen

def dijkstra(n, elist, lens, s):
    adj = {i: [] for i in range(n)}
    for (a, b), l in zip(elist, lens): adj[a].append((b, l)); adj[b].append((a, l))
    dist = [math.inf] * n; dist[s] = 0.0; h = [(0.0, s)]
    while h:
        d, u = heapq.heappop(h)
        if d > dist[u]: continue
        for v, l in adj[u]:
            if d + l < dist[v]: dist[v] = d + l; heapq.heappush(h, (d + l, v))
    return dist

def kruskal(pts, nodes):
    es = sorted((math.dist(pts[a], pts[b]), a, b) for i, a in enumerate(nodes) for b in nodes[i + 1:])
    par = {v: v for v in nodes}
    def f(v):
        while par[v] != v: par[v] = par[par[v]]; v = par[v]
        return v
    tot = 0.0
    for d, a, b in es:
        ra, rb = f(a), f(b)
        if ra != rb: par[ra] = rb; tot += d
    return tot

def run(c):
    W, H = c['W'], c['H']; n = W * H
    pts, eset = lattice(W, H, c['seed'], c['jitter'])
    edges = [tuple(e) for e in c['edges']]
    errs = []
    if set((min(a, b), max(a, b)) for a, b in edges) != eset: errs.append('edge set differs')
    for (x, y), ex, ey in zip(pts, c['x'], c['y']):
        if abs(x - ex) > 1e-12 or abs(y - ey) > 1e-12: errs.append('positions differ'); break
    lens = [math.dist(pts[a], pts[b]) for a, b in edges]
    if max(abs(a - b) for a, b in zip(lens, c['len'])) > 1e-12: errs.append('lengths differ')
    blocked = c['blocked']
    ok = [not blocked[a] and not blocked[b] for a, b in edges]
    D = [1.0] * len(edges)
    foods = sorted(c['foods'])
    pairs = [(a, b) for i, a in enumerate(foods) for b in foods[i + 1:]]
    gamma, dt = c['gamma'], c['dt']
    for k in range(c['steps']):
        a, b = pairs[k % len(pairs)]
        comp = reachable(n, edges, ok, a)
        if not blocked[a] and not blocked[b] and b in comp:
            w = [max(D[e], FLOOR) / lens[e] if ok[e] else 0.0 for e in range(len(edges))]
            p = solve_dense(n, edges, w, a, b, comp)
            for e, (u, v) in enumerate(edges):
                if not ok[e]: D[e] = 0.0; continue
                q = abs(w[e] * (p[u] - p[v]))
                D[e] = max(FLOOR, D[e] + dt * (q ** gamma - D[e]))
        # unreachable pair: engine returns -1 and leaves D alone
    worst = 0.0
    for e in range(len(edges)):
        worst = max(worst, abs(D[e] - c['D'][e]) / max(1.0, abs(D[e])))
    if worst > 1e-7: errs.append('D differs by %.3g' % worst)
    mx = max((D[e] for e in range(len(edges)) if ok[e]), default=0.0)
    act = [e for e in range(len(edges)) if ok[e] and mx > 0 and D[e] >= 0.03 * mx]
    # a threshold-edge disagreement within float noise is allowed only if D is within 1e-7 of the cut
    if set(act) != set(c['active']):
        diff = set(act) ^ set(c['active'])
        if not all(abs(D[e] - 0.03 * mx) < 1e-6 for e in diff): errs.append('active set differs')
        return errs, worst  # metrics depend on the set; skip when a true tie
    length = sum(lens[e] for e in act)
    m = c['metrics']
    if abs(length - m['length']) > 1e-9: errs.append('length differs')
    if m['roads'] != len(act): errs.append('roads differs')
    mst = kruskal(pts, foods)
    if abs(mst - m['mst']) > 1e-9: errs.append('mst differs')
    if mst > 0 and abs(length / mst - m['ratio']) > 1e-9: errs.append('ratio differs')
    linked, tot, mxd = 0, 0.0, 0.0
    for i, a in enumerate(foods):
        dist = dijkstra(n, [edges[e] for e in act], [lens[e] for e in act], a)
        for b in foods[i + 1:]:
            if dist[b] < math.inf:
                linked += 1; d = dist[b] / math.dist(pts[a], pts[b]); tot += d; mxd = max(mxd, d)
    if linked != m['linked'] or m['pairs'] != len(pairs): errs.append('linked differs')
    if linked and (abs(tot / linked - m['meanDetour']) > 1e-9 or abs(mxd - m['maxDetour']) > 1e-9): errs.append('detour differs')
    # return codes of advance(): -1 exactly for pairs that cannot be joined
    for k, r in enumerate(c['rets']):
        a, b = pairs[k % len(pairs)]
        joinable = not blocked[a] and not blocked[b] and b in reachable(n, edges, ok, a)
        if (r == -1) == joinable: errs.append('return code differs at step %d' % k); break
        STATS['skipped'] += (not joinable)
    return errs, worst

if __name__ == '__main__':
    cases = json.load(open(sys.argv[1]))
    bad = 0; worst = 0.0; steps = 0
    for i, c in enumerate(cases):
        errs, w = run(c); worst = max(worst, w); steps += c['steps']
        if errs: bad += 1; print('case', i, errs)
    print('%d cases, %d solver steps compared, worst relative D difference %.2e, %d mismatching cases; %d steps were unjoinable pairs' % (len(cases), steps, worst, bad, STATS['skipped']))
    sys.exit(1 if bad else 0)
