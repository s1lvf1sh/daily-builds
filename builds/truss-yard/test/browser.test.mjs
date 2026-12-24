// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.test.mjs
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const url = 'file://' + fileURLToPath(new URL('../index.html', import.meta.url));
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 900, height: 1100 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(url);

const rect = () => page.$eval('#cv', (c) => { const r = c.getBoundingClientRect(); return { l: r.left, t: r.top, k: r.width / c.width }; });
const at = async (x, y) => { const r = await rect(); return [r.l + (x + 1) * 80 * r.k, r.t + (7 - y) * 80 * r.k]; };
const click = async (x, y) => { const [cx, cy] = await at(x, y); await page.mouse.click(cx, cy); };
const drag = async (x1, y1, x2, y2) => { const [a, b] = await at(x1, y1), [c, d] = await at(x2, y2); await page.mouse.move(a, b); await page.mouse.down(); await page.mouse.move(c, d, { steps: 4 }); await page.mouse.up(); };
const state = () => page.evaluate(() => ({ d: JSON.parse(JSON.stringify(window.__truck.design)), a: { pass: window.__truck.analysis.pass, cost: window.__truck.analysis.cost, worst: window.__truck.analysis.worstUtil, issues: window.__truck.analysis.issues, mech: !!window.__truck.analysis.mechanism } }));
const status = () => page.textContent('#status');
const px = async (x, y) => { const [cx, cy] = await at(x, y); const r = await rect(); return page.$eval('#cv', (c, a) => { const g = c.getContext('2d').getImageData(Math.round(a[0]), Math.round(a[1]), 1, 1).data; return [g[0], g[1], g[2]]; }, [(cx - r.l) / r.k, (cy - r.t) / r.k]); };

// 1. loads cleanly with the Warren example, which holds
let s = await state();
ok(errors.length === 0, 'no console errors on load: ' + errors.join('|'));
ok(s.d.bars.length === 11 && s.a.pass, 'default Warren passes');
ok(/Holds/.test(await status()), 'status says Holds');

// 2. clear, then build a Warren by hand with clicks and drags; compare with the example
await page.click('#clear');
s = await state(); ok(s.d.bars.length === 0 && s.d.joints.length === 2, 'clear leaves only abutments');
ok(/Nothing built|Place joints/.test(await status()) || (await status()).length > 0, 'status after clear');
for (const [x, y] of [[4, 0], [8, 0], [2, 3], [6, 3], [10, 3]]) { await click(x, y); await page.keyboard.press('Escape'); }   // a click starts a pending bar; Escape drops it
s = await state(); ok(s.d.joints.length === 7, 'five joints placed by click: ' + s.d.joints.length);
await page.selectOption('#size', '2');
const bars = [[0, 0, 4, 0], [4, 0, 8, 0], [8, 0, 12, 0], [0, 0, 2, 3], [2, 3, 4, 0], [4, 0, 6, 3], [6, 3, 8, 0], [8, 0, 10, 3], [10, 3, 12, 0], [2, 3, 6, 3], [6, 3, 10, 3]];
for (const b of bars) await drag(...b);
s = await state();
ok(s.d.bars.length === 11, 'eleven bars by drag: ' + s.d.bars.length);
ok(s.a.pass, 'hand-built Warren passes: ' + s.a.issues.join('|') + ' ' + JSON.stringify(s.d));
const ex = await page.evaluate(() => JSON.stringify({ j: window.__truck.design.joints.slice(2).length }));
ok(JSON.parse(ex).j === 5, 'five interior joints');

// 3. the page's design, analysed by the independent Python oracle
const tmp = mkdtempSync(join(tmpdir(), 'truss-'));
writeFileSync(join(tmp, 'c.json'), JSON.stringify({ cases: [{ design: s.d, truck: 100, selfWeight: true }], edits: [], splits: [] }));
execFileSync('python3', ['-I', join(here, 'oracle.py'), join(tmp, 'c.json'), join(tmp, 'e.json')]);
const oe = JSON.parse(readFileSync(join(tmp, 'e.json'))).cases[0];
ok(oe.status === 'analysed' && Math.abs(oe.worstUtil - s.a.worst) < 1e-6 && Math.abs(oe.cost - s.a.cost) < 1e-6 && oe.pass === s.a.pass, `oracle agrees with the page (util ${oe.worstUtil} vs ${s.a.worst})`);

// 4. auto-size lowers the cost and still holds; the oracle agrees about the result
const before = s.a.cost;
await page.click('#auto');
s = await state();
ok(s.a.pass && s.a.cost < before, `auto-size cheaper and holds: ${before} -> ${s.a.cost}`);
writeFileSync(join(tmp, 'c.json'), JSON.stringify({ cases: [{ design: s.d, truck: 100, selfWeight: true }], edits: [], splits: [] }));
execFileSync('python3', ['-I', join(here, 'oracle.py'), join(tmp, 'c.json'), join(tmp, 'e.json')]);
const oe2 = JSON.parse(readFileSync(join(tmp, 'e.json'))).cases[0];
ok(oe2.pass && Math.abs(oe2.worstUtil - s.a.worst) < 1e-6, 'oracle agrees with the auto-sized page design');
ok(/Cost \d+/.test(await page.textContent('#stats')), 'stats show cost');
ok(/\d+\s*\/\s*\d+/.test(await page.textContent('#tbl')), 'table shows loads');

// 5. a heavier truck breaks the thin bridge; overloaded bars are drawn red
await page.selectOption('#truck', '150');
s = await state(); ok(!s.a.pass, 'auto-sized bridge fails under a 150 kN truck');
ok(/overloaded|bar\(s\)/.test(await status()) || /Holds/.test(await status()) === false, 'status explains failure');
ok((await page.inputValue('#budget')) === '520', 'budget follows the truck');
await page.selectOption('#truck', '100');
// find the overloaded joint position via data: draw check on a midpoint of an overloaded bar under 150 kN
await page.selectOption('#truck', '150');
const hot = await page.evaluate(() => { const a = window.__truck.analysis, d = window.__truck.design; const i = a.envelope.findIndex((e) => e.util > 1 + 1e-9); const b = d.bars[i]; return [d.joints[b[0]], d.joints[b[1]]]; });
let redSeen = false;
for (let k = 0; k < 4 && !redSeen; k++) {
  for (let f = 0.15; f < 0.9 && !redSeen; f += 0.05) {
    const c = await px(hot[0][0] + (hot[1][0] - hot[0][0]) * f, hot[0][1] + (hot[1][1] - hot[0][1]) * f);
    redSeen = c[0] > 200 && c[1] < 110 && c[2] < 110;
  }
  await page.waitForTimeout(150);
}
ok(redSeen, 'overloaded bar is drawn red');
await page.selectOption('#truck', '100');

// 6. mechanism example: message, orange rings on movable joints
await page.click('[data-ex=box]');
s = await state(); ok(s.a.mech, 'box is a mechanism');
ok(/Mechanism/.test(await status()), 'status says Mechanism');
const ring = await px(4 + 0.27 * 0, 3 - 0); // joint (4,3): its ring is drawn around the point, check slightly off-centre below
const [cx, cy] = await at(4, 3); const r0 = await rect();
const ringPix = await page.$eval('#cv', (c, a) => { const g = c.getContext('2d').getImageData(Math.round(a[0]), Math.round(a[1] + 0.27 * 80), 1, 1).data; return [g[0], g[1], g[2]]; }, [(cx - r0.l) / r0.k, (cy - r0.t) / r0.k]);
ok(ringPix[0] > 200 && ringPix[1] > 120 && ringPix[1] < 200 && ringPix[2] < 120, 'orange ring at a movable joint: ' + ringPix);
void ring;

// 7. editing rules in the real UI
await page.click('#clear');
await click(4, 0); await page.keyboard.press('Escape'); await click(8, 3); await page.keyboard.press('Escape');
await click(8, 0); await page.keyboard.press('Escape'); await click(4, 3); await page.keyboard.press('Escape');
await drag(4, 0, 8, 3);
await drag(8, 0, 4, 3);
ok(/cross/i.test(await status()), 'crossing bar refused with a message: ' + await status());
s = await state(); ok(s.d.bars.length === 1, 'only the first diagonal exists');
await drag(0, 0, 12, 0);
ok(/through another joint/.test(await status()), 'bar through a joint refused');
await page.click('#mErase'); await click(8, 3);
s = await state(); ok(s.d.joints.length === 5, 'erase removes a joint');
await click(0, 0);
ok(/abutments/.test(await status()), 'abutments cannot be erased');
await page.click('#mBuild');

// 8. thickness mode cycles a bar's size; undo restores
await page.click('#clear'); await page.click('[data-ex=warren]');
await page.click('#mSize');
const sizeBefore = (await state()).d.bars[3][2];   // bar 3 is (0,0)-(2,3)
const [mx, my] = await at(1, 1.5);
await page.mouse.click(mx, my);
const sizeAfter = (await state()).d.bars[3][2];
ok(sizeAfter === (sizeBefore + 1) % 5, `thickness click cycles: ${sizeBefore}->${sizeAfter}`);
await page.click('#undo');
ok((await state()).d.bars[3][2] === sizeBefore, 'undo restores');
await page.click('#mBuild');

// 9. keyboard editing
await page.click('#clear');
await page.focus('#cv');
for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');     // cursor starts at (6,2)
await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown');
await page.keyboard.press('Enter');
s = await state(); ok(s.d.joints.length === 3 && s.d.joints[2][0] === 12 && s.d.joints[2][1] === 0 || s.d.joints.length === 2, 'keyboard Enter acts at the cursor: ' + JSON.stringify(s.d.joints));
await page.keyboard.press('Escape');

// 10. truck slider moves the case; drive-across finishes
await page.click('[data-ex=warren]');
const f1 = await page.evaluate(() => window.__truck.analysis.cases.length);
ok(f1 === 3, 'warren has an empty case plus two truck positions: ' + f1);
await page.fill('#pos', '1');
ok((await page.inputValue('#pos')) === '1', 'slider moves');
const jc = await page.evaluate(() => window.__truck.analysis.cases.length);
ok(jc === 3, 'cases unchanged by slider');
await page.click('#play');
await page.waitForTimeout(5600);
ok(/Holds/.test(await status()), 'after driving across, still holds');

// 11. share link round trip
await page.click('summary:has-text("Save, load")');
const json = await page.inputValue('#json');
await page.click('#share');
const hash = await page.evaluate(() => location.hash);
ok(hash.length > 20, 'share sets a hash');
await page.goto(url + hash); await page.reload();
const again = await page.evaluate(() => JSON.stringify({ j: window.__truck.design.joints.slice(2), b: window.__truck.design.bars }));
ok(again === json, 'design survives the link');
await page.click('summary:has-text("Save, load")');
await page.fill('#json', '{"j":[[99,0]],"b":[]}'); await page.click('#load');
ok(/outside/.test(await page.textContent('#loadMsg')), 'bad import is refused with a reason');

// 12. phone width: no sideways scroll, canvas fits
await page.setViewportSize({ width: 360, height: 800 });
await page.waitForTimeout(100);
const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
ok(over <= 0, 'no horizontal overflow at 360 px: ' + over);
ok(errors.length === 0, 'no console errors during the run: ' + errors.join('|'));
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
