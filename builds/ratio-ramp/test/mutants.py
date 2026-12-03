"""Hand-made engine mutants: copy src, apply one change, run the Node tests; a mutant is killed if tests fail."""
import shutil, subprocess, sys, os, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
M = [
 ("0.7152 * g + 0.0722 * b;\n}\nexport function contrast", "0.7152 * g + 0.0772 * b;\n}\nexport function contrast"),
 ("c <= 0.04045 ? c / 12.92", "c <= 0.04045 ? c / 12.0"),
 ("Math.max(ya, yb) + 0.05) / (Math.min(ya, yb) + 0.05)", "Math.max(ya, yb) + 0.05) / (Math.min(ya, yb) + 0.06)"),
 ("Math.pow(21, 1 / (n - 1))", "Math.pow(20, 1 / (n - 1))"),
 ("1.05 / Math.pow(ratio(n), k) - 0.05", "1.0 / Math.pow(ratio(n), k)"),
 ("Math.ceil(Math.log(min)", "Math.floor(Math.log(min)"),
 ("1.9779984951 * l - 2.4285922050", "1.9779984951 * l - 2.4285922051 * 1.01"),
 ("0.3963377774 * a + 0.2158037573 * b) ** 3", "0.3963377774 * a + 0.2158037573 * b) ** 2"),
 ("v >= -EPS && v <= 1 + EPS", "v >= -EPS && v <= 1.05"),
 ("for (let i = 0; i < 28; i++) {\n    const mid = (lo + hi) / 2;\n    if (inGamut", "for (let i = 0; i < 3; i++) {\n    const mid = (lo + hi) / 2;\n    if (inGamut"),
 ("if (lumLin(at(mid).lin) < Y) lo = mid; else hi = mid;", "if (lumLin(at(mid).lin) > Y) lo = mid; else hi = mid;"),
 ("const C = Math.min(cReq, maxChroma(L, hDeg))", "const C = cReq"),
 ("Math.round(toGamma(clamp01(v)) * 255)", "Math.floor(toGamma(clamp01(v)) * 255)"),
 ("logErr * 20 +", "logErr * 0 +"),
 ("if (ideal.C === 0) {", "if (false) {"),
 ("if (c.some((v) => v < 0 || v > 255)) continue;", ""),
 ("Math.log(1.05 / (Y + 0.05)) / Math.log(ratio(n))", "Math.log(1.0 / (Y + 0.05)) / Math.log(ratio(n))"),
 ("{ aaa: c >= 7, aa: c >= 4.5, ui: c >= 3 }", "{ aaa: c >= 7, aa: c >= 4.0, ui: c >= 3 }"),
 ("{ aaa: c >= 7, aa: c >= 4.5, ui: c >= 3 }", "{ aaa: c > 7, aa: c > 4.5, ui: c > 3 }"),
 ("hue < 0 || hue > 360 || chroma < 0 || chroma > 0.4", "hue < 0 || hue > 360 || chroma < 0"),
 ("s.split('~').slice(0, 8)", "s.split('~')"),
 ("replace(/[^a-z0-9-]/gi, '')", "replace(/[^a-z0-9<>-]/gi, '')"),
 ("Math.round(r.chroma * 1000)", "Math.round(r.chroma * 100)"),
 ("if (h < 0) h += 360;", ""),
 ("if (Y >= 1) return { L: 1, C: 0, lin: [1, 1, 1] };", ""),
 ("lin: [0, 0, 0] };\n  const at", "lin: [0.01, 0, 0] };\n  const at"),
 ("`  --${name}-${s.step}: ${s.hex};`", "`  --${name}-${s.step + 1}: ${s.hex};`"),
 ("padStart(2, '0')", "padStart(1, '0')"),
]
src = open(os.path.join(ROOT, 'src/engine.js')).read()
killed = 0; surv = []; nop = []
for i, (a, b) in enumerate(M):
    if a not in src: nop.append(i); continue
    d = tempfile.mkdtemp(dir=os.environ.get('MUT_TMP'))
    shutil.copytree(os.path.join(ROOT, 'src'), d + '/src'); shutil.copytree(HERE, d + '/test')
    open(d + '/src/engine.js', 'w').write(src.replace(a, b, 1))
    try:
        r = subprocess.run(['node', '--test', d + '/test/engine.test.mjs'], capture_output=True, timeout=120)
        dead = r.returncode != 0
    except subprocess.TimeoutExpired: dead = True
    killed += dead
    if not dead: surv.append(i)
print(f'{len(M)} mutants, {len(nop)} did not apply {nop}, killed {killed}, survived {surv}')
