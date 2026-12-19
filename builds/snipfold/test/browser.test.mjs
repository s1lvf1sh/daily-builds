// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const S = require('../src/snip.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw = 1100, hash = '') {
  const ctx = await b.newContext({ viewport: { width: vw, height: 900 }, acceptDownloads: true });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + hash); return pg;
}
// click a wedge-space point
async function clickWedge(pg, p) {
  const pos = await pg.evaluate(p => { const c = document.getElementById('wedge'), r = c.getBoundingClientRect(), d = c.width / r.width, s = window.__snip.view(c.width).toScreen(p); return [r.left + s[0] / d, r.top + s[1] / d]; }, p);
  await pg.mouse.click(pos[0], pos[1]);
}
// compare the sheet canvas with the engine at every pixel centre
async function sheetMismatch(pg) {
  return pg.evaluate(() => {
    const c = document.getElementById('sheet'), W = c.width, h = W / 2, R = h * 0.96, d = c.getContext('2d').getImageData(0, 0, W, W).data, st = window.__snip.state, S = window.__snip.S;
    let bad = 0, tot = 0;
    for (let j = 0; j < W; j += 2) for (let i = 0; i < W; i += 2) {
      const x = (i + 0.5 - h) / R, y = -(j + 0.5 - h) / R, r = Math.hypot(x, y);
      if (r > 0.97 && r < 1.03) continue;
      const want = r > 1 ? 0 : (S.isCut(st.polys, st.n, x, y) ? 0 : 255), a = d[4 * (j * W + i) + 3];
      // skip anti-aliased edge pixels
      if (a > 10 && a < 245) continue;
      tot++; if (Math.abs(a - want) > 10) bad++;
    }
    return { bad, tot };
  });
}

let pg = await fresh();
assert.equal(await pg.locator('#n').inputValue(), '6'); assert.equal(await pg.locator('#n option').count(), 11); ok('starts with 6 folds and options 2 to 12');
assert.match(await pg.locator('#verdict').innerText(), /Holds together/); ok('default example holds together');
let m = await sheetMismatch(pg); assert.ok(m.tot > 50000 && m.bad / m.tot < 0.002, JSON.stringify(m)); ok('default sheet canvas agrees with the engine at ' + m.tot + ' pixels (bad ' + m.bad + ')');
await pg.click('#clear'); assert.match(await pg.locator('#verdict').innerText(), /Uncut/); assert.equal(await pg.evaluate(() => location.hash), '#n=6&p='); ok('clear: uncut paper and the address updates');

// draw a triangle by clicking
await clickWedge(pg, [0.4, 0.05]); await clickWedge(pg, [0.8, 0.05]); await clickWedge(pg, [0.6, 0.22]);
assert.equal(await pg.evaluate(() => window.__snip.state.cur.length), 3); assert.equal(await pg.evaluate(() => window.__snip.state.polys.length), 0); ok('three clicks make an open shape, not yet a cut');
await pg.keyboard.press('Enter');
assert.equal(await pg.evaluate(() => window.__snip.state.polys.length), 1); assert.match(await pg.locator('#shapes').innerText(), /1 shape x 12 copies/); ok('Enter closes it: 1 shape x 12 copies');
const poly = await pg.evaluate(() => window.__snip.state.polys[0]);
const want = 12 * S.polyArea(poly) / Math.PI * 100, got = parseFloat((await pg.locator('#cutpct').innerText()).match(/([\d.]+)%/)[1]);
assert.ok(Math.abs(got - want) < 0.3, got + ' vs ' + want); ok('cut area shown ' + got + '% against analytic ' + want.toFixed(2) + '%');
m = await sheetMismatch(pg); assert.ok(m.bad / m.tot < 0.002, JSON.stringify(m)); ok('drawn cut: sheet canvas agrees with the engine (' + m.bad + ' of ' + m.tot + ' differ)');
// symmetry read off the real canvas: 6-fold rotation of the canvas alpha by 60 degrees and mirror
const sym = await pg.evaluate(() => {
  const c = document.getElementById('sheet'), W = c.width, h = W / 2, R = h * 0.96, d = c.getContext('2d').getImageData(0, 0, W, W).data;
  const A = (x, y) => { const i = Math.round(h + x * R - 0.5), j = Math.round(h - y * R - 0.5); return d[4 * (j * W + i) + 3] > 127; };
  let bad = 0, tot = 0;
  for (let t = 0; t < 4000; t++) { const r = Math.sqrt((t % 40) / 40 * 0.9 + 0.05), a = (t * 2.399963) % (2 * Math.PI), x = r * Math.cos(a), y = r * Math.sin(a), k = 1 + t % 5, ca = Math.cos(k * Math.PI / 3), sa = Math.sin(k * Math.PI / 3);
    tot++; if (A(x, y) !== A(x * ca - y * sa, x * sa + y * ca)) bad++; tot++; if (A(x, y) !== A(x, -y)) bad++; }
  return { bad, tot };
});
assert.ok(sym.bad / sym.tot < 0.01, JSON.stringify(sym)); ok('the drawn canvas itself is 6-fold and mirror symmetric (' + sym.bad + ' of ' + sym.tot + ' samples differ, edge pixels)');

// undo / re-close behaviours
await clickWedge(pg, [0.2, 0.02]); await clickWedge(pg, [0.3, 0.02]); await pg.click('#undo'); assert.equal(await pg.evaluate(() => window.__snip.state.cur.length), 1); ok('undo removes the last corner of an open shape');
await pg.locator('#wedge').focus(); await pg.keyboard.press('Escape'); assert.equal(await pg.evaluate(() => window.__snip.state.cur.length), 0); ok('Escape cancels the open shape');
await clickWedge(pg, [0.2, 0.02]); await clickWedge(pg, [0.3, 0.02]); await pg.keyboard.press('Enter');
assert.equal(await pg.evaluate(() => window.__snip.state.polys.length), 1); ok('a two-corner shape is dropped, not cut'); assert.match(await pg.locator('#msg').innerText(), /too small/);
await pg.click('#undo'); assert.equal(await pg.evaluate(() => window.__snip.state.polys.length), 0); ok('undo with no open shape removes the last cut');

// closing by clicking the first corner, and snapping to the fold edge
await clickWedge(pg, [0.45, 0.0]); await clickWedge(pg, [0.75, 0.0]); await clickWedge(pg, [0.6, 0.15]); await clickWedge(pg, [0.45, 0.0]);
let st = await pg.evaluate(() => ({ polys: window.__snip.state.polys, cur: window.__snip.state.cur.length }));
assert.equal(st.polys.length, 1); assert.equal(st.cur, 0); assert.equal(st.polys[0].length, 3); ok('clicking the first corner closes the shape (3 corners)');
await clickWedge(pg, [0.3, 0.004]); st = await pg.evaluate(() => window.__snip.state.cur[0]); assert.equal(st[1], 0); ok('a click within a few pixels of the fold edge snaps onto it');
await pg.keyboard.press('Escape');

// falls apart
await pg.click('#clear'); const ringHash = '#n=6&p=0.4,0;0.6,0;0.5196,0.3;0.3464,0.2';
pg = await fresh(1100, ringHash); await pg.reload();
assert.match(await pg.locator('#verdict').innerText(), /Falls into 2 pieces/); assert.ok((await pg.locator('#verdict').getAttribute('class')).includes('bad')); ok('a full ring cut: "Falls into 2 pieces", shown in the warning style');
// the tinted canvas really has two colours
const tint = await pg.evaluate(() => { const c = document.getElementById('sheet'), W = c.width, d = c.getContext('2d').getImageData(0, 0, W, W).data, cols = new Set(); for (let i = 0; i < d.length; i += 4 * 7) if (d[i + 3] > 250) cols.add((d[i] >> 5) + ',' + (d[i + 1] >> 5) + ',' + (d[i + 2] >> 5)); return cols.size; });
assert.ok(tint >= 2); ok('the two pieces are tinted differently on the canvas (' + tint + ' colour buckets)');
if (shots) await pg.screenshot({ path: shots + '/falls.png' });

// share link, hostile hash
pg = await fresh(1100, '#n=5&p=0.3,0.02;0.7,0.02;0.5,0.2');
assert.equal(await pg.locator('#n').inputValue(), '5'); assert.match(await pg.locator('#shapes').innerText(), /1 shape x 10 copies/); ok('opening a share link restores 5 folds and the shape (x 10 copies)');
for (const h of ['#n=99&p=', '#<img src=x onerror=alert(1)>', '#n=6&p=NaN,NaN;1,1;2,2', '#n=6&p=' + '0.5,0.1;'.repeat(500)]) {
  const p2 = await fresh(1100, h); assert.equal(await p2.locator('#n').inputValue(), '6'); assert.match(await p2.locator('#verdict').innerText(), /Holds together/);
}
ok('hostile or malformed addresses fall back to the default example');
// change folds with cuts present
await pg.selectOption('#n', '3'); assert.match(await pg.locator('#shapes').innerText(), /x 6 copies/); assert.ok((await pg.evaluate(() => location.hash)).startsWith('#n=3')); ok('changing to 3 folds re-clamps the shape and updates the address');
st = await pg.evaluate(() => window.__snip.state); st.polys.forEach(p => p.forEach(q => { const t = Math.atan2(q[1], q[0]); assert.ok(t >= -1e-9 && t <= Math.PI / 3 + 1e-9); })); ok('every corner stays inside the 60 degree wedge after the change');
m = await sheetMismatch(pg); assert.ok(m.bad / m.tot < 0.003, JSON.stringify(m)); ok('3-fold sheet matches the engine');
await pg.selectOption('#n', '12'); m = await sheetMismatch(pg); assert.ok(m.bad / m.tot < 0.003, JSON.stringify(m)); ok('12-fold sheet matches the engine');

// surprise
await pg.selectOption('#n', '8');
for (let k = 0; k < 8; k++) { await pg.click('#surprise'); const c = await pg.evaluate(() => window.__snip.state.polys.length); assert.ok(c >= 1); }
m = await sheetMismatch(pg); assert.ok(m.bad / m.tot < 0.003, JSON.stringify(m)); ok('Surprise me x8 on 8 folds: always at least one shape and the sheet matches the engine');

// downloads and the exported SVG against the canvas
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#svg')]);
const svgText = fs.readFileSync(await dl.path(), 'utf8'); const wantSvg = await pg.evaluate(() => window.Snip.toSVG(window.__snip.state.polys, window.__snip.state.n, 600));
assert.equal(svgText, wantSvg); assert.equal(dl.suggestedFilename(), 'snipfold.svg'); ok('Save SVG downloads exactly the engine SVG');
const frac = await pg.evaluate(async svg => {
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await img.decode();
  const c = document.createElement('canvas'); c.width = c.height = 600; const x = c.getContext('2d'); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, 600, 600).data;
  let dark = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) dark++;
  return dark / (Math.PI * (294 * 294));
}, svgText);
const a = await pg.evaluate(() => { const an = window.Snip.analyse(window.__snip.state.polys, window.__snip.state.n, 400); return 1 - an.cutFrac; });
assert.ok(Math.abs(frac - a) < 0.012, frac + ' vs ' + a); ok('rendered SVG keeps ' + (frac * 100).toFixed(1) + '% of the disc; engine says ' + (a * 100).toFixed(1) + '%');
const [dp] = await Promise.all([pg.waitForEvent('download'), pg.click('#png')]); assert.equal(dp.suggestedFilename(), 'snipfold.png'); assert.ok(fs.statSync(await dp.path()).size > 2000); ok('Save PNG downloads a PNG');

if (shots) { await pg.selectOption('#n', '6'); await pg.evaluate(() => { window.__snip.state.polys = window.Snip.surprise(6, 7); window.__snip.redraw(); }); await pg.screenshot({ path: shots + '/desktop.png' }); }
// phone width
pg = await fresh(375); const sw = await pg.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= 375, 'scrollWidth ' + sw); ok('375 px wide: no horizontal scroll (scrollWidth ' + sw + ')');
const boxes = await pg.evaluate(() => ['wedge', 'sheet'].map(id => { const r = document.getElementById(id).getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
assert.ok(boxes.every(x => x[0] > 250 && Math.abs(x[0] - x[1]) < 2)); ok('both canvases are square and wide on a phone: ' + JSON.stringify(boxes));
if (shots) await pg.screenshot({ path: shots + '/phone.png', fullPage: true });
// touch drawing on the phone
const ctx = await b.newContext({ viewport: { width: 375, height: 800 }, hasTouch: true }); const tp = await ctx.newPage(); tp.on('pageerror', e => errors.push(String(e))); await tp.goto(url + '#n=6&p=');
const tpos = await tp.evaluate(() => { const c = document.getElementById('wedge'), r = c.getBoundingClientRect(), d = c.width / r.width, v = window.__snip.view(c.width); return [[0.4, 0.05], [0.8, 0.05], [0.6, 0.22]].map(p => { const s = v.toScreen(p); return [r.left + s[0] / d, r.top + s[1] / d]; }); });
await tp.locator('#wedge').scrollIntoViewIfNeeded();
const tpos2 = await tp.evaluate(() => { const c = document.getElementById('wedge'), r = c.getBoundingClientRect(), d = c.width / r.width, v = window.__snip.view(c.width); return [[0.4, 0.05], [0.8, 0.05], [0.6, 0.22]].map(p => { const s = v.toScreen(p); return [r.left + s[0] / d, r.top + s[1] / d]; }); });
for (const p of tpos2) await tp.touchscreen.tap(p[0], p[1]);
await tp.locator('#wedge').focus(); await tp.keyboard.press('Enter'); assert.equal(await tp.evaluate(() => window.__snip.state.polys.length), 1); ok('taps on a touch screen place corners and make a cut');

assert.deepEqual(errors, []); ok('no console errors or page errors');
await b.close(); console.log(n + ' browser checks passed');
