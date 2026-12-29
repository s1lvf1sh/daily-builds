// Real-browser check. Run from this folder: NODE_PATH=$(npm root -g) node test/browser.mjs
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import http from 'node:http';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
import { render } from '../src/engine.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  const p = join(root, req.url.split('?')[0].replace(/^\//, '') || 'index.html');
  try { const b = readFileSync(p.endsWith('/') ? p + 'index.html' : p); res.writeHead(200, { 'content-type': types[extname(p)] || 'text/plain' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/index.html`;
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, acceptDownloads: true, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(base);
await page.waitForFunction(() => window.__bench && window.__bench.current);

// 1. The picture on screen equals the engine's bytes, pixel by pixel.
const want = render(await page.inputValue('#formula'), { count: 65536, mode: 'byte', knobs: { A: 30, B: 50 } }).bytes;
const px = await page.evaluate(() => Array.from(document.getElementById('pic').getContext('2d').getImageData(0, 0, 256, 256).data));
let bad = 0; for (let i = 0; i < 65536; i++) if (px[i * 4] !== want[i]) bad++;
ok(bad === 0, `picture matches engine bytes for the first preset (${bad} pixels differ of 65,536)`);
ok((await page.textContent('#err')).startsWith('OK'), 'status line says OK');

// 2. Typing a new formula updates the picture; a control with a different formula must differ.
await page.fill('#formula', 't*t>>8');
await page.waitForTimeout(400);
const want2 = render('t*t>>8', { count: 65536, mode: 'byte' }).bytes;
const px2 = await page.evaluate(() => Array.from(document.getElementById('pic').getContext('2d').getImageData(0, 0, 256, 256).data));
bad = 0; for (let i = 0; i < 65536; i++) if (px2[i * 4] !== want2[i]) bad++;
ok(bad === 0, `typed formula t*t>>8 drawn exactly (${bad} differ)`);
ok(px2.some((v, i) => v !== px[i]), 'control: the picture changed when the formula changed');

// 3. A knob re-renders.
await page.fill('#formula', 'A*t&255');
await page.waitForTimeout(300);
await page.evaluate(() => { const k = document.getElementById('kA'); k.value = 7; k.dispatchEvent(new Event('input')); });
await page.waitForTimeout(400);
const b3 = await page.evaluate(() => Array.from(window.__bench.current.bytes.slice(0, 20)));
ok(JSON.stringify(b3) === JSON.stringify(Array.from({ length: 20 }, (_, i) => (7 * i) & 255)), 'knob A=7 gives 7*t&255');

// 4. A bad formula shows a caret under the position and keeps the last good sound.
await page.fill('#formula', 't*(3+');
await page.waitForTimeout(400);
const err = await page.textContent('#err');
ok(/ends too soon/.test(err) && err.split('\n')[2].trim() === '^', 'error message with caret: ' + JSON.stringify(err));
ok((await page.evaluate(() => window.__bench.current.bytes[5])) === 35, 'last good render kept after a typo');

// 5. WAV download parses with Python's wave module and matches the engine.
await page.fill('#formula', 't*5&t>>6');
await page.selectOption('#rate', '8000');
await page.waitForTimeout(400);
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#wav')]);
const path = join((await import('node:os')).tmpdir(), 'bytebeat-test.wav');
await dl.saveAs(path);
const { execFileSync } = await import('node:child_process');
const py = execFileSync('python3', ['-I', '-c', `
import wave,sys
w=wave.open(sys.argv[1]); n=w.getnframes(); d=w.readframes(n)
print(w.getnchannels(), w.getsampwidth(), w.getframerate(), n, sum(d[:1000]), d[:8].hex())`, path]).toString().trim();
const ex = render('t*5&t>>6', { count: 128000, mode: 'byte' }).bytes;
const exp = `1 1 8000 128000 ${ex.slice(0, 1000).reduce((a, b) => a + b, 0)} ${Buffer.from(ex.slice(0, 8)).toString('hex')}`;
ok(py === exp, `WAV read by Python: ${py}`);

// 6. Share link round trip.
await page.fill('#formula', 't&t>>7|t>>3');
await page.waitForTimeout(400);
const href = await page.evaluate(() => { history.replaceState(null, '', '#'); return null; });
await page.click('#share').catch(() => {});
const url = page.url();
const page2 = await browser.newPage();
await page2.goto(base + (url.includes('#') ? url.slice(url.indexOf('#')) : ''));
const v2 = await page2.inputValue('#formula').catch(() => '');
ok(v2 === 't&t>>7|t>>3', 'share link restores the formula: ' + v2);
await page2.close();

// 7. Play and stop toggles the button (audio may be unavailable headless: accept the message).
await page.click('#play');
await page.waitForTimeout(500);
const label = await page.textContent('#play');
const st = await page.textContent('#status');
ok(label === 'Stop' || /Audio is not available/.test(st), `play button: "${label}", status: "${st}"`);
await page.screenshot({ path: join(root, 'screenshot.png') });
if (label === 'Stop') { await page.click('#play'); ok((await page.textContent('#play')) === 'Play', 'stop returns to Play'); }

// 8. A hostile share link cannot run code.
const page3 = await browser.newPage();
await page3.goto(base + '#f=' + encodeURIComponent('constructor.constructor("window.pwned=1")()'));
ok((await page3.evaluate(() => window.pwned)) === undefined, 'hostile formula did nothing');
ok(/Unexpected|Unknown/.test(await page3.textContent('#err')), 'and it was reported as an error');

ok(errors.length === 0, 'no console errors: ' + errors.join(' | '));
await browser.close(); server.close();
console.log(`${checks - fails}/${checks} checks passed`);
process.exit(fails ? 1 : 0);
