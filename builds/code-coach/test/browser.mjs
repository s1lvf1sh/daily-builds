// Drives the real page in Chromium. Run: node test/browser.mjs  (needs python3 and playwright; writes shots to $SHOTS or cwd)
import { createRequire } from 'node:module';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const shots = process.env.SHOTS || process.cwd();
const srv = spawn('python3', ['-I', '-m', 'http.server', '8765', '-d', root], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch(); const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('http://localhost:8765/index.html'); await page.waitForSelector('#pal [data-col]');
  const text = (s) => page.locator(s).innerText();
  const guess = async (arr) => { for (const c of arr) await page.click(`#pal [data-col="${c}"]`); await page.click('#bGuess'); };

  // Play mode: fix the secret, guess, and compare the page's numbers with an independent Python count.
  await page.evaluate(() => window.__coach.setSecret(window.__coach.E.toIndex(window.__coach.sp, [3, 1, 4, 1])));
  assert.equal(await text('#remain'), '1296');
  await guess([0, 0, 1, 1]);
  const pyCount = (hist) => execFileSync('python3', ['-I', '-c', `
import itertools,sys,json
from collections import Counter
def fb(g,s):
    b=sum(a==c for a,c in zip(g,s)); return (b, sum((Counter(g)&Counter(s)).values())-b)
h=json.loads(sys.argv[1]); secret=(3,1,4,1)
print(sum(all(fb(tuple(g),s)==fb(tuple(g),secret) for g in h) for s in itertools.product(range(6),repeat=4)))`, JSON.stringify(hist)], { encoding: 'utf8' }).trim();
  assert.equal(await text('#remain'), pyCount([[0, 0, 1, 1]]), 'after first guess');
  await guess([2, 2, 3, 3]);
  assert.equal(await text('#remain'), pyCount([[0, 0, 1, 1], [2, 2, 3, 3]]), 'after second guess');
  assert.equal(await page.locator('#rows .row').count(), 2);
  await page.click('#bHint');
  const drafted = await page.locator('#draft .peg').allInnerTexts(); assert.equal(drafted.length, 4);
  await page.screenshot({ path: shots + '/play.png' });
  await page.click('#bClear');
  await guess([3, 1, 4, 1]);
  assert.match(await text('#summary'), /Cracked in 3 guesses/); assert.match(await text('#summary'), /coach needs \d/);
  assert.equal(await page.locator('#bGuess').isDisabled(), true);
  await page.screenshot({ path: shots + '/solved.png' });
  // undo reopens the game
  await page.click('#bUndo'); assert.equal(await page.locator('#summary').innerText(), ''); assert.equal(await page.locator('#rows .row').count(), 2);

  // A guess ruled out by earlier replies is called out.
  await page.click('#bNew'); await page.evaluate(() => window.__coach.setSecret(window.__coach.E.toIndex(window.__coach.sp, [5, 5, 5, 5])));
  await guess([0, 0, 0, 0]); // 0 black 0 white: every code without colour A
  await guess([0, 1, 2, 3]); // uses A, which is now ruled out
  assert.match(await text('#rows .row:nth-child(2) .note'), /could not have been the code/);

  // Helper mode: enter a real game's rows, check the count and the contradiction finder.
  await page.click('#tHelp'); assert.equal(await text('#remain'), '1296');
  const addRow = async (g, b, w) => { for (const c of g) await page.click(`#pal [data-col="${c}"]`); for (let i = 0; i < b; i++) await page.click('#fbIn [data-f="b+"]'); for (let i = 0; i < w; i++) await page.click('#fbIn [data-f="w+"]'); await page.click('#bGuess'); };
  await addRow([0, 0, 1, 1], 1, 0);
  assert.equal(await text('#remain'), execFileSync('python3', ['-I', '-c', `
import itertools
from collections import Counter
def fb(g,s):
    b=sum(a==c for a,c in zip(g,s)); return (b, sum((Counter(g)&Counter(s)).values())-b)
print(sum(fb((0,0,1,1),s)==(1,0) for s in itertools.product(range(6),repeat=4)))`], { encoding: 'utf8' }).trim());
  await page.click('#fbIn [data-f="b+"]'); await page.click('#fbIn [data-f="b+"]'); await page.click('#fbIn [data-f="b+"]'); await page.click('#fbIn [data-f="w+"]');
  assert.equal(await page.locator('#bGuess').isDisabled(), true, 'impossible reply 3 black 1 white is refused');
  await page.click('#bUndo');
  await addRow([0, 0, 1, 1], 2, 0); // a reply that cannot sit beside...
  await addRow([0, 0, 1, 1], 1, 0);  // ...this one for the same guess: no code fits
  assert.equal(await text('#remain'), '0'); assert.match(await text('#next'), /No code fits.*row/);
  assert.match(await text('#next'), /Check rows? 1 or 2|Check row 1|Check row 2/);
  await page.screenshot({ path: shots + '/helper-contradiction.png' });
  await page.click('#bUndo'); await page.click('#bUndo');

  // real game: secret 3141; feed the true replies and watch it narrow to 1
  const secret = [3, 1, 4, 1];
  const rep = (g) => { const b = g.filter((x, i) => x === secret[i]).length; const cg = {}, cs = {}; g.forEach((x, i) => { if (x !== secret[i]) { cg[x] = (cg[x] || 0) + 1; cs[secret[i]] = (cs[secret[i]] || 0) + 1; } }); let w = 0; for (const k in cg) w += Math.min(cg[k], cs[k] || 0); return [b, w]; };
  await page.click('#bNew');
  for (let k = 0; k < 6; k++) {
    await page.click('#bHint');
    const g = (await page.locator('#draft .peg').allInnerTexts()).map((t) => 'ABCDEF'.indexOf(t));
    const [b, w] = rep(g); for (let i = 0; i < b; i++) await page.click('#fbIn [data-f="b+"]'); for (let i = 0; i < w; i++) await page.click('#fbIn [data-f="w+"]');
    await page.click('#bGuess'); if (b === 4) break;
  }
  assert.equal(await text('#msg'), 'Solved.'); const n = await page.locator('#rows .row').count(); assert.ok(n <= 5, 'solved in ' + n);
  await page.screenshot({ path: shots + '/helper.png' });

  // phone width: no sideways scroll
  await page.setViewportSize({ width: 390, height: 800 }); await page.click('#tPlay');
  const sw = await page.evaluate(() => document.documentElement.scrollWidth); assert.ok(sw <= 392, 'scrollWidth ' + sw);
  await page.screenshot({ path: shots + '/phone.png' });
  assert.deepEqual(errors, []);
  console.log('browser checks passed; helper game took', n, 'rows');
} finally { await browser.close(); srv.kill(); }
