// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const R = require('../src/engine.js');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const url = (process.env.BASE || pathToFileURL(here + '../index.html').href) + '?today=2026-12-14';
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 1000 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__rdReady === true);
const store = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__rd.store)));
const inked = () => page.evaluate(() => { const cv = document.getElementById('cv'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; const bg = [d[0], d[1], d[2]]; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] !== bg[0] || d[k + 1] !== bg[1] || d[k + 2] !== bg[2]) n++; return n; });
const center = () => page.evaluate(() => { const g = window.__rd.geom(), r = window.__rd.canvas.getBoundingClientRect(), f = r.width / g.w; return { x: r.left + g.cx * f, y: r.top + g.cy * f, f, k: g.k }; });

// empty state
check(await page.locator('#empty').isVisible(), 'an empty diary shows the invitation');
check((await page.locator('#date').inputValue()) === '2026-12-14', 'the date field starts on today (' + await page.locator('#date').inputValue() + ')');
// log today with one click
await page.click('#scores button:nth-child(4)');
let s = await store();
check(JSON.stringify(Object.keys(s)) === '["2026-12-14"]' && s['2026-12-14'].score === 4, 'one click logs today as 4');
check(await page.locator('#empty').isHidden(), 'the invitation disappears once there is a day');
check(/Days written\s*1/.test((await page.locator('#stats').innerText()).replace(/\n/g, ' ')), 'stats count one day');
// keyboard: previous day via arrow on the canvas, score 2 with a key
await page.focus('#cv'); await page.keyboard.press('ArrowLeft'); await page.keyboard.press('2');
s = await store();
check(s['2026-12-13'] && s['2026-12-13'].score === 2, 'ArrowLeft then key 2 logs yesterday as 2');
check(/Streak now\s*2 days/.test((await page.locator('#stats').innerText()).replace(/\n/g, ' ')), 'streak is 2 days');
await page.keyboard.press('ArrowUp'); check((await page.locator('#date').inputValue()) === '2026-12-06', 'ArrowUp moves a week back');
// note
await page.fill('#date', '2026-12-13'); await page.dispatchEvent('#date', 'change'); await page.fill('#note', 'rain, "wind"'); await page.click('#save');
s = await store(); check(s['2026-12-13'].note === 'rain, "wind"' && s['2026-12-13'].score === 2, 'a note is saved with the score');
// remove
await page.click('#del'); s = await store(); check(!s['2026-12-13'], 'Remove deletes the day');
// persistence
await page.reload(); await page.waitForFunction(() => window.__rdReady === true);
s = await store(); check(s['2026-12-14'] && s['2026-12-14'].score === 4, 'the diary survives a reload (localStorage)');
// demo (only offered on an empty diary, because it replaces the store)
page.once('dialog', (d) => d.accept()); await page.click('#clear');
await page.click('#demo');
s = await store(); const n = Object.keys(s).length;
const py = R.demo(2026, 6, 7); check(JSON.stringify(s) === JSON.stringify(py), 'the demo equals the engine demo (' + n + ' days)');
check((await inked()) > 150000, 'the trunk has drawn pixels: ' + await inked());
await page.screenshot({ path: shots + '/01-demo.png', fullPage: true });
// clicking the trunk selects the day under the click, for rings of different years
const c = await center();
const g = await page.evaluate(() => ({ years: window.__rd.geo.years, R: window.__rd.geo.R, r0: window.__rd.geo.r0 }));
let allOk = true, tried = 0;
for (const [i, slot] of [[0, 30], [2, 150], [5, 300], [3, 59], [4, 250], [1, 10]]) {
  const rin = i ? g.R[i - 1][slot] : g.r0, rout = g.R[i][slot], r = (rin + rout) / 2 * c.k * c.f;
  const a = (slot + 0.5) / 366 * 2 * Math.PI;
  await page.mouse.click(c.x + r * Math.sin(a), c.y - r * Math.cos(a)); tried++;
  const sel = await page.evaluate(() => window.__rd.sel), want = R.slotDate(g.years[i], slot);
  const off = Math.abs((Date.parse(sel) - Date.parse(want)) / 864e5);   // near the pith one pixel is several days wide, so allow 2 days there
  if (want !== null && (i >= 3 ? sel !== want : !(off <= 2))) { allOk = false; console.log('   expected', want, 'got', sel); }
}
check(allOk, 'clicking six rings and days selects exactly those dates (' + tried + ' clicks)');
await page.screenshot({ path: shots + '/02-selected.png', fullPage: true });
// export CSV, clear, import again
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
const path = await dl.path(); const csv = readFileSync(path, 'utf8');
check(JSON.stringify(R.fromCSV(csv).store) === JSON.stringify(s), 'the downloaded CSV re-reads to the same diary');
page.once('dialog', (d) => d.accept()); await page.click('#clear');
check(Object.keys(await store()).length === 0 && await page.locator('#empty').isVisible(), 'Clear empties the diary');
writeFileSync(shots + '/in.csv', csv); await page.setInputFiles('#file', shots + '/in.csv');
await page.waitForFunction((n) => Object.keys(window.__rd.store).length === n, n);
check(JSON.stringify(await store()) === JSON.stringify(s), 'importing the CSV restores every day');
// bad import
writeFileSync(shots + '/bad.csv', 'hello\nworld\n'); await page.setInputFiles('#file', shots + '/bad.csv'); await page.waitForFunction(() => /No valid rows/.test(document.getElementById('msg').textContent));
check(/No valid rows/.test(await page.locator('#msg').innerText()) && Object.keys(await store()).length === n, 'a junk file is refused and nothing changes');
writeFileSync(shots + '/mixed.csv', 'date,score,note\n2030-01-01,5,<img src=x onerror=window.__pwn=1>\n2030-01-02,9,no\n'); await page.setInputFiles('#file', shots + '/mixed.csv');
await page.waitForTimeout(300);
check(/Imported 1 day, skipped 1 bad row\./.test(await page.locator('#msg').innerText()), 'a mixed file imports the good row and reports the bad: ' + await page.locator('#msg').innerText());
await page.evaluate(() => window.__rd.canvas.focus()); await page.fill('#date', '2030-01-01'); await page.dispatchEvent('#date', 'change');
check(await page.evaluate(() => window.__pwn === undefined && !document.querySelector('img')), 'markup in a note stays inert');
// picture download
const [pd] = await Promise.all([page.waitForEvent('download'), page.click('#png')]);
const png = readFileSync(await pd.path()); check(png.slice(1, 4).toString() === 'PNG' && png.length > 20000, 'Save picture gives a PNG of ' + png.length + ' bytes');
// layout
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 800 });
  const ov = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(ov <= 0, 'no horizontal overflow at ' + w + ' px (' + ov + ')');
}
await page.setViewportSize({ width: 375, height: 800 }); await page.screenshot({ path: shots + '/03-phone.png', fullPage: true });
// dark scheme
await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1100, height: 1000 }); await page.screenshot({ path: shots + '/04-dark.png', fullPage: true });
// speed: a 30-year diary
const t1 = await page.evaluate(() => { const st = window.Rings.demo(2026, 30, 3); const t = performance.now(); const g = window.Rings.build(st); return [performance.now() - t, g.years.length]; });
check(t1[0] < 500 && t1[1] === 30, '30 years build their rings in ' + t1[0].toFixed(0) + ' ms');
check(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close(); console.log(fails ? fails + ' FAILED' : 'all passed'); process.exit(fails ? 1 : 0);
