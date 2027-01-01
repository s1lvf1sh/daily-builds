// Engine tests. Run: node --test test/engine.test.mjs   (regenerate expected.json with: python3 -I test/oracle.py)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const B = require('../src/breaker.js');
const X = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url), 'utf8'));
const len = (t) => t.length;
const MONO = { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 };
const close = (a, b, m) => assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b)), `${m}: ${a} vs ${b}`);
const words = (s) => B.paragraphs(s)[0];
const mono = (s, o) => B.atoms(words(s), Object.assign({ measure: len }, o));

test('paragraphs split on blank lines and ignore extra spaces', () => {
  assert.deepEqual(B.paragraphs('a\n \nb\n\t\nc'), [['a'], ['b'], ['c']]);
  assert.deepEqual(B.paragraphs('a  b\nc\n\n\n d\t e \r\n\r\nf'), [['a', 'b', 'c'], ['d', 'e'], ['f']]);
  assert.deepEqual(B.paragraphs('  \n\n '), []);
});

test('atoms: spaces, soft hyphens, literal hyphens and empty marks', () => {
  const a = mono('well-known extra|ordinary a');
  assert.deepEqual(a.map((x) => [x.text, x.after]), [['well-', 'hard'], ['known', 'space'], ['extra', 'soft'], ['ordinary', 'space'], ['a', 'end']]);
  assert.deepEqual(mono('un\u00ADbreak').map((x) => x.after), ['soft', 'end']);
  assert.deepEqual(mono('abc| x').map((x) => [x.text, x.after]), [['abc', 'space'], ['x', 'end']]);   // a mark at the edge is dropped
  assert.deepEqual(mono('ab|cd', { allowSoft: false }).map((x) => x.text), ['abcd']);
  // marks off but rough on: the user's marks are ignored and the rough rule applies
  assert.deepEqual(mono('pic|ture happen', { allowSoft: false, rough: true }).map((x) => x.text), ['pic', 'ture', 'hap', 'pen']);
  // a word the user marked is left as marked even when rough is on
  assert.deepEqual(mono('pi|cture', { allowSoft: false, rough: true }).map((x) => x.text), ['pic', 'ture']);
  assert.deepEqual(mono('pic\u00ADture', { rough: true }).map((x) => x.text), ['pic', 'ture']);
  assert.deepEqual(mono('hap|pen', { rough: true }).map((x) => x.text), ['hap', 'pen']);
  assert.deepEqual(mono('a-,b').map((x) => x.text), ['a-,b']);   // a hyphen before punctuation is not a break
  assert.deepEqual(mono('a-b -x x-').map((x) => [x.text, x.after]), [['a-', 'hard'], ['b', 'space'], ['-x', 'space'], ['x-', 'end']]);  // only a hyphen between letters or digits is a break
});

test('rough hyphenation offers only VC|CV breaks and keeps the letters', () => {
  assert.equal(B.roughBreaks('happen'), 'hap|pen');
  assert.equal(B.roughBreaks('picture'), 'pic|ture');
  assert.equal(B.roughBreaks('cat'), 'cat');               // short
  assert.equal(B.roughBreaks('strengths'), 'strengths');   // no vowel pair around a consonant pair
  for (const w of ['communicate', 'hamburger', 'understanding', 'pattern', 'tomorrow']) assert.equal(B.roughBreaks(w).replace(/\|/g, ''), w);
  assert.equal(B.roughBreaks('it\'s'), 'it\'s');
  assert.equal(B.roughBreaks('upper'), 'upper');           // five letters is too short to break
  assert.equal(B.roughBreaks('bravely'), 'bravely');       // never leaves one letter before the break
  assert.equal(B.roughBreaks('rzabbe'), 'rzabbe');         // never leaves two letters after the break
  assert.equal(B.roughBreaks('dabeau'), 'dabeau');         // the break needs two consonants together
  assert.equal(B.roughBreaks("happen's"), "happen's");     // letters only
});

test('badness: exact values worked by hand', () => {
  const sp = { space: 4, stretch: 2, shrink: 1, hyphenWidth: 1 };
  // 10 wide column, natural 8 with 2 spaces: r = 2 / (2*2) = 0.5, badness = 100 * 0.125 = 12.5
  close(B.badness(8, 2, 10, sp, false).b, 12.5, 'stretch');
  // natural 12 with 3 spaces, shrink room 3: r = -2/3, badness = 100 * 8/27
  close(B.badness(12, 3, 10, sp, false).b, 100 * 8 / 27, 'shrink');
  // last line never stretches
  assert.equal(B.badness(3, 2, 10, sp, true).b, 0);
  // exactly full has badness 0 even with no spaces
  assert.equal(B.badness(10, 0, 10, sp, false).b, 0);
  // a single word short of the column cannot stretch: capped
  assert.equal(B.badness(7, 0, 10, sp, false).b, B.BIG);
  // too wide to shrink: OVER plus the overflow beyond the shrink room (natural 14, room 3 -> overflow 1)
  assert.equal(B.badness(14, 3, 10, sp, false).b, B.OVER + 1);
  assert.equal(B.badness(14, 3, 10, sp, false).over, 1);
  // stretch 0: a line that is short cannot be stretched, and one that is exactly full is fine
  assert.equal(B.badness(8, 2, 10, { space: 4, stretch: 0, shrink: 1, hyphenWidth: 1 }, false).b, B.BIG);
  assert.equal(B.badness(10, 2, 10, { space: 4, stretch: 0, shrink: 1, hyphenWidth: 1 }, false).b, 0);
  // no shrink at all (plain text): any excess is overfull
  assert.equal(B.badness(11, 2, 10, { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 }, false).over, 1);
});

test('hand-worked paragraph: "aa bb cc dd" in a column of 5', () => {
  const at = mono('aa bb cc dd');
  // Lines "aa bb" / "cc dd" fill exactly: demerits 2 * (10 + 0)^2 ... the last line is 5 wide too, so no stretch needed.
  const r = B.bestFit(at, 5, MONO);
  assert.deepEqual(r.lines.map((l) => [l.from, l.to]), [[0, 1], [2, 3]]);
  assert.equal(r.total, 200);
  assert.deepEqual(B.toText(at, r, 5, MONO), ['aa bb', 'cc dd']);
});

test('first fit and best fit differ on a known paragraph, and best is cheaper', () => {
  // found by search and then worked by hand: column 9
  const at = mono('aa bbbb c ddd ee ffff g hh');
  const g = B.firstFit(at, 9, MONO), b = B.bestFit(at, 9, MONO);
  // first fit packs "aa bbbb c" (9, exact) then "ddd ee" (6, a gap of 3 over 1 space: r = 3, badness 2700)
  assert.deepEqual(B.toText(at, g, 9, MONO), ['aa bbbb c', 'ddd    ee', 'ffff g hh']);
  // best fit gives up the exact first line so that the second is less loose
  assert.deepEqual(B.toText(at, b, 9, MONO), ['aa   bbbb', 'c ddd  ee', 'ffff g hh']);
  // demerits, worked by hand. First fit: 100 + (10+2700)^2 + 100. Best: "aa bbbb" 7 wide, gap 2 on 1 space,
  // r = 2, badness 800, (810)^2 = 656100; "c ddd ee" 8 wide, gap 1 on 2 spaces, r = .5, badness 12.5, 22.5^2 = 506.25; last line 100.
  assert.equal(g.total, 100 + 7344100 + 100);
  assert.equal(b.total, 656100 + 506.25 + 100);
  assert.ok(b.total < g.total);
});

test('a word wider than the column is an overfull line and is reported', () => {
  const at = mono('hi extraordinary ok');
  const r = B.bestFit(at, 6, MONO);
  assert.ok(r.overfull >= 1);
  assert.ok(r.lines.some((l) => l.over > 0));
  const g = B.firstFit(at, 6, MONO);
  assert.ok(g.overfull >= 1);
});

test('hyphens: allowed breaks can lower the cost, and turning them off removes all hyphens', () => {
  const at = mono('an extra|ordinary day|dream plan', {});
  const on = B.bestFit(at, 10, MONO, { hyphens: true }), off = B.bestFit(at, 10, MONO, { hyphens: false });
  assert.ok(on.total <= off.total);
  assert.equal(off.hyphens, 0);
  assert.equal(B.firstFit(at, 10, MONO, { hyphens: false }).hyphens, 0);
  for (const r of [on, off]) assert.equal(r.lines[r.lines.length - 1].to, at.length - 1);
});

test('two hyphens in a row cost extra', () => {
  const at = [{ text: 'a', width: 3, after: 'soft' }, { text: 'b', width: 3, after: 'soft' }, { text: 'c', width: 3, after: 'end' }];
  const sp = { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 };
  const p = B.DEFAULTS;
  const one = B.lineCost(at, 0, 0, 4, sp, false, false, p), two = B.lineCost(at, 0, 0, 4, sp, false, true, p);
  assert.equal(two.demerits - one.demerits, p.doubleHyphenDemerit);
  assert.equal(one.demerits, (p.linePenalty + 0) ** 2 + p.hyphenDemerit);   // 3 + hyphen 1 fills 4 exactly
});

test('oracle: best fit total equals the cheapest of every possible set of breaks (500 paragraphs)', () => {
  assert.equal(X.cases.length, 500);
  let hyph = 0, over = 0;
  for (const [i, c] of X.cases.entries()) {
    const at = c.atoms.map((a) => ({ text: 'x', width: a.width, after: a.after }));
    const sp = { space: c.sp.space, stretch: c.sp.stretch, shrink: c.sp.shrink, hyphenWidth: c.sp.hw };
    const r = B.bestFit(at, c.L, sp, { hyphens: c.hyphens });
    close(r.total, c.best, `case ${i} best total`);
    const f = B.firstFit(at, c.L, sp, { hyphens: c.hyphens });
    assert.deepEqual(f.lines.map((l) => l.to), c.first_ends, `case ${i} first-fit breaks`);
    close(f.total, c.first_total, `case ${i} first-fit total`);
    assert.ok(r.total <= f.total + 1e-6, `case ${i}: best never loses to first fit`);
    hyph += r.hyphens; over += r.overfull;
  }
  assert.ok(hyph > 20 && over > 20, 'the sample contains hyphenated and overfull results: ' + hyph + ', ' + over);
});

test('oracle: paragraphs where a search that ignored the double-hyphen penalty could pick a dearer answer', () => {
  assert.ok(X.double_hyphen_cases.length >= 20, 'found ' + X.double_hyphen_cases.length);
  for (const [i, c] of X.double_hyphen_cases.entries()) {
    const at = c.atoms.map((a) => ({ text: 'x', width: a.width, after: a.after }));
    const sp = { space: c.sp.space, stretch: c.sp.stretch, shrink: c.sp.shrink, hyphenWidth: c.sp.hw };
    close(B.bestFit(at, c.L, sp).total, c.best, `case ${i} with penalty`);
    close(B.bestFit(at, c.L, sp, { params: { doubleHyphenDemerit: 0 } }).total, c.without_penalty, `case ${i} without penalty`);
  }
});

test('oracle sweep reaches first-fit losses and ties', () => {
  let better = 0, same = 0;
  for (const c of X.cases) { if (c.best < c.first_total - 1e-6) better++; else same++; }
  assert.ok(better > 100 && same > 20, `${better} better, ${same} same`);
  assert.ok(X.brute_sets > 200000);
});

function bigText() {
  const w = 'the quick brown fox jumps over a lazy dog while seven extraordinary packages wait beside tired horses and unusual-looking machines'.split(' ');
  return w;
}

test('plain text: every line but the last is exactly the column wide, words stay in order, soft hyphens rejoin', () => {
  const src = bigText().concat(['hap|pen', 'under|stand|ing', 'pic|ture']);
  const plain = src.map((w) => w.replace(/\|/g, ''));
  for (const L of [14, 18, 22, 30, 45, 60]) {
    const at = B.atoms(src, { measure: len });
    for (const f of [B.firstFit, B.bestFit]) {
      const r = f(at, L, MONO);
      const lines = B.toText(at, r, L, MONO);
      lines.forEach((ln, k) => {
        const ov = r.lines[k].over > 0;
        if (k < lines.length - 1 && !ov && r.lines[k].spaces > 0) assert.equal(ln.length, L, `L=${L} line ${k}: "${ln}"`);
        assert.ok(!/^ | $/.test(ln), 'no leading or trailing space');
      });
      // read it back: join lines, remove a hyphen at a line end that came from a soft break
      let back = '';
      lines.forEach((ln, k) => {
        const soft = at[r.lines[k].to].after === 'soft';
        back += (soft ? ln.slice(0, -1) : ln.replace(/\s+/g, ' ')) + (soft || at[r.lines[k].to].after === 'hard' ? '' : ' ');
      });
      assert.equal(back.replace(/\s+/g, ' ').trim(), plain.join(' '));
    }
  }
});

test('plain text: a leftover space goes to the first gap on even rows and the last gap on odd rows', () => {
  const at = mono('aa bb cc dd ee ff gg');
  const r = B.describe(at, [2, 5, 6], 9, MONO, B.DEFAULTS);
  assert.deepEqual(B.toText(at, r, 9, MONO), ['aa  bb cc', 'dd ee  ff', 'gg']);
});

test('empty paragraph and bad widths', () => {
  const r = B.bestFit([], 10, MONO); assert.equal(r.lines.length, 0); assert.equal(r.total, 0);
  assert.throws(() => B.bestFit(mono('a b'), 0, MONO), /positive/);
  assert.throws(() => B.firstFit(mono('a b'), -3, MONO), /positive/);
  assert.throws(() => B.bestFit(mono('a b'), 5, { space: -1, stretch: 1, shrink: 0, hyphenWidth: 1 }), /negative/);
});

test('speed: a 1,500-word paragraph is broken by best fit quickly', () => {
  const w = []; for (let i = 0; i < 1500; i++) w.push('word'.slice(0, 2 + (i * 7) % 3) + 'x'.repeat(i % 5));
  const at = B.atoms(w, { measure: len });
  const t0 = Date.now(); const r = B.bestFit(at, 60, MONO); const ms = Date.now() - t0;
  assert.ok(r.lines.length > 20); assert.ok(ms < 5000, ms + ' ms');
});
