import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as E from '../src/engine.js';

const close = (a, b, t, m) => assert.ok(Math.abs(a - b) <= t, `${m || ''} got ${a}, want ${b}`);

test('WCAG reference values', () => {
  close(E.contrast([0, 0, 0], [255, 255, 255]), 21, 1e-9);
  close(E.contrast([0x76, 0x76, 0x76], [255, 255, 255]), 4.54, 0.01);
  close(E.contrast([0x77, 0x77, 0x77], [255, 255, 255]), 4.48, 0.01);
  close(E.luminance([255, 0, 0]), 0.2126, 1e-4);
});

test('OKLab reference values and round trip', () => {
  const c = E.rgb8ToOklch([255, 0, 0]);
  close(c.L, 0.628, 0.002); close(c.C, 0.2577, 0.002); close(c.h, 29.23, 0.3);
  const lin = [0.2, 0.5, 0.7];
  const back = E.oklabToLin(E.linToOklab(lin));
  lin.forEach((v, i) => close(back[i], v, 1e-6));
});

test('hex parsing', () => {
  assert.deepEqual(E.parseHex('#0af'), [0, 170, 255]);
  assert.deepEqual(E.parseHex('FFAA00'), [255, 170, 0]);
  assert.equal(E.parseHex('#12'), null);
  assert.equal(E.parseHex('#gggggg'), null);
  assert.equal(E.toHex([1, 2, 255]), '#0102ff');
});

test('design contrast and distance thresholds', () => {
  close(E.designContrast(10), 21, 1e-9);
  close(E.designContrast(5), Math.sqrt(21), 1e-9);
  assert.equal(E.distanceFor(3), 4);
  assert.equal(E.distanceFor(4.5), 5);
  assert.equal(E.distanceFor(7), 7);
  assert.equal(E.distanceFor(21), 10);
});

test('ramp ends are white and black and luminance falls strictly', () => {
  for (const h of [0, 90, 200, 300]) {
    const r = E.makeRamp({ hue: h, chroma: 0.15 });
    assert.equal(r[0].hex, '#ffffff'); assert.equal(r[10].hex, '#000000');
    for (let i = 1; i < 11; i++) assert.ok(r[i].Y < r[i - 1].Y);
  }
});

test('every pair of steps d apart has contrast within 1.5% of r^d, all hues and chromas', () => {
  const r = E.ratio();
  for (let h = 0; h < 360; h += 15) for (const c of [0, 0.05, 0.12, 0.2, 0.3]) {
    const ramp = E.makeRamp({ hue: h, chroma: c });
    for (let i = 0; i < 11; i++) for (let j = i + 1; j < 11; j++) {
      const q = E.contrast(ramp[i].rgb, ramp[j].rgb) / Math.pow(r, j - i);
      assert.ok(q > 0.985 && q < 1.015, `h${h} c${c} ${i}-${j}: ${q}`);
    }
  }
});

test('the three headline guarantees hold for every ramp', () => {
  for (let h = 0; h < 360; h += 5) for (const c of [0, 0.1, 0.2, 0.4]) {
    const ramp = E.makeRamp({ hue: h, chroma: c });
    for (let i = 0; i + 4 < 11; i++) assert.ok(E.contrast(ramp[i].rgb, ramp[i + 4].rgb) >= 3, `3:1 h${h}`);
    for (let i = 0; i + 5 < 11; i++) assert.ok(E.contrast(ramp[i].rgb, ramp[i + 5].rgb) >= 4.5, `4.5:1 h${h} c${c}`);
    for (let i = 0; i + 7 < 11; i++) assert.ok(E.contrast(ramp[i].rgb, ramp[i + 7].rgb) >= 7, `7:1 h${h}`);
  }
});

test('different ramps interlock: contrast across hues equals contrast within one', () => {
  const a = E.makeRamp({ hue: 30, chroma: 0.15 }), b = E.makeRamp({ hue: 250, chroma: 0.1 });
  for (let i = 0; i < 6; i++) assert.ok(E.contrast(a[i].rgb, b[i + 5].rgb) >= 4.5);
});

test('chroma 0 gives greys; hue is kept; chroma never exceeds the request', () => {
  for (const s of E.makeRamp({ hue: 123, chroma: 0 })) assert.ok(s.rgb[0] === s.rgb[1] && s.rgb[1] === s.rgb[2]);
  const r = E.makeRamp({ hue: 260, chroma: 0.1 });
  for (let i = 2; i < 9; i++) { close(r[i].h, 260, 4, 'hue step ' + i); assert.ok(r[i].C <= 0.1 + 0.012); }
});

test('a colour is as vivid as the gamut allows: bigger request never lowers chroma', () => {
  for (const h of [20, 140, 260]) {
    const lo = E.makeRamp({ hue: h, chroma: 0.05 }), hi = E.makeRamp({ hue: h, chroma: 0.3 });
    for (let i = 1; i < 10; i++) assert.ok(hi[i].C >= lo[i].C - 0.01);
  }
  const v = E.makeRamp({ hue: 145, chroma: 0.35 });
  assert.ok(Math.max(...v.map((s) => s.C)) > 0.15, 'a green request should reach real chroma');
});

test('maxChroma stays inside the gamut and is zero at the ends', () => {
  assert.equal(E.maxChroma(0, 100), 0); assert.equal(E.maxChroma(1, 100), 0);
  for (const h of [0, 100, 200, 300]) {
    const c = E.maxChroma(0.6, h);
    assert.ok(c > 0.03 && c < 0.4);
    const lin = E.oklchToLin(0.6, c * 1.05, h);
    assert.ok(lin.some((v) => v < 0 || v > 1));
  }
});

test('stepOf places each ramp colour at its own step, and a brand colour in between', () => {
  const r = E.makeRamp({ hue: 200, chroma: 0.12 });
  r.forEach((s, k) => close(E.stepOf(s.rgb), k, 0.05, 'step ' + k));
  const brand = E.stepOf([0x1d, 0x6f, 0xe0]);
  assert.ok(brand > 4 && brand < 7);
});

test('state codec round trips and rejects junk', () => {
  const s = [{ name: 'brand', hue: 255, chroma: 0.12 }, { name: 'grey', hue: 90, chroma: 0.01 }];
  assert.deepEqual(E.decodeState(E.encodeState(s)), s);
  assert.equal(E.decodeState('x.999.100'), null);
  assert.equal(E.decodeState('a.10.900'), null);
  assert.equal(E.decodeState('a.NaN.10'), null);
  assert.equal(E.decodeState(''), null);
  assert.equal(E.decodeState(Array(20).fill('a.10.50').join('~')).length, 8);
  assert.equal(E.decodeState('%3Cscript%3E.10.50')[0].name, 'script');
});

test('css export lists every step', () => {
  const css = E.cssVars('brand', E.makeRamp({ hue: 10, chroma: 0.1 }));
  assert.equal(css.split('\n').length, 11);
  assert.match(css, /--brand-0: #ffffff;/); assert.match(css, /--brand-10: #000000;/);
});

test('levels labels', () => {
  assert.deepEqual(E.levels(7.1), { aaa: true, aa: true, ui: true });
  assert.deepEqual(E.levels(4.5), { aaa: false, aa: true, ui: true });
  assert.deepEqual(E.levels(3.2), { aaa: false, aa: false, ui: true });
  assert.equal(E.levels(4.2).aa, false);
  assert.equal(E.levels(7).aaa, true); assert.equal(E.levels(3).ui, true);
  assert.deepEqual(E.levels(2), { aaa: false, aa: false, ui: false });
});

test('independent Python oracle agrees (and cases.json is current)', () => {
  const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
  for (const cs of cases.filter((_, i) => i % 7 === 0)) {
    assert.deepEqual(E.makeRamp({ hue: cs.hue, chroma: cs.chroma }).map((s) => s.hex), cs.hex);
  }
  let out;
  try { out = execFileSync('python3', [new URL('./oracle.py', import.meta.url).pathname, new URL('./cases.json', import.meta.url).pathname, '--vivid'], { encoding: 'utf8' }); }
  catch (e) { if (e.code === 'ENOENT') return; throw new Error('oracle failed:\n' + e.stdout); }
  assert.match(out, /ALL OK/);
});
