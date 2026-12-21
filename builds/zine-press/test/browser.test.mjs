// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const P = require('../src/press.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw = 1000) {
  const ctx = await b.newContext({ viewport: { width: vw, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url); return pg;
}
const sides = (pg, root = '#sheets') => pg.locator(root + ' .sheet').evaluateAll(a => a.map(s => [...s.querySelectorAll('.panel')].map(p => p.dataset.page === '' ? null : +p.dataset.page)));
const pages = (n, extra = '') => Array.from({ length: n }, (_, i) => 'Page ' + (i + 1) + extra).join('\n---\n');

let pg = await fresh();
assert.match(await pg.locator('#summary').innerText(), /^8 pages make 2 sheets \(4 sides\)\.$/); ok('sample text: 8 pages, 2 sheets, 4 sides');
assert.deepEqual(await sides(pg), [[8, 1], [2, 7], [6, 3], [4, 5]]); ok('the four sides show pages 8|1, 2|7, 6|3, 4|5');
assert.equal(await pg.locator('#sheets .sheet').first().locator('.panel').nth(1).innerText().then(t => t.split('\n')[0]), 'Zine Press'); ok('page 1 text sits in the right panel of the first front');

// the page agrees with the engine for many shapes
let checked = 0;
for (const [count, binding, per, keep] of [[13, 'left', '0', false], [13, 'right', '0', true], [30, 'left', '3', false], [30, 'right', '2', true], [1, 'left', '0', false], [4, 'left', '0', true], [97, 'right', '5', true]]) {
  await pg.selectOption('#mode', 'count'); await pg.fill('#count', String(count)); await pg.selectOption('#binding', binding); await pg.selectOption('#persig', per);
  if ((await pg.isChecked('#keepback')) !== keep) await pg.click('#keepback');
  const plan = P.impose(count, { binding, perSig: +per, keepBack: keep });
  const exp = P.sideOrder(plan).map(s => s.pages);
  assert.deepEqual(await sides(pg), exp, `${count} ${binding} ${per} ${keep}`);
  assert.deepEqual(await sides(pg, '#printarea'), exp); checked += exp.length;
}
ok('7 shapes: preview and print area equal the engine (' + checked + ' sides)');

// text mode: text lands where the plan says, as plain text
await pg.selectOption('#mode', 'text'); await pg.selectOption('#binding', 'left'); await pg.selectOption('#persig', '0');
if (await pg.isChecked('#keepback')) await pg.click('#keepback');
await pg.fill('#text', '<b>bold</b><script>window.__x=1</script>\n---\ntwo\n---\nthree\n---\nfour\n---\nfive');
assert.match(await pg.locator('#summary').innerText(), /5 pages make 2 sheets \(4 sides\) with 3 blank pages/); ok('5 pages: 2 sheets, 3 blanks');
assert.equal(await pg.evaluate(() => window.__x), undefined); assert.equal(await pg.locator('#sheets b').count(), 0);
assert.match(await pg.locator('#sheets .panel[data-page="1"] .body').first().innerText(), /<b>bold<\/b><script>/); ok('hostile text is shown as plain text, nothing runs');
assert.match(await pg.locator('#warnings').innerText(), /3 blank pages are added.*at the end/); ok('blank warning says where');
await pg.click('#keepback'); assert.match(await pg.locator('#warnings').innerText(), /before the back cover/);
assert.equal(await pg.locator('#sheets .panel[data-page="5"]').first().evaluate(p => p.dataset.label), '8'); ok('keep back cover: page 5 sits at position 8');

// empty page warning, no pages error
await pg.fill('#text', 'a\n---\n\n---\nc'); assert.match(await pg.locator('#warnings').innerText(), /Page 2 is empty/); ok('empty page in the middle is flagged');
await pg.fill('#text', '   \n'); assert.match(await pg.locator('#error').innerText(), /no pages/); assert.equal(await pg.locator('#print').isDisabled(), true); assert.equal(await pg.locator('#sheets .sheet').count(), 0); ok('no text: message, print disabled, no sheets');
await pg.selectOption('#mode', 'count'); await pg.fill('#count', '401'); assert.match(await pg.locator('#error').innerText(), /too many/);
await pg.fill('#count', '0'); assert.match(await pg.locator('#error').innerText(), /no pages/); await pg.fill('#count', ''); assert.equal(await pg.locator('#error').isVisible(), true); ok('count 401, 0 and empty are refused');

// overflow detection
await pg.selectOption('#mode', 'text'); await pg.fill('#text', 'short\n---\n' + 'word '.repeat(900) + '\n---\nshort');
assert.match(await pg.locator('#warnings').innerText(), /Page 2 has more text than fits/); assert.equal(await pg.locator('#sheets').getAttribute('data-over'), '2'); ok('a page with 900 words is flagged as overflowing, only that page');
await pg.selectOption('#fs', '9'); await pg.fill('#text', 'x\n---\n' + 'word '.repeat(150) + '\n---\nz');
assert.equal(await pg.locator('#sheets').getAttribute('data-over'), ''); ok('150 words at 9 pt fit, no flag');
await pg.selectOption('#fs', '18'); assert.equal(await pg.locator('#sheets').getAttribute('data-over'), '2'); ok('the same words at 18 pt overflow');
await pg.selectOption('#fs', '12');

// page numbers and paper
await pg.fill('#text', pages(4)); assert.equal(await pg.locator('#sheets .num').count(), 4); await pg.click('#nums'); assert.equal(await pg.locator('#sheets .num').count(), 0); await pg.click('#nums'); ok('page numbers toggle');
await pg.selectOption('#paper', 'letter'); assert.match(await pg.locator('#pagesize').innerText(), /letter landscape/);
assert.ok(Math.abs(await pg.locator('#sheets .sheet').first().evaluate(e => e.offsetWidth) - 279.4 * 96 / 25.4) < 2); ok('letter paper: page rule and sheet width change');
await pg.selectOption('#paper', 'a4'); assert.match(await pg.locator('#pagesize').innerText(), /A4 landscape/);

// print media: only the print area shows, one sheet per side, no scaling
await pg.fill('#text', pages(12)); await pg.emulateMedia({ media: 'print' });
assert.equal(await pg.locator('#printarea .sheet').count(), 6);
assert.equal(await pg.locator('#printarea').isVisible(), true); assert.equal(await pg.locator('h1').isVisible(), false); assert.equal(await pg.locator('#sheets').isVisible(), false);
assert.equal(await pg.locator('#printarea .sheet').first().evaluate(e => getComputedStyle(e).transform), 'none'); assert.equal(await pg.locator('#printarea .sheet').first().evaluate(e => getComputedStyle(e).breakAfter), 'page'); ok('print view: 6 unscaled sheets with page breaks, controls hidden');
const pdf = await pg.pdf({ preferCSSPageSize: true }); const txt = pdf.toString('latin1');
const pc = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length; assert.equal(pc, 6); ok('real PDF render of the print view has 6 pages (' + pdf.length + ' bytes)');
await pg.emulateMedia({ media: 'screen' });

// clipboard
await pg.fill('#text', pages(8)); await pg.click('#copy'); const clip = await pg.evaluate(() => navigator.clipboard.readText());
assert.equal(clip, P.describe(P.impose(8, {}))); ok('copied page order equals the engine description');

// signatures
await pg.selectOption('#persig', '1'); assert.match(await pg.locator('#summary').innerText(), /in 2 signatures/); assert.match(await pg.locator('#howto').innerText(), /each signature on its own/); ok('signature wording');
if (shots) { await pg.fill('#text', pages(10, '\nA line of text to look at.')); await pg.selectOption('#persig', '0'); await pg.screenshot({ path: shots + '/zine.png', fullPage: false }); }

// small screen
const m = await fresh(375);
assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)); ok('375 px wide: no horizontal page scroll');
assert.ok(await m.locator('#sheets .sheet').first().evaluate(e => e.getBoundingClientRect().width <= 360)); ok('375 px wide: previews are scaled down to fit');
assert.deepEqual(errors, []); ok('no console or page errors');
await b.close();
