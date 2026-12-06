// Drives the real page in headless Chromium. Serve the repo root first:
//   python3 -m http.server 8123   (from the repository root)
//   BASE=http://localhost:8123/builds/fixture-foundry/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import * as E from '../src/engine.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/builds/fixture-foundry/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(BASE);
ok(await page.locator('.round').count() === 5, 'six default teams give five rounds');
ok(await page.locator('.round .g').count() === 15, 'fifteen games');
ok((await page.locator('.stat').textContent()).includes('4 home/away breaks'), 'six teams show 4 breaks (the minimum)');
const set = async (names) => { await page.fill('#names', names.join('\n')); };
await set(['A', 'B', 'C', 'D', 'E']);
ok(await page.locator('.round').count() === 5 && await page.locator('.round .bye').count() === 5, 'five teams: five rounds, five rests');
await set(['Solo']);
ok((await page.locator('#out').textContent()).includes('Need between 2 and 32'), 'one team is refused');
await set(Array.from({ length: 33 }, (_, i) => 'T' + i));
ok((await page.locator('#out').textContent()).includes('Need between 2 and 32'), '33 teams are refused');
await set(['<img src=x onerror=window.__x=1>', 'B']);
ok(await page.locator('#out img').count() === 0 && !(await page.evaluate(() => window.__x)), 'names are escaped, not run as HTML');
await set(['A', 'B', 'C', 'D']);
await page.check('#dbl');
ok(await page.locator('.round').count() === 6, 'home and away doubles the rounds');
// page numbers match the engine
const eng = E.totalBreaks(E.doubleRoundRobin(4));
ok((await page.locator('.stat').textContent()).includes(`${eng} home/away breaks`), 'breaks on the page equal the engine');
await page.uncheck('#dbl');
// csv download equals engine
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#csv')]);
const text = readFileSync(await dl.path(), 'utf8');
ok(text === E.toCsv(E.roundRobin(4), ['A', 'B', 'C', 'D']), 'downloaded CSV is byte-identical to the engine');
// shuffle keeps the same team set
await page.click('#shuffle');
const after = (await page.inputValue('#names')).split('\n').sort().join(',');
ok(after === 'A,B,C,D', 'shuffle keeps the teams');
// bracket
await set(['S1', 'S2', 'S3', 'S4', 'S5', 'S6']);
await page.click('#m-ko');
ok(await page.locator('.col').count() === 3 && (await page.locator('.col h3').last().textContent()) === 'Final', 'six teams: three bracket columns ending in the Final');
ok(await page.locator('.col').first().locator('.m').count() === 4, 'four first-round slots');
ok(await page.locator('.col').first().locator('.bye').count() === 2, 'two byes');
ok((await page.locator('.col').first().locator('.m').first().textContent()).includes('S1'), 'seed 1 is first');
// link round trip
await page.click('#link');
const hash = await page.evaluate(() => location.hash);
ok(hash.startsWith('#k~'), 'link carries the mode');
const p2 = await ctx.newPage(); await p2.goto(BASE + hash);
ok(await p2.locator('.col').count() === 3 && (await p2.inputValue('#names')).startsWith('S1'), 'link restores the bracket and names');
const p3 = await ctx.newPage(); await p3.goto(BASE + '#garbage~~'); ok(await p3.locator('.round').count() === 5, 'a broken link falls back to the default');
// phone width: no horizontal overflow
await page.setViewportSize({ width: 375, height: 800 }); await page.click('#m-rr');
await set(Array.from({ length: 12 }, (_, i) => 'Team ' + (i + 1)));
const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok(over <= 0, 'no horizontal page scroll at 375 px (over by ' + over + ')');
if (shots) {
  await page.setViewportSize({ width: 1100, height: 900 }); await set(Array.from({ length: 8 }, (_, i) => 'Team ' + (i + 1)));
  await page.screenshot({ path: shots + '/league.png', fullPage: true });
  await page.click('#m-ko'); await set(Array.from({ length: 11 }, (_, i) => 'Team ' + (i + 1)));
  await page.screenshot({ path: shots + '/bracket.png', fullPage: true });
  await page.setViewportSize({ width: 375, height: 800 }); await page.click('#m-rr');
  await page.screenshot({ path: shots + '/phone.png', fullPage: true });
}
ok(errors.length === 0, 'no console errors: ' + errors.join('|'));
console.log(`${pass} passed, ${fail} failed`);
await browser.close(); process.exit(fail ? 1 : 0);
