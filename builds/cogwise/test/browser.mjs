// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const base = (process.env.BASE || pathToFileURL(here + '../index.html').href);
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1000, height: 1000 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const open = async (q = '?still', hash = '') => { await page.goto(base + q + hash); await page.reload(); await page.waitForFunction(() => window.__cw && window.__cw.ready); };
const rows = () => page.$$eval('#rows tr', (t) => t.map((r) => [...r.children].map((c) => c.textContent)));
const msg = () => page.textContent('#msg');
const frac = (x) => x - Math.floor(x);

// geometry read back from the DOM only: shaft centres, rotation angles and tooth counts of every drawn gear
const gearsDom = () => page.evaluate(() => [...document.querySelectorAll('#svg > g')].map((g) => {
  const m = /translate\(([-\d.e]+) ([-\d.e]+)\)/.exec(g.getAttribute('transform'));
  const rot = g.querySelector('g'); const rm = /rotate\(([-\d.e]+)\)/.exec(rot.getAttribute('transform'));
  const d = rot.querySelector('path').getAttribute('d');
  return { x: +m[1], y: +m[2], rot: +rm[1] * Math.PI / 180, z: (d.match(/L/g).length + 1) / 4 };
}));
// every pair of gears whose pitch circles touch must mesh: tooth of one midway between teeth of the other
async function meshErrors() {
  const G = await gearsDom(); let pairs = 0, worst = 0;
  for (let i = 0; i < G.length; i++) for (let j = i + 1; j < G.length; j++) {
    const A = G[i], B = G[j], dx = B.x - A.x, dy = B.y - A.y, dist = Math.hypot(dx, dy);
    if (Math.abs(dist - (A.z + B.z) / 2) > 1e-6 || dist === 0) continue;
    pairs++;
    const d = Math.atan2(dy, dx), pa = 2 * Math.PI / A.z, pb = 2 * Math.PI / B.z;
    const fa = frac((A.rot - d) / pa), fb = frac((B.rot - (d + Math.PI)) / pb);
    const s = frac(fa + fb - 0.5); worst = Math.max(worst, Math.min(s, 1 - s));
  }
  return { pairs, worst };
}

await open();
let r = await rows();
check(r.length === 12, 'the default search (pi, 15-90 teeth, 2 stages) lists 12 trains');
check(r[0][1] === '51/25 × 77/50' && /^2\.\d ppm$/.test(r[0][5]), 'the first train is 51/25 x 77/50 at about 2 ppm (' + r[0][1] + ', ' + r[0][5] + ')');
check(/searched in \d+ ms/.test(await msg()), 'the message reports the search time');
check((await page.$$('#svg > g')).length === 4, 'two stages draw four gears');
const labels = await page.$$eval('#svg text', (t) => t.map((x) => +x.textContent).sort((a, b) => a - b));
check(JSON.stringify(labels) === '[25,50,51,77]', 'the gear labels are the tooth counts 25, 50, 51, 77');
const G0 = await gearsDom(); check(JSON.stringify(G0.map((g) => g.z).sort((a, b) => a - b)) === '[25,50,51,77]', 'drawn teeth counted from the path agree (' + G0.map((g) => g.z).join(',') + ')');

// meshing of the real drawing at many angles, for 1, 2 and 3 stage trains
for (const [t, g, s, name] of [['2.5', '20-60', 1, 'one stage'], ['3.14159265', '15-90', 2, 'two stages'], ['0.4', '16-48', 3, 'three stages']]) {
  await page.fill('#target', t); await page.fill('#teeth', g); await page.selectOption('#stages', String(s)); await page.click('#go');
  let worst = 0, pairs = 0;
  for (const i of [0, 3, 7]) { await page.evaluate((k) => window.__cw.select(k), i);
    for (const a of [0, 0.37, 1.9, 5.5, 41.3, -3.2]) { await page.evaluate((x) => window.__cw.setAngle(x), a); const m = await meshErrors(); pairs = Math.max(pairs, m.pairs); worst = Math.max(worst, m.worst); } }
  check(pairs === s && worst < 1e-3, name + ': every meshing pair has a tooth facing a gap at 18 angles (pairs ' + pairs + ', worst phase error ' + worst.toExponential(1) + ')');
}
// speeds: rotate the input by a small step and read the output rotation from the DOM
await open(); await page.evaluate(() => window.__cw.setAngle(0));
const before = await gearsDom(); await page.evaluate(() => window.__cw.setAngle(2)); const after = await gearsDom();
const rotOf = (G) => G.map((g) => g.rot);
const turned = after.map((g, i) => { let d = g.rot - before[i].rot; return d; });
// gears are listed biggest first: 77 (stage 2 driver), 51, 50 (output), 25. Input shaft carries 51 and the output gear is the 50.
const zs = after.map((g) => g.z), iIn = zs.indexOf(51), iMid = zs.indexOf(25), iMid2 = zs.indexOf(77), iOut = zs.indexOf(50);
check(Math.abs(turned[iMid] / turned[iIn] + 51 / 25) < 1e-5, 'rendered: the 25 turns -51/25 times as far as the 51 (' + (turned[iMid] / turned[iIn]).toFixed(4) + ')');
check(Math.abs(turned[iMid2] - turned[iMid]) < 1e-9, 'rendered: the 77 shares a shaft with the 25 and turns exactly with it');
check(Math.abs(turned[iOut] / turned[iIn] - (51 / 25) * (77 / 50)) < 1e-5, 'rendered: the 50 turns ' + (turned[iOut] / turned[iIn]).toFixed(4) + ' times the input, the same way (= 51/25 x 77/50)');
const ratioShown = await page.textContent('#detail');
check(/3\.1416 times, the same way round/.test(ratioShown), 'the text says one input turn gives 3.1416 output turns, same way round');

// selection by click and keyboard
await page.click('#rows tr:nth-child(3)');
check((await page.getAttribute('#rows tr:nth-child(3)', 'aria-selected')) === 'true' && (await page.textContent('#detail')).includes('Train ' + (await rows())[2][1]), 'clicking a row selects it and the detail follows');
await page.focus('#rows tr:nth-child(5)'); await page.keyboard.press('Enter');
check((await page.getAttribute('#rows tr:nth-child(5)', 'aria-selected')) === 'true', 'Enter on a focused row selects it');
// hash round trip
const url = page.url(); check(/#t=3\.14159265&g=15-90&s=2&c=0&i=4$/.test(url), 'the address records the search and the row (' + url.split('#')[1] + ')');
await page.reload(); await page.waitForFunction(() => window.__cw && window.__cw.ready);
check((await page.getAttribute('#rows tr:nth-child(5)', 'aria-selected')) === 'true', 'reloading the link restores the same row');

// presets all work and show results, with no errors
for (const p of ['pi', 'year', 'moon', 'twelve', 'phi', 'lathe']) {
  await page.click('[data-preset=' + p + ']'); const n = (await rows()).length;
  check(n >= 1 && n <= 12, 'preset ' + p + ' gives ' + n + ' trains: ' + (await rows())[0][1] + ' ' + (await rows())[0][5]);
}
// exact ratio
await page.click('[data-preset=twelve]'); r = await rows();
check(r[0][5] === 'exact' && /×/.test(r[0][1]), '1:12 with 10-60 teeth has an exact two-stage train (' + r[0][1] + ')');
// equal centre distance
await page.fill('#target', '1/12'); await page.fill('#teeth', '10-60'); await page.check('#coax'); await page.click('#go');
r = await rows(); let okc = r.length > 0;
for (let i = 0; i < r.length; i++) { await page.click('#rows tr:nth-child(' + (i + 1) + ')'); const m = /Centre distances \(module 1\): ([^.]*)\./.exec(await page.textContent('#detail'))[1].split(', ').map(Number); if (m.length === 2 && m[0] !== m[1]) okc = false; }
check(okc && r[0][1] === '10/45 × 15/40', 'equal centre distance: all two-stage answers have equal centre distances; best is 10/45 x 15/40');
await page.uncheck('#coax');
// bad input
for (const [t, g, why] of [['abc', '20-60', 'Target not understood'], ['2.5', 'x', 'Teeth not understood'], ['0', '20-60', 'Target not understood'], ['2.5', '3-9', 'Teeth not understood'], ['2.5', '20', 'Teeth not understood']]) {
  await page.fill('#target', t); await page.fill('#teeth', g); await page.click('#go');
  check((await msg()).startsWith(why) && (await page.getAttribute('#msg', 'class')) === 'bad', 'bad input "' + t + '" / "' + g + '" is explained: ' + (await msg()).slice(0, 40));
}
await page.fill('#target', '2.5'); await page.fill('#teeth', '20-60'); await page.check('#coax'); await page.selectOption('#stages', '1'); await page.click('#go');
check((await msg()).startsWith('Equal centre distance needs two stages'), 'equal centre distance with one stage is refused');
await page.uncheck('#coax');
// 3 stages with a large set is explained
await page.fill('#teeth', '15-90'); await page.selectOption('#stages', '3'); await page.click('#go');
check(/only one and two stages were searched/.test(await msg()) && (await rows()).length === 12, 'three stages with a big set says it searched only one and two');
// markup in input stays inert
await page.fill('#target', '<img src=x onerror=window.__x=1>'); await page.click('#go');
check((await page.evaluate(() => window.__x)) === undefined && (await msg()).startsWith('Target not understood'), 'markup typed into the target is not executed');
// animation runs when allowed
await page.goto(base); await page.reload(); await page.waitForFunction(() => window.__cw && window.__cw.ready);
const a0 = await page.evaluate(() => window.__cw.state.phase); await page.waitForTimeout(500); const a1 = await page.evaluate(() => window.__cw.state.phase);
check(a1 > a0 + 0.05, 'the input turns by itself (phase ' + a0.toFixed(3) + ' to ' + a1.toFixed(3) + ')');
await page.click('#play'); const p0 = await page.evaluate(() => window.__cw.state.phase); await page.waitForTimeout(300); const p1 = await page.evaluate(() => window.__cw.state.phase);
check(p0 === p1 && (await page.getAttribute('#play', 'aria-pressed')) === 'false', 'Pause stops the turning');
await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto(base); await page.reload(); await page.waitForFunction(() => window.__cw && window.__cw.ready);
check((await page.evaluate(() => window.__cw.state.playing)) === false, 'reduced-motion preference: no autoplay');
await page.emulateMedia({ reducedMotion: 'no-preference' });
// layout at phone widths
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 800 }); await open();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  check(over <= 0, 'no horizontal page overflow at ' + w + ' px (' + over + ')');
  await page.screenshot({ path: shots + '/phone-' + w + '.png', fullPage: true });
}
await page.setViewportSize({ width: 1000, height: 1000 }); await open();
await page.screenshot({ path: shots + '/desktop.png', fullPage: true });
await page.click('[data-preset=year]'); await page.screenshot({ path: shots + '/year.png', fullPage: true });
check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors[0] : ''));
await browser.close();
console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
