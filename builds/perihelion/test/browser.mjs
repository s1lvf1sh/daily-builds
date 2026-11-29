// Real Chromium run: node test/browser.mjs [shotdir]  (needs playwright: NODE_PATH=$(npm root -g))
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = http.createServer((q, s) => {
  const f = path.join(root, q.url.split('?')[0].replace(/^\/$/, '/index.html'));
  fs.readFile(f, (e, d) => e ? (s.writeHead(404), s.end()) : (s.writeHead(200, { 'content-type': types[path.extname(f)] || 'text/plain' }), s.end(d)));
}).listen(0);
const port = srv.address().port;
let fails = 0; const check = (ok, name) => { console.log((ok ? 'ok   ' : 'FAIL ') + name); if (!ok) fails++; };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 800 } });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(`http://localhost:${port}/#1`);
await page.waitForFunction(() => window.perihelion?.level);
check((await page.textContent('#lvl')) === '1', 'level 1 loads from the URL hash');
const lv = () => page.evaluate(() => { const l = window.perihelion.level; return { s: l.start, sol: l.solution, w: l.bounds.w, h: l.bounds.h }; });
const box = await page.locator('#cv').boundingBox();
const L = await lv();
const toPx = (x, y) => [box.x + x / L.w * box.width, box.y + y / L.h * box.height];
// pull back from the start so the shot goes along the stored solution
const pullLen = (L.sol.speed - 4) / (36 - 4) * 30 + 0;       // inverse of speed = 4 + len/30*32
const len = (L.sol.speed - 4) / 32 * 30;
const [px, py] = toPx(L.s.x - Math.cos(L.sol.angle) * len, L.s.y - Math.sin(L.sol.angle) * len);
const [sx, sy] = toPx(L.s.x, L.s.y);
await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(px, py, { steps: 6 });
if (shots) await page.screenshot({ path: path.join(shots, 'aiming.png') });
await page.mouse.up();
await page.waitForFunction(() => !window.perihelion.state.flying && window.perihelion.state.shots > 0, null, { timeout: 15000 });
const st = await page.evaluate(() => window.perihelion.state);
check(st.shots === 1 && st.trails === 1, 'a drag fires exactly one shot and leaves a trail');
const msg = await page.textContent('#msg');
check(/Landed in 1 shot/.test(msg) || /Hit a body|Left the board|Ran out|Closest/.test(msg), 'result message shown: ' + msg.slice(0, 60));
if (shots) await page.screenshot({ path: path.join(shots, 'after-shot.png') });
// a pull too short does nothing
await page.mouse.move(sx, sy); await page.mouse.down(); await page.mouse.move(sx + 3, sy, { steps: 2 }); await page.mouse.up();
check((await page.evaluate(() => window.perihelion.state.shots)) === st.shots, 'a tiny pull does not fire');
// hint shows a ghost path and next level works
await page.click('#hint'); check(/dashed amber/.test(await page.textContent('#msg')), 'hint button explains the dashed solution');
await page.click('#next'); await page.waitForFunction(() => window.perihelion.level.id === 2);
check((await page.textContent('#lvl')) === '2' && page.url().endsWith('#2'), 'next level updates number and hash');
await page.click('#prev'); await page.waitForFunction(() => window.perihelion.level.id === 1);
// keyboard: focus, fire with Enter
await page.focus('#cv'); await page.keyboard.press('ArrowUp'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('Enter');
await page.waitForFunction(() => window.perihelion.state.shots === 1 && !window.perihelion.state.flying, null, { timeout: 15000 });
check(true, 'keyboard Enter fires a shot');
// daily
await page.click('#daily'); await page.waitForFunction(() => window.perihelion.level.id >= 100);
check(true, "today's level loads (id >= 100)");
// phone view
await page.setViewportSize({ width: 375, height: 700 });
const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check(over <= 0, 'no horizontal overflow at 375 px (' + over + ')');
if (shots) await page.screenshot({ path: path.join(shots, 'phone.png') });
check(errors.length === 0, 'no console errors ' + errors.join('|'));
await browser.close(); srv.close();
console.log(fails ? fails + ' FAILED' : 'all browser checks passed');
process.exit(fails ? 1 : 0);
