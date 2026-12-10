// Drives the real page in headless Chromium. NODE_PATH=$(npm root -g) node test/browser.mjs   (BASE=url to test a live page)
import { createRequire } from 'node:module'; import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const O = JSON.parse(fs.readFileSync(new URL('./oracle.json', import.meta.url)));
const url = process.env.BASE || 'http://localhost:8124/builds/butterfly-pendulums/';
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1100, height: 1000 } });
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto(url);
await p.waitForFunction(() => window.__app && window.__app.S.mapDone >= window.__app.MAP_N, null, { timeout: 30000 });
await p.evaluate(() => { window.__freeze = true; });
// 1. map finished, has both flipping and non-flipping cells
const mapStat = await p.evaluate(() => { const f = window.__app.S.flips; let a = 0, n = 0; for (const x of f) isFinite(x) ? a++ : n++; return [a, n, f.length]; });
ok(mapStat[0] > 1000 && mapStat[1] > 1000 && mapStat[2] === 8100, 'map has both kinds ' + mapStat);
// 2. the map's centre cell (hanging down) never flips, and a corner cell does
const cc = await p.evaluate(() => { const A = window.__app, N = A.MAP_N; return [A.S.flips[(N / 2) * N + N / 2], A.S.flips[N * N - 1]]; });
ok(cc[0] === Infinity && isFinite(cc[1]), 'centre never flips, corner flips ' + cc);
// 3. canvas pixels of the map match the flip colours (same function the engine exports)
const pix = await p.evaluate(() => { const A = window.__app, m = document.getElementById('map'), c = m.getContext('2d'), N = A.MAP_N; let bad = 0, checked = 0;
  for (const [i, j] of [[3, 3], [45, 45], [80, 10], [10, 80], [60, 60], [20, 70]]) { const f = A.S.flips[j * N + i], e = window.Pend.flipColor(f, A.MAP_T);
    const x = Math.floor((i + .5) * m.width / N), y = Math.floor(m.height - (j + .5) * m.height / N); const d = c.getImageData(x, y, 1, 1).data; checked++;
    if (Math.abs(d[0] - e[0]) + Math.abs(d[1] - e[1]) + Math.abs(d[2] - e[2]) > 6) bad++; } return [bad, checked]; });
ok(pix[0] === 0, 'map pixels agree with flip colours ' + pix);
// 4. clicking the map sets the start angles to the clicked point
const box = await p.locator('#map').boundingBox();
await p.mouse.click(box.x + box.width * 0.75, box.y + box.height * 0.25);
const st = await p.evaluate(() => [window.__app.S.t1, window.__app.S.t2]);
ok(Math.abs(st[0] - Math.PI / 2) < 0.03 && Math.abs(st[1] - Math.PI / 2) < 0.03, 'click start ' + st);
// 5. growth readout equals the oracle's fit for the same sampling
await p.evaluate(() => { const A = window.__app, S = A.S; S.t1 = 2.4; S.t2 = 2.0; document.getElementById('gap').value = -6; document.getElementById('count').value = 60; A.reset(); for (let i = 0; i < 120; i++) A.advance(0.05); A.draw(); });
const lam = await p.evaluate(() => window.__app.lyap());
ok(lam && Math.abs(lam - O.lyap.slope) / O.lyap.slope < 0.01, 'lyapunov page ' + lam + ' oracle ' + O.lyap.slope);
const fs_ = await p.evaluate(() => window.__app.S.seps.slice(-1)[0]);
ok(Math.abs(fs_ - O.lyap.final_sep) / O.lyap.final_sep < 0.01, 'final separation ' + fs_ + ' vs ' + O.lyap.final_sep);
// 6. the fan really spreads: pendulum 0 and last start close and end far
const spread = await p.evaluate(() => { const S = window.__app.S, a = S.fan.subarray(0, 4), z = S.fan.subarray(4 * (S.n - 1)); return Math.hypot(a[0] - z[0], a[1] - z[1]); });
ok(spread > 0.3, 'fan spread ' + spread);
// 7. Count slider changes the number of pendulums; restart resets time
await p.evaluate(() => { document.getElementById('count').value = 10; document.getElementById('count').dispatchEvent(new Event('input')); });
ok(await p.evaluate(() => window.__app.S.n === 10 && window.__app.S.fan.length === 40 && window.__app.S.t === 0), 'count slider');
// 8. real animation loop runs when not frozen, pause stops it
await p.evaluate(() => { window.__freeze = false; });
await p.waitForTimeout(800);
const t1 = await p.evaluate(() => window.__app.S.t); ok(t1 > 0.3, 'time advances ' + t1);
await p.click('#pause'); const ta = await p.evaluate(() => window.__app.S.t); await p.waitForTimeout(400);
ok(await p.evaluate(t => window.__app.S.t === t, ta), 'pause stops time');
// 9. stage canvas is not blank and shows coloured arms
await p.click('#pause'); await p.waitForTimeout(300);
const painted = await p.evaluate(() => { const c = document.getElementById('stage'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] + d[i + 1] + d[i + 2] > 120) n++; return n; });
ok(painted > 300, 'stage painted ' + painted);
// 10. presets work
await p.click('#presets button >> nth=1'); ok(await p.evaluate(() => window.__app.S.t1 === 0.8 && window.__app.S.t2 === 0.5), 'preset');
// 11. no page errors, no overflow at phone width
ok(errs.length === 0, 'page errors ' + errs.join('|'));
for (const w of [375, 320]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(150); ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'overflow at ' + w); }
await b.close();
console.log('browser checks passed', pass, 'failed', fail); process.exit(fail ? 1 : 0);
