// Drives the real page in headless Chromium. Serve the repo root first:
//   python3 -m http.server 8123   (from the repository root)
//   BASE=http://localhost:8123/builds/curie-dish/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
import { createRequire } from 'node:module';
import * as E from '../src/engine.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/builds/curie-dish/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1100, height: 800 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const setRange = (id, v) => page.evaluate(([id, v]) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input')); }, [id, v]);
await page.goto(BASE + '?seed=7');
ok(await page.locator('#dish').evaluate((c) => c.width === 64 && c.height === 64), 'starts on a 64 x 64 grid');
ok((await page.evaluate(() => window.__dish.s.length)) === 4096, 'state has 4096 spins');
// readouts equal the engine recomputed from the live state
await page.click('#run'); // pause
const read = async () => ({ m: +(await page.textContent('#m')), e: +(await page.textContent('#e')) });
await page.waitForTimeout(100);
let r = await read(), st = await page.evaluate(() => ({ s: Array.from(window.__dish.s), h: window.__dish.h }));
let s = Int8Array.from(st.s);
ok(r.m === +E.magnetization(s).toFixed(3) && r.e === +(E.energy(s, 64, st.h) / 4096).toFixed(3), 'readouts equal the engine on the same spins');
// the dish is drawn from the state: sample pixels
const px = await page.evaluate(() => { const d = document.getElementById('dish').getContext('2d').getImageData(0, 0, 64, 64).data, s = window.__dish.s; let bad = 0; for (let i = 0; i < 4096; i++) if ((d[i * 4] > 150) !== (s[i] > 0)) bad++; return bad; });
ok(px === 0, 'canvas pixels match every spin (' + px + ' wrong)');
// cooling a hot mess changes it; all-up then T=1 stays ordered
await page.click('[data-p=up]'); await setRange('T', 1); await page.click('#run'); await setRange('spd', 5); await page.waitForTimeout(800);
r = await read(); ok(r.m > 0.95, 'all-up at T=1 stays ordered (m=' + r.m + ')');
ok(/Below 2\.269/.test(await page.textContent('#msg')), 'message says below Tc');
// heat it
await setRange('T', 4); await page.waitForTimeout(2500);
r = await read(); ok(Math.abs(r.m) < 0.2, 'at T=4 it melts (m=' + r.m + ')');
ok(/Above 2\.269/.test(await page.textContent('#msg')), 'message says above Tc');
const x = (await page.textContent('#x')).split(',').map(Number);
ok(Math.abs(x[0] - 0) < 1e-9 && Math.abs(x[1] - +E.onsagerE(4).toFixed(3)) < 1e-9, 'exact column shows Onsager values for T=4');
// painting: drag a stroke of the down brush on an all-up grid
await page.click('#run'); await page.click('[data-p=up]'); await setRange('T', 0.3);
await page.click('#b-down');
const box = await page.locator('#dish').boundingBox();
await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5); await page.mouse.down();
await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.5, { steps: 6 }); await page.mouse.up();
const down = await page.evaluate(() => Array.from(window.__dish.s).filter((v) => v < 0).length);
ok(down > 30 && down < 600, 'a drag with the down brush painted ' + down + ' spins');
const cx = await page.evaluate(() => window.__dish.s[32 * 64 + 40]); ok(cx === -1, 'the stroke covers a point on its path');
// presets
await page.click('[data-p=checker]'); await page.waitForTimeout(120); ok((await read()).m === 0, 'checker has m = 0');
await page.click('[data-p=disc]'); await page.waitForTimeout(120); ok(Math.abs((await read()).m - 0.3) < 0.03, 'disc has m near 0.30');
// trace the curve (live), then compare points with Onsager
await page.click('#t-T'); await setRange('spd', 20); await page.click('#run'); // resume
await page.click('#trace');
await page.waitForFunction(() => window.__dish.pts.T.length >= 36 && !window.__dish.trace, null, { timeout: 120000 });
const pts = await page.evaluate(() => window.__dish.pts.T);
const low = pts.filter((p) => p.x < 1.6), hot = pts.filter((p) => p.x > 3.0);
ok(pts.length === 36, '36 trace points');
ok(low.length > 5 && low.every((p) => Math.abs(p.y - E.onsagerM(p.x)) < 0.05), 'low-temperature points agree with Onsager within 0.05');
ok(hot.every((p) => p.y < 0.12), 'high-temperature points are near zero');
ok(pts[0].x === 4 && Math.abs(pts[35].x - 0.6) < 1e-9, 'trace runs from 4 down to 0.6');
if (shots) await page.screenshot({ path: shots + '/trace.png' });
// field loop
await setRange('T', 1.5); await page.click('#t-H'); await page.click('[data-p=up]'); await page.click('#trace');
await page.waitForFunction(() => window.__dish.pts.H.length >= 161 && !window.__dish.trace, null, { timeout: 60000 });
const hp = await page.evaluate(() => window.__dish.pts.H);
const maxm = Math.max(...hp.map((p) => p.y)), minm = Math.min(...hp.map((p) => p.y));
ok(maxm > 0.95 && minm < -0.95, 'the loop swings from +1 to -1 (' + minm.toFixed(2) + '..' + maxm.toFixed(2) + ')');
const atZero = hp.filter((p) => Math.abs(p.x) < 0.05);
ok(atZero.some((p) => p.y > 0.9) && atZero.some((p) => p.y < -0.9), 'at T=1.5 the magnet remembers: m is both +1 and -1 near zero field (hysteresis)');
if (shots) await page.screenshot({ path: shots + '/loop.png' });
// 4 x 4 mode shows the exact average
await page.selectOption('#size', '4'); await setRange('T', 2.5);
await page.waitForTimeout(200);
ok((await page.textContent('#xl')).includes('4×4'), '4x4 shows exact enumeration');
const x4 = E.exactSmall(4, 2.5, 0); ok((await page.textContent('#x')) === `${x4.absM.toFixed(3)}, ${x4.e.toFixed(3)}`, '4x4 exact numbers match the engine');
await page.selectOption('#size', '128'); await page.waitForTimeout(300);
ok(await page.locator('#dish').evaluate((c) => c.width === 128), '128 grid works');
// no overflow on a phone, no errors
await page.setViewportSize({ width: 375, height: 800 }); await page.waitForTimeout(300);
ok(await page.evaluate(() => document.documentElement.scrollWidth <= 375), 'no horizontal overflow at 375 px');
if (shots) await page.screenshot({ path: shots + '/phone.png', fullPage: true });
ok(errors.length === 0, 'no console or page errors: ' + errors.join(' | '));
console.log(`${pass} passed, ${fail} failed`);
await browser.close();
process.exit(fail ? 1 : 0);
