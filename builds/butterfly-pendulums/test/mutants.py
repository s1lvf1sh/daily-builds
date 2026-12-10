"""Mutation run: apply one small break at a time to src/engine.js and require the Node tests to fail.
Usage: python3 test/mutants.py   (about 20 s). Engine tests only; the page script is not mutated."""
import subprocess, shutil, os, sys
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
src = os.path.join(root, 'src', 'engine.js'); orig = open(src).read()
M = [
 ("gravity 9.8", "const G = 9.81;", "const G = 9.8;"),
 ("sign of coupling term r1", "const r1 = -w2 * w2 * sn", "const r1 = w2 * w2 * sn"),
 ("sign of coupling term r2", "const r2 = w1 * w1 * sn", "const r2 = -w1 * w1 * sn"),
 ("determinant", "const det = 2 - c * c;", "const det = 2 - c;"),
 ("a1 formula", "out[2] = (r1 - c * r2) / det;", "out[2] = (r1 + c * r2) / det;"),
 ("a2 formula", "out[3] = (2 * r2 - c * r1) / det;", "out[3] = (r2 - c * r1) / det;"),
 ("rk4 weight k2", "k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]", "k1[i] + k2[i] + 2 * k3[i] + k4[i]"),
 ("rk4 k3 midpoint", "tmp[i] = s[i] + 0.5 * h * k2[i];\n    deriv(tmp, k3);", "tmp[i] = s[i] + 0.4 * h * k2[i];\n    deriv(tmp, k3);"),
 ("energy cross term", "s[2] * s[3] * Math.cos(d)", "-s[2] * s[3] * Math.cos(d)"),
 ("energy potential", "- 2 * G * Math.cos(s[0]) - G * Math.cos(s[1])", "- G * Math.cos(s[0]) - G * Math.cos(s[1])"),
 ("advance floor", "Math.ceil(T / dt - 1e-9)", "Math.floor(T / dt - 1e-9)"),
 ("flip threshold", "Math.abs(s[0]) > Math.PI || Math.abs(s[1]) > Math.PI", "Math.abs(s[0]) > 3.0 || Math.abs(s[1]) > 3.0"),
 ("flip only upper arm", "Math.abs(s[0]) > Math.PI || Math.abs(s[1]) > Math.PI", "Math.abs(s[0]) > Math.PI"),
 ("flip time off by one", "return (i + 1) * dt;", "return i * dt;"),
 ("flip never", "return Infinity;\n  }\n\n  // Fan", "return 99;\n  }\n\n  // Fan"),
 ("fan centring", "eps * (i - (n - 1) / 2)", "eps * (i - n / 2)"),
 ("fan lower angle", "arr[4 * i + 1] = t2;", "arr[4 * i + 1] = t1;"),
 ("stepFan writes", "arr[i] = s[0]; arr[i + 1] = s[1]; arr[i + 2] = s[2]; arr[i + 3] = s[3];", "arr[i] = s[0]; arr[i + 1] = s[1]; arr[i + 2] = s[2]; arr[i + 3] = s[2];"),
 ("bob y sign", "const x1 = Math.sin(s[0]), y1 = -Math.cos(s[0]);", "const x1 = Math.sin(s[0]), y1 = Math.cos(s[0]);"),
 ("wrap", "a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI;", "a = (a + Math.PI) % (2 * Math.PI);"),
 ("separation drops velocity", "const e1 = (a[2] - b[2]) / Math.sqrt(G), e2 = (a[3] - b[3]) / Math.sqrt(G);", "const e1 = 0, e2 = 0;"),
 ("separation velocity scale", "(a[2] - b[2]) / Math.sqrt(G), e2 = (a[3] - b[3]) / Math.sqrt(G)", "(a[2] - b[2]), e2 = (a[3] - b[3])"),
 ("growth range lower bound", "if (!(seps[i] > lo && seps[i] < hi)) continue;", "if (!(seps[i] < hi)) continue;"),
 ("growth range upper bound", "if (!(seps[i] > lo && seps[i] < hi)) continue;", "if (!(seps[i] > lo)) continue;"),
 ("growth min points", "if (n < 3) return null;", "if (n < 1) return null;"),
 ("growth slope formula", "return (n * sxy - sx * sy) / den;", "return (n * sxy - sx * sy) / n;"),
 ("flipColor never", "if (!isFinite(t)) return [20, 20, 40];", "if (!isFinite(t)) return hsl(0, 85, 50);"),
]
def run():
    r = subprocess.run(['node', '--test', os.path.join(here, 'engine.test.mjs')], capture_output=True, text=True, timeout=120)
    return r.returncode
try:
    assert run() == 0, 'baseline must pass'
    killed = 0; surv = []
    for name, a, b in M:
        assert orig.count(a) == 1, 'pattern not unique or missing: ' + name
        open(src, 'w').write(orig.replace(a, b))
        try: rc = run()
        except subprocess.TimeoutExpired: rc = 1
        if rc != 0: killed += 1
        else: surv.append(name)
        print(('killed  ' if rc else 'SURVIVED'), name)
finally:
    open(src, 'w').write(orig)
print('killed', killed, 'of', len(M), 'survivors:', surv)
