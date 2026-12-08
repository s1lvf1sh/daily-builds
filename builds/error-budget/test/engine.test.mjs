import test from 'node:test';
import assert from 'node:assert/strict';
import { analyze, parseExpr, parseVariables, formatResult, roundAt, rng, evalDual } from '../src/engine.js';
const near = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${a} vs ${b}`);

test('product: relative uncertainties add in quadrature (textbook rule)', () => {
  const r = analyze('x = 3.0 ± 0.1\ny = 2.0 ± 0.2', 'x*y');
  near(r.value, 6); near(r.sigma, 6 * Math.sqrt((0.1 / 3) ** 2 + (0.2 / 2) ** 2));
  assert.equal(r.fmt.text, '6.0 ± 0.6');
});
test('sum and difference: absolute uncertainties add in quadrature', () => {
  const r = analyze('a = 10 ± 0.3\nb = 4 ± 0.4', 'a - b'); near(r.sigma, 0.5);
});
test('power rule: x^3 has relative uncertainty 3 times as large', () => {
  const r = analyze('x = 2.00 ± 0.02', 'x^3'); near(r.sigma / r.value, 3 * 0.01);
});
test('the same variable twice is not treated as two independent ones: x - x has no uncertainty', () => {
  const r = analyze('x = 5 ± 1', 'x - x'); assert.equal(r.sigma, 0);
  near(analyze('x = 5 ± 1', 'x + x').sigma, 2); // not sqrt(2)
});
test('pendulum g = 4 pi^2 L / T^2 from a hand calculation', () => {
  const r = analyze('L = 0.500 ± 0.002\nT = 1.42 ± 0.01', 'g = 4*pi^2*L/T^2');
  near(r.value, 4 * Math.PI ** 2 * 0.5 / 1.42 ** 2);
  near(r.sigma, r.value * Math.sqrt((0.002 / 0.5) ** 2 + (2 * 0.01 / 1.42) ** 2));
  assert.equal(r.fmt.text, '9.79 ± 0.14'); assert.equal(r.name, 'g'); assert.equal(r.terms[0].name, 'T');
});
test('contributions add to 100 percent and are sorted', () => {
  const r = analyze('a = 1 ± 0.1\nb = 2 ± 0.1\nc = 3 ± 0.5', 'a*b*c');
  near(r.terms.reduce((s, t) => s + t.share, 0), 1);
  for (let i = 1; i < r.terms.length; i++) assert.ok(r.terms[i - 1].share >= r.terms[i].share);
});
test('precedence: -x^2 is -(x^2), powers are right-associative, 2^-1 works', () => {
  const v = (s) => analyze('x = 3', s).value;
  assert.equal(v('-x^2'), -9); assert.equal(v('2^3^2'), 512); assert.equal(v('2^-1'), 0.5); assert.equal(v('10 - 4 - 3'), 3); assert.equal(v('8/4/2'), 1);
});
test('repeated readings give the mean and the standard error', () => {
  const { vars } = parseVariables('T = [2, 4, 6, 8]');
  near(vars[0].value, 5); near(vars[0].unc, Math.sqrt(20 / 3) / 2);
});
test('uncertainty notations: ±, +-, percent and 12.3(4)', () => {
  const { vars } = parseVariables('a = 12.3(4)\nb = 5 ± 2%\nc = 7 +- 0.5\nd = 1200(30)\ne = 1.5e3(2)');
  near(vars[0].unc, 0.4); near(vars[1].unc, 0.1); near(vars[2].unc, 0.5); near(vars[3].unc, 30);
  near(vars[4].unc, 2 * 10 ** (3 - 1));
});
test('errors are readable and nothing throws', () => {
  const e = (v, x) => analyze(v, x).error;
  assert.match(e('x = 1 ± 0.1', 'x + y'), /"y" has no value/);
  assert.match(e('x = 1 ± 0.1', '2 x'), /\*/);
  assert.match(e('x = 1 ± 0.1', '(x + 2'), /closing bracket/);
  assert.match(e('x = 1 ± 0.1', 'sin x'), /needs brackets/);
  assert.match(e('x = 0 ± 0.1', '1/x'), /does not give a number/);
  assert.match(e('x = 1 ± -0.1', 'x'), /negative/);
  assert.match(e('x = 1 ± 0.1\nx = 2', 'x'), /twice/);
  assert.match(e('x = 1 ±', 'x'), /could not read/);
  assert.match(e('x = 1', ''), /Type a formula/);
});
test('rounding: one significant figure, two when the first digit is 1', () => {
  assert.equal(formatResult(9.81, 0.0196).text, '9.81 ± 0.02');
  assert.equal(formatResult(9.81, 0.0123).text, '9.810 ± 0.012');
  assert.equal(formatResult(9.81, 0.096).text, '9.8 ± 0.1');
  assert.equal(formatResult(123456, 1234).text, '123500 ± 1200');
  assert.equal(formatResult(0.000123, 0.0000045).text, '(1.23 ± 0.05) × 10^-4');
  assert.equal(formatResult(167.2, 988.9).text, '0 ± 1000');
  assert.equal(formatResult(2.5, 0.15).text, '2.50 ± 0.15');
});
test('half rounds up on the printed digits (1.005 -> 1.01, not the binary 1.00)', () => {
  assert.equal(formatResult(1.005, 0.12).text, '1.01 ± 0.12');
  assert.equal(roundAt(2.5, 0).R, 3n);
});
test('a nonlinear formula with large uncertainty is flagged; a gentle one is not', () => {
  assert.equal(analyze('x = 1 ± 0.4', '1/x', { seed: 3 }).check.nonlinear, true);
  assert.equal(analyze('x = 10 ± 0.1', 'sqrt(x)', { seed: 3 }).check.nonlinear, false);
});
test('simulation is repeatable for a seed and its sd matches the linear one for a linear formula', () => {
  const a = analyze('x = 4 ± 0.3\ny = 2 ± 0.1', '3*x - y', { seed: 9 }), b = analyze('x = 4 ± 0.3\ny = 2 ± 0.1', '3*x - y', { seed: 9 });
  assert.equal(a.sim.sd, b.sim.sd);
  assert.ok(Math.abs(a.sim.sd / a.sigma - 1) < 0.03, a.sim.sd / a.sigma);
});
test('halving the biggest contributor: the promised new uncertainty is exact', () => {
  const r = analyze('a = 1 ± 0.3\nb = 1 ± 0.4', 'a + b');
  near(r.halving.sigma, Math.sqrt(0.15 ** 2 + 0.3 ** 2) === 0 ? 0 : Math.sqrt(0.3 ** 2 + 0.2 ** 2));
  assert.equal(r.halving.name, 'b');
});
test('derivatives of every function match a finite difference', () => {
  for (const f of ['sin', 'cos', 'tan', 'atan', 'sinh', 'cosh', 'tanh', 'exp', 'ln', 'log10', 'sqrt', 'cbrt']) {
    const x = 0.7, h = 1e-6, ast = parseExpr(f + '(x)');
    const ev = (t) => evalDual(ast, { x: { v: t, idx: 0 } }, 1);
    const fd = (ev(x + h).v - ev(x - h).v) / (2 * h);
    near(ev(x).g[0], fd, 1e-6);
  }
  for (const f of ['asin', 'acos']) { const ast = parseExpr(f + '(x)'), ev = (t) => evalDual(ast, { x: { v: t, idx: 0 } }, 1); near(ev(0.3).g[0], (ev(0.3 + 1e-6).v - ev(0.3 - 1e-6).v) / 2e-6, 1e-6); }
});
test('rng is deterministic', () => { const a = rng(1), b = rng(1); assert.equal(a(), b()); });
test('each half of the nonlinearity flag can fire on its own', () => {
  const bias = analyze('x = 1 ± 0.4', 'x^2', { seed: 3 }); // mean shifts by 0.2 sigma, spread only 4% off
  assert.ok(Math.abs(bias.check.ratio - 1) < 0.08 && Math.abs(bias.check.bias) > 0.1 && bias.check.nonlinear, JSON.stringify(bias.check));
  const spread = analyze('x = 1 ± 0.5', 'x + 0.5*(x-1)^3', { seed: 3 }); // odd about the mean: no bias, spread 11% off
  assert.ok(Math.abs(spread.check.ratio - 1) > 0.08 && Math.abs(spread.check.bias) < 0.1 && spread.check.nonlinear, JSON.stringify(spread.check));
});
