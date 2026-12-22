"""Independent oracle for Prism Path. Reads cases.json, writes expected.json.
Different method from the engine: beam directions are vectors reflected by algebra (not lookup
tables), lighting is a fixed point swept over every (cell, direction) state until nothing
changes (not a depth-first walk), and the solver tries every placement of up to k mirrors
on every empty cell (not only lit ones)."""
import json, itertools, sys
DIRS = [(0, -1), (1, 0), (0, 1), (-1, 0)]  # up right down left (screen coordinates, y down)

def bounce(ch, v):
    dx, dy = v
    return (-dy, -dx) if ch in '/s' else (dy, dx)

def lit_cells(b, d, placed):
    w, h, cells = b['w'], b['h'], b['cells']
    grid = list(cells)
    for k, m in placed.items(): grid[int(k)] = m
    sx, sy = b['source']['x'], b['source']['y']
    # state (x, y, v): the beam has just left cell (x, y) moving along v
    states = {(sx, sy, DIRS[d])}
    lit = set()
    changed = True
    while changed:
        changed = False
        for (x, y, v) in list(states):
            nx, ny = x + v[0], y + v[1]
            if not (0 <= nx < w and 0 <= ny < h): continue
            ch = grid[ny * w + nx]
            if ch in '#S': continue
            lit.add(ny * w + nx)
            outs = [bounce(ch, v)] if ch in '/\\' else [v, bounce(ch, v)] if ch in 'sz' else [v]
            for o in outs:
                if (nx, ny, o) not in states:
                    states.add((nx, ny, o)); changed = True
    return sorted(lit)

def solve(b, d, mx):
    tg = [i for i, ch in enumerate(b['cells']) if ch == 'o']
    empty = [i for i, ch in enumerate(b['cells']) if ch == '.']
    for k in range(mx + 1):
        for combo in itertools.combinations(empty, k):
            for types in itertools.product('/\\', repeat=k):
                pl = {str(c): t for c, t in zip(combo, types)}
                if set(tg) <= set(lit_cells(b, d, pl)): return k
    return None

cases = json.load(open(sys.argv[1]))
out = {'trace': [lit_cells(c['board'], c['dir'], c['placed']) for c in cases['trace']],
       'solve': [solve(c['board'], c['dir'], c['max']) for c in cases['solve']]}
json.dump(out, open(sys.argv[2], 'w'))
from collections import Counter
print('trace', len(out['trace']), 'total lit cells', sum(map(len, out['trace'])), 'solve', Counter(out['solve']))
