// Drives the real page in headless Chromium. NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); const P = require('../src/palette.js');
const url = new URL('../index.html', import.meta.url).href; const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw, hash) {
  const ctx = await b.newContext({ viewport: { width: vw || 1000, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + (hash || '')); return pg;
}
const st = pg => pg.locator('#status').evaluate(e => ({ ...e.dataset, text: e.innerText, cls: e.className }));
const DEF = '#e41a1c #4daf4a #377eb8 #984ea3 #ff7f00 #a65628';
const cellColors = pg => pg.$$eval('td.cell', tds => tds.map(t => ({ k: t.dataset.kind, bg: t.style.background })));
const rgbOf = s => s.match(/\d+/g).map(Number);

let pg = await fresh(1000);
assert.equal(await pg.inputValue('#input'), DEF); let s = await st(pg); const a = P.analyse(P.parseList(DEF).colors, 10);
assert.equal(s.bad, String(a.bad)); assert.equal(s.worst, a.worst.toFixed(2)); assert.equal(s.ok, '0'); assert.equal(s.cls, 'bad'); ok('default palette: the page reports the same bad-pair count and worst gap as the engine (' + a.bad + ', ' + s.worst + ')');
// every swatch the page paints equals the engine's simulation (to within rounding)
const cols = P.parseList(DEF).colors, cc = await cellColors(pg); assert.equal(cc.length, 24);
cc.forEach((c, i) => { const exp = P.simulate(cols[i % 6], c.k), got = rgbOf(c.bg); got.forEach((v, q) => assert.ok(Math.abs(v - exp[q]) <= 0.51, `${c.k} swatch ${i}`)); }); ok('all 24 painted swatches equal the engine\'s simulations');
const items = await pg.$$eval('#pairs li.bad', l => l.map(e => [+e.dataset.i, +e.dataset.j, +e.dataset.min])); assert.equal(items.length, a.bad);
assert.deepEqual(items.map(x => [x[0], x[1]]), a.pairs.slice(0, a.bad).map(p => [p.i, p.j])); ok('failing pairs are listed in the engine\'s order');
if (shots) await pg.screenshot({ path: shots + '/before.png', fullPage: true });
// repair
await pg.click('#repair'); await pg.waitForFunction(() => document.getElementById('status').dataset.repair); s = await st(pg);
assert.equal(s.repair, 'ok'); assert.equal(s.ok, '1'); assert.match(s.text, /^Repaired: \d+ colours? changed/); assert.equal(s.cls, 'ok');
const after = await pg.evaluate(() => window.__pal.colors); const ar = P.analyse(after.map(h => P.parseList(h).colors[0]), 10); assert.ok(ar.ok); assert.equal(await pg.inputValue('#input'), after.join(' ')); ok('Repair makes every pair pass (re-checked with the engine) and writes the new colours into the box');
assert.ok(after.some((h, i) => h === DEF.split(' ')[i]), 'repair left at least one colour untouched'); ok('repair left some colours alone');
if (shots) await pg.screenshot({ path: shots + '/after.png', fullPage: true });
assert.ok(await pg.locator('#undo').isEnabled()); await pg.click('#undo'); assert.equal(await pg.inputValue('#input'), DEF); assert.equal((await st(pg)).ok, '0'); assert.ok(await pg.locator('#undo').isDisabled()); ok('Undo restores the original palette');
// locking: keep everything locked -> cannot repair
await pg.$$eval('.lock input', cs => cs.forEach(c => c.click())); await pg.click('#repair'); await pg.waitForFunction(() => document.getElementById('status').dataset.repair === 'partial'); s = await st(pg);
assert.equal(s.moved, '0'); assert.match(s.text, /^Could not fully repair/); assert.equal(await pg.inputValue('#input'), DEF); ok('with every colour kept, repair changes nothing and says it could not fully repair');
// threshold slider
await pg.fill('#input', '#000 #fff'); s = await st(pg); assert.equal(s.ok, '1'); assert.equal(s.worst, '100.00'); ok('black and white pass');
await pg.fill('#input', '#ff0000 #fe0000'); s = await st(pg); assert.equal(s.bad, '1'); await pg.click('#repair'); await pg.waitForFunction(() => document.getElementById('status').dataset.repair); assert.equal((await st(pg)).ok, '1'); ok('two near-identical reds are flagged and repaired');
await pg.fill('#input', '#000 #888'); await pg.locator('#thr').fill('25'); s = await st(pg); assert.equal(s.bad, '0'); assert.equal(await pg.textContent('#thrv'), '25');
await pg.locator('#thr').fill('3'); assert.equal(await pg.textContent('#thrv'), '3'); ok('the threshold slider is read');
// junk and edge input
await pg.fill('#input', '#12 zzz <img src=x onerror=alert(1)> #00f'); assert.match(await pg.textContent('#err'), /Not a colour, ignored/); assert.equal((await st(pg)).count, '1'); assert.equal(await pg.$$eval('#err img, #pairs img', e => e.length), 0); ok('junk is named as ignored, treated as text, and valid colours are kept');
await pg.fill('#input', ''); assert.match((await st(pg)).text, /Paste some colours/); assert.ok(await pg.locator('#repair').isDisabled()); ok('empty input is handled');
await pg.fill('#input', Array.from({ length: 30 }, (_, i) => '#' + (i * 8).toString(16).padStart(2, '0') + '8080').join(' ')); assert.equal((await st(pg)).count, '24'); assert.match(await pg.textContent('#err'), /first 24/); ok('more than 24 colours are cut with a message');
// generate
await pg.fill('#gn', '5'); await pg.click('#gen'); const g = await pg.evaluate(() => window.__pal.colors); assert.deepEqual(g, P.generate(5).map(P.hex)); assert.equal((await st(pg)).ok, '1'); ok('Make a palette gives the engine\'s 5 colours and they all pass');
await pg.selectOption('#gbg', 'dark'); await pg.click('#gen'); assert.deepEqual(await pg.evaluate(() => window.__pal.colors), P.generate(5, [20, 20, 30]).map(P.hex)); ok('dark background changes the palette to the engine\'s dark one');
// share link
const hash = await pg.evaluate(() => location.hash); assert.match(hash, /^#c=[0-9a-f]{6}(,[0-9a-f]{6}){4}&t=3$/);
const p2 = await fresh(1000, hash); assert.deepEqual(await p2.evaluate(() => window.__pal.colors), g.length ? await pg.evaluate(() => window.__pal.colors) : []); assert.equal(await p2.inputValue('#thr'), '3'); ok('the link reopens the same palette and threshold');
for (const bad of ['#c=zzz', '#c=ff0000,<script>', '#t=99', '#c=' + 'ab'.repeat(500)]) { const p3 = await fresh(1000, bad); assert.equal(await p3.inputValue('#input'), DEF); } ok('hostile or broken links fall back to the default palette');
await pg.click('#copy'); await pg.waitForFunction(() => document.getElementById('copy').textContent === 'Link copied'); assert.equal(await pg.evaluate(() => navigator.clipboard.readText()), await pg.evaluate(() => location.href)); ok('Copy link puts the address on the clipboard');
// phone
const ph = await fresh(375); assert.ok(await ph.evaluate(() => document.documentElement.scrollWidth <= 376 || document.body.scrollWidth <= 376)); ok('375 px wide: the page does not scroll sideways (the swatch table scrolls inside its box)');
if (shots) await ph.screenshot({ path: shots + '/phone.png', fullPage: true });
assert.deepEqual(errors, []); ok('no console errors or page errors'); await b.close();
