// Run: node --test test/engine.test.mjs   (needs python3 for the oracle test)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const G = require(process.env.ENGINE || '../src/engine.js');
const S = require('../src/samples.js');
const kinds = (s) => G.analyze(s).chars.map((c) => c.kind);
const flagged = (s) => G.analyze(s).findings.map((f) => f.kind);

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('plain ASCII text is never flagged and cleaning leaves it alone', () => {
  let s = '';
  for (let c = 0x20; c < 0x7F; c++) s += String.fromCharCode(c);
  s += '\n\tdone\r\n';
  assert.deepEqual(flagged(s), []);
  assert.equal(G.clean(s), s);
  assert.equal(G.clean(s, { typographic: true, fancy: true, private: true }), s);
});

test('each family of sneaky character is found and named', () => {
  assert.deepEqual(flagged('a\u200Bb'), ['invisible']);
  assert.equal(G.analyze('a\u200Bb').findings[0].name, 'ZERO WIDTH SPACE');
  assert.deepEqual(flagged('x\u202Ey'), ['bidi']);
  assert.deepEqual(flagged('x\u2066y\u2069'), ['bidi', 'bidi']);
  assert.deepEqual(flagged('x\u00A0y\u3000z'), ['space', 'space']);
  assert.deepEqual(flagged('x\u0001y\u007F'), ['control', 'control']);
  assert.deepEqual(flagged('x\uE000y'), ['private']);
  assert.deepEqual(flagged('x\uFFFFy'), ['broken']);
  assert.deepEqual(flagged('x\uD800y'), ['broken']);
  assert.deepEqual(flagged('\u201Chi\u201D'), ['typographic', 'typographic']);
  assert.deepEqual(flagged('\uFF28i'), ['fancy']);
  assert.deepEqual(flagged('\u{1D407}i'), ['fancy']);
  assert.deepEqual(flagged('a\u3164b'), ['invisible']); // Hangul filler is a letter that draws nothing
});

test('tab, newline and carriage return are not control findings', () => {
  assert.deepEqual(flagged('a\tb\nc\r\nd'), []);
});

test('lookalikes need a Latin word around them', () => {
  assert.deepEqual(flagged('p\u0430ypal'), ['lookalike']);
  assert.deepEqual(G.analyze('p\u0430ypal').findings[0].rep, 'a');
  assert.deepEqual(flagged('\u03A1ayPal'), ['lookalike']); // Greek capital rho
  assert.deepEqual(flagged('\u043F\u0440\u0438\u0432\u0435\u0442'), []); // a whole Russian word is fine
  assert.deepEqual(flagged('\u0430\u043E'), []); // all lookalike letters but no Latin: not flagged (documented limit)
  assert.deepEqual(flagged('caf\u00E9 na\u00EFve'), []); // accented Latin is Latin
  assert.deepEqual(flagged('\u2161\u0420'), ['fancy']); // a Roman numeral is not a Latin letter: only the numeral is flagged, as styled
});

test('a zero-width space inside a word does not hide a lookalike', () => {
  assert.deepEqual(flagged('p\u200B\u0430'), ['invisible', 'lookalike']);
});

test('joiners and variation selectors are fine where they belong', () => {
  assert.deepEqual(flagged('\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'), []); // emoji family
  assert.deepEqual(flagged('\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645'), []); // Persian ZWNJ
  assert.deepEqual(flagged('1\uFE0F\u20E3'), []); // keycap
  assert.deepEqual(flagged('\u2764\uFE0F'), []); // heart + VS16
  assert.deepEqual(flagged('a\u200Db'), ['invisible']);
  assert.deepEqual(flagged('a\uFE0F'), ['invisible']);
  assert.deepEqual(flagged('a\u{E0100}'), ['invisible']);
  assert.deepEqual(flagged('\u200D'), ['invisible']); // alone
});

test('hidden tag message round-trips and is found', () => {
  const msg = 'hello, World! 123';
  const t = 'visible' + G.encodeTags(msg);
  const a = G.analyze(t);
  assert.equal(a.hidden, msg);
  assert.equal(a.counts.tag, msg.length);
  assert.equal(a.visibleLength, 7);
  assert.equal(G.clean(t), 'visible');
  assert.equal(G.decodeTags(t), msg);
  assert.equal(G.decodeTags('plain'), '');
});

test('positions: line and column count code points, offsets count UTF-16 units', () => {
  const a = G.analyze('ab\n\u{1F600}\u200Bz');
  const f = a.findings[0];
  assert.deepEqual([f.line, f.col, f.index, f.offset], [2, 2, 4, 5]);
  const g = G.analyze('a\r\nb\u200B').findings[0];
  assert.deepEqual([g.line, g.col], [2, 2]);
});

test('the sample texts say what they claim', () => {
  const login = G.analyze(S.login.text);
  assert.deepEqual(login.findings.map((f) => f.rep), ['a', 'A']);
  assert.equal(G.clean(S.login.text).includes('paypal.com'), true);
  assert.equal(G.analyze(S.code.text).counts.bidi, 4);
  assert.equal(G.analyze(S.secret.text).hidden, 'This sentence carries a hidden note.');
  assert.equal(G.clean(S.secret.text), 'Nothing unusual about this sentence.');
  assert.deepEqual(G.analyze(S.chatbot.text).counts, { typographic: 6, invisible: 2, space: 2 });
});

test('options choose what is cleaned', () => {
  const t = '\u201Cp\u0430y\u201D\u200B';
  assert.equal(G.clean(t), '\u201Cpay\u201D');
  assert.equal(G.clean(t, { typographic: true }), '"pay"');
  assert.equal(G.clean(t, { lookalike: false }), '\u201Cp\u0430y\u201D');
  assert.equal(G.clean(t, { invisible: false }), '\u201Cpay\u201D\u200B');
  assert.equal(G.clean('\u2014\u2026', { typographic: true }), '--...');
  assert.equal(G.clean('\uFF21\uFB01', { fancy: true }), 'Afi');
  assert.equal(G.clean('a\u2028b\u00A0c'), 'a\nb c');
});

test('cleaning is idempotent and leaves nothing of the enabled kinds (random texts)', () => {
  const r = rng(7);
  const pool = ['a', 'b', 'Z', ' ', '\n', '\u0430', '\u043E', '\u03BF', '\u200B', '\u200D', '\u200C', '\u202E', '\u2069', '\u00A0', '\uFE0F', '\u{1F600}', '\u{E0041}', '\uFF21', '\u201C', '\u3164', '\u0001', '\uE000', '\u0645', '\u20E3', '1'];
  for (let n = 0; n < 3000; n++) {
    let s = ''; const len = Math.floor(r() * 16);
    for (let i = 0; i < len; i++) s += pool[Math.floor(r() * pool.length)];
    const opts = {}; for (const k of G.ORDER) opts[k] = r() < 0.5;
    const c1 = G.clean(s, opts);
    assert.equal(G.clean(c1, opts), c1, 'not idempotent for ' + JSON.stringify(s) + JSON.stringify(opts));
    for (const f of G.analyze(c1).findings) assert.ok(!opts[f.kind], 'left a ' + f.kind + ' in ' + JSON.stringify(c1));
  }
});

test('escapeText leaves no hidden character behind', () => {
  const e = G.escapeText('p\u0430y\u200B\u202Ex' + G.encodeTags('hi'));
  assert.equal(e, 'p<U+0430>y<U+200B><U+202E>x<U+E0068><U+E0069>');
  for (const f of G.analyze(e).findings) assert.ok(['typographic', 'fancy'].includes(f.kind));
});

test('the table of lookalikes maps only Cyrillic and Greek letters to ASCII letters', () => {
  for (const [cp, ascii] of Object.entries(G.LOOKALIKES)) {
    const ch = String.fromCodePoint(+cp);
    assert.ok(/^\p{Script=Cyrillic}$|^\p{Script=Greek}$/u.test(ch), cp);
    assert.ok(/^[A-Za-z]$/.test(ascii), cp);
  }
});

test('independent Python oracle agrees on 4000 random texts and on every code point', { skip: !!process.env.GG_NO_ORACLE }, () => {
  const here = fileURLToPath(new URL('.', import.meta.url));
  const r = spawnSync('python3', ['-I', here + 'oracle.py'], { encoding: 'utf8', env: { ...process.env, ENGINE: process.env.ENGINE || '' }, timeout: 240000 });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /fuzz: 4000 cases, 0 mismatches/);
  assert.match(r.stdout, /ORACLE OK/);
});

test('details that earlier mutants slipped past', () => {
  // lookalikes and styled letters still show on screen, so they count as visible
  assert.equal(G.analyze(S.login.text).visibleLength, G.analyze(S.login.text).length);
  // the whole printable ASCII range survives a tag round trip, including its last character
  const all = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~';
  assert.equal(G.decodeTags(G.encodeTags(all)), all);
  assert.equal(G.analyze(G.encodeTags(all)).hidden, all);
  // typographic marks stay readable when escaping, and private-use text is left alone by default
  assert.equal(G.escapeText('\u201Cx\u201D\u00A0'), '\u201Cx\u201D<U+00A0>');
  assert.equal(G.clean('a\uE000b'), 'a\uE000b');
  assert.equal(G.clean('a\uE000b', { private: true }), 'ab');
});
