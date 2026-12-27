// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const L = require('../src/ledger.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = (m) => console.log('ok', ++n, m);
async function fresh(vw = 1100, hash = '', ctxOpts = {}) {
  const ctx = await b.newContext({ viewport: { width: vw, height: 1000 }, permissions: ['clipboard-read', 'clipboard-write'], ...ctxOpts });
  const pg = await ctx.newPage(); pg.on('pageerror', (e) => errors.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + hash); return pg;
}
const rows = (pg, sel) => pg.locator(sel + ' tbody tr').evaluateAll((a) => a.map((r) => [...r.children].map((c) => c.firstChild ? r.children[0] === c ? c.firstChild.textContent.trim() : c.textContent.trim() : '')));
const sheetRows = (pg) => pg.locator('#sheet table').evaluateAll((ts) => ts.map((t) => [...t.querySelectorAll('tbody tr')].map((r) => [r.children[0].childNodes[0].textContent.trim(), r.children[1].textContent.trim()])));

let pg = await fresh();
assert.equal(await pg.locator('#sheet .big').innerText(), '4 \u00d7 300 g'); ok('default preset is the ciabatta with a poolish');
let t = await sheetRows(pg);
assert.equal(t.length, 2); assert.deepEqual(t[0].map((r) => r[0]), ['Bread flour', 'Water', 'Yeast', 'Total']);
assert.equal(t[1].at(-1)[1], '1224'); assert.equal(t[1].at(-2)[0], 'Poolish (all of it)'); ok('two tables, final dough total 1224 g (4 x 300 g plus 2% loss)');
const sum = (rs) => rs.filter((r) => r[0] !== 'Total' && !/all of it/.test(r[0])).reduce((a, r) => a + Number(r[1]), 0);
assert.equal(sum(t[0]), Number(t[0].at(-1)[1])); assert.equal(sum(t[1]) + Number(t[0].at(-1)[1]), 1224); ok('every column on the page adds up to its total');
// page equals engine
const f0 = { flours: [{ name: 'Bread flour', share: 100 }], water: 80, salt: 2.2, yeast: 0.4, extras: [{ name: 'Olive oil', pct: 3 }], pf: { name: 'Poolish', flourPct: 30, hyd: 100, yeastShare: 40 } };
const sh = L.cookSheet(L.batch(f0, { mode: 'pieces', n: 4, each: 300, lossPct: 2 }), 1);
assert.deepEqual(t[0].slice(0, -1).map((r) => Number(r[1])), sh.pf.map((l) => l.g)); assert.deepEqual(t[1].slice(0, -2).map((r) => Number(r[1])), sh.final.map((l) => l.g)); ok('numbers on the page equal the engine\'s cook sheet');
assert.match(await pg.locator('#sheet .pill').nth(1).innerText(), /water 80%/); assert.match(await pg.locator('#sheet .pill').nth(2).innerText(), /final dough water 71\.43%/); ok('shows overall 80% and final-dough 71.43% hydration');
assert.match(await pg.locator('#sheet').innerText(), /rounded from 1\.58 g, 36\.8% off/); assert.match(await pg.locator('#sheet').innerText(), /Set Round to 0\.1 g/); ok('flags a badly rounded small line and suggests 0.1 g');
await pg.selectOption('#step', '0.1'); t = await sheetRows(pg); assert.equal(t[1].at(-1)[1], '1224.0');
assert.equal(Number(t[1].find((r) => r[0] === 'Yeast')[1]), 1.6); ok('0.1 g rounding shows 1.6 g of final yeast');
await pg.selectOption('#step', '1');
if (shots) await pg.screenshot({ path: shots + '/default.png', fullPage: true });

// editing
await pg.fill('#water', '90'); assert.match(await pg.locator('#sheet .pill').nth(1).innerText(), /water 90%/); ok('editing water updates the sheet');
await pg.fill('#pfhyd', '500'); assert.match(await pg.locator('#sheet').innerText(), /holds more water/); ok('a preferment wetter than the dough is refused with a reason');
await pg.fill('#pfhyd', '100');
await pg.click('#addflour'); assert.doesNotMatch(await pg.locator('#sheet').innerText(), /add up to/); assert.equal(await pg.locator('#norm').isVisible(), false);
await pg.fill('#fs1', '50'); assert.match(await pg.locator('#sheet').innerText(), /add up to 150%/); assert.equal(await pg.locator('#norm').isVisible(), true); await pg.click('#norm');
assert.equal(await pg.inputValue('#fs0'), '66.67'); assert.equal(await pg.inputValue('#fs1'), '33.33'); assert.doesNotMatch(await pg.locator('#sheet').innerText(), /add up to/); ok('shares that miss 100% are refused; Make flour shares add to 100% fixes them');
await pg.click('[data-rm="flour"][data-i="1"]'); assert.equal(await pg.locator('#flours input[data-k="fname"]').count(), 1); assert.match(await pg.locator('#sheet').innerText(), /add up to 66.666667%/); await pg.click('#norm'); assert.equal(await pg.inputValue('#fs0'), '100'); ok('removing a flour works, and the leftover share can be normalised to 100%');
await pg.fill('#t-each', '-5'); assert.match(await pg.locator('#sheet').innerText(), /above 0 g/); await pg.fill('#t-each', '300'); ok('a bad amount is refused');
await pg.selectOption('#mode', 'flour'); assert.match(await pg.locator('label[for=t-g]').innerText(), /Flour, g/); ok('switching to "weight of flour" keeps a sensible amount');
const kept = Number(await pg.inputValue('#t-g')); assert.ok(kept > 500 && kept < 900, String(kept));
await pg.selectOption('#mode', 'total'); await pg.fill('#t-g', '1000'); await pg.fill('#water', '70'); await pg.fill('#salt', '2'); await pg.fill('#yeast', '1'); await pg.uncheck('#pfon');
await pg.locator('#extras .rm').click();
t = await sheetRows(pg); assert.equal(t.length, 1); assert.deepEqual(t[0].map((r) => r[1]), ['578', '405', '11', '6', '1000']); ok('1,000 g at 70/2/1 with no preferment: 578.03, 404.62, 11.56, 5.78 exact; rounded 578, 405, 11, 6 (the largest remainders go to yeast and water so the sum stays 1000)');

// recipe reading
pg = await fresh();
await pg.fill('#paste', '1 lb bread flour\n250 ml water\n8 g salt\n3 g instant yeast\n100 g starter (50% hydration)'); await pg.click('#read');
assert.match(await pg.locator('#readmsg').innerText(), /Read 5 lines: 8\d\d g of dough/);
const fr = L.formulaFromRecipe(L.parseRecipe('1 lb bread flour\n250 ml water\n8 g salt\n3 g instant yeast\n100 g starter (50% hydration)').items);
assert.equal(await pg.inputValue('#water'), String(Math.round(fr.formula.water * 100) / 100)); assert.equal(await pg.isChecked('#pfon'), true); assert.equal(await pg.inputValue('#pfhyd'), '50');
ok('pasting a recipe in pounds, ml and a starter fills the formula and the starter becomes the preferment');
assert.match(await pg.locator('#sheet .big').innerText(), /^\d{3} g of dough/); ok('the batch shows the pasted recipe\'s total');
await pg.fill('#paste', '2 cups bread flour\n300 g water\n1,5 kg rye flour\nsalt'); await pg.click('#read');
const em = await pg.locator('#readerrs').innerText(); assert.match(em, /Line 1 .*cups and spoons/); assert.match(em, /Line 3 .*point for decimals/); assert.match(em, /Line 4 /); assert.match(await pg.locator('#readmsg').innerText(), /Not read/);
assert.equal(await pg.inputValue('#water'), String(Math.round(fr.formula.water * 100) / 100)); ok('bad lines are listed by line number with reasons, and the formula is not replaced');
await pg.fill('#paste', '<img src=x onerror=window.pwned=1> 500 g flour\n300 g water'); await pg.click('#read');
assert.equal(await pg.evaluate(() => window.pwned), undefined); assert.equal(await pg.locator('#readerrs img').count(), 0); ok('markup in a pasted line is shown as text and not run');
await pg.fill('#paste', '500 g <b>flour</b>\n300 g water'); await pg.click('#read'); assert.equal(await pg.locator('#flours b').count(), 0); assert.equal(await pg.locator('#sheet b').count(), 0); ok('markup in an ingredient name is not rendered');

// presets and temperature
pg = await fresh();
await pg.click('[data-preset="Sourdough, 75%"]'); assert.equal(await pg.inputValue('#pfname'), 'Levain'); assert.match(await pg.locator('#sheet .big').innerText(), /1800 g of dough/);
t = await sheetRows(pg); assert.equal(t[1].at(-1)[1], '1800'); assert.equal(t[1].find((r) => /Levain/.test(r[0]))[1] > 0, true); ok('Sourdough preset: 1800 g total, flour in two kinds, a levain line');
assert.match(await pg.locator('#tempout').innerText(), /^30(\.0)? °C/); await pg.fill('#t-pf', '25'); await pg.fill('#t-fric', '6');
assert.match(await pg.locator('#tempout').innerText(), /^23 °C water \(4 /); ok('water temperature: 30 °C, then 23 °C with a preferment at 25 and 6 °C friction');
await pg.fill('#t-room', '2'); await pg.fill('#t-flour', '2'); await pg.fill('#t-fric', '0'); await pg.fill('#t-pf', ''); await pg.fill('#t-ddt', '30'); assert.match(await pg.locator('#tempout').innerText(), /43/); ok('too-hot water is warned about');
await pg.fill('#t-ddt', ''); assert.match(await pg.locator('#tempout').innerText(), /Enter numbers/); ok('empty temperature fields give a message, not NaN');
assert.ok(!/NaN|undefined|Infinity/.test(await pg.locator('body').innerText())); 

// link, text and URL safety
pg = await fresh(); await pg.click('#copylink'); const link = await pg.evaluate(() => navigator.clipboard.readText()); assert.match(link, /#%7B/); ok('Copy link puts the formula in the address');
const p2 = await fresh(1100, '#' + link.split('#')[1]); assert.equal(await p2.locator('#sheet .big').innerText(), '4 \u00d7 300 g'); assert.equal(await p2.inputValue('#pfname'), 'Poolish'); ok('opening that link restores the formula');
pg = await fresh(); await pg.click('[data-preset="Soft rolls"]'); await pg.click('#copytext'); const tx = await pg.evaluate(() => navigator.clipboard.readText());
assert.match(tx, /^12 × 70 g\nBread flour: \d+ g/); assert.match(tx, /Total 866 g$|Total \d+ g$/); const nums = [...tx.matchAll(/: (\d+) g/g)].map((m) => +m[1]); assert.equal(nums.reduce((a, x) => a + x, 0), Number(tx.match(/Total (\d+) g/)[1])); ok('Copy as text lists every line and the lines add to the total');
const evil = await fresh(1100, '#' + encodeURIComponent(JSON.stringify({ formula: { flours: [{ name: '<img src=x onerror=window.pwned=1>', share: 100 }], water: 70, salt: 2, yeast: 1, extras: [], pf: null }, target: { mode: 'total', grams: 500 } })));
assert.equal(await evil.evaluate(() => window.pwned), undefined); assert.equal(await evil.locator('#sheet img').count(), 0); ok('a hostile link name is cleaned and nothing runs');
const junk = await fresh(1100, '#%7Bnope'); assert.equal(await junk.locator('#sheet .big').innerText(), '4 \u00d7 300 g'); ok('a broken link falls back to the default');
const junk2 = await fresh(1100, '#' + encodeURIComponent('{"formula":{"flours":[{"name":"a","share":"x"}]},"target":{}}')); assert.equal(await junk2.locator('#sheet .big').innerText(), '4 \u00d7 300 g'); ok('a link with wrong types is refused');

// print and narrow screens
pg = await fresh(); await pg.emulateMedia({ media: 'print' });
assert.equal(await pg.locator('#formulaCard').isVisible(), false); assert.equal(await pg.locator('#sheet').isVisible(), true); assert.equal(await pg.locator('.chips').isVisible(), false); ok('print view hides the editing cards and keeps the cook sheet');
const pdf = await pg.pdf({ preferCSSPageSize: true }); const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length; assert.equal(pages, 1); ok('the print-out is 1 page');
if (shots) { await pg.screenshot({ path: shots + '/print.png' }); }
pg = await fresh(375); assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 376), 'horizontal overflow'); ok('375 px wide: no sideways scrolling');
if (shots) await pg.screenshot({ path: shots + '/phone.png', fullPage: true });
pg = await fresh(1100, '', { colorScheme: 'dark' }); assert.ok((await pg.evaluate(() => getComputedStyle(document.body).backgroundColor)).startsWith('rgb(28')); ok('dark mode applies');
assert.deepEqual(errors, []); ok('no console or page errors');
await b.close(); console.log('all', n, 'browser checks passed');
