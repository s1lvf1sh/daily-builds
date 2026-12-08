"""Independent oracle for Error Budget. Reads cases.json (formulas, values and the engine's answers) and recomputes
each its own way: Python's own ast for the parse, COMPLEX-STEP differentiation (no dual numbers, no symbolic rules)
for the partial derivatives, statistics.stdev for repeated readings, and Decimal for the rounding.
Usage: python3 oracle.py cases.json [rounding.json]"""
import ast, cmath, json, math, random, re, statistics, sys
from decimal import Decimal, ROUND_HALF_UP

F = {'sin': cmath.sin, 'cos': cmath.cos, 'tan': cmath.tan, 'asin': cmath.asin, 'acos': cmath.acos, 'atan': cmath.atan,
     'sinh': cmath.sinh, 'cosh': cmath.cosh, 'tanh': cmath.tanh, 'exp': cmath.exp, 'ln': cmath.log, 'log': cmath.log,
     'log10': cmath.log10, 'sqrt': cmath.sqrt, 'cbrt': lambda z: z ** (1 / 3) if z.real >= 0 else -((-z) ** (1 / 3))}
NUM = r'[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?'

def parse_vars(text):
    out = {}
    for line in text.split('\n'):
        name, rhs = [s.strip() for s in line.split('=', 1)]
        m = re.fullmatch(rf'({NUM})\s*(?:±|\+-)\s*({NUM})\s*(%?)', rhs)
        if m:
            v = float(m[1]); u = float(m[2]); u = abs(v) * u / 100 if m[3] else u
            out[name] = (v, u); continue
        m = re.fullmatch(r'([+-]?[\d.]+)\((\d+)\)', rhs)
        if m:
            dec = len(m[1].split('.')[1]) if '.' in m[1] else 0
            out[name] = (float(m[1]), int(m[2]) * 10.0 ** (-dec)); continue
        m = re.fullmatch(r'\[(.*)\]', rhs)
        if m:
            xs = [float(x) for x in re.split(r'[,\s]+', m[1].strip()) if x]
            out[name] = (statistics.fmean(xs), statistics.stdev(xs) / math.sqrt(len(xs))); continue
        out[name] = (float(rhs), 0.0)
    return out

def to_py(expr):
    expr = expr.split('=', 1)[1] if re.match(r'^\s*[A-Za-z_]\w*\s*=(?!=)', expr) else expr
    return ast.parse(expr.strip().replace('^', '**'), mode='eval')

def ev(node, env):
    if isinstance(node, ast.Expression): return ev(node.body, env)
    if isinstance(node, ast.Constant): return complex(node.value)
    if isinstance(node, ast.Name):
        if node.id in env: return env[node.id]
        if node.id == 'pi': return complex(math.pi)
        if node.id == 'e': return complex(math.e)
        raise KeyError(node.id)
    if isinstance(node, ast.UnaryOp): return -ev(node.operand, env) if isinstance(node.op, ast.USub) else ev(node.operand, env)
    if isinstance(node, ast.BinOp):
        a, b = ev(node.left, env), ev(node.right, env)
        if isinstance(node.op, ast.Add): return a + b
        if isinstance(node.op, ast.Sub): return a - b
        if isinstance(node.op, ast.Mult): return a * b
        if isinstance(node.op, ast.Div): return a / b
        if isinstance(node.op, ast.Pow):
            if a.imag == 0 and a.real == 0 and b.real <= 0: raise ZeroDivisionError
            return a ** b
    if isinstance(node, ast.Call): return F[node.func.id](ev(node.args[0], env))
    raise ValueError(ast.dump(node))

def analyse(vars_text, expr):
    vs = parse_vars(vars_text); tree = to_py(expr)
    names = {n.id for n in ast.walk(tree) if isinstance(n, ast.Name)} & set(vs)
    env0 = {k: complex(vs[k][0]) for k in names}
    val = ev(tree, env0)
    if abs(val.imag) > 1e-9 * max(1, abs(val.real)): raise ValueError('complex result')
    terms = {}
    for k in names:
        h = 1e-30; env = dict(env0); env[k] = complex(vs[k][0], h)
        terms[k] = ev(tree, env).imag / h
    var2 = sum((terms[k] * vs[k][1]) ** 2 for k in names)
    return val.real, math.sqrt(var2), terms, vs, tree, names

def rnd_pos(x, p):  # round |x| half-up at 10^p using Decimal of the shortest repr (same digits JS prints)
    return Decimal(repr(abs(x))).quantize(Decimal(1).scaleb(p), rounding=ROUND_HALF_UP)

def fmt(value, unc):
    if not unc > 0: return None
    d = Decimal(repr(unc)); e = d.adjusted()
    two = rnd_pos(unc, e - 1)
    lead = str(two.scaleb(-two.adjusted()))[0] if two != 0 else '1'
    e2 = two.adjusted()
    p = e2 - 1 if lead == '1' else e2
    u = rnd_pos(unc, p)
    if lead != '1' and u.adjusted() > p: p += 1; u = rnd_pos(unc, p)
    v = rnd_pos(value, p)
    ev_ = Decimal(repr(abs(value))).adjusted() if value != 0 else e2
    sci = max(ev_, e2) >= 6 or max(ev_, e2) <= -4
    k = ev_ if sci else 0
    dec = max(0, k - p)
    q = Decimal(1).scaleb(-dec)
    vs = (v.scaleb(-k)).quantize(q); us = (u.scaleb(-k)).quantize(q)
    sign = '-' if value < 0 and v != 0 else ''
    return sign + format(vs, 'f'), format(us, 'f'), k

def close(a, b, rel=1e-9, ab=1e-12): return abs(a - b) <= max(ab, rel * max(abs(a), abs(b)))

def main(path, rpath=None):
    cases = json.load(open(path)); bad = 0; n_err = 0; n_ok = 0; n_round = 0; n_sim = 0
    for c in cases:
        js = c['js']
        try:
            val, sigma, terms, vs, tree, names = analyse(c['vars'], c['expr'])
            if not (math.isfinite(val) and math.isfinite(sigma)): raise ValueError('nonfinite')
            py_err = False
        except Exception:
            py_err = True
        if py_err or js.get('error'):
            # both must refuse (a refusal on one side only is a disagreement), except tags where the engine is stricter on purpose
            if py_err != bool(js.get('error')):
                bad += 1; print('DISAGREE on refusing:', c['tag'], c['expr'], 'py_err' if py_err else 'js_err'); 
            else: n_err += 1
            continue
        n_ok += 1
        ok = close(val, js['value'], 1e-9) and close(sigma, js['sigma'], 1e-7, 1e-12 * max(1, abs(val)))
        for t in js['terms']:
            if t['unc'] > 0: ok = ok and close(terms[t['name']], t['partial'], 1e-7, 1e-9 * max(1, abs(val)))
            if sigma > 0 and t['unc'] > 0:
                share = (terms[t['name']] * vs[t['name']][1]) ** 2 / sigma ** 2
                ok = ok and abs(share - t['share']) < 1e-7
            ok = ok and close(vs[t['name']][0], t['value'], 1e-12) and close(vs[t['name']][1], t['unc'], 1e-12, 1e-300)
        f = fmt(val, sigma) if sigma > 1e-12 * max(1, abs(val)) else None
        if f is not None and sigma > 0:
            if (f[0], f[1], f[2]) != (js['valStr'], js['uncStr'], js['k']):
                # allow a tie that sits within float noise of the engine's own sigma (the two sigmas differ in the last bits)
                ok = False; print('  format differs', c['expr'], f, (js['valStr'], js['uncStr'], js['k']))
        if js.get('sim'):  # independent Monte Carlo: 200,000 draws with Python's own generator
            rr = random.Random(11); draws = []
            for _ in range(200000):
                env = {k: complex(rr.gauss(vs[k][0], vs[k][1]) if vs[k][1] > 0 else vs[k][0]) for k in names}
                try: draws.append(ev(tree, env).real)
                except Exception: pass
            m = statistics.fmean(draws); sd = statistics.stdev(draws); n_sim += 1
            if abs(sd - js['sim']['sd']) > 0.03 * sd or abs(m - js['sim']['mean']) > 0.05 * sd:
                ok = False; print('  simulation differs', c['expr'], sd, js['sim']['sd'], m, js['sim']['mean'])
        if not ok:
            bad += 1; print('MISMATCH', c['tag'], repr(c['expr']), val, js['value'], sigma, js['sigma'])
    print(f'{len(cases)} cases: {n_ok} compared, {n_err} refused by both, {bad} disagreements, {n_sim} simulations cross-checked')
    if rpath:
        for r in json.load(open(rpath)):
            f = fmt(r['v'], r['u']); n_round += 1
            if f is None or (f[0], f[1], f[2]) != (r['valStr'], r['uncStr'], r['k']):
                bad += 1; print('ROUNDING differs', r, f)
        print(f'{n_round} rounding cases checked')
    sys.exit(1 if bad else 0)

if __name__ == '__main__': main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)
