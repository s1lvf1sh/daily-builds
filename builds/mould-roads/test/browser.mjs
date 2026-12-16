// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const base = process.env.BASE || pathToFileURL(here + '../index.html').href;
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1000, height: 1100 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(base);
const txt = (id) => page.textContent('#' + id);
const settle = async (ms = 2500) => page.waitForTimeout(ms);

// canvas coordinates of a lattice node, as a click position
async function clickNode(i, opts) {
  const pt = await page.evaluate((i) => {
    const { g } = window.__mr; const cv = document.getElementById('map'); const r = cv.getBoundingClientRect();
    const pad = 28, X0 = -0.3, Y0 = -0.3, W = 24, H = 15, spanX = W - 0.5 + 0.6, spanY = (H - 1) * Math.sqrt(3) / 2 + 0.6;
    const sc = Math.min((cv.width - 2 * pad) / spanX, (cv.height - 2 * pad) / spanY);
    return { x: r.left + (pad + (g.x[i] - X0) * sc) / cv.width * r.width, y: r.top + (pad + (g.y[i] - Y0) * sc) / cv.height * r.height };
  }, i);
  await page.mouse.click(pt.x, pt.y, opts);
  return pt;
}
const state = () => page.evaluate(() => ({ foods: [...window.__mr.sim.foods], blocked: [...window.__mr.sim.blocked].reduce((a, v, i) => (v ? a.concat(i) : a), []) }));

check(!errs.length, 'no console or page errors on load');
check((await page.title()) === 'Mould Roads', 'title');
check((await txt('sTowns')) === '7', 'default preset has 7 towns');
// the picture is real: canvas has road-coloured pixels after growing
await settle(3000);
const pix = await page.evaluate(() => { const c = document.getElementById('map'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let road = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] > 150 && d[i + 2] < 120) road++; return road; });
check(pix > 2000, 'canvas shows road-coloured pixels (' + pix + ')');
check((await txt('sLink')) === '21 of 21', 'all 21 town pairs joined after growing: ' + (await txt('sLink')));
await page.screenshot({ path: shots + '/seven.png' });

// every preset opens non-empty, joined, and settles
for (const name of await page.$$eval('#preset option', (o) => o.map((x) => x.textContent))) {
  await page.selectOption('#preset', name); await settle(4000);
  const n = +(await txt('sTowns')), link = await txt('sLink'), roads = +(await txt('sRoads'));
  const m = /^(\d+) of (\d+)$/.exec(link);
  check(n >= 2 && roads > 0 && m && m[1] === m[2], name + ': ' + n + ' towns, ' + roads + ' roads, ' + link);
  // road count in the readout equals what the engine says right now
  const eng = await page.evaluate(() => { window.__mr.refresh(); return window.MouldRoads.metrics(window.__mr.view()).roads; });
  check(+(await txt('sRoads')) === eng, name + ': readout equals engine count');
}
await page.screenshot({ path: shots + '/lake.png' });

// clear, then click two towns far apart: a road appears; click one again: removed
await page.click('#clear');
check((await txt('sTowns')) === '0' && (await txt('sLink')) === '–', 'clear empties the map');
await clickNode(2 * 24 + 3); await clickNode(10 * 24 + 20);
let st = await state(); check(st.foods.length === 2 && st.foods.includes(51) && st.foods.includes(260), 'two clicks place two towns exactly: ' + st.foods);
await settle(3000);
check((await txt('sLink')) === '1 of 1', 'two towns get joined');
const sp = await page.evaluate(() => { const M = window.MouldRoads, { g, view } = window.__mr; const d = M.dijkstra(g, g.n, [...g.edges.keys()], 51)[260]; return { d, len: M.metrics(view()).length }; });
check(Math.abs(sp.d - sp.len) < 1e-6, 'with two towns the page settles on the exact shortest path: ' + sp.len.toFixed(4) + ' vs ' + sp.d.toFixed(4));
await clickNode(2 * 24 + 3);
st = await state(); check(st.foods.length === 1 && (await txt('sTowns')) === '1', 'clicking a town removes it');
// miss: click far outside the lattice (corner) does nothing
const r = await page.$eval('#map', (c) => { const b = c.getBoundingClientRect(); return { x: b.left + 2, y: b.top + 2 }; });
await page.mouse.click(r.x, r.y); st = await state(); check(st.foods.length === 1, 'clicking empty corner does nothing');
// town limit
await page.click('#clear');
for (let k = 0; k < 14; k++) await clickNode(1 * 24 + 1 + k);
st = await state(); check(st.foods.length === 12, 'limit of 12 towns: ' + st.foods.length);
check(/most towns/.test(await txt('msg')), 'limit message shown');

// lakes: paint by drag, towns can't be flooded, lake-click again removes
await page.click('#clear'); await page.click('#toolLake');
check((await page.getAttribute('#toolLake', 'aria-pressed')) === 'true', 'lake tool pressed');
const a = await clickNode(7 * 24 + 5), b = await clickNode(7 * 24 + 9);
st = await state(); check(st.blocked.includes(7 * 24 + 5) && st.blocked.includes(7 * 24 + 9), 'clicks paint lake nodes');
await page.mouse.move(a.x, a.y); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, a.y, { steps: 6 }); await page.mouse.up();
st = await state(); check(!st.blocked.includes(7 * 24 + 5), 'a drag that starts on a lake drains along its path');
const c1 = await clickNode(7 * 24 + 14); await clickNode(7 * 24 + 14); // flood then drain: back to dry land
await page.mouse.move(c1.x, c1.y); await page.mouse.down(); await page.mouse.move(c1.x + (b.x - a.x), c1.y, { steps: 12 }); await page.mouse.up();
st = await state(); check([14, 15, 16, 17, 18].every((c) => st.blocked.includes(7 * 24 + c)), 'a drag that starts on dry land floods along its path: ' + st.blocked.filter((i) => i > 7 * 24 + 12));
await page.click('#toolTown'); await clickNode(7 * 24 + 12);
await page.click('#toolLake'); await clickNode(7 * 24 + 12); st = await state();
check(st.foods.includes(7 * 24 + 12) && !st.blocked.includes(7 * 24 + 12), 'a town cannot be flooded');
await clickNode(7 * 24 + 5); st = await state(); check(st.blocked.includes(7 * 24 + 5), 'clicking dry land floods it');
await clickNode(7 * 24 + 5); st = await state(); check(!st.blocked.includes(7 * 24 + 5), 'clicking a lake node again drains it');

// controls: gamma slider changes sim, pause freezes, regrow resets
await page.click('#toolTown'); await page.selectOption('#preset', 'Hub and four'); await settle(1500);
await page.$eval('#gamma', (e) => { e.value = '1'; e.dispatchEvent(new Event('input')); });
check((await page.evaluate(() => window.__mr.sim.gamma)) === 1 && (await txt('gv')) === '1.0', 'trunk bias slider reaches the model');
await page.$eval('#gamma', (e) => { e.value = '2'; e.dispatchEvent(new Event('input')); });
await settle(4000); const roadsHigh = +(await txt('sRoads'));
await page.$eval('#gamma', (e) => { e.value = '1'; e.dispatchEvent(new Event('input')); }); await page.click('#restart'); await settle(5000);
const roadsLow = +(await txt('sRoads'));
check(roadsHigh < roadsLow, 'higher trunk bias gives fewer road segments: ' + roadsHigh + ' vs ' + roadsLow);
await page.click('#play'); check((await txt('play')) === 'Grow', 'pause button toggles');
const k0 = await page.evaluate(() => window.__mr.sim.k); await settle(500);
check((await page.evaluate(() => window.__mr.sim.k)) === k0, 'paused: no steps taken');
await page.click('#play'); await settle(500);
check((await page.evaluate(() => window.__mr.sim.k)) > k0, 'resumed: steps continue');
await page.click('#restart'); check((await page.evaluate(() => window.__mr.sim.k)) < 40, 'regrow restarts the schedule');

// settles message
await page.selectOption('#preset', 'Hub and four'); await page.$eval('#gamma', (e) => { e.value = '1.5'; e.dispatchEvent(new Event('input')); });
await page.$eval('#speed', (e) => { e.value = '12'; e.dispatchEvent(new Event('input')); });
await settle(15000);
check(/Settled/.test(await txt('msg')), 'settled message appears: ' + (await txt('msg')).slice(0, 40));

// PNG download
const dl = page.waitForEvent('download'); await page.click('#png'); const d = await dl;
check(d.suggestedFilename() === 'mould-roads.png', 'save PNG downloads a file');

// no horizontal overflow at phone widths; dark scheme renders
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 800 }); await settle(300);
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(ov <= 0, 'no horizontal overflow at ' + w + ' px');
}
await page.screenshot({ path: shots + '/phone.png', fullPage: true });
await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1000, height: 1100 }); await settle(600);
await page.screenshot({ path: shots + '/dark.png' });
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
check(bg === 'rgb(20, 19, 15)', 'dark scheme applies: ' + bg);
// touch: a tap works (pointer events)
const tctx = await browser.newContext({ viewport: { width: 700, height: 900 }, hasTouch: true });
const tp = await tctx.newPage(); await tp.goto(base); await tp.click('#clear');
const box = await tp.$eval('#map', (c) => { const b = c.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; });
const pt = await tp.evaluate(() => { const { g } = window.__mr; return { x: g.x[100], y: g.y[100] }; });
await tp.evaluate(() => 0);
const cvpt = await tp.evaluate(() => { const { g } = window.__mr, cv = document.getElementById('map'), r = cv.getBoundingClientRect(); const pad = 28, X0 = -0.3, Y0 = -0.3, W = 24, H = 15, sx = W - 0.5 + 0.6, sy = (H - 1) * Math.sqrt(3) / 2 + 0.6, sc = Math.min((cv.width - 2 * pad) / sx, (cv.height - 2 * pad) / sy); return { x: r.left + (pad + (g.x[100] - X0) * sc) / cv.width * r.width, y: r.top + (pad + (g.y[100] - Y0) * sc) / cv.height * r.height }; });
await tp.touchscreen.tap(cvpt.x, cvpt.y);
check((await tp.textContent('#sTowns')) === '1' && box.w > 0 && pt, 'a touch tap places a town');
check(!errs.length, 'no errors during the whole run' + (errs.length ? ': ' + errs[0] : ''));
await browser.close();
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
