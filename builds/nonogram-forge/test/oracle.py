"""Independent oracle for Nonogram Forge. Shares no code with src/engine.js.

1. Exhaustive classes: enumerate EVERY grid of a small size, group by clue pair. The number of
   grids in a group is, by definition, the number of solutions of that puzzle.
2. Line cases: for random clue/partial-line cases, brute-force all fills and report which cells
   are forced.
Writes oracle-cases.json.
"""
import itertools, json, random, sys

def runs(bits):
    out, r = [], 0
    for v in bits:
        if v: r += 1
        elif r: out.append(r); r = 0
    if r: out.append(r)
    return out

def classes(w, h):
    groups = {}
    for m in range(1 << (w * h)):
        g = [[(m >> (y * w + x)) & 1 for x in range(w)] for y in range(h)]
        rows = tuple(tuple(runs(r)) for r in g)
        cols = tuple(tuple(runs([g[y][x] for y in range(h)])) for x in range(w))
        k = (rows, cols)
        if k in groups: groups[k][0] += 1
        else: groups[k] = [1, m]
    return groups

def class_cases(w, h, cap_unique=400, cap_multi=400, seed=1):
    rnd = random.Random(seed)
    gr = classes(w, h)
    uniq = [(k, v) for k, v in gr.items() if v[0] == 1]
    multi = [(k, v) for k, v in gr.items() if v[0] > 1]
    rnd.shuffle(uniq); rnd.shuffle(multi)
    out = []
    for k, v in uniq[:cap_unique] + multi[:cap_multi]:
        out.append({"w": w, "h": h, "rows": [list(r) for r in k[0]], "cols": [list(c) for c in k[1]],
                    "count": v[0], "mask": v[1]})
    return {"w": w, "h": h, "classes": len(gr), "unique": len(uniq), "multi": len(multi), "cases": out}

def line_cases(n_cases, seed=2):
    rnd = random.Random(seed)
    out = []
    while len(out) < n_cases:
        n = rnd.randint(1, 10)
        truth = [1 if rnd.random() < 0.5 else 0 for _ in range(n)]
        clue = runs(truth) if rnd.random() < 0.85 else runs([1 if rnd.random() < 0.5 else 0 for _ in range(n)])
        known = [t if rnd.random() < rnd.choice([0.0, 0.2, 0.4]) else -1 for t in truth]
        fills = [f for f in itertools.product((0, 1), repeat=n)
                 if runs(f) == clue and all(k == -1 or k == v for k, v in zip(known, f))]
        if not fills:
            out.append({"clue": clue, "line": known, "result": None})
            continue
        res = []
        for i in range(n):
            vals = {f[i] for f in fills}
            res.append(vals.pop() if len(vals) == 1 else -1)
        out.append({"clue": clue, "line": known, "result": res})
    return out

if __name__ == "__main__":
    data = {"sizes": [class_cases(3, 3), class_cases(4, 4), class_cases(5, 4), class_cases(4, 5)],
            "lines": line_cases(3000)}
    with open(sys.argv[1] if len(sys.argv) > 1 else "oracle-cases.json", "w") as f:
        json.dump(data, f, separators=(",", ":"))
    for s in data["sizes"]:
        print(s["w"], s["h"], "classes", s["classes"], "unique", s["unique"], "multi", s["multi"], "cases", len(s["cases"]))
    print("line cases", len(data["lines"]), "contradictions", sum(1 for c in data["lines"] if c["result"] is None))
