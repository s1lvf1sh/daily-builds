// Drives the real page in headless Chromium. NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module'; import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright'); const P = require('../src/prism.js');
const url = new URL('../index.html', import.meta.url).href; const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw, hash) {
  const ctx = await b.newContext({ viewport: { width: vw || 900, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + (hash || '')); return pg;
}
const data = pg => pg.locator('#board').evaluate(c => ({ ...c.dataset }));
async function clickCell(pg, i, w) { const r = await pg.locator('#board').boundingBox(); const cs = r.width / w; await pg.mouse.click(r.x + (i % w + .5) * cs, r.y + (Math.floor(i / w) + .5) * cs); }

let pg = await fresh(900, '#7');
const g = P.generate(7); const W = g.board.w;
let d = await data(pg); assert.equal(d.budget, String(g.budget)); assert.equal(d.targets, String(P.targets(g.board).length)); assert.equal(d.won, '0'); ok('level 7 from the link matches the engine (budget and ring count)');
assert.match(await pg.locator('#title').innerText(), /Level 7/); ok('title names the level');
// click cycles: empty -> / -> \ -> empty
const s = P.solve(g.board, g.dir, g.budget); const cells = Object.keys(s.placed).map(Number);
await clickCell(pg, cells[0], W); assert.deepEqual(await pg.evaluate(() => window.__prism.placed), { [cells[0]]: '/' });
await clickCell(pg, cells[0], W); assert.deepEqual(await pg.evaluate(() => window.__prism.placed), { [cells[0]]: '\\' });
await clickCell(pg, cells[0], W); assert.deepEqual(await pg.evaluate(() => window.__prism.placed), {}); ok('clicking cycles / then \\ then empty');
// clicking a wall / source / ring does nothing
const wall = [...g.board.cells].findIndex(c => c === '#'); const si = g.board.source.y * W + g.board.source.x;
if (wall >= 0) await clickCell(pg, wall, W); await clickCell(pg, si, W); assert.deepEqual(await pg.evaluate(() => window.__prism.placed), {}); ok('walls and the lamp cannot be clicked');
// play the solver's solution by clicking; it must win, and the page's lit count must equal the engine's
for (const c of cells) { const want = s.placed[c]; await clickCell(pg, c, W); if (want === '\\') await clickCell(pg, c, W); }
d = await data(pg); assert.equal(d.won, '1'); assert.equal(d.lit, d.targets); assert.match(await pg.locator('#status').innerText(), /Solved with \d+ mirrors?\. That is the fewest/); ok('clicking the solver\'s answer wins');
if (shots) await pg.screenshot({ path: shots + '/won.png' });
// the page's drawn state equals the engine on that placement
const st = await pg.evaluate(() => { const r = window.__prism.state(); return [...r.lit].sort((a, b) => a - b); });
assert.deepEqual(st, [...P.trace(g.board, g.dir, s.placed).lit].sort((a, b) => a - b)); ok('page state equals engine trace');
// budget limit: clear, fill all mirrors on lit cells, a further click is refused with a message
await pg.click('#reset'); assert.deepEqual(await pg.evaluate(() => window.__prism.placed), {}); ok('clear removes every mirror');
const empties = [...g.board.cells].map((c, i) => c === '.' ? i : -1).filter(i => i >= 0);
for (let i = 0; i < g.budget; i++) await clickCell(pg, empties[i], W);
await clickCell(pg, empties[g.budget], W); d = await data(pg); assert.equal(d.used, String(g.budget));
assert.match(await pg.locator('#status').innerText(), /mirrors are on the board/); ok('cannot place more mirrors than the budget, and says why');
// hint and solution
await pg.click('#reset'); await pg.click('#hint'); assert.match(await pg.locator('#status').innerText(), /dashed square/); ok('hint names a square');
await pg.click('#show'); d = await data(pg); assert.equal(d.won, '1'); assert.equal(d.used, String(g.budget)); assert.match(await pg.locator('#status').innerText(), /Solution shown/); ok('show solution wins with the minimum');
// level number box, random, daily
await pg.fill('#seed', '12'); await pg.click('#go'); assert.match(await pg.locator('#title').innerText(), /Level 12/); assert.equal((await data(pg)).budget, String(P.generate(12).budget)); assert.ok((await pg.evaluate(() => location.hash)) === '#12'); ok('level number box loads that level and updates the link');
await pg.click('#daily'); const today = P.dailySeed(new Date()); assert.equal(await pg.evaluate(() => location.hash), '#' + today); assert.match(await pg.locator('#title').innerText(), /Level of \d{4}-\d{2}-\d{2}/); ok('today button loads the date level');
await pg.click('#rand'); assert.ok(/^#\d+$/.test(await pg.evaluate(() => location.hash))); ok('random level loads');
// keyboard
let ks = 1; while (!(P.generate(ks).board.cells.startsWith('..'))) ks++;
pg = await fresh(900, '#' + ks); await pg.focus('#board'); await pg.keyboard.press('Space'); assert.equal(Object.keys(await pg.evaluate(() => window.__prism.placed)).length, 1);
await pg.keyboard.press('Backspace'); assert.equal(Object.keys(await pg.evaluate(() => window.__prism.placed)).length, 0);
await pg.keyboard.press('ArrowRight'); await pg.keyboard.press('Space'); assert.ok(1 in await pg.evaluate(() => window.__prism.placed)); ok('keyboard: arrows move, space places, backspace clears');
// streak storage: solving the daily level logs a streak
pg = await fresh(900, '#' + today); const gd = P.generate(today), sd = P.solve(gd.board, gd.dir, gd.budget);
for (const c of Object.keys(sd.placed).map(Number)) { await clickCell(pg, c, gd.board.w); if (sd.placed[c] === '\\') await clickCell(pg, c, gd.board.w); }
assert.match(await pg.locator('#streak').innerText(), /1-day streak/); ok('solving today\'s level starts a 1-day streak');
// hostile hash does not break the page
pg = await fresh(900, '#<img src=x onerror=alert(1)>'); assert.equal(await pg.locator('#title').innerText().then(t => /Level of \d{4}-\d{2}-\d{2}/.test(t)), true); ok('a junk link falls back to today\'s level');
// phone layout
pg = await fresh(375, '#7'); const bb = await pg.locator('#board').boundingBox(); assert.ok(bb.width <= 375 && bb.width > 300);
assert.ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 375)); ok('375 px: board fits, no sideways scroll');
if (shots) await pg.screenshot({ path: shots + '/phone.png', fullPage: true });
if (shots) { pg = await fresh(900, '#20261222'); await pg.screenshot({ path: shots + '/desk.png' }); }
assert.deepEqual(errors, []); ok('no console errors');
await b.close();
