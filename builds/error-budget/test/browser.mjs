// Drives the real page in headless Chromium. Serve the repo root first:
//   python3 -m http.server 8123   (from the repository root)
//   BASE=http://localhost:8123/builds/error-budget/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
import { createRequire } from 'node:module';
import { analyze } from '../src/engine.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/builds/error-budget/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1100, height: 900 } })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
const type = async (vars, expr) => { await page.fill('#vars', vars); await page.fill('#expr', expr); await page.waitForTimeout(350); };
const answer = async () => (await page.textContent('#answer')).trim();
await page.goto(BASE);
await page.waitForTimeout(400);
// the default example equals the engine
let want = analyze('L = 0.500 ± 0.002\nT = 1.42 ± 0.01', 'g = 4*pi^2*L/T^2');
ok((await answer()) === 'g = ' + want.fmt.text, 'default shows the engine answer: ' + (await answer()));
ok((await answer()) === 'g = 9.79 ± 0.14', 'pendulum reads g = 9.79 ± 0.14');
const rows = await page.locator('#budget tbody tr').count(); ok(rows === 2, 'two rows in the budget');
const shares = await page.locator('#budget tbody tr td:nth-child(4) span').allTextContents();
ok(shares[0] === '93%' && shares[1] === '7.5%', 'shares 93% and 7.5%: ' + shares.join());
ok(/Halve the uncertainty of T/.test(await page.textContent('#halve')), 'advice names T');
ok(/agrees/.test(await page.textContent('#msgs')), 'simulation agrees message');
// the histogram canvas has drawn something
const ink = await page.evaluate(() => { const c = document.getElementById('hist'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) n++; return n; });
ok(ink > 5000, 'histogram has pixels (' + ink + ')');
if (shots) await page.screenshot({ path: shots + '/default.png', fullPage: true });
// typing a nonlinear case shows the warning and a readable answer
await type('x = 1.0 ± 0.4', 'y = 1/x');
ok(/curves too much/.test(await page.textContent('#msgs')), 'nonlinear warning shown');
if (shots) await page.screenshot({ path: shots + '/nonlinear.png', fullPage: true });
// errors are readable and hide the tables
await type('x = 1 ± 0.1', 'x + y');
ok(/"y" has no value/.test(await page.textContent('#msgs')) && (await answer()) === '—', 'unknown variable message');
ok(await page.locator('#budgetCard').isHidden(), 'budget hidden on error');
await type('x = 1 ± 0.1', '2 x');
ok(/\*/.test(await page.textContent('#msgs')), 'missing star message');
await type('x = 0 ± 0.1', '1/x');
ok(/does not give a number/.test(await page.textContent('#msgs')), 'divide by zero message');
// the two-figure switch
await type('x = 9.81 ± 0.0196', 'x');
ok((await answer()) === '9.81 ± 0.02', 'one figure: ' + (await answer()));
await page.check('#two'); await page.waitForTimeout(100);
ok((await answer()) === '9.810 ± 0.020', 'two figures: ' + (await answer()));
await page.uncheck('#two');
// examples and readings
await page.click('text=Repeat readings'); await page.waitForTimeout(300);
const w2 = analyze('T = [20.1, 20.3, 19.9, 20.2, 20.0]\nT0 = 15.0 ± 0.2', 'dT = T - T0');
ok((await answer()) === 'dT = ' + w2.fmt.text, 'readings example: ' + (await answer()));
ok(/5 readings/.test(await page.textContent('#budget')), 'budget mentions 5 readings');
// share link round trip
await type('a = 2.0 ± 0.1', 'b = a^2');
await page.click('#share'); await page.waitForTimeout(200);
const url = page.url(); ok(/#v=/.test(url), 'link stored in the address');
const p2 = await (await browser.newContext({ viewport: { width: 390, height: 800 } })).newPage();
const e2 = []; p2.on('pageerror', (e) => e2.push(String(e)));
await p2.goto(url); await p2.waitForTimeout(500);
ok((await p2.textContent('#answer')).trim() === 'b = 4.0 ± 0.4', 'link restores on a phone-width page: ' + (await p2.textContent('#answer')));
const overflow = await p2.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
ok(!overflow, 'no sideways scroll at 390 px');
if (shots) await p2.screenshot({ path: shots + '/phone.png', fullPage: true });
ok(errors.length === 0 && e2.length === 0, 'no page errors: ' + errors.concat(e2).join(' | '));
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
