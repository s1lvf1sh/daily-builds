// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const M = require('../src/zones.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = [];
let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw = 1100, hash = '', tz = 'Europe/London') {
  const ctx = await b.newContext({ viewport: { width: vw, height: 900 }, timezoneId: tz });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + hash); return pg;
}
const txt = (pg, sel) => pg.locator(sel).innerText();

let pg = await fresh();
assert.equal(await pg.locator('.person').count(), 1); ok('first visit: one person, in the browser\'s own zone');
assert.equal(await pg.locator('.person .z').inputValue(), 'Europe/London'); ok('zone defaults to the visitor\'s zone (Europe/London)');
await pg.click('#example'); await pg.fill('#date', '2026-12-16');
assert.equal(await pg.locator('.person').count(), 3); assert.equal(await pg.locator('.strip').count(), 3); assert.equal(await pg.locator('.strip .cell').count(), 144); ok('example team: 3 people, 3 strips of 48 cells');
let res = await txt(pg, '#result'); assert.match(res, /No time on this day is inside everyone/); ok('London + New York + Singapore have no common work hour: ' + res.split('\n').slice(0, 3).join(' | '));
// two people
await pg.locator('.person').nth(2).locator('.rm').click();
res = await txt(pg, '#result'); assert.match(res, /Everyone is in work hours/); assert.match(res, /Ana Wed 16 Dec 14:00–17:00/); assert.match(res, /Ben Wed 16 Dec 09:00–12:00/); ok('London + New York: 14:00-17:00 / 09:00-12:00 (hand-checked)');
assert.equal(await pg.locator('.cell.best').count(), 12); ok('6 best slots in each of two strips are outlined');
assert.equal(await pg.locator('.cell.l0').count(), 16 + 16); ok('16 half-hour slots in work hours in each strip');
let dst = await txt(pg, '#dst'); assert.match(dst, /Mon 15 Mar 2027/); assert.match(dst, /Mon 29 Mar 2027/); assert.match(dst, /Mon 1 Nov 2027/); assert.match(dst, /Mon 8 Nov 2027/);
assert.match(dst, /14:00–17:00 becomes 13:00–17:00/); ok('DST warnings list the four clock-change Mondays; first: 14:00-17:00 becomes 13:00-17:00');
// slot click
await pg.locator('.strip').first().locator('.cell').nth(28).click(); const tip = await txt(pg, '#tip'); assert.match(tip, /Ana: Wed 16 Dec 14:00/); assert.match(tip, /Ben: Wed 16 Dec 09:00/); ok('clicking a slot shows both clocks: ' + tip);
// edit hours and zone
await pg.locator('.person').nth(1).locator('.e').fill('12:00'); res = await txt(pg, '#result'); assert.match(res, /Ben Wed 16 Dec 09:00–12:00/); ok('end time edit keeps the window');
await pg.locator('.person').nth(1).locator('.z').fill('Asia/Tokyo'); res = await txt(pg, '#result'); assert.match(res, /Ben Wed 16 Dec/); assert.match(await txt(pg, '#status'), /^$/); ok('changing a zone recomputes');
await pg.locator('.person').nth(1).locator('.z').fill('Mars/Olympus'); assert.match(await txt(pg, '#status'), /not a time zone name/); ok('invalid zone: message, no crash');
await pg.locator('.person').nth(1).locator('.s').fill('9:75'); assert.match(await txt(pg, '#status'), /Start time must look like/); ok('invalid time: message');
// weekend
await pg.locator('.person').nth(1).locator('.z').fill('America/New_York'); await pg.locator('.person').nth(1).locator('.s').fill('9'); await pg.locator('.person').nth(1).locator('.e').fill('17');
await pg.fill('#date', '2026-12-19'); res = await txt(pg, '#result'); assert.match(res, /No time on this day/); ok('Saturday: no work time with weekends off');
await pg.uncheck('#wk'); res = await txt(pg, '#result'); assert.match(res, /Everyone is in work hours/); ok('weekends toggle off: Saturday works');
// share link
const hash = await pg.evaluate(() => location.hash); assert.match(hash, /^#p=/); ok('hash holds the people: ' + hash.slice(0, 60));
const pg2 = await fresh(1100, hash, 'Asia/Tokyo');
assert.equal(await pg2.locator('.person').count(), 2); assert.equal(await pg2.locator('.person .z').first().inputValue(), 'Europe/London'); assert.equal(await pg2.locator('#wk').isChecked(), false); ok('opening the share link in another zone restores both people and the weekend setting');
// hostile hash
const pg3 = await fresh(1100, '#p=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E~UTC~1~2|x~Nope~1~2&w=1');
assert.equal(await pg3.locator('img').count(), 0); assert.equal(await pg3.locator('.person').count(), 1); ok('hostile hash ignored; falls back to the default person; no injected elements');
const pg4 = await fresh(1100, '#p=%3Cimg%20src%3Dx%20onerror%3Dwindow.__x%3D1%3E~UTC~1~2');
assert.equal(await pg4.locator('img').count(), 0); assert.equal(await pg4.evaluate(() => window.__x), undefined);
assert.match(await pg4.locator('.person .n').first().inputValue(), /img/); ok('markup in a name is shown as text, never run');
// same zone twice, and one person
const pg5 = await fresh(1100, '#p=' + encodeURIComponent(M.encode([{ name: 'A', zone: 'UTC', start: 540, end: 1020 }])));
assert.match(await txt(pg5, '#dst'), /Add a second person/); assert.match(await txt(pg5, '#result'), /Everyone is in work hours/); ok('one person: sensible result and prompt');
await pg5.click('#add'); await pg5.fill('#date', '2026-06-10');
assert.match(await txt(pg5, '#dst'), /Nothing moves|These dates/); ok('two people (UTC and visitor zone) render a DST section');
// Sydney + LA across midnight
const pg6 = await fresh(1100, '#p=' + encodeURIComponent(M.encode([{ name: 'Syd', zone: 'Australia/Sydney', start: 540, end: 1020 }, { name: 'LA', zone: 'America/Los_Angeles', start: 540, end: 1020 }])));
await pg6.fill('#date', '2026-12-16'); res = await txt(pg6, '#result');
assert.match(res, /Everyone is in work hours/); assert.match(res, /Syd Wed 16 Dec 09:00–12:00 · LA Tue 15 Dec 14:00–17:00/); ok('Sydney + Los Angeles: the same meeting is on different calendar days for each person (the day starts at midnight in the first zone)');
if (shots) await pg.screenshot({ path: path.join(shots, 'desktop.png'), fullPage: true });
// phone
const ph = await fresh(375, '#p=' + encodeURIComponent(M.encode([{ name: 'Ana', zone: 'Europe/London', start: 540, end: 1020 }, { name: 'Ben', zone: 'America/New_York', start: 540, end: 1020 }, { name: 'Chi', zone: 'Asia/Singapore', start: 600, end: 1140 }])));
const sw = await ph.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= 376, 'horizontal overflow ' + sw); ok('375 px wide: no horizontal overflow (scrollWidth ' + sw + ')');
if (shots) await ph.screenshot({ path: path.join(shots, 'phone.png'), fullPage: true });
// performance
const t0 = Date.now(); await pg.evaluate(() => { for (let i = 0; i < 5; i++) document.getElementById('date').dispatchEvent(new Event('input')); }); ok('five recomputes in ' + (Date.now() - t0) + ' ms');
assert.deepEqual(errors, []); ok('no console or page errors');
await b.close();
console.log(`browser checks: ${n} passed`);
