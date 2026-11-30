# Independent Gray-Scott integrator in plain Python (no numpy, no shared code).
# Reads {"w","h","f","k","du","dv","steps","u":[...],"v":[...]} on stdin, prints the final u and v as JSON.
import json, sys
d = json.load(sys.stdin)
w, h, f, k, du, dv, steps = d['w'], d['h'], d['f'], d['k'], d['du'], d['dv'], d['steps']
u, v = d['u'][:], d['v'][:]
for _ in range(steps):
    nu, nv = [0.0] * (w * h), [0.0] * (w * h)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            L = y * w + (x - 1) % w
            R = y * w + (x + 1) % w
            U = ((y - 1) % h) * w + x
            D = ((y + 1) % h) * w + x
            a, b = u[i], v[i]
            lu = u[L] + u[R] + u[U] + u[D] - 4 * a
            lv = v[L] + v[R] + v[U] + v[D] - 4 * b
            r = a * b * b
            nu[i] = a + (du * lu - r + f * (1 - a))
            t = b + (dv * lv + r - (f + k) * b)
            nv[i] = 0.0 if t < 1e-30 else t
    u, v = nu, nv
json.dump({'u': u, 'v': v}, sys.stdout)
