// Drives the real page in headless Chromium. Needs Playwright: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const R = require('../src/recur.js');
const url = new URL('../index.html', import.meta.url).href;
const shots = process.env.SHOTS_DIR || '';
const b = await chromium.launch(); const errors = []; let n = 0; const ok = m => console.log('ok', ++n, m);
async function fresh(vw = 1000, hash = '') {
  const ctx = await b.newContext({ viewport: { width: vw, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const pg = await ctx.newPage(); pg.on('pageerror', e => errors.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(url + hash); return pg;
}
const listed = pg => pg.locator('#dates li').evaluateAll(a => a.map(x => x.firstChild.textContent.trim()));
const hitDays = pg => pg.locator('#cal td.hit:not(.out)').evaluateAll(a => a.map(x => +x.textContent));
const set = async (pg, rule, start) => { await pg.fill('#rule', rule); if (start) await pg.fill('#start', start); };

let pg = await fresh();
assert.match(await pg.locator('#english').innerText(), /Every month on last Friday, starting 1 January 2027/); ok('default rule is explained in English');
let l = await listed(pg); assert.equal(l.length, 24); assert.equal(l[0], '29 January 2027'); assert.equal(l[1], '26 February 2027'); ok('lists 24 dates, the first two right');
assert.deepEqual(await hitDays(pg), [29]); assert.equal(await pg.locator('#monthname').innerText(), 'January 2027'); ok('calendar shows January 2027 with only the 29th lit');
assert.match(await pg.locator('#warnings').innerText(), /does not match the rule/); ok('warns that the start date (a Friday that is not the last) is not an occurrence');
await pg.click('#next'); assert.deepEqual(await hitDays(pg), [26]); assert.equal(await pg.locator('#monthname').innerText(), 'February 2027'); ok('next month lights the 26th');
await pg.click('#prev'); await pg.click('#prev'); assert.equal(await pg.locator('#monthname').innerText(), 'December 2026'); assert.deepEqual(await hitDays(pg), []); ok('before the start nothing is lit');

// calendar agrees with the engine for every month of two years, for several rules
for (const [rule, start] of [['FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE', '2027-01-04'], ['FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31'], ['FREQ=YEARLY;BYMONTH=11;BYDAY=4TH', '2026-11-26'], ['FREQ=DAILY;INTERVAL=10;COUNT=6', '2027-01-01']]) {
  await set(pg, rule, start); let bad = 0, months = 0;
  const p = R.parseRule(rule).rule, s = R.parseDate(start), all = R.occurrences(p, s, { max: 1000, to: R.toDay(2029, 12, 31) }).dates;
  // go to the first month of the series
  const sc = R.fromDay(all[0] || s); await pg.fill('#start', start);
  let y = sc.y, m = sc.m;
  for (let k = 0; k < 24; k++) {
    const shown = await pg.locator('#monthname').innerText(); assert.equal(shown, R.MONTHS[m - 1] + ' ' + y);
    const want = all.filter(z => { const c = R.fromDay(z); return c.y === y && c.m === m; }).map(z => R.fromDay(z).d);
    const got = await hitDays(pg); months++; if (JSON.stringify(got) !== JSON.stringify(want)) bad++;
    await pg.click('#next'); m++; if (m > 12) { m = 1; y++; }
  }
  assert.equal(bad, 0, rule + ': ' + bad + ' months differ');
}
ok('calendar highlights equal the engine for 4 rules x 24 months (96 months)');

await set(pg, 'FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31');
assert.match(await pg.locator('#warnings').innerText(), /skipped, not shortened/); l = await listed(pg); assert.deepEqual(l.slice(0, 4), ['31 January 2027', '31 March 2027', '31 May 2027', '31 July 2027']); ok('day 31: skips short months, warning shown');
await set(pg, 'FREQ=YEARLY', '2028-02-29'); assert.match(await pg.locator('#warnings').innerText(), /leap years/); l = await listed(pg); assert.deepEqual(l.slice(0, 3), ['29 February 2028', '29 February 2032', '29 February 2036']); ok('leap day: every fourth year');
await set(pg, 'FREQ=DAILY;COUNT=3', '2027-02-27'); assert.equal((await listed(pg)).length, 3); assert.match(await pg.locator('#listtitle').innerText(), /All 3 dates/); assert.match(await pg.locator('#more').innerText(), /ends after/); ok('COUNT=3 gives three dates and says it ends');
await set(pg, 'FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30', '2027-01-01'); assert.equal((await listed(pg)).length, 0); assert.match(await pg.locator('#warnings').innerText(), /never produces/); assert.equal(await pg.locator('#listtitle').innerText(), 'No dates'); ok('an impossible rule gives no dates and a warning, without hanging');

// errors
for (const [rule, re] of [['FREQ=HOURLY', /FREQ must be/], ['', /Type a rule/], ['FREQ=WEEKLY;BYDAY=1MO', /MONTHLY or YEARLY/], ['hello', /NAME=VALUE/]]) {
  await set(pg, rule, '2027-01-01'); assert.match(await pg.locator('#error').innerText(), re); assert.equal(await pg.locator('#error').isVisible(), true); assert.equal(await pg.locator('#dates li').count(), 0);
}
await set(pg, 'FREQ=DAILY;COUNT=2'); assert.equal(await pg.locator('#error').isVisible(), false); ok('bad rules show the reason and no dates; fixing the rule clears it');
await pg.fill('#start', ''); assert.match(await pg.locator('#error').innerText(), /Pick a start date/); ok('an empty start date is reported');

// how many, presets, share links
await set(pg, 'FREQ=DAILY', '2027-01-01'); await pg.selectOption('#howmany', '100'); assert.equal((await listed(pg)).length, 100); assert.match(await pg.locator('#more').innerText(), /goes on/); ok('open-ended rule: 100 dates when asked, and it says it goes on');
await pg.click('#presets button:nth-child(5)'); assert.equal(await pg.inputValue('#rule'), 'FREQ=YEARLY;BYMONTH=11;BYDAY=4TH'); assert.equal((await listed(pg))[0], '26 November 2026'); ok('preset: Thanksgiving fills the rule and start date');
const hash = await pg.evaluate(() => location.hash); assert.match(hash, /^#r=FREQ%3DYEARLY/); ok('address records the rule');
const pg2 = await fresh(1000, hash); assert.equal(await pg2.inputValue('#rule'), 'FREQ=YEARLY;BYMONTH=11;BYDAY=4TH'); assert.equal(await pg2.inputValue('#start'), '2026-11-26'); ok('a shared link restores the rule and the start date');
await pg.click('#copyics'); const clip = await pg.evaluate(() => navigator.clipboard.readText()); assert.match(clip, /^BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20261126\r\nRRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=4TH\r\n/); ok('copy as calendar entry puts a VEVENT on the clipboard');
// hostile address
for (const h of ['#r=%E0%A4%A&s=zzz', '#r=' + encodeURIComponent('<img src=x onerror=alert(1)>') + '&s=2027-01-01', '#r=FREQ%3DDAILY%3BCOUNT%3D99999999&s=2027-01-01', '#=&&&']) { const p3 = await fresh(1000, h); assert.ok(await p3.locator('#english').count() === 1); assert.equal(await p3.locator('img').count(), 0); }
ok('hostile addresses do not break the page or inject markup');
// narrow screen
const nar = await fresh(375); await nar.fill('#rule', 'FREQ=MONTHLY;BYDAY=-1FR');
const over = await nar.evaluate(() => document.documentElement.scrollWidth - window.innerWidth); assert.ok(over <= 0, 'overflow ' + over); ok('375 px wide: no sideways scroll');
if (shots) { await fresh(1000).then(p => p.screenshot({ path: shots + '/desktop.png', fullPage: true })); await nar.screenshot({ path: shots + '/phone.png', fullPage: true }); }
assert.deepEqual(errors, []); ok('no console errors or page errors');
await b.close();
