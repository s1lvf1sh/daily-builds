// Run: node --test test/   (from builds/bytebeat-bench)
// The oracle is the JavaScript engine itself: the same text is run through `new Function`, which has
// the semantics bytebeat players use. Our parser/compiler never calls Function, so they are independent.
import test from 'node:test';
import assert from 'node:assert/strict';
import { parse, values, render, toByte, wavBytes, loopSamples, PRESETS, FUNCS, FormulaError } from '../src/engine.js';

function rng(seed) { let s = seed >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); }

const FN_NAMES = Object.keys(FUNCS);
function oracle(formula, count, knobs = {}, start = 0) {
  const vars = 'abcdefghijklmnopqrsuvwxyz'.split('');
  const body = `var ${vars.map((v) => v + '=0').join(',')};\nreturn function(t){ return (${formula}); };`;
  const f = new Function('A', 'B', 'C', 'D', 'PI', 'E', ...FN_NAMES, body)(
    knobs.A ?? 0, knobs.B ?? 0, knobs.C ?? 0, knobs.D ?? 0, Math.PI, Math.E, ...FN_NAMES.map((n) => FUNCS[n]));
  const out = new Float64Array(count);
  for (let i = 0; i < count; i++) out[i] = f(start + i);
  return out;
}
const same = (a, b) => (Object.is(a, b) || (Number.isNaN(a) && Number.isNaN(b)) || a === b);
function compareFormula(formula, count = 300, knobs = {}, start = 0) {
  const want = oracle(formula, count, knobs, start);
  const got = values(formula, { count, knobs, start });
  for (let i = 0; i < count; i++) {
    if (!same(want[i], got[i])) return `${formula} at t=${start + i}: oracle ${want[i]} engine ${got[i]}`;
  }
  return null;
}

// ---------- random formulas ----------
const BINOPS = ['+', '-', '*', '/', '%', '&', '|', '^', '<<', '>>', '>>>', '<', '<=', '>', '>=', '==', '!=', '&&', '||', '**'];
function randExpr(r, depth) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  if (depth <= 0 || r() < 0.18) {
    const x = r();
    if (x < 0.4) return 't';
    if (x < 0.5) return pick(['A', 'B', 'C', 'D']);
    if (x < 0.55) return pick(['a', 'b', 'c']);
    if (x < 0.6) return pick(['PI', 'E']);
    if (x < 0.7) return pick(['0x1f', '0b101', '.5', '2.', '1e3', '7.25']);
    return String(Math.floor(r() * 40));
  }
  const x = r();
  if (x < 0.55) return `${randExpr(r, depth - 1)}${pick(BINOPS)}${randExpr(r, depth - 1)}`;
  if (x < 0.65) return `(${randExpr(r, depth - 1)})`;
  if (x < 0.73) return `${pick(['-', '~', '!', '+'])}${randExpr(r, depth - 1)}`;
  if (x < 0.82) return `${randExpr(r, depth - 1)}?${randExpr(r, depth - 1)}:${randExpr(r, depth - 1)}`;
  if (x < 0.9) {
    const f = pick(FN_NAMES);
    const n = f === 'min' || f === 'max' ? 1 + Math.floor(r() * 3) : FUNCS[f].length;
    return `${f}(${Array.from({ length: n }, () => randExpr(r, depth - 1)).join(',')})`;
  }
  if (x < 0.95) return `(${pick(['a', 'b', 'c'])}${pick(['=', '+=', '-=', '*=', '&=', '|=', '^=', '<<=', '>>=', '>>>=', '%='])}${randExpr(r, depth - 1)},${randExpr(r, depth - 1)})`;
  return `(${randExpr(r, depth - 1)},${randExpr(r, depth - 1)})`;
}

test('random formulas: 1,500 expressions agree with the JavaScript engine at 300 values of t', () => {
  const r = rng(12345);
  let compared = 0, bothRejected = 0;
  const fails = [];
  for (let k = 0; k < 1500; k++) {
    const f = randExpr(r, 1 + (k % 5));
    let want;
    try { want = oracle(f, 1); } catch { want = null; }
    let mine = null;
    try { parse(f); mine = true; } catch (e) { if (!(e instanceof FormulaError)) throw e; mine = false; }
    if (want === null) {
      if (mine) fails.push(`accepted but JavaScript rejects: ${f}`); else bothRejected++;
      continue;
    }
    if (!mine) { fails.push(`rejected but JavaScript accepts: ${f}`); continue; }
    const bad = compareFormula(f, 300, { A: 7, B: 100, C: 3, D: 255 });
    if (bad) fails.push(bad);
    compared++;
  }
  assert.deepEqual(fails.slice(0, 5), []);
  assert.ok(compared > 1000, `only ${compared} compared`);
  console.log(`  compared ${compared} formulas, ${bothRejected} rejected by both`);
});

test('precedence and associativity of every operator pair, against the oracle', () => {
  const fails = [];
  const ops = BINOPS.filter((o) => o !== '**');
  for (const p of ops) for (const q of ops) {
    const f = `t${p}5${q}3`;
    const bad = compareFormula(f, 80);
    if (bad) fails.push(bad);
    const g = `t${p}(5${q}3)`;
    const bad2 = compareFormula(g, 80);
    if (bad2) fails.push(bad2);
  }
  assert.deepEqual(fails, []);
  assert.equal(compareFormula('2**3**2'), null);
  assert.equal(compareFormula('t**2**0.5'), null);
  assert.equal(compareFormula('2**-1+t'), null);
  assert.equal(compareFormula('t?1?2:3:4'), null);
  assert.equal(compareFormula('t&1?5:t&2?6:7'), null);
});

test('the precedence table is not accidentally flat: tricky known values', () => {
  const v = (f, t = 6) => values(f, { count: 1, start: t })[0];
  assert.equal(v('1+2*3'), 7);
  assert.equal(v('t&3==3'), 0);           // == binds tighter than &: 6 & (3==3) = 6 & 1 = 0
  assert.equal(v('1<<2+1'), 8);           // + binds tighter than <<
  assert.equal(v('t>>1&1'), 1);           // >> before &
  assert.equal(v('-2**2'.replace('-2**2', '(-2)**2')), 4);
  assert.equal(v('7%4*2'), 6);
  assert.equal(v('0||5'), 5);             // || returns the operand, not 1
  assert.equal(v('3&&4'), 4);
  assert.equal(v('a=2,a*t'), 12);
  assert.equal(v('~t'), -7);
  assert.equal(v('!t'), 0);
});

test('state persists from one sample to the next, exactly as in the oracle', () => {
  for (const f of ['a+=t&7,a', 'a=a*3+1&1023,a', 'a=t>5?a+1:0,b+=a,b&255', 'a^=t,a>>2']) assert.equal(compareFormula(f, 500), null, f);
});

test('start offset and knobs reach the formula', () => {
  assert.equal(compareFormula('t*A/9&B', 100, { A: 17, B: 63 }, 123456), null);
  const a = values('A', { count: 1, knobs: { A: 42 } })[0];
  assert.equal(a, 42);
});

test('malformed formulas are rejected with a position', () => {
  const bad = ['', '   ', 't+', '(t', 't)', 't t', '1..2', '5x', 'foo(t)', 'foo', 'sin()', 'sin(1,2)', 'pow(1)', 't=', '5=t', 't=3', '-t**2', 'A=1', '$', 't+@', '1 ? 2', ':', 'a++'];
  for (const f of bad) {
    assert.throws(() => parse(f), (e) => e instanceof FormulaError && Number.isInteger(e.pos) && e.pos >= 0 && e.pos <= f.length, JSON.stringify(f));
  }
});

test('no code can run: names such as constructor or process are not functions or values', () => {
  for (const f of ['constructor(t)', 'process', 'toString(1)', '__proto__', 'this', 'globalThis', 'Math.sin(t)', 'eval("1")', 't.x', '[1][0]', '`1`', '"a"']) {
    assert.throws(() => parse(f), FormulaError, f);
  }
});

test('byte mode: masks the integer part like a C or JS player', () => {
  assert.equal(toByte(300), 44);
  assert.equal(toByte(-1), 255);
  assert.equal(toByte(255.9), 255);
  assert.equal(toByte(NaN), 0);
  assert.equal(toByte(Infinity), 0);
  assert.equal(toByte(2 ** 32 + 5), 5);
  const r = render('t*3', { count: 1000, mode: 'byte' });
  for (let i = 0; i < 1000; i++) {
    assert.equal(r.bytes[i], (i * 3) & 255);
    assert.ok(Math.abs(r.samples[i] - (r.bytes[i] - 128) / 128) < 1e-7);
  }
});

test('float mode clamps to -1..1 and maps NaN to silence', () => {
  const r = render('t<2?5:t<4?-5:t<6?0/0:t/100', { count: 8, mode: 'float' });
  assert.deepEqual(Array.from(r.samples.slice(0, 6)), [1, 1, -1, -1, 0, 0]);
  assert.ok(Math.abs(r.samples[7] - 0.07) < 1e-6);
});

test('WAV bytes: header fields and data, 8-bit and 16-bit', () => {
  const r = render('t*5', { count: 100, mode: 'byte' });
  const w8 = wavBytes(r, 8000);
  assert.equal(String.fromCharCode(...w8.slice(0, 4)), 'RIFF');
  assert.equal(w8.length, 144);
  const dv = new DataView(w8.buffer);
  assert.equal(dv.getUint32(4, true), 136);
  assert.equal(dv.getUint32(24, true), 8000);
  assert.equal(dv.getUint16(34, true), 8);
  assert.equal(dv.getUint32(40, true), 100);
  for (let i = 0; i < 100; i++) assert.equal(w8[44 + i], (i * 5) & 255);
  const f = render('sin(t/10)', { count: 50, mode: 'float' });
  const w16 = wavBytes(f, 22050);
  const d2 = new DataView(w16.buffer);
  assert.equal(w16.length, 44 + 100);
  assert.equal(d2.getUint16(34, true), 16);
  for (let i = 0; i < 50; i++) assert.equal(d2.getInt16(44 + 2 * i, true), Math.round(Math.sin(i / 10) * 32767));
});

test('loop length stays under about 400k samples', () => {
  for (const rate of [8000, 11025, 22050, 32000, 44100, 48000]) {
    const n = loopSamples(rate);
    assert.ok(n % rate === 0 && n <= 400000 && n >= rate, `${rate}: ${n}`);
  }
  assert.equal(loopSamples(8000), 16 * 8000);
});

test('every preset parses, matches the oracle, and makes sound that is not constant', () => {
  for (const p of PRESETS) {
    assert.equal(compareFormula(p.f, 2000, { A: 30, B: 50, C: 0, D: 0 }), null, p.name);
    const r = render(p.f, { count: 8000, mode: p.mode, knobs: { A: 30, B: 50 } });
    assert.ok(new Set(r.samples).size > 1, `${p.name} is constant`);
  }
});

test('speed: 400k samples of a mid-sized formula in under 3 seconds', () => {
  const t0 = performance.now();
  render('(t*(3+(t>>11&3))&t>>4)|(t*5&t>>7)^sin(t/9)*20', { count: 400000, mode: 'byte' });
  const ms = performance.now() - t0;
  console.log(`  400k samples: ${ms.toFixed(0)} ms`);
  assert.ok(ms < 3000);
});

test('extra checks found by the mutation run', () => {
  const v = (f, t = 6) => values(f, { count: 1, start: t })[0];
  assert.equal(v('(a=5)+t'), 11);                  // an assignment is worth its value
  assert.equal(v('(a=5,a+=2)'), 7);
  assert.equal(toByte(-1.5), 255);                 // truncates toward zero, then masks
  assert.equal(toByte(-0.5), 0);
  assert.equal(render('t', { count: 3, start: 1000, mode: 'byte' }).bytes.join(), `${1000 & 255},${1001 & 255},${1002 & 255}`);
  const w = wavBytes(render('t', { count: 10, mode: 'byte' }), 11025);
  const dv = new DataView(w.buffer);
  assert.equal(dv.getUint32(28, true), 11025);     // byte rate, 8-bit mono
  assert.equal(dv.getUint16(32, true), 1);         // block align
  const w16 = new DataView(wavBytes(render('t/99', { count: 10, mode: 'float' }), 22050).buffer);
  assert.equal(w16.getUint32(28, true), 44100);
  assert.equal(w16.getUint16(32, true), 2);
  assert.equal(compareFormula('z=t,y=z+1,z*y', 50), null);   // the last variable letter works
  for (const [f, re] of [['t++1', /not supported/], ['t--1', /not supported/], ['-t**2', /brackets/], ['', /Type a formula/], ['5x', /Malformed/]]) {
    assert.throws(() => parse(f), (e) => e instanceof FormulaError && re.test(e.message), f);
  }
});
