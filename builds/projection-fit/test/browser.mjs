// Drives the real page in headless Chromium.
// BASE=http://localhost:8123/builds/projection-fit/ NODE_PATH=$(npm root -g) node test/browser.mjs [screenshot-dir]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/builds/projection-fit/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const check = (ok, msg) => { ok ? pass++ : fail++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };

const browser = await chromium.launch();
const errors = [];
async function open(vp, hash = '') {
  const p = await browser.newPage({ viewport: vp });
  p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(BASE + hash); await p.waitForFunction('window.__ready === true'); return p;
}
const rows = (p) => p.$$eval('#rows tr', (t) => t.map((r) => r.children[1].textContent));
const ink = (p) => p.$eval('#map', (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; const seen = new Set(); let non = 0; for (let i = 0; i < d.length; i += 4) { seen.add(d[i] + ',' + d[i + 1] + ',' + d[i + 2]); } return seen.size; });

let p = await open({ width: 1200, height: 900 });
let r = await rows(p);
check(r.length === 16, `Europe lists all 16 projections (${r.length})`);
check(/Azimuthal equidistant|Lambert azimuthal|Equidistant conic|Lambert conformal|Albers|Stereographic/.test(r[0]), `Europe's best is a local projection: ${r[0]}`);
check((await ink(p)) > 20, 'the map canvas has been drawn (many distinct colours)');
check((await p.$eval('#w', (e) => e.value)) === '-11', 'the box fields are filled from the preset');
if (shots) await p.screenshot({ path: shots + '/desktop.png', fullPage: true });

await p.selectOption('#preset', { label: 'The whole world' });
r = await rows(p);
check(r.length === 7, `the whole world leaves only the 7 projections that can show it (${r.length})`);
check((await p.textContent('#na')).includes('Mercator'), 'the unavailable list names Mercator');
check(/Winkel|Gall|Equal Earth|Mollweide|Equirect|Sinusoidal|cylindrical/.test(r[0]), `world winner is a world projection: ${r[0]}`);

await p.selectOption('#preset', { label: 'Chile (long and thin)' });
await p.click('#crit button[data-c="shape"]');
r = await rows(p);
check(['Mercator', 'Transverse Mercator', 'Lambert conformal conic', 'Stereographic'].includes(r[0]), `Chile by shape starts with a conformal projection: ${r[0]}`);
const hash = await p.evaluate(() => location.hash);
check(hash.startsWith('#-76,-56,-66,-17,shape,'), 'the link holds the region and criterion: ' + hash);

await p.click('#rows tr:nth-child(5)');
const selName = await p.$eval('#rows tr.sel td:nth-child(2)', (e) => e.textContent);
check((await p.textContent('#verdict')).startsWith(selName), 'clicking a row makes the verdict talk about it: ' + selName);
check((await p.evaluate(() => location.hash)).endsWith(await p.$eval('#rows tr.sel', (e) => e.dataset.id)), 'the link records the selected projection');
await p.close();

p = await open({ width: 1200, height: 900 }, hash);
check((await p.$eval('#rows tr.sel', (e) => e.dataset.id)) === hash.split(',')[5], 'opening the link restores the selection');
check((await p.$eval('#w', (e) => e.value)) === '-76', 'opening the link restores the box');

await p.fill('#s', '70'); await p.fill('#n', '71');
check((await p.textContent('#err')).includes('half a degree') === false, 'a 1° tall box is accepted');
await p.fill('#n', '70.1');
check((await p.textContent('#err')).includes('half a degree'), 'a box under half a degree tall is refused with a message');
await p.fill('#s', '');
check((await p.textContent('#err')).includes('number'), 'an empty box is refused with a message');
await p.fill('#s', '35'); await p.fill('#n', '95');
check((await p.textContent('#err')).includes('90'), 'latitude above 90 is refused');
await p.fill('#n', '71');
check((await p.textContent('#err')) === '', 'fixing the box clears the message');

await p.fill('#w', '170'); await p.fill('#e', '-170'); await p.fill('#s', '50'); await p.fill('#n', '60');
r = await rows(p);
check(r.length >= 10 && (await p.textContent('#err')) === '', `a box crossing 180° works (${r.length} projections)`);
const before = await ink(p);
await p.uncheck('#tissot'); await p.uncheck('#land');
const after = await ink(p);
check(after < before, `turning off circles and coastlines removes ink (${before} to ${after} colours)`);
await p.close();

p = await open({ width: 390, height: 800 }, '#-125,24,-66,50,balanced,');
const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
check(overflow <= 0, `no horizontal page scroll at phone width (overflow ${overflow}px)`);
const cw = await p.$eval('#map', (c) => c.clientWidth);
check(cw > 250, `the map fills the phone width (${cw}px)`);
if (shots) await p.screenshot({ path: shots + '/phone.png', fullPage: true });
await p.close();

p = await open({ width: 900, height: 700 }, '#-180,-85,180,85,balanced,winkel');
check((await ink(p)) > 20, 'the world view draws');
if (shots) await p.screenshot({ path: shots + '/world.png' });
await p.close();

check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
