// Drives the real page in headless Chromium. Needs a static server on the repository root:
//   python3 -m http.server 8123   then   NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const E = require('../src/easter.js');
const X = JSON.parse(fs.readFileSync(new URL('./expected.json', import.meta.url), 'utf8'));
const base = process.env.BASE || 'http://localhost:8123/builds/easter-reckoner/index.html';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = (m) => console.log('ok', ++n, m);
async function fresh(hash = '', opts = {}) { const c = await b.newContext({ viewport: { width: 1000, height: 900 }, ...opts }); const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await p.goto(base + hash); return p; }
const big = (p) => p.locator('#result .big').allInnerTexts();
let p = await fresh();
assert.deepEqual(await big(p), ['Sun 5 April 2026', 'Sun 12 April 2026']); ok('2026: Western 5 April, Orthodox 12 April');
// page equals the oracle for sampled years typed into the box
const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const M = E.MONTHS;
for (const y of [1583, 1600, 1818, 1943, 2000, 2038, 2285, 3000, 4099, 9999]) {
  await p.fill('#year', String(y));
  const w = X.western[y], o = X.orthodox[y], f = (s) => { const [Y, m, d] = s.split('-').map(Number); return `Sun ${d} ${M[m - 1]} ${Y}`; };
  assert.deepEqual(await big(p), [f(w), f(o)], 'year ' + y);
}
ok('10 typed years show the oracle dates (weekday Sunday, both churches)');
await p.fill('#year', '10000'); assert.match(await p.locator('#yerr').innerText(), /between 1 and 9999/); assert.equal(await p.locator('#result .big').count(), 0); ok('year 10000 is refused with a reason and the result clears');
await p.fill('#year', ''); assert.match(await p.locator('#yerr').innerText(), /whole number/); ok('empty year is refused');
await p.fill('#year', '1500'); assert.match(await p.locator('#result .warn').innerText(), /Before 1583/); ok('year before 1583 shows the proleptic warning');
await p.fill('#year', '2025'); assert.match(await p.locator('#result').innerText(), /same day/); ok('2025 says both churches agree');
await p.click('#next'); assert.equal(await p.inputValue('#year'), '2026'); assert.equal(new URL(p.url()).hash, '#y=2026'); await p.click('#prev'); await p.click('#prev'); assert.equal(await p.inputValue('#year'), '2024'); ok('prev and next buttons move the year and the address');
await p.close();
p = await fresh('#y=2038'); assert.equal((await big(p))[0], 'Sun 25 April 2038'); assert.equal(await p.locator('.cell.w').count(), 1); assert.equal(await p.locator('.cell.eq').count(), 1); assert.equal(await p.locator('.cell:has-text("\u263E")').count(), 2); ok('a link #y=2038 opens that year; the strip marks 1 Easter, 1 equinox, 2 full moons');
const fe = await p.locator('#feasts tbody tr').evaluateAll((r) => r.map((x) => x.children[1].textContent)); assert.equal(fe.length, 6); assert.equal(fe[3], 'Sun 25 April 2038'); ok('feast table has six rows and Easter in the middle');
// distribution
const cells = await p.locator('#dist rect').evaluateAll((r) => r.map((x) => x.querySelector('title').textContent)); assert.equal(cells.length, 35);
const exp = E.distribution(1583, 2582, 'western'); assert.equal(cells[28], `19 April: ${exp.counts[28]} (${(100 * exp.counts[28] / 1000).toFixed(1)}%)`); ok('default histogram: 35 bars, tooltip numbers equal the engine');
await p.click('#dcyc'); await p.waitForFunction(() => document.querySelector('#dist p b')?.textContent.includes('5,700,000'), null, { timeout: 15000 });
const t = await p.locator('#dist rect').evaluateAll((r) => r.map((x) => x.querySelector('title').textContent));
assert.equal(t[28], '19 April: 220,400 (3.9%)'); assert.equal(t[0], '22 March: 27,550 (0.48%)'); assert.match(await p.locator('#dist p').first().innerText(), /Most common: 19 April, 220,400 times \(3\.9%\)/); ok('whole cycle: 19 April 220,400 times and 22 March 27,550 times, as in the oracle');
const tab = await p.locator('#dist details').evaluate((d) => { d.open = true; return [...d.querySelectorAll('tbody tr')].map((r) => r.children[1].textContent.replace(/,/g, '')).map(Number); });
assert.deepEqual(tab, X.cycle_western); ok('the table of counts equals the oracle\'s 35 numbers');
await p.selectOption('#dc', 'orthodox'); assert.equal(await p.inputValue('#dt'), '532'); await p.waitForTimeout(100);
const ot = await p.locator('#dist rect').evaluateAll((r) => r.map((x) => Number(x.querySelector('title').textContent.split(': ')[1].split(' ')[0].replace(/,/g, '')))); assert.deepEqual(ot, X.cycle_julian); ok('Orthodox 532-year cycle equals the oracle');
await p.fill('#df', '2000'); await p.fill('#dt', '1999'); await p.click('#dgo'); assert.match(await p.locator('#derr').innerText(), /not be before/); assert.equal(await p.locator('#dist rect').count(), 0); ok('a backwards range is refused');
// coincidence and finder
assert.match(await p.locator('#coin').innerText(), /31 of 100 years/); await p.fill('#cf', '1900'); await p.fill('#ct', '1899'); await p.click('#cgo'); assert.match(await p.locator('#cerr').innerText(), /not be before/); ok('agreement: 31 of 100 years in 2001-2100; bad range refused');
assert.match(await p.locator('#found').innerText(), /22 March in 2 years: 1818, 2285/); await p.click('#found a >> nth=0'); assert.equal(await p.inputValue('#year'), '1818'); assert.equal((await big(p))[0], 'Sun 22 March 1818'); ok('finder lists 1818 and 2285 and a click opens the year');
await p.fill('#fd', '31'); await p.selectOption('#fm', '2'); await p.click('#fgo'); assert.match(await p.locator('#found').innerText(), /No year/); await p.fill('#fd', ''); await p.click('#fgo'); assert.match(await p.locator('#ferr').innerText(), /not a date/); ok('impossible date finds nothing; junk day is refused');
await p.close();
// hostile hash, mobile, dark
p = await fresh('#y=<img src=x onerror=alert(1)>'); assert.equal((await big(p))[0], 'Sun 5 April 2026'); await p.close(); ok('a hostile address is ignored');
p = await fresh('', { viewport: { width: 375, height: 800 }, colorScheme: 'dark' });
assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 376), 'no sideways scroll at 375px'); ok('375 px wide, dark mode: no horizontal scroll');
if (process.env.SHOTS_DIR) { await p.screenshot({ path: process.env.SHOTS_DIR + '/mobile-dark.png', fullPage: true }); }
await p.close();
assert.deepEqual(errors, []); ok('no console or page errors');
await b.close(); console.log('all', n, 'checks passed');
