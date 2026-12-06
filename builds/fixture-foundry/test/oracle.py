"""Independent oracle for Fixture Foundry. Reads cases.json written by the engine, re-checks every claim
with its own code (no shared logic): validity, break counts recomputed from the games, brute-force minimum
breaks, and knockout seeding by simulating a bracket where the better seed always wins."""
import json, sys, itertools
d = json.load(open(sys.argv[1]))
bad = []
def chk(c, m):
    if not c: bad.append(m)

def breaks_from_rounds(n, rounds):
    s = [['-'] * len(rounds) for _ in range(n)]
    for r, games in enumerate(rounds):
        for h, a in games: s[h][r] = 'H'; s[a][r] = 'A'
    b = 0
    for row in s:
        for i in range(1, len(row)):
            if row[i] != '-' and row[i] == row[i - 1]: b += 1
    return b

n_checked = 0
for c in d['rr']:
    n, dbl, rounds, byes = c['n'], c['double'], c['rounds'], c['byes']
    legs = 2 if dbl else 1
    q = (n if n % 2 else n - 1)
    chk(len(rounds) == q * legs, f'{n} rounds count')
    meet = {}
    for r, games in enumerate(rounds):
        played = [t for g in games for t in g]
        chk(len(played) == len(set(played)), f'{n} r{r} team plays twice')
        rest = set(range(n)) - set(played)
        chk(rest == ({byes[r]} if n % 2 else set()), f'{n} r{r} rest set {rest} vs bye {byes[r]}')
        for h, a in games: meet[(h, a)] = meet.get((h, a), 0) + 1
    if dbl:
        chk(len(meet) == n * (n - 1) and all(v == 1 for v in meet.values()), f'{n} double ordered pairs')
    else:
        und = {}
        for (h, a), v in meet.items(): und[frozenset((h, a))] = und.get(frozenset((h, a)), 0) + v
        chk(len(und) == n * (n - 1) // 2 and all(v == 1 for v in und.values()), f'{n} single pairs')
    chk(breaks_from_rounds(n, rounds) == c['breaks'], f'{n} dbl={dbl} breaks mismatch')
    n_checked += 1

# brute-force minimum breaks for a FIXED pairing, over every home/away assignment (2^games)
def min_breaks_fixed(n, rounds):
    games = [(r, h, a) for r, g in enumerate(rounds) for h, a in g]
    best = 10**9
    for mask in range(1 << len(games)):
        rows = [['-'] * len(rounds) for _ in range(n)]
        for i, (r, x, y) in enumerate(games):
            if (mask >> i) & 1: x, y = y, x
            rows[x][r] = 'H'; rows[y][r] = 'A'
        b = 0
        for row in rows:
            for i in range(1, len(row)):
                if row[i] != '-' and row[i] == row[i - 1]: b += 1
        best = min(best, b)
    return best
single = {c['n']: c for c in d['rr'] if not c['double']}
for n in (3, 4, 5, 6):
    c = single[n]
    m = min_breaks_fixed(n, c['rounds'])
    chk(m == c['breaks'], f'brute-force min breaks for the engine pairing n={n}: {m} vs engine {c["breaks"]}')
    print(f'n={n}: engine breaks {c["breaks"]}, brute-force minimum for its pairing {m}')

# n=4: every possible schedule (any order of the 3 perfect matchings, any venues) cannot beat 2 breaks
teams = range(4)
matchings = [((0, 1), (2, 3)), ((0, 2), (1, 3)), ((0, 3), (1, 2))]
best4 = min(min_breaks_fixed(4, [list(m) for m in perm]) for perm in itertools.permutations(matchings))
print('n=4: minimum over every schedule', best4)
chk(best4 == 2 and single[4]['breaks'] == 2, 'n=4 global minimum')

# knockout: simulate with the better (lower) seed always winning
for c in d['ko']:
    n, size = c['n'], c['size']
    chk(size >= n and size // 2 < n, f'ko {n} size')
    slots = [x for m in c['matches'] for x in m]
    seeds = [x for x in slots if x is not None]
    chk(sorted(seeds) == list(range(1, n + 1)), f'ko {n} every seed once')
    chk(len(slots) == size, f'ko {n} slots')
    cur = slots[:]; k = 0; level = size
    while len(cur) > 1:
        nxt = []
        for i in range(0, len(cur), 2):
            a, b = cur[i], cur[i + 1]
            if a is None or b is None: nxt.append(a if b is None else b)
            else:
                if k == 0: chk(a + b == size + 1, f'ko {n} first-round pair {a}+{b}')
                nxt.append(min(a, b))
        cur = nxt; k += 1
        if len(cur) > 1 and n == size:
            pass
    chk(cur == [1], f'ko {n} winner')
    # with all seeds present (n == size) every round's pairs sum to (teams left + 1)
    if n == size:
        cur = slots[:]
        while len(cur) > 1:
            left = len(cur)
            for i in range(0, left, 2): chk(cur[i] + cur[i + 1] == left + 1, f'ko {n} pair sum at {left}')
            cur = [min(cur[i], cur[i + 1]) for i in range(0, left, 2)]
    # byes go to seeds 1..size-n and those seeds are not facing each other's byes twice
    chk(sorted(c['byes']) == list(range(1, size - n + 1)), f'ko {n} byes')
    # seeds 1 and 2 can only meet in the final
    cur = slots[:]; rnd = 0; meet_round = None
    while len(cur) > 1:
        for i in range(0, len(cur), 2):
            if cur[i] is not None and cur[i+1] is not None and {cur[i], cur[i+1]} == {1, 2} and size > 2: meet_round = rnd
        cur = [ (cur[i] if cur[i+1] is None else cur[i+1] if cur[i] is None else min(cur[i], cur[i+1])) for i in range(0, len(cur), 2)]; rnd += 1
    if size > 2: chk(meet_round == rnd - 1, f'ko {n} seeds 1,2 meet in the final')
print(f'{n_checked} round-robin cases, {len(d["ko"])} brackets checked')
if bad:
    print(len(bad), 'FAILURES'); [print(' ', b) for b in bad[:20]]; sys.exit(1)
print('ORACLE OK')
