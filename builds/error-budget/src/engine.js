// Error Budget engine: parse a formula, differentiate it exactly (forward-mode dual numbers),
// propagate independent uncertainties, simulate, and round the answer the way a lab report would.
// No dependencies; runs in the browser and in Node.

// ---------- tokens and parser ----------
const FUNCS = {
  sin: [Math.sin, (x) => Math.cos(x)], cos: [Math.cos, (x) => -Math.sin(x)], tan: [Math.tan, (x) => 1 / (Math.cos(x) ** 2)],
  asin: [Math.asin, (x) => 1 / Math.sqrt(1 - x * x)], acos: [Math.acos, (x) => -1 / Math.sqrt(1 - x * x)], atan: [Math.atan, (x) => 1 / (1 + x * x)],
  sinh: [Math.sinh, (x) => Math.cosh(x)], cosh: [Math.cosh, (x) => Math.sinh(x)], tanh: [Math.tanh, (x) => 1 - Math.tanh(x) ** 2],
  exp: [Math.exp, (x) => Math.exp(x)], ln: [Math.log, (x) => 1 / x], log: [Math.log, (x) => 1 / x], log10: [Math.log10, (x) => 1 / (x * Math.LN10)],
  sqrt: [Math.sqrt, (x) => 0.5 / Math.sqrt(x)], cbrt: [Math.cbrt, (x) => 1 / (3 * Math.cbrt(x) ** 2)],
  abs: [Math.abs, (x) => Math.sign(x)],
};
export const FUNCTION_NAMES = Object.keys(FUNCS);
const CONSTS = { pi: Math.PI, e: Math.E };

export function parseExpr(src) {
  const toks = [];
  const re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_][A-Za-z0-9_]*)|(.))/gy;
  let m, pos = 0;
  while (pos < src.length) {
    re.lastIndex = pos; m = re.exec(src);
    if (!m) break;
    pos = re.lastIndex;
    if (m[1] !== undefined) toks.push({ t: 'num', v: parseFloat(m[1]), at: m.index });
    else if (m[2] !== undefined) toks.push({ t: 'id', v: m[2], at: m.index });
    else if (m[3] !== undefined && m[3].trim() !== '') toks.push({ t: 'op', v: m[3], at: pos - 1 });
  }
  let i = 0;
  const peek = () => toks[i];
  const fail = (msg, tok) => { const e = new Error(msg); e.at = tok ? tok.at : src.length; throw e; };
  const eat = (v) => { const t = toks[i]; if (t && t.t === 'op' && t.v === v) { i++; return true; } return false; };
  function sum() {
    let a = prod();
    for (;;) {
      if (eat('+')) a = { k: 'bin', op: '+', a, b: prod() };
      else if (eat('-')) a = { k: 'bin', op: '-', a, b: prod() };
      else return a;
    }
  }
  function prod() {
    let a = unary();
    for (;;) {
      if (eat('*')) a = { k: 'bin', op: '*', a, b: unary() };
      else if (eat('/')) a = { k: 'bin', op: '/', a, b: unary() };
      else return a;
    }
  }
  function unary() {
    if (eat('-')) return { k: 'neg', a: unary() };
    if (eat('+')) return unary();
    return power();
  }
  function power() {
    const a = atom();
    if (eat('^')) return { k: 'bin', op: '^', a, b: unary() }; // right-associative, and -x^2 = -(x^2)
    return a;
  }
  function atom() {
    const t = peek();
    if (!t) fail('The formula ends too soon', null);
    i++;
    if (t.t === 'num') return { k: 'num', v: t.v };
    if (t.t === 'id') {
      if (FUNCS[t.v]) {
        if (!eat('(')) fail(`${t.v} needs brackets, like ${t.v}(x)`, peek() || t);
        const a = sum();
        if (!eat(')')) fail('Missing a closing bracket', peek());
        return { k: 'fn', f: t.v, a };
      }
      return { k: 'var', n: t.v };
    }
    if (t.v === '(') { const a = sum(); if (!eat(')')) fail('Missing a closing bracket', peek()); return a; }
    fail(`Unexpected "${t.v}"`, t);
  }
  const ast = sum();
  if (i < toks.length) fail(`Unexpected "${toks[i].v}"` + (toks[i].t === 'id' || toks[i].t === 'num' ? ' (write * between things you multiply)' : ''), toks[i]);
  return ast;
}

export function variablesIn(ast, out = new Set()) {
  if (ast.k === 'var') out.add(ast.n);
  else if (ast.k === 'bin') { variablesIn(ast.a, out); variablesIn(ast.b, out); }
  else if (ast.k === 'neg' || ast.k === 'fn') variablesIn(ast.a, out);
  return out;
}

// ---------- dual numbers: value and gradient ----------
// env maps a name to { v, idx } where idx is its slot in the gradient (or -1 for an exact constant).
export function evalDual(ast, env, nv) {
  const zero = () => new Array(nv).fill(0);
  const go = (n) => {
    switch (n.k) {
      case 'num': return { v: n.v, g: zero() };
      case 'var': {
        if (n.n in env) { const g = zero(); if (env[n.n].idx >= 0) g[env[n.n].idx] = 1; return { v: env[n.n].v, g }; }
        if (n.n in CONSTS) return { v: CONSTS[n.n], g: zero() };
        const e = new Error(`"${n.n}" has no value. Add a line like ${n.n} = 1.23 ± 0.04`); e.unknown = n.n; throw e;
      }
      case 'neg': { const a = go(n.a); return { v: -a.v, g: a.g.map((x) => -x) }; }
      case 'fn': {
        const a = go(n.a); const [f, df] = FUNCS[n.f];
        const v = f(a.v), d = df(a.v);
        return { v, g: a.g.map((x) => x * d) };
      }
      case 'bin': {
        const a = go(n.a), b = go(n.b);
        switch (n.op) {
          case '+': return { v: a.v + b.v, g: a.g.map((x, i) => x + b.g[i]) };
          case '-': return { v: a.v - b.v, g: a.g.map((x, i) => x - b.g[i]) };
          case '*': return { v: a.v * b.v, g: a.g.map((x, i) => x * b.v + a.v * b.g[i]) };
          case '/': return { v: a.v / b.v, g: a.g.map((x, i) => (x * b.v - a.v * b.g[i]) / (b.v * b.v)) };
          case '^': {
            const v = Math.pow(a.v, b.v);
            const bConst = b.g.every((x) => x === 0);
            const da = b.v === 0 ? 0 : b.v * Math.pow(a.v, b.v - 1);
            const db = bConst ? 0 : v * Math.log(a.v);
            return { v, g: a.g.map((x, i) => x * da + (bConst ? 0 : b.g[i] * db)) };
          }
        }
      }
    }
    throw new Error('bad node');
  };
  return go(ast);
}

// ---------- reading the variable lines ----------
// name = 0.500 ± 0.002 | name = 0.500 +- 2% | name = 12.3(4) | name = 5 (exact) | name = [1.41, 1.43, 1.42]
const NUM = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?`;
export function parseVariables(text) {
  const vars = [], errors = [];
  text.split('\n').forEach((raw, ln) => {
    const line = raw.replace(/#.*$/, '').trim();
    if (!line) return;
    const m = line.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.+)$/);
    const err = (msg) => errors.push({ line: ln + 1, msg });
    if (!m) return err(`Line ${ln + 1}: write it as  name = value ± uncertainty`);
    const name = m[1], rhs = m[2].trim();
    if (FUNCS[name]) return err(`Line ${ln + 1}: "${name}" is a function name, pick another`);
    if (vars.some((v) => v.name === name)) return err(`Line ${ln + 1}: "${name}" is defined twice`);
    let r;
    if ((r = rhs.match(/^\[(.*)\]$/))) {
      const xs = r[1].split(/[,\s]+/).filter(Boolean).map(Number);
      if (xs.length < 2 || xs.some((x) => !Number.isFinite(x))) return err(`Line ${ln + 1}: a list needs two or more numbers, like [1.41, 1.43, 1.42]`);
      const n = xs.length, mean = xs.reduce((a, b) => a + b, 0) / n;
      const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1));
      vars.push({ name, value: mean, unc: sd / Math.sqrt(n), kind: 'readings', n, sd });
    } else if ((r = rhs.match(new RegExp(`^(${NUM})\\s*(?:±|\\+-|\\+/-)\\s*(${NUM})\\s*(%?)$`)))) {
      let u = parseFloat(r[2]); const v = parseFloat(r[1]);
      if (u < 0) return err(`Line ${ln + 1}: an uncertainty cannot be negative`);
      if (r[3]) u = Math.abs(v) * u / 100;
      vars.push({ name, value: v, unc: u, kind: r[3] ? 'percent' : 'plusminus' });
    } else if ((r = rhs.match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:[eE]([+-]?\d+))?\s*\((\d+)\)$/))) {
      const mant = r[1], ex = r[2] ? parseInt(r[2], 10) : 0, dec = (mant.split('.')[1] || '').length;
      const v = parseFloat(mant + (r[2] ? 'e' + r[2] : ''));
      vars.push({ name, value: v, unc: parseInt(r[3], 10) * Math.pow(10, ex - dec), kind: 'concise' });
    } else if (new RegExp(`^${NUM}$`).test(rhs)) {
      vars.push({ name, value: parseFloat(rhs), unc: 0, kind: 'exact' });
    } else err(`Line ${ln + 1}: could not read "${rhs}". Try 0.500 ± 0.002, 12.3(4), 5 or [1.41, 1.43, 1.42]`);
  });
  return { vars, errors };
}

// ---------- exact decimal rounding on the shortest printed form of a number ----------
// Returns { R: BigInt, p } meaning R * 10^p, rounding half up (away from zero for ties) at digit position p.
export function roundAt(x, p) {
  const neg = x < 0; const a = Math.abs(x);
  if (a === 0) return { R: 0n, p, neg: false };
  const [mant, ex] = a.toExponential().split('e'); // shortest digits that identify the double
  const digits = mant.replace('.', ''); const e = parseInt(ex, 10);
  const q = (e - (digits.length - 1)) - p; // value = digits * 10^(q + p)
  let R;
  const N = BigInt(digits);
  if (q >= 0) R = N * 10n ** BigInt(q);
  else { const d = 10n ** BigInt(-q); R = (N + d / 2n) / d; }
  return { R, p, neg };
}
export function exp10Of(x) { return parseInt(Math.abs(x).toExponential().split('e')[1], 10); }
function fixed({ R, p, neg }, decimals, shift = 0) { // render R*10^p as a plain string with `decimals` places, after dividing by 10^shift
  let s = R.toString();
  if (R === 0n) { s = '0'; neg = false; if (decimals > 0) s += '.' + '0'.repeat(decimals); return s; }
  const places = -(p - shift); // digits after the point if no padding
  let out;
  if (places <= 0) out = s + '0'.repeat(-places) + (decimals > 0 ? '.' + '0'.repeat(decimals) : '');
  else {
    s = s.padStart(places + 1, '0');
    out = s.slice(0, s.length - places) + '.' + s.slice(s.length - places);
    if (decimals > places) out += '0'.repeat(decimals - places);
  }
  return (neg && R !== 0n ? '-' : '') + out;
}

// Round an uncertainty to 1 significant figure (2 if its first digit is 1), then the value to the same place.
export function formatResult(value, unc, opts = {}) {
  const sf = opts.sf || 0; // 0 = automatic rule, otherwise force 1 or 2
  if (!(unc > 0)) return { text: `${trim(value, 6)} (no uncertainty)`, valStr: trim(value, 6), uncStr: '0', k: 0, p: null };
  const u2 = roundAt(unc, exp10Of(unc) - 1); // two significant figures
  const e2 = u2.R.toString().length === 3 ? exp10Of(unc) + 1 : exp10Of(unc); // 99.6 -> 100: carry
  const lead = u2.R.toString()[0];
  const keep2 = sf === 2 || (sf === 0 && lead === '1');
  let p = keep2 ? e2 - 1 : e2;
  let u = roundAt(unc, p);
  if (!keep2 && u.R === 10n) { p += 1; u = roundAt(unc, p); } // 0.096 -> 0.1, not 0.10
  const v = roundAt(value, p);
  // scientific form when the numbers are very large or small
  const ev = value === 0 ? e2 : exp10Of(value);
  const sci = Math.max(ev, e2) >= 6 || Math.max(ev, e2) <= -4;
  const k = sci ? ev : 0;
  const decimals = Math.max(0, k - p);
  const valStr = fixed(v, decimals, k), uncStr = fixed(u, decimals, k);
  const text = sci ? `(${valStr} ± ${uncStr}) × 10^${k}` : `${valStr} ± ${uncStr}`;
  return { text, valStr, uncStr, k, p, uncSig: keep2 ? 2 : 1 };
}
function trim(x, n) { return Number(x.toPrecision(n)).toString(); }

// ---------- seeded random numbers and the simulation ----------
export function rng(seed) { // mulberry32
  let t = seed >>> 0;
  return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; };
}
export function normals(rand) { // Box-Muller, two at a time
  let spare = null;
  return () => { if (spare !== null) { const s = spare; spare = null; return s; } let u = rand(); while (u === 0) u = rand(); const v = rand(); const r = Math.sqrt(-2 * Math.log(u)); spare = r * Math.sin(2 * Math.PI * v); return r * Math.cos(2 * Math.PI * v); };
}

export function simulate(ast, vars, N = 20000, seed = 1) {
  const nv = vars.length, env = {};
  vars.forEach((q, i) => { env[q.name] = { v: q.value, idx: -1 }; void i; });
  const gauss = normals(rng(seed)), out = [];
  for (let s = 0; s < N; s++) {
    vars.forEach((q) => { env[q.name].v = q.value + (q.unc > 0 ? q.unc * gauss() : 0); });
    const r = evalDual(ast, env, 0).v;
    if (Number.isFinite(r)) out.push(r);
  }
  void nv;
  const n = out.length;
  let mean = 0; for (const x of out) mean += x; mean /= n;
  let ss = 0; for (const x of out) ss += (x - mean) ** 2;
  return { n, failed: N - n, mean, sd: Math.sqrt(ss / (n - 1)), samples: out };
}

// ---------- the whole analysis ----------
export function analyze(varText, exprText, opts = {}) {
  const { vars, errors } = parseVariables(varText);
  if (errors.length) return { error: errors[0].msg, errors };
  let name = null, src = exprText.trim();
  const am = src.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)\s*(.*)$/);
  if (am) { name = am[1]; src = am[2]; }
  if (!src) return { error: 'Type a formula, like 4*pi^2*L/T^2' };
  let ast;
  try { ast = parseExpr(src); } catch (e) { return { error: e.message, at: e.at, offset: am ? e.at + (exprText.length - src.length) : e.at }; }
  const used = [...variablesIn(ast)].filter((n) => !(n in CONSTS) || vars.some((v) => v.name === n));
  const missing = used.filter((n) => !vars.some((v) => v.name === n));
  if (missing.length) return { error: `"${missing[0]}" has no value. Add a line like ${missing[0]} = 1.23 ± 0.04`, missing };
  const active = vars.filter((v) => used.includes(v.name));
  const idxOf = {}; active.forEach((v, i) => { idxOf[v.name] = i; });
  const env = {}; active.forEach((v) => { env[v.name] = { v: v.value, idx: v.unc > 0 ? idxOf[v.name] : -1 }; });
  let r;
  try { r = evalDual(ast, env, active.length); } catch (e) { return { error: e.message }; }
  if (!Number.isFinite(r.v) || r.g.some((x) => !Number.isFinite(x))) return { error: 'The formula does not give a number with these values (division by zero, or a root or log of something it cannot take)' };
  const terms = active.map((v, i) => ({ name: v.name, value: v.value, unc: v.unc, kind: v.kind, n: v.n, partial: r.g[i], contrib: (r.g[i] * v.unc) ** 2 }));
  const var2 = terms.reduce((a, t) => a + t.contrib, 0), sigma = Math.sqrt(var2);
  terms.forEach((t) => { t.share = var2 > 0 ? t.contrib / var2 : 0; });
  terms.sort((a, b) => b.share - a.share);
  const result = { name, expr: src, value: r.v, sigma, terms, fmt: formatResult(r.v, sigma, { sf: opts.sf }), vars: active };
  const top = terms[0];
  if (top && top.share > 0 && var2 > 0) { // what halving the biggest input's uncertainty would buy
    const v2 = var2 - top.contrib * 0.75;
    result.halving = { name: top.name, sigma: Math.sqrt(v2), gain: 1 - Math.sqrt(v2) / sigma };
  }
  if (sigma > 0 && opts.simulate !== false) {
    const sim = simulate(ast, active, opts.N || 20000, opts.seed || 1);
    result.sim = { n: sim.n, failed: sim.failed, mean: sim.mean, sd: sim.sd, samples: sim.samples };
    const ratio = sim.sd / sigma, bias = (sim.mean - r.v) / sigma;
    result.check = { ratio, bias, nonlinear: Math.abs(ratio - 1) > 0.08 || Math.abs(bias) > 0.1 || sim.failed > 0.01 * (opts.N || 20000) };
  }
  return result;
}
