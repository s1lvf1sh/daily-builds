"""Independent oracle for Sorting Bench. Reads cases (JSON list of {n, net}) from argv[1] and prints
answers as JSON. It shares no code with src/net.js and judges networks on whole permutations
(real orderings of 1..n), not on 0/1 inputs, so it also checks the 0-1 principle the engine relies on."""
import itertools, json, sys

def sort_perm(net, p):
    v = list(p); sw = []
    for i, j in net:
        if v[i] > v[j]:
            v[i], v[j] = v[j], v[i]; sw.append(True)
        else:
            sw.append(False)
    return v, sw

def answer(n, net):
    perms = list(itertools.permutations(range(n)))
    unsorted = 0; used = [False] * len(net)
    for p in perms:
        v, sw = sort_perm(net, p)
        if v != sorted(v): unsorted += 1
        for k, s in enumerate(sw):
            if s: used[k] = True
    # failing 0/1 inputs, written out as bit strings the slow way (wire 0 first)
    bad = 0
    for bits in itertools.product([0, 1], repeat=n):
        v = list(bits)
        for i, j in net:
            if v[i] > v[j]: v[i], v[j] = v[j], v[i]
        if v != sorted(v): bad += 1
    # depth = longest chain of comparators that share a wire (dynamic programming over earlier ones)
    best = []
    for k, (a, b) in enumerate(net):
        d = 1
        for m in range(k):
            if set(net[m]) & {a, b}: d = max(d, best[m] + 1)
        best.append(d)
    # best next comparator by 0/1 failure count
    def fails(nt):
        c = 0
        for bits in itertools.product([0, 1], repeat=n):
            v = list(bits)
            for i, j in nt:
                if v[i] > v[j]: v[i], v[j] = v[j], v[i]
            if v != sorted(v): c += 1
        return c
    base = fails(net); nxt = None
    if base:
        cands = [(fails(net + [[a, b]]), a, b) for a in range(n) for b in range(a + 1, n)]
        c, a, b = min(cands)
        nxt = {"comparator": [a, b], "count": c} if c < base else {"comparator": None, "count": base}
    return {"sorts": unsorted == 0, "unsortedPerms": unsorted, "bad01": bad,
            "redundant": [not u for u in used], "depth": max(best) if best else 0,
            "layer": [d - 1 for d in best], "next": nxt}

if __name__ == "__main__":
    cases = json.load(open(sys.argv[1]))
    print(json.dumps([answer(c["n"], c["net"]) for c in cases]))
