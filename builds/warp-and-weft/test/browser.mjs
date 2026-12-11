// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const W = require('../src/engine.js');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const url = process.env.BASE || pathToFileURL(here + '../index.html').href;
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 1100 }, acceptDownloads: true });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__weaveReady === true);
const get = () => page.evaluate(() => window.__weave.get());
const geo = () => page.evaluate(() => window.__weave.geo());
async function click(kind, a, b, opts) { // click a cell in the canvas by grid coordinates
  await page.evaluate(() => document.getElementById('draft').scrollIntoView({ block: 'start' }));
  const g = await geo(), box = await page.locator('#draft').boundingBox(), c = g.c; let x, y;
  if (kind === 'thr') { x = a * c + c / 2; y = g.thrY + (g.S - 1 - b) * c + c / 2; }
  if (kind === 'tie') { x = g.tieX + a * c + c / 2; y = g.thrY + (g.S - 1 - b) * c + c / 2; }
  if (kind === 'tread') { x = g.tieX + a * c + c / 2; y = g.ddY + b * c + c / 2; }
  if (kind === 'warpc') { x = a * c + c / 2; y = g.warpY + c / 2; }
  if (kind === 'weftc') { x = g.wefX + c / 2; y = g.ddY + a * c + c / 2; }
  if (kind === 'dd') { x = a * c + c / 2; y = g.ddY + b * c + c / 2; }
  await page.mouse.click(box.x + x * (box.width / g.w), box.y + y * (box.height / g.h), opts);
}
async function pixel(kind, a, b) { // colour of a canvas cell centre
  return page.evaluate(([kind, a, b]) => { const g = window.__weave.geo(), cv = document.getElementById('draft'), r = cv.width / g.w, c = g.c; let x, y;
    if (kind === 'dd') { x = a * c + c / 2; y = g.ddY + b * c + c / 2; }
    const d = cv.getContext('2d').getImageData(Math.floor(x * r), Math.floor(y * r), 1, 1).data; return [d[0], d[1], d[2]]; }, [kind, a, b]);
}
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

let d = await get();
check(d.threading.length === 32 && d.treadling.length === 32, 'opens on a 32 by 32 twill');
check(/4 × 4/.test(await page.textContent('#stats')), 'shows a 4 × 4 repeat for the twill');
// canvas pixels match the engine's drawdown, for every cell of the opening cloth
let bad = 0; { const dd = W.drawdown(d); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const want = hex(W.PAL[dd[j][i] ? d.warpColors[i] : d.weftColors[j]]); const got = await pixel('dd', i, j); if (want.some((v, k) => Math.abs(v - got[k]) > 12)) bad++; } }
check(bad === 0, 'all 1024 drawdown pixels match the engine colours (' + bad + ' off)');
await page.screenshot({ path: shots + '/opening.png', fullPage: true });

// edit: threading, tie-up, treadling
await click('thr', 0, 3); d = await get(); check(d.threading[0] === 3, 'clicking the threading grid moves end 1 to shaft 4');
await click('thr', 0, 3); d = await get(); check(d.threading[0] === -1, 'clicking again unthreads it');
await click('tie', 0, 3); d = await get(); check(d.tieup[0][3] === 1 && d.tieup[0][0] === 1, 'tie-up toggles shaft 4 onto treadle 1');
await click('tread', 2, 0); d = await get(); check(d.treadling[0].includes(0) && d.treadling[0].includes(2), 'treadling accepts a second treadle on pick 1');
await click('tread', 2, 0); d = await get(); check(!d.treadling[0].includes(2), 'and removes it again');
await click('dd', 3, 3); d = await get(); check(/shows (warp|weft) on top/.test(await page.textContent('#msg')), 'clicking the cloth explains instead of editing');
// undo
for (let k = 0; k < 5; k++) await page.click('#undo'); d = await get();
check(d.threading[0] === 0 && d.tieup[0][3] === 0, 'undo steps back to the preset');

// the picture really changes: a lone threading edit alters that column only
const before = W.drawdown(await get()); await click('thr', 5, 2); const after = W.drawdown(await get());
let colsChanged = new Set(); for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) if (before[j][i] !== after[j][i]) colsChanged.add(i);
check(colsChanged.size === 1 && colsChanged.has(5), 'changing one end changes only that column of the cloth');
const px = await pixel('dd', 5, 0); const e = await get(); const want = hex(W.PAL[W.drawdown(e)[0][5] ? e.warpColors[5] : e.weftColors[0]]);
check(want.every((v, k) => Math.abs(v - px[k]) < 12), 'and the canvas shows it');

// colour painting by drag
await page.click('#sw button[data-c="2"]'); await click('weftc', 4, 0);
await page.evaluate(() => document.getElementById('draft').scrollIntoView({ block: 'start' })); await page.mouse.down(); const g = await geo(), box = await page.locator('#draft').boundingBox();
await page.mouse.move(box.x + (g.wefX + g.c / 2) * box.width / g.w, box.y + (g.ddY + 7.5 * g.c) * box.height / g.h, { steps: 8 }); await page.mouse.up();
d = await get(); check([4, 5, 6, 7].every((j) => d.weftColors[j] === 2), 'dragging along the weft strip paints picks 5 to 8 colour 3 (' + d.weftColors.slice(3, 9) + ')');

// presets and float warnings
await page.getByRole('button', { name: 'Satin' }).click(); check(/5 × 5/.test(await page.textContent('#stats')), 'satin repeats 5 × 5');
await page.fill('#lim', '3'); check(await page.locator('#stats .warn').count() > 0, 'a float limit of 3 warns on satin (longest weft float 4)');
await page.fill('#lim', '5'); check(await page.locator('#stats .warn').count() === 0, 'and a limit of 5 does not');
await page.getByRole('button', { name: 'Diamond' }).click();
await page.click('#shed'); d = await get(); check(d.sinking === true && /Sinking/.test(await page.textContent('#shed')), 'shed toggle flips to sinking');
await page.screenshot({ path: shots + '/diamond-sinking.png', fullPage: true });
await page.click('#shed');

// resize and reshape
await page.selectOption('#ends', '16'); await page.selectOption('#picks', '12'); d = await get(); check(d.threading.length === 16 && d.treadling.length === 12, 'ends and picks resize');
await page.selectOption('#shafts', '2'); d = await get(); check(d.shafts === 2 && d.threading.every((s) => s < 2) && d.tieup[0].length === 2, 'reducing shafts unthreads the dropped ones');

// share link restores the draft in a fresh page
const hash = await page.evaluate(() => location.hash); check(hash.length > 20, 'the address carries the draft');
const p2 = await browser.newPage(); await p2.goto(url + hash); await p2.waitForFunction(() => window.__weaveReady);
check(JSON.stringify(await p2.evaluate(() => window.__weave.get())) === JSON.stringify(await get()), 'a fresh page opened on the link shows the same draft');
const p3 = await browser.newPage(); await p3.goto(url + '#not-a-draft!!'); await p3.waitForFunction(() => window.__weaveReady);
check((await p3.evaluate(() => window.__weave.get())).threading.length === 32, 'a corrupt link falls back to the default twill');

// WIF download is parseable by the engine and matches
await page.getByRole('button', { name: 'Satin' }).click(); const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#wif')]);
const txt = readFileSync(await dl.path(), 'utf8'); const back = W.fromWIF(txt); const cur = await get();
check(JSON.stringify(W.drawdown(back)) === JSON.stringify(W.drawdown(cur)), 'downloaded WIF reopens to the same cloth');
// opening a WIF
await page.getByRole('button', { name: 'Plain' }).click();
await page.setInputFiles('#wifin', { name: 'x.wif', mimeType: 'text/plain', buffer: Buffer.from(txt) }); await page.waitForTimeout(200);
check(JSON.stringify(W.drawdown(await get())) === JSON.stringify(W.drawdown(cur)), 'opening the WIF file restores the satin');
await page.setInputFiles('#wifin', { name: 'bad.wif', mimeType: 'text/plain', buffer: Buffer.from('<img src=x onerror=window.__pwn=1>') }); await page.waitForTimeout(200);
check(/Could not read/.test(await page.textContent('#msg')) && !(await page.evaluate(() => window.__pwn)), 'a junk file is refused and nothing executes');

// random draft is valid; clear leaves a blank
await page.click('#rand'); d = await get(); check(d.threading.every((s) => s >= 0 && s < d.shafts), 'surprise me threads every end validly');
await page.click('#clear'); check(/unthreaded/.test(await page.textContent('#stats')), 'clear reports unthreaded ends');

// phone widths: no horizontal scroll
for (const w of [375, 320]) { await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(150);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); check(over <= 0, 'no horizontal overflow at ' + w + ' px (' + over + ')'); }
await page.getByRole('button', { name: 'Herringbone' }).click(); await page.screenshot({ path: shots + '/phone.png', fullPage: true });
// dark mode renders and has no errors
await page.setViewportSize({ width: 1000, height: 1100 }); await page.emulateMedia({ colorScheme: 'dark' }); await page.waitForTimeout(200);
await page.screenshot({ path: shots + '/dark.png', fullPage: true });
check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
