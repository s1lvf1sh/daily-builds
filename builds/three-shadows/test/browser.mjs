// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs [shot1.png] [shot2.png]
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
const {chromium} = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const srv = spawn('python3', ['-m', 'http.server', '8765', '-d', root], {stdio: 'ignore'});
await new Promise(r => setTimeout(r, 800));
let fails = 0; const ck = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) fails++; };
const b = await chromium.launch(); const pg = await b.newPage({viewport: {width: 1000, height: 1200}});
const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => m.type() === 'error' && errs.push(m.text()));
await pg.goto('http://localhost:8765/');
await pg.waitForFunction(() => window.__ts && window.__ts.P);
ck((await pg.textContent('#status')).includes('0 cubes'), 'starts with an empty figure');
const wit = await pg.evaluate(() => Array.from(window.__ts.P.info.witness));
const n = await pg.evaluate(() => window.__ts.P.n);
for (let i = 0; i < wit.length; i++) if (wit[i]) {
  const x = i % n, y = Math.floor(i / n) % n, z = Math.floor(i / (n * n));
  const box = await (await pg.$$('canvas.ly'))[z].boundingBox();
  await pg.mouse.click(box.x + (x + .5) / n * box.width, box.y + (y + .5) / n * box.height);
}
let st = await pg.textContent('#status');
ck(/Solved/.test(st) && /fewest possible!/.test(st), 'real clicks on the smallest answer solve it: ' + st);
await pg.screenshot({path: process.argv[2] || 'shot-solved.png'});
await pg.evaluate(() => { const v = window.__ts.vox, N = window.__ts.P.n; const i = [...v.keys()].find(k => v[k]); window.__ts.toggle(i % N, Math.floor(i / N) % N, Math.floor(i / (N * N))); });
st = await pg.textContent('#status'); ck(!/Solved/.test(st), 'removing a cube of a smallest answer unsolves it');
await pg.click('#clear'); ck((await pg.textContent('#status')).includes('0 cubes'), 'clear works');
await pg.click('#hint'); ck(/fewest possible!/.test(await pg.textContent('#status')), 'hint button shows a smallest answer, marked solved');
const url = pg.url(); ck(url.includes('#' + n + '.'), 'url carries the puzzle');
const pg2 = await b.newPage({viewport: {width: 390, height: 900}, deviceScaleFactor: 2});
pg2.on('pageerror', e => errs.push(e.message));
await pg2.goto(url);
await pg2.waitForFunction(() => window.__ts && window.__ts.P);
const topA = await pg.evaluate(() => Array.from(window.__ts.P.target.top).join(''));
ck(await pg2.evaluate(a => Array.from(window.__ts.P.target.top).join('') === a, topA), 'shared link reproduces the same puzzle');
ck(await pg2.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no horizontal scroll at phone width');
await pg2.screenshot({path: process.argv[3] || 'shot-phone.png', fullPage: true});
await pg2.goto('http://localhost:8765/#3.111.garbage.1'); await pg2.waitForTimeout(300);
ck(await pg2.evaluate(() => !!window.__ts.P), 'bad link falls back to a fresh puzzle');
for (const sz of ['3', '5']) { await pg.selectOption('#size', sz); ck(await pg.evaluate(s => window.__ts.P.n === +s, sz), 'size ' + sz + ' loads'); }
ck(errs.length === 0, 'no console or page errors ' + errs.join('|'));
await b.close(); srv.kill(); process.exit(fails ? 1 : 0);
