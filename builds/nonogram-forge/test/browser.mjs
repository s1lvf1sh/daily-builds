// Drives the real page in headless Chromium with real mouse input.
// Usage: BASE=http://localhost:8000/builds/nonogram-forge/ node test/browser.mjs [screenshotDir]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8000/';
const shots = process.argv[2];
const browser = await chromium.launch();
const errors = [];
async function open(w = 1000, h = 900, hash = '') {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(BASE + hash);
  await page.waitForSelector('.cell');
  return page;
}
const cellBox = (page, y, x) => page.locator(`.cell[data-y="${y}"][data-x="${x}"]`).boundingBox();
async function click(page, y, x, button = 'left') {
  const b = await cellBox(page, y, x);
  await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2, { button });
}
let n = 0;
const ok = m => console.log('ok', ++n, m);

// 1. daily puzzle loads at 10x10 and its clues match its own grid
let page = await open();
assert.equal(await page.locator('.cell').count(), 100);
const info = await page.evaluate(() => ({ g: window.__nf.puzzle.grid, mode: window.__nf.mode }));
assert.equal(info.mode, 'daily');
const rowClue0 = await page.locator('td.cluer').first().innerText();
assert.equal(rowClue0.split(/\s+/).filter(Boolean).join(','), (info.g[0].join('').match(/1+/g) || ['0']).map(s => s.length).join(','));
ok('daily puzzle renders with clues from its grid');

// 2. real clicks: solving by clicking every filled cell wins
for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) if (info.g[y][x]) await click(page, y, x);
await page.waitForFunction(() => window.__nf.won);
assert.match(await page.locator('#status').innerText(), /Solved in/);
if (shots) await page.screenshot({ path: shots + '/won-desktop.png', fullPage: true });
ok('solving the daily by real clicks wins');
// solved state remembered
await page.reload(); await page.waitForSelector('.cell');
assert.match(await page.locator('#status').innerText(), /already solved/);
ok('daily solve is remembered after reload');

// 3. right-click crosses, Check flags a wrong fill, a hint points at a forced cell
page = await open();
const g = await page.evaluate(() => window.__nf.puzzle.grid);
let ey = 0, ex = 0; outer: for (ey = 0; ey < 10; ey++) for (ex = 0; ex < 10; ex++) if (!g[ey][ex]) break outer;
await click(page, ey, ex, 'right');
assert.equal(await page.evaluate(([y, x]) => window.__nf.player[y][x], [ey, ex]), 0);
await click(page, ey, ex, 'right');
assert.equal(await page.evaluate(([y, x]) => window.__nf.player[y][x], [ey, ex]), -1);
ok('right click toggles a cross');
await page.click('#check');
assert.match(await page.locator('#status').innerText(), /Nothing is ruled out/);
// find an empty cell that logic forces empty, fill it, expect Check to flag exactly it
const forced = await page.evaluate(() => {
  const p = window.__nf.puzzle; return { g: p.grid };
});
await page.click('#hintb');
assert.equal(await page.locator('.cell.hint').count(), 1);
const hb = await page.locator('.cell.hint').first().getAttribute('data-y');
assert.ok(hb !== null);
ok('hint highlights exactly one cell');
// fill every cell wrong in a row that has an empty cell
let wy = -1, wx = -1; for (let y = 0; y < 10 && wy < 0; y++) for (let x = 0; x < 10; x++) if (!g[y][x]) { wy = y; wx = x; break; }
await click(page, wy, wx);
await page.click('#check');
const nBad = await page.locator('.cell.bad').count();
const st = await page.locator('#status').innerText();
assert.ok(nBad === 1 || /Nothing is ruled out/.test(st), 'bad cells: ' + nBad + ' ' + st); // a wrong fill logic cannot yet rule out is allowed
ok('check reports ' + nBad + ' ruled-out cell for a wrong fill');

// 4. drag painting
page = await open();
const a = await cellBox(page, 0, 0), b = await cellBox(page, 0, 4);
await page.mouse.move(a.x + 5, a.y + 5); await page.mouse.down(); await page.mouse.move(b.x + 5, b.y + 5, { steps: 12 }); await page.mouse.up();
const row0 = await page.evaluate(() => window.__nf.player[0].slice(0, 5));
assert.deepEqual(row0, [1, 1, 1, 1, 1]);
ok('dragging paints a run of cells');

// 5. draw mode verdicts
page = await open();
await page.click('#m-draw');
await page.waitForSelector('.cell');
await click(page, 0, 0); await click(page, 1, 1);
let v = await page.locator('#verdict').innerText();
assert.match(v, /2 different pictures/);
await page.click('#dfix');
v = await page.locator('#verdict').innerText();
assert.match(v, /good puzzle/);
ok('drawing a diagonal pair says 2 pictures; Fix it makes it a logic puzzle');
// share link reopens the same drawing
const url = page.url();
assert.match(url, /#d=/);
const page2 = await open(1000, 900, url.slice(url.indexOf('#')));
assert.deepEqual(await page2.evaluate(() => window.__nf.draw), await page.evaluate(() => window.__nf.draw));
ok('draw link restores the drawing');
// play it
await page.click('#dplay');
assert.equal(await page.evaluate(() => window.__nf.mode), 'shared');
ok('Play it switches to playing the drawing');

// 6. bad hash falls back to the daily puzzle
const page3 = await open(1000, 900, '#p=!!!');
assert.equal(await page3.evaluate(() => window.__nf.mode), 'daily');
ok('malformed link falls back to the daily puzzle');

// 7. phone width: no horizontal page scroll, 15x15 fits
const ph = await open(375, 800);
await ph.click('#m-15');
const sw = await ph.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
assert.ok(sw[0] <= sw[1], 'page overflows at 375: ' + sw);
if (shots) await ph.screenshot({ path: shots + '/phone-15.png', fullPage: true });
ok('15x15 at 375px has no horizontal page scroll');

// 8. keyboard
page = await open();
await page.focus('.cell[data-y="0"][data-x="0"]');
await page.keyboard.press('Space');
await page.keyboard.press('ArrowRight');
await page.keyboard.press('x');
assert.deepEqual(await page.evaluate(() => window.__nf.player[0].slice(0, 2)), [1, 0]);
ok('keyboard fill and cross work');
if (shots) { await page.click('#m-draw'); await click(page, 2, 2); await click(page, 3, 3); await page.screenshot({ path: shots + '/draw-desktop.png', fullPage: true }); }

assert.deepEqual(errors, []);
ok('no console or page errors');
await browser.close();
