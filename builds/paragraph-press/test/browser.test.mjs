// Drives the real page in headless Chromium. Needs a static server on the repository root:
//   python3 -m http.server 8123   then   NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const B = require('../src/breaker.js');
const base = process.env.BASE || 'http://localhost:8123/builds/paragraph-press/index.html';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = (m) => console.log('ok', ++n, m);
async function fresh(opts = {}) { const c = await b.newContext({ viewport: { width: 1100, height: 900 }, acceptDownloads: true, ...opts }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await p.goto(base); return p; }
const MONO = { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 };
const setWidth = async (p, w) => { await p.fill('#wn', String(w)); };
const stat = async (p, panel, name) => (await p.locator(`#s${panel} li`, { hasText: name }).innerText()).replace(name, '').trim();

let p = await fresh();
assert.equal(await p.locator('#A .ln').count() > 5, true);
assert.equal(await p.locator('#B .para').count(), 2); ok('page loads with two paragraphs in each panel and no console errors yet');
assert.match(await p.locator('#sweep svg').getAttribute('aria-label'), /worse at \d+ of \d+ widths/); ok('sweep chart is drawn');

// ---------- plain text: the page equals the engine, and the rules hold ----------
const TEXT = 'Typography is the craft of making words easy to read in the space they have, and paragraphs are where that craft is hardest to do well because every line depends on the lines around it.\n\nShort one here.';
await p.selectOption('#mode', 'mono'); await p.fill('#text', TEXT);
for (const L of [24, 31, 40, 55, 72]) {
  await setWidth(p, L);
  const rows = await p.locator('#B .pre').allInnerTexts();
  const exp = B.paragraphs(TEXT).map((w) => { const at = B.atoms(w, { measure: (t) => t.length }); return B.toText(at, B.bestFit(at, L, MONO), L, MONO); }).flat();
  assert.deepEqual(rows, exp, 'width ' + L);
  const rowsA = await p.locator('#A .pre').allInnerTexts();
  const expA = B.paragraphs(TEXT).map((w) => { const at = B.atoms(w, { measure: (t) => t.length }); return B.toText(at, B.firstFit(at, L, MONO), L, MONO); }).flat();
  assert.deepEqual(rowsA, expA, 'first fit width ' + L);
  const words = rows.join(' ').split(/\s+/).filter(Boolean).join(' ');
  assert.equal(words, TEXT.split(/\s+/).join(' '), 'no word lost or reordered');
}
ok('plain-text rows for both ways equal the engine at 5 widths, and no word is lost');
await setWidth(p, 31);
const rows = await p.locator('#B .pre').allInnerTexts(); const gut = await p.locator('#B .gut').allInnerTexts();
rows.forEach((r, i) => { if (!/last|overfull|one word/.test(gut[i])) assert.equal(r.length, 31, `row ${i} "${r}"`); });
ok('every non-final line is exactly 31 characters wide');
// totals shown equal the engine's
const tot = (f) => B.paragraphs(TEXT).map((w) => { const at = B.atoms(w, { measure: (t) => t.length }); return f(at, 31, MONO).total; }).reduce((a, c) => a + c, 0);
const shown = (s) => Number(s.replace(/,/g, ''));
assert.equal(shown(await stat(p, 'A', 'Demerits')), Math.round(tot(B.firstFit))); assert.equal(shown(await stat(p, 'B', 'Demerits')), Math.round(tot(B.bestFit))); ok('both demerit totals on the page equal the engine\'s');
// copy and download give the same text
const ctxp = p.context(); await ctxp.grantPermissions(['clipboard-read', 'clipboard-write']);
const want = await p.evaluate(() => window.__press.textOut());
assert.equal(want.trim().split('\n').filter(Boolean).length, rows.length); assert.ok(want.includes('\n\n'));
await p.click('#copy'); await p.waitForFunction(() => document.querySelector('#cmsg').textContent !== ''); assert.match(await p.locator('#cmsg').innerText(), /Copied \d+ lines/);
assert.equal(await p.evaluate(() => navigator.clipboard.readText()), want); ok('copy puts exactly the chosen-breaks text on the clipboard');
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#dl')]);
const f = path.join(os.tmpdir(), 'pp-' + process.pid + '.txt'); await dl.saveAs(f); assert.equal(fs.readFileSync(f, 'utf8'), want); fs.unlinkSync(f); assert.equal(dl.suggestedFilename(), 'paragraphs.txt'); ok('download file equals the same text');

// ---------- hyphens ----------
await p.fill('#text', 'An extra|ordinary ex|am|ple of un|usual|ly long|winded con|struc|tion appears here.');
await setWidth(p, 22);
const hyOn = await p.locator('#B .pre').allInnerTexts(); assert.ok(hyOn.some((r) => r.endsWith('-')), hyOn.join('|')); assert.ok(Number(await stat(p, 'B', 'Hyphens')) > 0);
await p.uncheck('#hy'); const hyOff = await p.locator('#B .pre').allInnerTexts(); assert.ok(!hyOff.some((r) => r.endsWith('-'))); assert.equal(await stat(p, 'B', 'Hyphens'), '0');
assert.equal(hyOff.join(' ').split(/\s+/).join(' '), 'An extraordinary example of unusually longwinded construction appears here.'); ok('marked hyphens are used when allowed and ignored when off, and the words stay whole');
await p.check('#hy'); await p.fill('#text', 'communication understanding information happening pattern'); await setWidth(p, 20);
await p.uncheck('#hy'); assert.equal(await stat(p, 'B', 'Hyphens'), '0');
await p.check('#rough'); assert.ok(Number(await stat(p, 'B', 'Hyphens')) >= 1); const rr = await p.locator('#B .pre').allInnerTexts(); assert.equal(rr.join('').replace(/-\s*/g, '').replace(/\s+/g, ''), 'communicationunderstandinginformationhappeningpattern'); await p.uncheck('#rough'); ok('rough hyphenation adds breaks and the letters still read back the same');

// ---------- overfull, empty, hostile, too long ----------
await p.fill('#text', 'a Supercalifragilisticexpialidocious b'); await setWidth(p, 20);
assert.ok((await p.locator('#B .gut').allInnerTexts()).includes('overfull')); assert.equal(await stat(p, 'B', 'Overfull'), '1'); ok('a word wider than the column is flagged overfull');
await p.fill('#text', '   \n\n '); assert.match(await p.locator('#terr').innerText(), /Type some text/); assert.equal(await p.locator('#A .ln').count(), 0); assert.equal(await p.locator('#copy').isDisabled(), true); ok('empty text shows a message, clears the panels and disables copy');
await p.fill('#text', '<img src=x onerror="window.pwned=1"> <b>bold</b> & more'); assert.equal(await p.locator('#B img, #B b').count(), 0); assert.equal(await p.evaluate(() => window.pwned), undefined); assert.match(await p.locator('#B').innerText(), /<img src=x onerror="window.pwned=1">/); ok('markup in the text is shown as text, never run');
await p.fill('#text', 'w '.repeat(3100)); assert.match(await p.locator('#terr').innerText(), /more than 3000/); assert.equal(await p.locator('#B .ln').count(), 0); ok('a 3,100-piece paragraph is refused with a reason');
await p.fill('#text', 'w '.repeat(3000)); await p.waitForFunction(() => document.querySelectorAll('#B .ln').length > 10, null, { timeout: 15000 }); ok('3,000 pieces are accepted and set');

// ---------- controls ----------
await p.fill('#text', TEXT); await p.selectOption('#mode', 'mono'); await p.fill('#wn', '200'); assert.notEqual(await p.inputValue('#w'), '200'); ok('an out-of-range number is ignored');
await p.fill('#wn', '50'); assert.equal(await p.inputValue('#w'), '50'); await p.fill('#w', '33'); assert.equal(await p.inputValue('#wn'), '33'); ok('slider and number stay in step');
await p.selectOption('#mode', 'serif'); assert.equal(await p.inputValue('#w'), '420'); await p.selectOption('#mode', 'mono'); assert.equal(await p.inputValue('#w'), '33'); ok('each mode remembers its own width');
await p.locator('#sweep svg').scrollIntoViewIfNeeded(); const svgW = await p.locator('#sweep svg').boundingBox(); await p.mouse.click(svgW.x + svgW.width * 0.5, svgW.y + svgW.height * 0.4); const moved = Number(await p.inputValue('#w')); assert.ok(moved >= 50 && moved <= 62, 'clicked width ' + moved); ok('clicking the chart sets the column width');
await p.close();

// ---------- screen mode: real layout, measured ----------
p = await fresh();
for (const L of [260, 340, 420, 560]) {
  await setWidth(p, L);
  for (const panel of ['A', 'B']) {
    const lines = await p.locator(`#${panel} .ln`).evaluateAll((els, L) => els.map((e) => {
      const t = e.querySelector('.txt'), g = e.querySelector('.gut').textContent, sp = [...t.children].map((s) => s.getBoundingClientRect()), tb = t.getBoundingClientRect();
      return { g, cls: t.className, w: tb.width, left: sp[0].left - tb.left, right: tb.right - sp[sp.length - 1].right, words: t.textContent, n: sp.length };
    }), L);
    for (const l of lines) {
      assert.ok(Math.abs(l.w - L) < 0.6, 'box width');
      const justified = !/left/.test(l.cls);
      if (justified) { assert.ok(Math.abs(l.left - 1) < 0.6 && Math.abs(l.right - 1) < 0.6, `not flush: ${JSON.stringify(l)}`); }
    }
    assert.ok(lines.length > 5);
  }
}
ok('on screen, every justified line touches both edges of the column (measured boxes) at 4 widths, both ways');
const txt = await p.locator('#B .txt').allInnerTexts(); const src = 'A good line break is one you never notice.'; assert.ok(txt.join(' ').replace(/\s+/g, ' ').includes('A good line break is one you never notice.')); ok('the screen lines read back as the text');
await p.setViewportSize({ width: 375, height: 800 }); const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); assert.ok(ov <= 0, 'page overflow ' + ov); ok('375 px wide: no sideways scrolling of the page');
await p.close();
p = await fresh({ colorScheme: 'dark' }); assert.ok(await p.locator('#B .ln').count() > 5); ok('dark mode renders');
await p.close();
assert.deepEqual(errors, [], 'console errors: ' + errors.join('; ')); ok('no console or page errors in the whole run');
await b.close();
