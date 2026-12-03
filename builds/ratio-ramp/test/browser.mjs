// Drives the page in headless Chromium. BASE=http://localhost:8123/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1100, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(BASE);
ok(await page.locator('.ramp').count() === 3, 'three default ramps');
ok(await page.locator('.ramp:first-child .sw').count() === 11, 'eleven swatches');
// click brand step 2; every other swatch in the ramp shows a contrast, and 5+ apart is AA
await page.locator('.ramp').nth(0).locator('.sw').nth(2).click();
const rows = await page.evaluate(() => [...document.querySelectorAll('.ramp')].map((r) => [...r.querySelectorAll('.sw')].map((b) => [b.querySelector('.badge').textContent, b.querySelector('.con').textContent])));
ok(rows[0][2][0] === 'ref', 'reference marked');
ok(['AA', 'AAA'].includes(rows[0][7][0]) && ['AA', 'AAA'].includes(rows[0][8][0]), 'distance >= 5 is AA in the same ramp');
ok(rows[0][5][0] !== 'AA' && rows[0][5][0] !== 'AAA', 'distance 3 is not AA');
// cross ramp: neutral step 7 against brand 2 also AA, same ratio as brand 7 (within rounding)
const same = Number(rows[0][7][1]), cross = Number(rows[2][7][1]);
ok(Math.abs(same - cross) / same < 0.02, `cross-hue contrast ${cross} equals same-hue ${same}`);
// an independent contrast computed in the test from the page's hex text
const pageRatio = await page.evaluate(() => {
  const hexes = [...document.querySelectorAll('.ramp')[1].querySelectorAll('.hex')].map((e) => e.textContent);
  const ref = [...document.querySelectorAll('.ramp')[0].querySelectorAll('.hex')][2].textContent;
  const Y = (h) => { const v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  const c = (a, b) => (Math.max(Y(a), Y(b)) + 0.05) / (Math.min(Y(a), Y(b)) + 0.05);
  return { shown: [...document.querySelectorAll('.ramp')[1].querySelectorAll('.con')].map((e) => e.textContent), calc: hexes.map((h) => c(h, ref).toFixed(2)) };
});
ok(pageRatio.shown.every((s, i) => s === pageRatio.calc[i]), 'displayed ratios match a recomputation from the displayed hex ' + JSON.stringify(pageRatio));
// hue slider changes the hex values
const before = await page.locator('.ramp').nth(0).locator('.hex').nth(5).textContent();
await page.locator('.ramp').nth(0).locator('input.hue').fill('120');
const after = await page.locator('.ramp').nth(0).locator('.hex').nth(5).textContent();
ok(before !== after, 'hue slider changes colours');
ok((await page.url()).includes('#r='), 'state in url');
// brand hex input
await page.fill('#brandhex', '#1d6fe0');
await page.click('#usebrand');
const out = await page.textContent('#brandout');
ok(/step \d/.test(out), 'brand note: ' + out);
await page.fill('#brandhex', 'nope'); await page.click('#usebrand');
ok(/Enter a hex/.test(await page.textContent('#brandout')), 'bad hex message');
// export
ok((await page.inputValue('#out')).includes('--brand-0: #ffffff;'), 'css export');
await page.click('[data-fmt=json]');
ok(JSON.parse(await page.inputValue('#out')).brand.length === 11, 'json export parses');
// add and remove
await page.click('#add'); ok(await page.locator('.ramp').count() === 4, 'add ramp');
await page.locator('.ramp').nth(1).getByText('Remove').click(); ok(await page.locator('.ramp').count() === 3, 'remove ramp');
// reload keeps ramps
const url = page.url();
const p2 = await ctx.newPage(); await p2.goto(url);
ok(await p2.locator('.ramp').count() === 3 && (await p2.locator('.ramp').nth(0).locator('.hex').nth(5).textContent()) === (await page.locator('.ramp').nth(0).locator('.hex').nth(5).textContent()), 'share link restores');
// hostile hash does not break the page
const p3 = await ctx.newPage(); await p3.goto(BASE + '#r=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E.10.50'); 
ok(await p3.locator('.ramp').count() === 1 && !(await p3.locator('img').count()), 'hostile name is sanitised');
const p4 = await ctx.newPage(); await p4.goto(BASE + '#r=garbage'); ok(await p4.locator('.ramp').count() === 3, 'garbage hash falls back to defaults');
// preview contrast numbers all pass AA for text pairs
await page.check('#dark');
const txt = await page.textContent('#pairs');
const nums = [...txt.matchAll(/ (\d+\.\d+)(?= ·|$)/g)].map((m) => Number(m[1]));
ok(nums.length === 6 && nums.slice(0, 5).every((n) => n >= 4.5 || n === nums[2] && n >= 3), 'preview text pairs meet 4.5 in dark theme: ' + nums);
if (shots) {
  await page.uncheck('#dark'); await page.locator('.ramp').nth(0).locator('.sw').nth(3).click();
  await page.screenshot({ path: shots + '/desktop.png', fullPage: true });
  await page.check('#dark'); await page.screenshot({ path: shots + '/desktop-dark.png', fullPage: true });
}
// phone
const ph = await browser.newContext({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 2 });
const pp = await ph.newPage(); await pp.goto(BASE);
ok(await pp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no horizontal scroll at 375px');
if (shots) await pp.screenshot({ path: shots + '/phone.png', fullPage: true });
ok(errors.length === 0, 'no console errors ' + errors.join('|'));
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
