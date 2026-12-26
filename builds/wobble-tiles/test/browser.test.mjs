// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const T = await import('../src/tiles.js');
const srv = createServer((q, r) => { const p = q.url.split('?')[0]; const f = join(root, p === '/' ? 'index.html' : p); try { r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html' }[extname(f)] || 'text/plain' }); r.end(readFileSync(f)); } catch { r.writeHead(404); r.end(); } }).listen(0);
const url = `http://127.0.0.1:${srv.address().port}/`;
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };
const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1200, height: 900 } });
const errors = []; pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('pageerror', (e) => errors.push(String(e)));
await pg.goto(url);
const st = () => pg.evaluate(() => JSON.parse(JSON.stringify(__tiles.st)));
const status = () => pg.textContent('#status');
ok(/^Fits/.test(await status()), 'starts valid');
// painted tile equals engine outline
const painted = async () => pg.evaluate(() => document.querySelector('#ed > path:not([clip-path])') ? 1 : 0);
const dOf = () => pg.evaluate(() => [...document.querySelectorAll('#ed > path')].filter((p) => p.getAttribute('stroke') === '#1b1b1f')[0].getAttribute('d'));
ok((await dOf()) === T.pathD(T.analyse(await st()).pts), 'editor path equals engine outline');
// real drag of an edge dot
const dotBox = async (n) => (await pg.locator(`#ed [data-h="${n}"]`).boundingBox());
const before = await st(); const bx = await dotBox(0);
await pg.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await pg.mouse.down(); await pg.mouse.move(bx.x + 30, bx.y + 40, { steps: 6 }); await pg.mouse.up();
const after = await st();
ok(JSON.stringify(before.edges) !== JSON.stringify(after.edges), 'dragging a dot changes the edge offsets');
ok((await dOf()) === T.pathD(T.analyse(after).pts), 'after drag, painted outline equals engine outline');
ok(/Fits|crosses/.test(await status()), 'status updates');
// tiling copies count matches engine placements
const uses = await pg.locator('#tiling use').count(); ok(uses > 9 && uses < 60, `tiling draws ${uses} copies`);
// gap check: render the real tiling with a single colour and no outline; no paper pixels may remain
async function paperPixels(typeName) {
  return pg.evaluate(async (t) => {
    const s = __tiles.T.wobble(t, 12); const svg = __tiles.T.tilingSVG(s, { across: 3, fill: '#336699', tint: 'none', outline: '#00000000' });
    const img = new Image(); img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 400, 400);
    const d = x.getImageData(4, 4, 392, 392).data; let paper = 0, total = 0;
    for (let i = 0; i < d.length; i += 4) { total++; if (Math.abs(d[i] - 0xfb) < 8 && Math.abs(d[i + 1] - 0xf7) < 8 && Math.abs(d[i + 2] - 0xee) < 8) paper++; }
    return { paper, total };
  }, typeName);
}
for (const t of ['para', 'hex', 'half']) { const r = await paperPixels(t); ok(r.paper <= 40, `${t}: Chromium render of the saved tiling leaves ${r.paper} of ${r.total} pixels as paper (edge antialiasing only)`); }
// a deliberately broken tiling shows gaps (the check can fail)
const gap = await pg.evaluate(async () => { const T = __tiles.T, s = T.wobble('para', 12); s.corners = [[100, 0], [0, 100]]; const svg = T.tilingSVG({ ...s, type: 'para' }, { across: 3, fill: '#336699', tint: 'none', outline: '#00000000' }).replace(/<use /g, (m, i) => (i % 3 === 0 ? '<use style="display:none" ' : m));
  const img = new Image(); img.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); await img.decode(); const c = document.createElement('canvas'); c.width = c.height = 400; const x = c.getContext('2d'); x.drawImage(img, 0, 0, 400, 400); const d = x.getImageData(0, 0, 400, 400).data; let p = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 0xfb) < 8) p++; return p; });
ok(gap > 1000, `removing copies leaves a visible gap (${gap} paper pixels), so the gap check can fail`);
// types
for (const t of ['hex', 'half', 'para']) { await pg.click(`[data-type=${t}]`); const s = await st(); ok(s.type === t && /^Fits/.test(await status()) && (await dOf()) === T.pathD(T.analyse(s).pts), `type ${t}: valid and painted outline equals engine`); }
// overlap warning: drag a corner so the outline crosses itself
await pg.evaluate(() => { const s = __tiles.st; s.edges[0][1] = [0, 150]; s.edges[0][0] = [0, -150]; });
await pg.click('#amt', { position: { x: 5, y: 5 } }).catch(() => {});
await pg.click('#reset'); ok(/^Fits/.test(await status()) && (await pg.locator('#ed line').count()) === 0, 'straight edges are valid with no red marks');
await pg.keyboard.press('Tab');
// keyboard on a handle
await pg.locator('#ed [data-h="0"]').focus(); const k0 = (await st()).edges[0][0].slice(); await pg.keyboard.press('ArrowDown');
ok((await st()).edges[0][0][1] === k0[1] + 4, 'arrow key moves a focused dot by 4');
for (let i = 0; i < 40; i++) await pg.keyboard.press('ArrowDown');
await pg.locator('#ed [data-h="1"]').focus(); for (let i = 0; i < 40; i++) await pg.keyboard.press('ArrowUp');
const bad = await status(); ok(/crosses itself|Fits/.test(bad), 'status after big moves: ' + bad.slice(0, 40));
// draw mode
await pg.click('#reset'); await pg.click('#mode');
const eb = await pg.locator('#ed').boundingBox();
await pg.mouse.move(eb.x + eb.width * .45, eb.y + eb.height * .45); await pg.mouse.down(); await pg.mouse.move(eb.x + eb.width * .55, eb.y + eb.height * .5, { steps: 8 }); await pg.mouse.up();
ok((await st()).strokes.length === 1, 'a drawn stroke is stored');
ok((await pg.locator('#tiling use').count()) > 9 && (await pg.locator('#tiling path[stroke="#1b1b1f"]').count()) === 1, 'the stroke appears once in the shared tile symbol, reused by every copy');
await pg.click('#undo'); ok((await st()).strokes.length === 0, 'undo removes it');
await pg.click('#mode');
// share link round trip and hostile hashes
await pg.click('[data-type=hex]'); await pg.click('#shuffle');
const hash = await pg.evaluate(() => location.hash), want = await st();
const p2 = await b.newPage(); await p2.goto(url + hash);
const got = await p2.evaluate(() => JSON.parse(JSON.stringify(__tiles.st)));
ok(got.type === 'hex' && JSON.stringify(got.corners) === JSON.stringify(want.corners.map((p) => p.map((x) => Math.round(x * 10) / 10))), 'link restores the tile');
for (const h of ['#!!!', '#' + Buffer.from('{"t":"evil"}').toString('base64'), '#' + Buffer.from('<script>alert(1)</script>').toString('base64')]) { const p3 = await b.newPage(); const e3 = []; p3.on('pageerror', (e) => e3.push(String(e))); await p3.goto(url + h); ok(e3.length === 0 && (await p3.evaluate(() => __tiles.st.type)) === 'para' , 'junk link falls back to the default tile'); await p3.close(); }
// an overlapping tile loaded from a link shows the warning and red segments
{ const s = T.baseState('para'); s.edges[0] = [[0, 60], [0, -60], [0, 60]]; s.edges[1] = [[40, 0], [-40, 0], [40, 0]]; let w = null; for (const a of [1, 2, 3, 4]) { s.edges[0] = [[0, 30 * a], [0, -30 * a], [0, 30 * a]]; if (!T.analyse(s).valid) { w = a; break; } }
  const p4 = await b.newPage(); await p4.goto(url + '#' + T.encode(s, {})); const t4 = await p4.textContent('#status');
  ok(w && /crosses itself in \d+ place/.test(t4) && (await p4.locator('#ed line').count()) > 0 && /overlaps itself/.test(await p4.textContent('#note')), 'overlap: warning text, red segments and note (' + t4.slice(0, 50) + ')'); await p4.close(); }
// a corner drag changes the lattice
{ await pg.click('[data-type=para]'); const c0 = (await st()).corners; const n = await pg.locator('#ed .handle').count(); const cb = await pg.locator(`#ed [data-h="${n - 2}"]`).boundingBox();
  await pg.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2); await pg.mouse.down(); await pg.mouse.move(cb.x + 40, cb.y + 10, { steps: 5 }); await pg.mouse.up();
  const c1 = (await st()).corners; ok(c1[0][0] > c0[0][0] && /^Fits|crosses/.test(await status()), 'dragging the square corner stretches the tile'); }
// downloads
const [d1] = await Promise.all([pg.waitForEvent('download'), pg.click('#saveTiling')]);
const f1 = join(mkdtempSync(join(tmpdir(), 'wt-')), 'a.svg'); await d1.saveAs(f1); const svg = readFileSync(f1, 'utf8');
ok(svg.startsWith('<svg') && (svg.match(/<use /g) || []).length > 9 && d1.suggestedFilename() === 'wobble-tiling.svg', 'saved tiling SVG has copies');
const [d2] = await Promise.all([pg.waitForEvent('download'), pg.click('#saveTile')]); const f2 = join(mkdtempSync(join(tmpdir(), 'wt-')), 'b.svg'); await d2.saveAs(f2);
ok(/viewBox/.test(readFileSync(f2, 'utf8')), 'saved tile outline SVG');
// phone width
await pg.setViewportSize({ width: 375, height: 800 }); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 376), 'no horizontal scroll at 375 px');
ok(errors.length === 0, 'no console errors ' + errors.join('|'));
await b.close(); srv.close(); console.log(fails ? `${fails} FAILED` : 'all passed'); process.exit(fails ? 1 : 0);
