// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs [screenshotDir]
import http from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = q.url.split('?')[0].split('#')[0]; let f = join(root, p === '/' ? 'index.html' : p);
  try { const b = readFileSync(f); r.writeHead(200, { 'content-type': types[extname(f)] || 'text/plain' }); r.end(b); } catch { r.writeHead(404); r.end('no'); }
}).listen(0);
const url = `http://127.0.0.1:${server.address().port}/`;
let pass = 0, fail = 0;
const check = (name, ok, extra = '') => { ok ? pass++ : fail++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')); };
const browser = await chromium.launch();
const errors = [];
const page = await browser.newPage({ viewport: { width: 1100, height: 800 } });
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForFunction(() => window.__turing);
const sum = () => page.evaluate(() => { const s = window.__turing.sim; let c = 0; for (const x of s.v) if (x > 0.15) c++; return { t: s.t, c }; });

const a = await sum();
await page.waitForTimeout(1500);
const b = await sum();
check('simulation advances by itself on load', b.t > a.t + 100, `${a.t} -> ${b.t} steps`);
check('a pattern exists on load (cells with V above 0.15)', b.c > 20, `${b.c} cells`);
const status = await page.textContent('#status');
check('status line reads "growing"', /growing/.test(status), status);

// the canvas actually shows more than one colour
const colours = await page.evaluate(() => { const d = document.getElementById('dish').getContext('2d').getImageData(0, 0, 128, 128).data; const s = new Set(); for (let i = 0; i < d.length; i += 4) s.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); return s.size; });
check('the dish canvas is painted with many colours', colours > 30, `${colours} distinct`);
if (shots) await page.screenshot({ path: join(shots, 'desktop-load.png') });

// clear, then drag a stroke: V appears only along it
await page.click('#clear');
await page.click('#pause'); // freeze so we can count the stroke
const box = await page.locator('#dish').boundingBox();
await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.5);
await page.mouse.down();
await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.5, { steps: 12 });
await page.mouse.up();
const stroke = await page.evaluate(() => { const s = window.__turing.sim; const xs = []; let n = 0; for (let i = 0; i < s.v.length; i++) if (s.v[i] > 0) { n++; xs.push(i % 128); } return { n, min: Math.min(...xs), max: Math.max(...xs) }; });
check('dragging paints a stroke across the dish', stroke.n > 100 && stroke.min < 40 && stroke.max > 88, JSON.stringify(stroke));
await page.click('#eraser');
await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
await page.mouse.down(); await page.mouse.up();
const after = await page.evaluate(() => window.__turing.sim.v.reduce((n, x) => n + (x > 0 ? 1 : 0), 0));
check('erase removes chemical', after < stroke.n, `${stroke.n} -> ${after}`);
await page.click('#pen'); await page.click('#pause');

// map click sets a recipe, preset buttons set known recipes
const mb = await page.locator('#map').boundingBox();
await page.mouse.click(mb.x + mb.width * 0.5, mb.y + mb.height * 0.5);
const fk = await page.evaluate(() => [window.__turing.sim.f, window.__turing.sim.k]);
check('clicking the map changes feed and kill inside the map range', fk[0] > 0.01 && fk[0] < 0.08 && fk[1] > 0.045 && fk[1] < 0.07 && Math.abs(fk[1] - 0.0575) < 0.001 && Math.abs(fk[0] - 0.045) < 0.001, fk.join(','));
check('the link hash follows the recipe', /f=0\.04\d+&k=0\.05\d+/.test(await page.evaluate(() => location.hash)), await page.evaluate(() => location.hash));
await page.click('#presets button:nth-child(5)');
const maze = await page.evaluate(() => [window.__turing.sim.f, window.__turing.sim.k]);
check('the Maze preset sets F=0.029, K=0.057', maze[0] === 0.029 && maze[1] === 0.057);
await page.waitForTimeout(3000);
const mz = await page.textContent('#status');
check('after 3 s the Maze preset is growing', /growing/.test(mz), mz);
const len = await page.textContent('#rl');
check('feature size readout is shown for a developed pattern', /cells/.test(len) || len === '—', len);

// every preset button leads to a living pattern
for (let i = 1; i <= 6; i++) {
  await page.click(`#presets button:nth-child(${i})`);
  await page.waitForTimeout(1200);
  const st = await page.textContent('#status');
  check(`preset ${i} is alive after 1.2 s`, /growing/.test(st), st);
}

// link restore
const p2 = await browser.newPage({ viewport: { width: 1100, height: 800 } });
await p2.goto(url + '#f=0.0545&k=0.0620&p=Deep%20sea');
await p2.waitForFunction(() => window.__turing);
const rec = await p2.evaluate(() => [window.__turing.sim.f, window.__turing.sim.k, window.__turing.state.pal]);
check('a shared link restores recipe and palette', rec[0] === 0.0545 && rec[1] === 0.062 && rec[2] === 'Deep sea', rec.join(','));
const bad = await browser.newPage(); await bad.goto(url + '#f=abc&k=999&p=<script>');
await bad.waitForFunction(() => window.__turing);
const br = await bad.evaluate(() => [window.__turing.sim.f, window.__turing.sim.k, window.__turing.state.pal]);
check('a nonsense link falls back to safe defaults', br[0] === 0.0367 && br[1] === 0.0649 && br[2] === 'Leopard', br.join(','));

// keyboard
await page.click('#clear');
await page.focus('#dish');
for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
await page.keyboard.press('Enter');
const kb = await page.evaluate(() => window.__turing.sim.v.reduce((n, x) => n + (x > 0 ? 1 : 0), 0));
check('keyboard: arrows + Enter drop chemical', kb > 10, `${kb} cells`);

// phone
const ph = await browser.newPage({ viewport: { width: 375, height: 700 }, hasTouch: true });
await ph.goto(url); await ph.waitForFunction(() => window.__turing); await ph.waitForTimeout(1500);
const ov = await ph.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
check('375 px wide: no horizontal overflow', ov.sw <= ov.cw, JSON.stringify(ov));
if (shots) { await ph.screenshot({ path: join(shots, 'phone-load.png'), fullPage: true }); await page.click('#presets button:nth-child(5)'); await page.waitForTimeout(6000); await page.screenshot({ path: join(shots, 'desktop-maze.png') }); }
check('no console errors', errors.length === 0, errors.join(' | '));
await browser.close(); server.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
