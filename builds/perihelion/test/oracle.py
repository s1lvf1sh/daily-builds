"""Independent oracle for Perihelion. Shares no code with src/orbit.js.
Reads a JSON list of cases {level, angle, speed} on stdin and flies each with
classical RK4 at a much smaller step (0.01, versus the engine's 0.02 leapfrog).
Writes, per case: outcome, time, minimum distance to the target, and the
position at t = 1, 2 and 3 (null if the shot ended earlier)."""
import json, math, sys

def bodies(L, t):
    out = [(w['x'], w['y'], w['gm'], w['r']) for w in L['wells']]
    for m in L['moons']:
        w = L['wells'][m['well']]
        om = math.sqrt(w['gm'] / m['a'] ** 3)
        a = m['phase'] + om * t
        out.append((w['x'] + m['a'] * math.cos(a), w['y'] + m['a'] * math.sin(a), m['gm'], m['r']))
    return out

def acc(L, x, y, t):
    e2 = L.get('eps', 0) ** 2
    ax = ay = 0.0
    for bx, by, gm, _ in bodies(L, t):
        dx, dy = bx - x, by - y
        d2 = dx * dx + dy * dy + e2
        k = gm / d2 ** 1.5
        ax += dx * k; ay += dy * k
    return ax, ay

def fly(L, angle, speed, h=0.01):
    x, y = L['start']['x'], L['start']['y']
    vx, vy = math.cos(angle) * speed, math.sin(angle) * speed
    W, H, pad = L['bounds']['w'], L['bounds']['h'], L.get('pad', 20)
    T = L['tmax']; n = int(round(T / h)); t = 0.0
    tx, ty, tr = L['target']['x'], L['target']['y'], L['target']['r']
    mind = 1e9; snaps = {}; res = 'timeout'
    for i in range(n):
        def f(s, tt):
            ax, ay = acc(L, s[0], s[1], tt)
            return (s[2], s[3], ax, ay)
        s = (x, y, vx, vy)
        k1 = f(s, t)
        k2 = f(tuple(s[j] + 0.5 * h * k1[j] for j in range(4)), t + 0.5 * h)
        k3 = f(tuple(s[j] + 0.5 * h * k2[j] for j in range(4)), t + 0.5 * h)
        k4 = f(tuple(s[j] + h * k3[j] for j in range(4)), t + h)
        x, y, vx, vy = (s[j] + h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]) for j in range(4))
        t = (i + 1) * h
        d = math.hypot(x - tx, y - ty)
        mind = min(mind, d)
        for s_ in (1, 2, 3):
            if abs(t - s_) < h / 2: snaps[s_] = (x, y)
        if d <= tr: res = 'hit'; break
        if any(math.hypot(x - bx, y - by) <= r for bx, by, _, r in bodies(L, t)): res = 'crash'; break
        if x < -pad or x > W + pad or y < -pad or y > H + pad: res = 'lost'; break
    return {'result': res, 't': t, 'min': mind, 'snaps': {str(k): snaps.get(k) for k in (1, 2, 3)}}

cases = json.load(sys.stdin)
json.dump([fly(c['level'], c['angle'], c['speed']) for c in cases], sys.stdout)
