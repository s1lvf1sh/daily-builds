// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const srv = createServer((q, r) => {
  const p = q.url.split('?')[0]; const f = join(root, p === '/' ? 'index.html' : p);
  try { r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); } catch { r.writeHead(404); r.end(); }
}).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`;
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1100, height: 800 } });
const errors = []; pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('pageerror', (e) => errors.push(String(e)));
await pg.goto(url);
const S = await import('../src/stipple.js');

ok((await pg.evaluate(() => __stipple.state.pts.length)) === 1500, 'starts with 1500 dots on the moon sample');
const e0 = await pg.evaluate(() => __stipple.state.energy);
ok(e0 === null && /not relaxed yet/.test(await pg.textContent('#stats')), 'shows "not relaxed yet" before any step');
// the page's dots equal the engine's for the same settings
const mine = S.initialPoints(S.weightsFromLuma(S.samplePicture('moon', 200, 150), { gamma: 1.2 }), 200, 150, 1500, 7);
const theirs = await pg.evaluate(() => __stipple.state.pts);
ok(JSON.stringify(mine) === JSON.stringify(theirs), 'page start dots equal engine start dots (same seed, same browser maths)');

// three steps by button; energy goes down; node engine agrees with Chromium
const energies = [];
for (let i = 0; i < 3; i++) { await pg.click('#step'); energies.push(await pg.evaluate(() => __stipple.state.energy)); }
ok(energies[1] < energies[0] && energies[2] < energies[1], `energy falls over three clicks (${energies.map((e) => e.toFixed(0)).join(', ')})`);
const ref = S.relax(mine, S.weightsFromLuma(S.samplePicture('moon', 200, 150), { gamma: 1.2 }), 200, 150, 3).energies;
ok(ref.every((e, i) => Math.abs(e - energies[i]) < 1e-3 * e) && Math.abs(ref[0] - energies[0]) < 1e-9 * ref[0], 'Chromium energies equal Node energies (step 1 to 1e-9; later steps to 1e-3, because a last-bit difference in Math.hypot between engines flips a few near-tie pixels)');
ok(/step 3 · energy/.test(await pg.textContent('#stats')), 'stats line reads step 3');

// the canvas really contains the dots: dark pixels exist, and the lit side of the moon is paler than the dark side
const px = await pg.evaluate(() => { const c = document.getElementById('cv'), g = c.getContext('2d'); const d = g.getImageData(0, 0, c.width, c.height).data; let ink = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) ink++; return { ink, total: d.length / 4, w: c.width, h: c.height }; });
ok(px.w === 600 && px.h === 450 && px.ink > 3000 && px.ink < px.total * 0.5, `canvas is 600x450 with ink on ${(100 * px.ink / px.total).toFixed(1)}% of pixels`);

// Relax button runs until it stops by itself, then reads Relax again
await pg.click('#run'); await pg.waitForFunction(() => document.getElementById('run').textContent === 'Relax', null, { timeout: 60000 });
const fin = await pg.evaluate(() => ({ steps: __stipple.state.steps, moved: __stipple.state.moved }));
ok(fin.steps > 3 && fin.steps <= 300 && (fin.moved < 0.02 || fin.steps === 300), `Relax ran ${fin.steps} steps and stopped (last move ${fin.moved.toFixed(4)})`);

// sliders re-scatter and reset the step count
await pg.fill('#n', '500'); await pg.dispatchEvent('#n', 'input');
ok((await pg.evaluate(() => __stipple.state.pts.length)) === 500 && (await pg.evaluate(() => __stipple.state.steps)) === 0, 'changing the dot count re-scatters 500 dots at step 0');
await pg.check('#tone'); await pg.fill('#size', '1.5'); await pg.dispatchEvent('#size', 'input');
ok((await pg.evaluate(() => __stipple.state.pts.length)) === 500, 'size and tone do not re-scatter');

// SVG export: download a real file, read it back
const [dl] = await Promise.all([pg.waitForEvent('download'), pg.click('#svg')]);
const dir = mkdtempSync(join(tmpdir(), 'stip-')); const f = join(dir, 'a.svg'); await dl.saveAs(f);
const svg = readFileSync(f, 'utf8'); const circles = S.parseSVG(svg);
ok(dl.suggestedFilename() === 'stipple.svg' && circles.length === 500 && /viewBox="0 0 200 150" width="600" height="450"/.test(svg), 'SVG download has 500 circles and a 200x150 viewBox shown at 600x450');
const live = await pg.evaluate(() => __stipple.state.pts);
ok(circles.every((c, i) => Math.abs(c[0] - live[i][0]) < 0.006 && Math.abs(c[1] - live[i][1]) < 0.006), 'SVG circle centres equal the page\'s dots');
ok(circles.some((c) => c[2] > 1.2) && circles.some((c) => c[2] < 1.0), 'tone mode gives circles of different sizes');
// PNG export
const [dp] = await Promise.all([pg.waitForEvent('download'), pg.click('#png')]);
const pf = join(dir, 'a.png'); await dp.saveAs(pf); const png = readFileSync(pf);
ok(png.slice(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 1200 && png.readUInt32BE(20) === 900, 'PNG download is a real 1200x900 PNG');

// open a real image file: left half black, right half white
const mk = mkdtempSync(join(tmpdir(), 'img-'));
const pyf = join(mk, 'make.py');
writeFileSync(pyf, `import zlib,struct
w,h=300,120
raw=b''.join(b'\\x00'+(b'\\x00\\x00\\x00'*150+b'\\xff\\xff\\xff'*150) for _ in range(h))
def ch(t,d): c=struct.pack('>I',len(d))+t+d; return c+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
open('${join(mk, 'half.png')}','wb').write(b'\\x89PNG\\r\\n\\x1a\\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b''))
`);
execFileSync('python3', ['-I', pyf]);
await pg.setInputFiles('#file', join(mk, 'half.png'));
await pg.waitForFunction(() => __stipple.state.w === 220);
const hw = await pg.evaluate(() => ({ w: __stipple.state.w, h: __stipple.state.h, left: __stipple.state.pts.filter((p) => p[0] < __stipple.state.w / 2).length, n: __stipple.state.pts.length }));
ok(hw.w === 220 && hw.h === 88 && hw.left > hw.n * 0.9, `300x120 picture shrinks to ${hw.w}x${hw.h}; ${hw.left} of ${hw.n} dots start on the black half`);
await pg.uncheck('#tone');
await pg.check('#invert');
const inv = await pg.evaluate(() => __stipple.state.pts.filter((p) => p[0] < __stipple.state.w / 2).length);
ok(inv < hw.n * 0.1, `Light-on-dark flips it (${inv} dots left)`);

// a non-image is refused with a message, and the old picture stays
await pg.setInputFiles('#file', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
ok(/not an image/.test(await pg.textContent('#msg')) && (await pg.evaluate(() => __stipple.state.w)) === 220, 'a text file is refused with a message and the picture is kept');
// a corrupt "image" is refused too
await pg.setInputFiles('#file', { name: 'bad.png', mimeType: 'image/png', buffer: Buffer.from('not really a png') });
await pg.waitForFunction(() => /Could not read/.test(document.getElementById('msg').textContent));
ok(true, 'a corrupt PNG gives "Could not read that image"');

// drop a file onto the stage
await pg.evaluate(async () => { // simulate a drop with a generated PNG
  const c = document.createElement('canvas'); c.width = 40; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 40, 40);
  const blob = await new Promise((r) => c.toBlob(r)); const file = new File([blob], 'black.png', { type: 'image/png' });
  const dt = new DataTransfer(); dt.items.add(file);
  document.getElementById('stage').dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
});
await pg.waitForFunction(() => __stipple.state.w === 40);
ok(true, 'dropping a 40x40 image on the drawing loads it at its own size (no upscaling)');

// phone width: no horizontal overflow
await pg.setViewportSize({ width: 375, height: 800 });
ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 376), 'no horizontal overflow at 375 px');
ok(errors.length === 0, `no console errors (${errors.join(' | ')})`);
await b.close(); srv.close();
console.log(`${checks - fails}/${checks} checks passed`); process.exit(fails ? 1 : 0);
