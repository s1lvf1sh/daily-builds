"""Independent oracle for Curie Dish. Own code: re-implements the PRNG and the Metropolis sweep and replays every
trajectory bit for bit; enumerates small grids with its own neighbour lists; computes Onsager's results with
numerical integration (Simpson) instead of the engine's arithmetic-geometric mean; finds Tc by bisection.
Usage: python3 test/oracle.py test/cases.json"""
import json, math, sys

M32 = 0xFFFFFFFF
def imul(a, b): return (a * b) & M32
def mulberry32(seed):
    st = [seed & M32]
    def rnd():
        st[0] = (st[0] + 0x6D2B79F5) & M32
        t = st[0]
        t = imul(t ^ (t >> 15), t | 1)
        t = (t ^ ((t + imul(t ^ (t >> 7), t | 61)) & M32)) & M32
        return ((t ^ (t >> 14)) & M32) / 4294967296
    return rnd

def neighbours(L):
    nb = []
    for i in range(L * L):
        x, y = i % L, i // L
        nb.append([y * L + (x - 1) % L, y * L + (x + 1) % L, ((y - 1) % L) * L + x, ((y + 1) % L) * L + x])
    return nb

def energy(s, L, h, nb):
    # each bond once via neighbour list: sum over all sites and all 4 neighbours, halved
    e = sum(s[i] * s[j] for i in range(L * L) for j in nb[i]) / 2
    return -e - h * sum(s)

def sweep(s, L, T, h, rnd, nb):
    n = L * L; acc = 0
    for _ in range(n):
        i = int(rnd() * n)
        dE = 2 * s[i] * (sum(s[j] for j in nb[i]) + h)
        if dE <= 0 or (T > 0 and rnd() < math.exp(-dE / T)):
            s[i] = -s[i]; acc += 1
    return acc

def exact(L, T, h):
    nb = neighbours(L); n = L * L
    # enumerate every state; energy by neighbour list (independent of the engine's right/down count)
    e0 = -2 * n - abs(h) * n
    Z = E1 = E2 = M1 = Ma = 0.0
    for st in range(1 << n):
        s = [1 if (st >> i) & 1 else -1 for i in range(n)]
        E = energy(s, L, h, nb); m = sum(s) / n
        w = math.exp(-(E - e0) / T)
        Z += w; E1 += w * E; E2 += w * E * E; M1 += w * m; Ma += w * abs(m)
    return dict(e=E1 / Z / n, m=M1 / Z, absM=Ma / Z, cv=(E2 / Z - (E1 / Z) ** 2) / (T * T * n))

def K(k, N=2000):  # complete elliptic integral by Simpson on [0, pi/2]
    f = lambda t: 1 / math.sqrt(1 - (k * math.sin(t)) ** 2)
    h = (math.pi / 2) / N
    s = f(0) + f(math.pi / 2) + sum((4 if i % 2 else 2) * f(i * h) for i in range(1, N))
    return s * h / 3

def onsager_e(T):
    b = 1 / T; k = 2 * math.sinh(2 * b) / math.cosh(2 * b) ** 2
    th = math.tanh(2 * b)
    return -(1 / math.tanh(2 * b)) * (1 + (2 / math.pi) * (2 * th * th - 1) * K(min(k, 1 - 1e-12)))

def onsager_m(T, tc):
    if T >= tc: return 0.0
    return (1 - math.sinh(2 / T) ** -4) ** 0.125

def main():
    d = json.load(open(sys.argv[1]))
    bad = 0
    # Tc by bisection of sinh(2/T) = 1
    lo, hi = 1.0, 4.0
    for _ in range(100):
        mid = (lo + hi) / 2
        if math.sinh(2 / mid) > 1: lo = mid
        else: hi = mid
    tc = lo
    if abs(tc - d['tc']) > 1e-9: print('FAIL Tc', tc, d['tc']); bad += 1
    nbs = {}
    for r in d['runs']:
        L = r['L']; nb = nbs.setdefault(L, neighbours(L))
        rnd = mulberry32(r['seed'])
        s = [1 if rnd() < 0.5 else -1 for _ in range(L * L)]
        if ''.join('+' if v > 0 else '-' for v in s) != r['start']: print('FAIL start', r['L'], r['seed']); bad += 1; continue
        acc = sum(sweep(s, L, r['T'], r['h'], rnd, nb) for _ in range(r['sweeps']))
        end = ''.join('+' if v > 0 else '-' for v in s)
        ok = end == r['end'] and acc == r['acc'] and abs(energy(s, L, r['h'], nb) - r['energy']) < 1e-9 and abs(sum(s) / (L * L) - r['m']) < 1e-12 and rnd() == r['next']
        if not ok: print('FAIL run', L, r['T'], r['h'], r['seed'], acc, r['acc']); bad += 1
    for x in d['exact']:
        o = exact(x['L'], x['T'], x['h'])
        for k in ('e', 'm', 'absM', 'cv'):
            if abs(o[k] - x[k]) > 1e-9 * max(1, abs(o[k])): print('FAIL exact', x['L'], x['T'], x['h'], k, o[k], x[k]); bad += 1
    for x in d['onsager']:
        if abs(onsager_m(x['T'], tc) - x['m']) > 1e-9: print('FAIL onsager m', x['T']); bad += 1
        if abs(onsager_e(x['T']) - x['e']) > 1e-8: print('FAIL onsager e', x['T'], onsager_e(x['T']), x['e']); bad += 1
    # a physical cross-check of the oracle itself: energy per spin from d(ln Z)/d(beta) on the 4x4 agrees with exact e
    for T in (1.5, 3.0):
        eps = 1e-5
        lnz = lambda t: math.log(sum(math.exp(-energy([1 if (st >> i) & 1 else -1 for i in range(16)], 4, 0, neighbours(4)) / t) for st in range(1 << 16)))
        # e = -d ln Z / d beta / n
        db = (lnz(1 / (1 / T + eps)) - lnz(1 / (1 / T - eps))) / (2 * eps)
        if abs(-db / 16 - exact(4, T, 0)['e']) > 1e-5: print('FAIL derivative identity', T); bad += 1
    print(f"oracle: {len(d['runs'])} trajectories replayed bit for bit, {len(d['exact'])} exact averages, {len(d['onsager'])} Onsager points; {bad} failures")
    sys.exit(1 if bad else 0)
main()
