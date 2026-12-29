// Bytebeat engine: a tokenizer, a precedence parser and a closure compiler for a one-line
// expression of t, with JavaScript number semantics (doubles; bitwise operators work on int32).
// No eval or Function is used, so a pasted formula can only compute numbers.

export const FUNCS = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round, trunc: Math.trunc,
  sqrt: Math.sqrt, exp: Math.exp, log: Math.log, sign: Math.sign,
  pow: Math.pow, min: Math.min, max: Math.max, atan2: Math.atan2,
};
export const CONSTS = { PI: Math.PI, E: Math.E };
export const KNOBS = ['A', 'B', 'C', 'D'];

export class FormulaError extends Error {
  constructor(message, pos) { super(message); this.pos = pos; }
}

const OPS = ['++', '--', '>>>=', '<<=', '>>=', '>>>', '**', '<<', '>>', '<=', '>=', '==', '!=', '&&', '||',
  '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '+', '-', '*', '/', '%', '&', '|', '^', '~', '!',
  '<', '>', '?', ':', ',', '(', ')', '='];

export function tokenize(src) {
  const out = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    const rest = src.slice(i);
    let m = /^(0[xX][0-9a-fA-F]+|0[bB][01]+|(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?)/.exec(rest);
    if (m) {
      out.push({ k: 'num', v: Number(m[0]), pos: i });
      i += m[0].length;
      if (/[A-Za-z_0-9.]/.test(src[i] || '')) throw new FormulaError('Malformed number', i);
      continue;
    }
    m = /^[A-Za-z_][A-Za-z_0-9]*/.exec(rest);
    if (m) { out.push({ k: 'id', v: m[0], pos: i }); i += m[0].length; continue; }
    const op = OPS.find((o) => rest.startsWith(o));
    if (op === '++' || op === '--') throw new FormulaError(`"${op}" is not supported; write t+1 or a+=1`, i);
    if (op) { out.push({ k: 'op', v: op, pos: i }); i += op.length; continue; }
    throw new FormulaError(`Unexpected character "${c}"`, i);
  }
  out.push({ k: 'end', v: '', pos: src.length });
  return out;
}

// Binary operators by precedence (higher binds tighter). ** is handled separately (right-assoc).
const BIN = {
  '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6,
  '<': 7, '<=': 7, '>': 7, '>=': 7, '<<': 8, '>>': 8, '>>>': 8,
  '+': 9, '-': 9, '*': 10, '/': 10, '%': 10,
};
const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=', '>>>=']);

// parse(src) -> AST. Node kinds: num, t, knob, var, call, un, bin, logic, cond, assign, seq.
export function parse(src) {
  const toks = tokenize(src);
  let p = 0;
  const peek = () => toks[p];
  const isOp = (v) => toks[p].k === 'op' && toks[p].v === v;
  const eat = (v) => {
    if (!isOp(v)) throw new FormulaError(`Expected "${v}"`, toks[p].pos);
    return toks[p++];
  };

  function sequence() {
    let left = assignment();
    while (isOp(',')) { p++; left = { n: 'seq', a: left, b: assignment() }; }
    return left;
  }
  function assignment() {
    const start = p;
    const left = conditional();
    if (peek().k === 'op' && ASSIGN.has(peek().v)) {
      const op = toks[p++];
      if (left.n !== 'var') throw new FormulaError('Only a lowercase letter (a to z, not t) can be assigned to', toks[start].pos);
      return { n: 'assign', op: op.v, name: left.name, rhs: assignment() };
    }
    return left;
  }
  function conditional() {
    const c = binary(1);
    if (isOp('?')) {
      p++;
      const a = assignment();
      eat(':');
      const b = assignment();
      return { n: 'cond', c, a, b };
    }
    return c;
  }
  function binary(minPrec) {
    let left = unary();
    for (;;) {
      const tk = peek();
      const prec = tk.k === 'op' ? BIN[tk.v] : undefined;
      if (!prec || prec < minPrec) return left;
      p++;
      const right = binary(prec + 1);
      left = (tk.v === '&&' || tk.v === '||') ? { n: 'logic', op: tk.v, a: left, b: right }
        : { n: 'bin', op: tk.v, a: left, b: right };
    }
  }
  function unary() {
    const tk = peek();
    if (tk.k === 'op' && (tk.v === '-' || tk.v === '+' || tk.v === '~' || tk.v === '!')) {
      p++;
      const operand = (peek().k === 'op' && ['-', '+', '~', '!'].includes(peek().v)) ? unary() : primary();
      if (isOp('**')) throw new FormulaError('Put brackets round the left side of **', peek().pos);
      return { n: 'un', op: tk.v, a: operand };
    }
    return power();
  }
  function power() {
    const base = primary();
    if (isOp('**')) {
      p++;
      return { n: 'bin', op: '**', a: base, b: unary() };   // right associative; the exponent may be signed
    }
    return base;
  }
  function primary() {
    const tk = peek();
    if (tk.k === 'num') { p++; return { n: 'num', v: tk.v }; }
    if (tk.k === 'op' && tk.v === '(') {
      p++;
      const e = sequence();
      eat(')');
      return e;
    }
    if (tk.k === 'id') {
      p++;
      const name = tk.v;
      if (isOp('(')) {
        if (!Object.prototype.hasOwnProperty.call(FUNCS, name)) throw new FormulaError(`Unknown function "${name}"`, tk.pos);
        p++;
        const args = [];
        if (!isOp(')')) {
          args.push(assignment());
          while (isOp(',')) { p++; args.push(assignment()); }
        }
        eat(')');
        const want = FUNCS[name].length;
        const variadic = name === 'min' || name === 'max';
        if (!variadic && args.length !== want) throw new FormulaError(`${name} takes ${want} argument${want === 1 ? '' : 's'}`, tk.pos);
        return { n: 'call', name, args };
      }
      if (name === 't') return { n: 't' };
      if (KNOBS.includes(name)) return { n: 'knob', name };
      if (Object.prototype.hasOwnProperty.call(CONSTS, name)) return { n: 'num', v: CONSTS[name] };
      if (/^[a-z]$/.test(name)) return { n: 'var', name };
      throw new FormulaError(`Unknown name "${name}"`, tk.pos);
    }
    if (tk.k === 'end') throw new FormulaError('The formula ends too soon', tk.pos);
    throw new FormulaError(`Unexpected "${tk.v}"`, tk.pos);
  }

  if (toks.length === 1) throw new FormulaError('Type a formula using t', 0);
  const ast = sequence();
  if (peek().k !== 'end') throw new FormulaError(`Unexpected "${peek().v}"`, peek().pos);
  return ast;
}

const BINF = {
  '+': (x, y) => x + y, '-': (x, y) => x - y, '*': (x, y) => x * y, '/': (x, y) => x / y, '%': (x, y) => x % y,
  '&': (x, y) => x & y, '|': (x, y) => x | y, '^': (x, y) => x ^ y,
  '<<': (x, y) => x << y, '>>': (x, y) => x >> y, '>>>': (x, y) => x >>> y,
  '<': (x, y) => +(x < y), '<=': (x, y) => +(x <= y), '>': (x, y) => +(x > y), '>=': (x, y) => +(x >= y),
  '==': (x, y) => +(x === y), '!=': (x, y) => +(x !== y), '**': (x, y) => x ** y,
};

// compile(ast) -> fn(state) where state = { t, vars: Float64Array(26), knobs: {A,B,C,D} }.
export function compile(ast) {
  const go = (n) => {
    switch (n.n) {
      case 'num': { const v = n.v; return () => v; }
      case 't': return (s) => s.t;
      case 'knob': { const k = n.name; return (s) => s.knobs[k]; }
      case 'var': { const i = n.name.charCodeAt(0) - 97; return (s) => s.vars[i]; }
      case 'call': {
        const f = FUNCS[n.name];
        const a = n.args.map(go);
        if (a.length === 1) { const a0 = a[0]; return (s) => f(a0(s)); }
        if (a.length === 2) { const a0 = a[0], a1 = a[1]; return (s) => f(a0(s), a1(s)); }
        return (s) => f(...a.map((g) => g(s)));
      }
      case 'un': {
        const a = go(n.a);
        if (n.op === '-') return (s) => -a(s);
        if (n.op === '+') return (s) => +a(s);
        if (n.op === '~') return (s) => ~a(s);
        return (s) => +!a(s);
      }
      case 'bin': {
        const f = BINF[n.op], a = go(n.a), b = go(n.b);
        return (s) => f(a(s), b(s));
      }
      case 'logic': {
        const a = go(n.a), b = go(n.b);
        return n.op === '&&' ? (s) => { const x = a(s); return x ? b(s) : x; }
          : (s) => { const x = a(s); return x ? x : b(s); };
      }
      case 'cond': {
        const c = go(n.c), a = go(n.a), b = go(n.b);
        return (s) => (c(s) ? a(s) : b(s));
      }
      case 'seq': {
        const a = go(n.a), b = go(n.b);
        return (s) => { a(s); return b(s); };
      }
      case 'assign': {
        const i = n.name.charCodeAt(0) - 97, rhs = go(n.rhs);
        if (n.op === '=') return (s) => (s.vars[i] = rhs(s));
        const f = BINF[n.op.slice(0, -1)];
        return (s) => (s.vars[i] = f(s.vars[i], rhs(s)));
      }
      default: throw new Error('bad node ' + n.n);
    }
  };
  return go(ast);
}

export function makeState(knobs = {}) {
  return { t: 0, vars: new Float64Array(26), knobs: { A: 0, B: 0, C: 0, D: 0, ...knobs } };
}

// Wave modes: 'byte' maps the value to 0..255 by int32 truncation and masking (what a C or JS
// bytebeat player does); 'float' clamps it to -1..1.
export function toByte(v) { return v & 255; }
export function toFloat(v) { return Number.isNaN(v) ? 0 : v > 1 ? 1 : v < -1 ? -1 : v; }

// render(formula, {count, mode, knobs, start}) -> { samples: Float32Array in -1..1, bytes?: Uint8Array }
export function render(formula, { count, mode = 'byte', knobs = {}, start = 0 }) {
  const fn = compile(parse(formula));
  const st = makeState(knobs);
  const samples = new Float32Array(count);
  const bytes = mode === 'byte' ? new Uint8Array(count) : null;
  for (let i = 0; i < count; i++) {
    st.t = start + i;
    const v = fn(st);
    if (bytes) { const b = toByte(v); bytes[i] = b; samples[i] = (b - 128) / 128; } else samples[i] = toFloat(v);
  }
  return { samples, bytes };
}

// Raw values (no mapping), used by the tests to compare with an independent evaluator.
export function values(formula, { count, knobs = {}, start = 0 }) {
  const fn = compile(parse(formula));
  const st = makeState(knobs);
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) { st.t = start + i; out[i] = fn(st); }
  return out;
}

// WAV file bytes: 8-bit unsigned PCM (from bytes) or 16-bit signed PCM (from float samples), mono.
export function wavBytes({ samples, bytes }, rate, bits = bytes ? 8 : 16) {
  const n = samples.length;
  const bps = bits / 8;
  const buf = new ArrayBuffer(44 + n * bps);
  const dv = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * bps, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, rate, true); dv.setUint32(28, rate * bps, true); dv.setUint16(32, bps, true);
  dv.setUint16(34, bits, true); str(36, 'data'); dv.setUint32(40, n * bps, true);
  for (let i = 0; i < n; i++) {
    if (bits === 8) dv.setUint8(44 + i, bytes ? bytes[i] : Math.max(0, Math.min(255, Math.round(samples[i] * 127.5 + 127.5))));
    else dv.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(samples[i] * 32767))), true);
  }
  return new Uint8Array(buf);
}

// The loop length: whole seconds, at most 16, at most about 400k samples.
export function loopSamples(rate) { return Math.min(16, Math.floor(400000 / rate)) * rate; }

// A picture of the output: sample t sits at column t % width, row floor(t / width); brightness = byte.
export function pictureGrey(bytes, width, rows) {
  const out = new Uint8Array(width * rows);
  for (let i = 0; i < out.length && i < bytes.length; i++) out[i] = bytes[i];
  return out;
}

export const PRESETS = [
  { name: 'Rising staircase', mode: 'byte', rate: 8000, f: 't*(1+(t>>10&3))&t>>5|t>>3' },
  { name: 'Sierpinski drone', mode: 'byte', rate: 8000, f: 't&t>>8' },
  { name: 'Stepped bass', mode: 'byte', rate: 8000, f: 't*(1+(t>>13&3)*0.25)&128' },
  { name: 'Knob chord (turn A and B)', mode: 'byte', rate: 8000, f: '(t*(A/20+1)&128)+(t*(B/20+1.5)&128)>>1' },
  { name: 'Slow gong', mode: 'float', rate: 22050, f: 'sin(t/30)*exp(-(t%22050)/5000)' },
  { name: 'Wobbling sine', mode: 'float', rate: 22050, f: 'sin(t/20+sin(t/3000)*8)*0.6' },
  { name: 'Running total', mode: 'byte', rate: 11025, f: 'a+=(t>>9&7)+1,a&t>>4' },
  { name: 'Counting bells', mode: 'byte', rate: 8000, f: '(t*(3+(t>>11&3))&t>>4)|(t*5&t>>7)' },
];
