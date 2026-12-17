// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const S = require('../src/gpx.js'), sample = require('../src/sample.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = [];
let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw = 1100) { const pg = await b.newPage({ viewport: { width: vw, height: 900 }, deviceScaleFactor: 1 }); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await pg.goto(url); return pg; }
const txt = (pg, sel) => pg.locator(sel).innerText();

let pg = await fresh();
assert.equal(await pg.locator('#out').isHidden(), true); ok('output hidden before loading');
await pg.click('#sample');
const expect = S.analyse(S.parseGpx(sample.sampleGpx()).points);
const stats = await txt(pg, '#stats');
assert.ok(stats.includes(Math.round(expect.gain) + ' m'), stats); assert.ok(stats.includes('20.00 km'), stats);
assert.ok(stats.includes(Math.round(expect.rawGain) + ' m'));
ok('stats on the page match the engine for the sample: ' + stats.replace(/\n+/g, ' | ').slice(0, 120));
assert.equal(await pg.locator('#climbs tr').count(), 4); ok('three climb rows (plus header)');
assert.equal(await pg.locator('#splits tr').count(), 21); ok('twenty split rows');
assert.equal(await pg.locator('#profile path.climb').count(), 3); ok('three highlighted climbs on the profile');
assert.equal(await pg.locator('#sens circle').count(), 11); ok('eleven points on the sensitivity curve');
// slider changes the numbers
await pg.locator('#noise').fill('0'); await pg.locator('#noise').dispatchEvent('input');
let s2 = await txt(pg, '#stats'); assert.ok(s2.includes(Math.round(S.analyse(S.parseGpx(sample.sampleGpx()).points, { noise: 0 }).gain) + ' m'), s2); ok('noise slider at 0 changes gain to the engine value');
await pg.locator('#noise').fill('3'); await pg.locator('#noise').dispatchEvent('input');
await pg.locator('#minGain').fill('120'); await pg.locator('#minGain').dispatchEvent('input');
assert.equal(await pg.locator('#climbs tr').count(), 3); ok('raising min climb gain to 120 m leaves two climbs (+ header)');
await pg.locator('#minGain').fill('25'); await pg.locator('#minGain').dispatchEvent('input');
await pg.selectOption('#unit', '1609.344'); assert.equal(await pg.locator('#splits tr').count(), 14); ok('miles give 13 split rows (+ header)');
await pg.selectOption('#unit', '1000');
// hover tooltip
const box = await pg.locator('#profile').boundingBox();
await pg.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
const tip = await txt(pg, '#tip'); assert.match(tip, /km · \d+ m · grade/); ok('hover tooltip: ' + tip);
// summary
const sum = await pg.evaluate(() => window.__switchback.summary()); assert.match(sum, /Climb 3:/); ok('summary has three climbs');
if (shots) await pg.screenshot({ path: path.join(shots, 'desktop.png'), fullPage: true });

// file upload
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-'));
fs.writeFileSync(path.join(tmp, 't.gpx'), sample.sampleGpx());
const pg2 = await fresh(); await pg2.setInputFiles('#file', path.join(tmp, 't.gpx'));
await pg2.waitForFunction(() => !document.getElementById('out').hidden);
assert.ok((await txt(pg2, '#status')).startsWith('File: 801 track points')); ok('file upload parsed 801 points');
// garbage
fs.writeFileSync(path.join(tmp, 'bad.gpx'), '<html>not gpx</html>');
await pg2.setInputFiles('#file', path.join(tmp, 'bad.gpx'));
await pg2.waitForFunction(() => document.getElementById('status').textContent.startsWith('No track'));
assert.equal(await pg2.locator('#out').isHidden(), true); ok('non-GPX file shows an error and hides results');
// no elevation
const noEle = '<gpx><trk><trkseg>' + Array.from({ length: 50 }, (_, i) => `<trkpt lat="${40 + i * 0.001}" lon="5"/>`).join('') + '</trkseg></trk></gpx>';
await pg2.click('#paste-toggle'); await pg2.fill('#text', noEle); await pg2.click('#parse');
assert.ok((await txt(pg2, '#status')).includes('No elevation')); assert.ok((await txt(pg2, '#stats')).includes('km')); ok('no-elevation file: distance only with warning');
// hostile text in a name is never executed
await pg2.fill('#text', '<gpx><trk><name><img src=x onerror=alert(1)></name><trkseg><trkpt lat="1" lon="1"><ele>1</ele></trkpt><trkpt lat="1.001" lon="1"><ele>4</ele></trkpt></trkseg></trk></gpx>');
await pg2.click('#parse'); assert.equal(await pg2.locator('img').count(), 0); ok('markup in a file does not reach the DOM');

// phone width
const pg3 = await fresh(375); await pg3.click('#sample');
const sw = await pg3.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= 380, 'horizontal overflow ' + sw); ok('no horizontal page scroll at 375 px (' + sw + ')');
if (shots) await pg3.screenshot({ path: path.join(shots, 'phone.png'), fullPage: false });
assert.deepEqual(errors, []); ok('no console or page errors');
await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
console.log('browser checks passed:', n);
