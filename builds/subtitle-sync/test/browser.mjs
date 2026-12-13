// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs   (BASE=url for a served copy)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const S = require('../src/engine.js');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const url = process.env.BASE || pathToFileURL(here + '../index.html').href;
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1000, height: 1100 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__subsReady === true);
const cues = () => page.evaluate(() => window.__subs.cues());
const inked = () => page.evaluate(() => { const cv = document.getElementById('tl'); const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 0) n++; return n; });

check(await page.locator('#work').isHidden(), 'tools are hidden until a file is open');
// 1. sample
await page.click('#sample');
let cs = await cues();
check(cs.length === 16, 'sample has 16 cues, got ' + cs.length);
check((await page.locator('#rows tr').count()) === 16, '16 table rows');
check((await inked()) > 2000, 'timeline has drawn pixels');
const chips = await page.locator('#chips').innerText();
check(/too fast/.test(chips) && /too short/.test(chips), 'the sample shows fast and short problems: ' + chips.replace(/\n/g, '; '));
await page.screenshot({ path: shots + '/01-sample.png', fullPage: true });

// 2. stretch: first cue should start at 3.2 s and cue 16 at its true time
const orig = await cues();
const trueStart = (i) => { let t = 3.2; const L = [4, 2.2, 2.8, 3, 2.5, 2.4, .5, 4.2, 2, 2.5, 3, 2, 2.4, 2.5, 2, 3.5]; for (let k = 0; k < i; k++) t += L[k] + (k === 5 ? -0.5 : 0.7); return Math.round(t * 1000); };
await page.fill('#a1t', '3.2'); await page.fill('#a2n', '16'); await page.fill('#a2t', String(trueStart(15) / 1000));
check(/Stretch 0\.9\d+x/.test(await page.locator('#syncinfo').innerText()), 'live stretch readout: ' + await page.locator('#syncinfo').innerText());
await page.click('#resync');
cs = await cues();
const want = S.resync(orig, orig[0].start, 3200, orig[15].start, trueStart(15));
check(JSON.stringify(cs) === JSON.stringify(want), 'page result equals engine resync');
check(Math.abs(cs[7].start - trueStart(7)) <= 2, 'a middle cue lands on its true time within 2 ms (' + cs[7].start + ' vs ' + trueStart(7) + ')');
// 3. undo
await page.click('#undo');
check(JSON.stringify(await cues()) === JSON.stringify(orig), 'undo restores the original');
// 4. shift
await page.fill('#shiftms', '250'); await page.click('#later');
check((await cues())[0].start === orig[0].start + 250, 'later by 250 ms');
await page.click('#earlier'); await page.click('#earlier');
check((await cues())[0].start === orig[0].start - 250, 'earlier twice by 250 ms');
await page.fill('#shiftms', ''); await page.click('#later');
check(/number of milliseconds/.test(await page.locator('#msg').innerText()), 'empty shift is refused with a message');
// 5. bad anchors
await page.fill('#a1n', '5'); await page.fill('#a2n', '5'); await page.click('#resync');
check(/different times/.test(await page.locator('#msg').innerText()), 'same cue twice is refused');
await page.fill('#a2n', '99'); await page.click('#resync');
check(/between 1 and 16/.test(await page.locator('#msg').innerText()), 'cue number out of range is refused');
await page.fill('#a2n', '9'); await page.fill('#a2t', 'soon'); await page.click('#resync');
check(/Type the two times/.test(await page.locator('#msg').innerText()), 'a bad time is refused');
// 6. fix
await page.click('#fix');
const afterFix = await cues(); const lint = await page.evaluate(() => window.__subs.issues().map((x) => x.kind));
check(!lint.includes('overlap') && !lint.includes('order') && !lint.includes('short'), 'after fix no overlap, order or short problems: ' + lint.join(','));
check(afterFix.map((c) => c.text).join('|') === orig.map((c) => c.text).join('|'), 'fix never changes the words or their order for this file');
// 7. click on timeline selects, click a row selects
await page.screenshot({ path: shots + '/02-after.png', fullPage: true });
await page.locator('#tl').scrollIntoViewIfNeeded();
const box = await page.locator('#tl').boundingBox();
const endT = Math.max(...afterFix.map((c) => c.end)), W = box.width - 12, k = 7;
await page.mouse.click(box.x + 6 + ((afterFix[k].start + afterFix[k].end) / 2 / endT) * W, box.y + 34 + (k % 3) * 20 + 8);
const s1 = await page.evaluate(() => window.__subs.selected());
check(s1 === k, 'clicking the bar of cue ' + (k + 1) + ' on the timeline selected cue ' + (s1 + 1));
await page.locator('#tl').focus(); await page.keyboard.press('ArrowRight');
check((await page.evaluate(() => window.__subs.selected())) === k + 1, 'arrow key on the timeline moves the selection');
await page.locator('#rows tr').nth(3).click();
check((await page.evaluate(() => window.__subs.selected())) === 3, 'clicking a row selects it');
await page.click('#useA1');
check((await page.inputValue('#a1n')) === '4', 'use selected as anchor 1 fills the cue number');
// 8. fps
await page.selectOption('#fps1', '23.976'); await page.selectOption('#fps2', '25');
const before = (await cues())[2].start; await page.click('#refps');
check((await cues())[2].start === Math.floor(before * 23976 / 25000 + 0.5), 'frame rate conversion applies the ratio');
// 9. downloads and copy
const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#dlsrt')]);
const p1 = shots + '/out.srt'; await d1.saveAs(p1); const t1 = readFileSync(p1, 'utf8');
check(d1.suggestedFilename() === 'sample.srt' && S.parse(t1).cues.length === 16 && JSON.stringify(S.parse(t1).cues) === JSON.stringify(await cues()), 'downloaded .srt re-parses to exactly the cues on the page');
const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#dlvtt')]);
const p2 = shots + '/out.vtt'; await d2.saveAs(p2); const t2 = readFileSync(p2, 'utf8');
check(t2.startsWith('WEBVTT') && JSON.stringify(S.parse(t2).cues) === JSON.stringify(await cues()), 'downloaded .vtt re-parses to the same cues');
// 10. open a real file through the file input, and a junk file
writeFileSync(shots + '/in.vtt', 'WEBVTT\n\n00:01.000 --> 00:03.000\n<script>window.pwned=1</script> Hello & <b>bye</b>\n\n00:04.000 --> 00:05.000\nSecond\n');
await page.setInputFiles('#file', shots + '/in.vtt');
await page.waitForFunction(() => window.__subs.cues().length === 2);
check((await page.evaluate(() => window.__subs.format())) === 'vtt', 'file input read a VTT file');
check((await page.evaluate(() => window.pwned)) === undefined && (await page.locator('#rows td.txt').first().innerText()).includes('<script>'), 'markup in a cue is shown as text, never run');
writeFileSync(shots + '/junk.txt', 'this is not a subtitle file\n');
await page.setInputFiles('#file', shots + '/junk.txt');
await page.waitForTimeout(200);
check(/No subtitle cues found/.test(await page.locator('#loadmsg').innerText()) && (await cues()).length === 2, 'a junk file is refused and the old cues stay');
// 11. big file
const big = Array.from({ length: 5000 }, (_, i) => `${i + 1}\n${S.stamp(i * 2000, ',')} --> ${S.stamp(i * 2000 + 1500, ',')}\nLine number ${i}\n`).join('\n');
await page.evaluate((v) => { document.getElementById('paste').value = v; }, big); const t0 = Date.now(); await page.click('#load');
await page.waitForFunction(() => window.__subs.cues().length === 5000);
check((await page.locator('#rows tr').count()) === 3001 && /first 3000 of 5000/.test(await page.locator('#rows tr:last-child').innerText()), '5000 cues load, 3000 rows shown with a note (' + (Date.now() - t0) + ' ms)');
// 12. phone widths
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 900 }); await page.click('#sample');
  const o = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  check(o <= 0, 'no horizontal page overflow at ' + w + ' px (' + o + ')');
}
await page.screenshot({ path: shots + '/03-phone.png', fullPage: true });
// 13. dark mode renders
await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1000, height: 1100 });
await page.screenshot({ path: shots + '/04-dark.png', fullPage: false });
check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
console.log(fails ? fails + ' FAILED' : 'all browser checks passed'); process.exit(fails ? 1 : 0);
