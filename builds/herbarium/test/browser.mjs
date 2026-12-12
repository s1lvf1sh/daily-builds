// Drives the real page in headless Chromium. Run: NODE_PATH=$(npm root -g) node test/browser.mjs   (BASE=url for the live page)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const H = require('../src/engine.js');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots'; mkdirSync(shots, { recursive: true });
const url = process.env.BASE || pathToFileURL(here + '../index.html').href;
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1000, height: 1200 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url); await page.waitForFunction(() => window.__herbReady === true);
const inked = (sel, i = 0) => page.evaluate(([sel, i]) => { const cv = document.querySelectorAll(sel)[i]; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 0) n++; return n; }, [sel, i]);

// 1. first ten seconds: twelve different plants, every tile inked
const st = await page.evaluate(() => window.__herb.tiles().map((g) => [g.axiom, g.rules, g.angle, g.iter]));
check(st.length === 12 && new Set(st.map((x) => JSON.stringify(x))).size === 12, 'twelve different plants on load');
let allInked = true; for (let i = 0; i < 12; i++) if ((await inked('#grid canvas', i)) < 200) allInked = false;
check(allInked, 'every tile has drawn pixels');
check((await inked('#big')) > 500, 'the big view has drawn pixels');
await page.screenshot({ path: shots + '/01-load.png', fullPage: true });

// 2. click a tile: it becomes the parent, 11 different children follow, all legal
const before = await page.evaluate(() => window.__herb.tiles().map((g) => JSON.stringify(g)));
await page.locator('#grid .tile').nth(5).click();
const after = await page.evaluate(() => window.__herb.tiles().map((g) => JSON.stringify(g)));
check(after[0] === before[5], 'clicked plant becomes tile 1 (the parent)');
check(new Set(after).size === 12, 'parent plus 11 different children');
check(await page.locator('#grid .tile.parent').count() === 1 && (await page.locator('.tile .tag').first().textContent()) === 'parent', 'parent is marked');
check(await page.evaluate(() => window.__herb.tiles().every((g) => window.Herb.viable(g) && window.Herb.encode(window.Herb.decode(window.Herb.encode(g))) === window.Herb.encode(g))), 'all children viable and legal');
const bigIsParent = await page.evaluate(() => { const g = window.__herb.get().current; return window.Herb.encode(g) === window.Herb.encode(window.__herb.tiles()[0]) && document.getElementById('rX').value === (g.rules.X || ''); });
check(bigIsParent, 'big view and editor show the parent');

// 3. the editor: typing a genome redraws, with numbers I can derive by hand
await page.fill('#axiom', 'F'); await page.fill('#rF', 'FF'); await page.fill('#rX', ''); await page.fill('#rY', ''); await page.fill('#iter', '3'); await page.fill('#angle', '25');
let stats = await page.textContent('#stats');
check(/^8 stems, 0 flowers, 3 generations grown, 8 symbols/.test(stats), 'F, F->FF, 3 generations is 8 stems: ' + stats);
await page.fill('#axiom', 'F'); await page.fill('#rF', 'FFFFFFFF'); await page.fill('#iter', '8');
check(/^4096 stems/.test(await page.textContent('#stats')) && /Stopped at 4 of 8/.test(await page.textContent('#warn')), 'cap is explained in the warning');
await page.fill('#axiom', '<img src=x onerror=window.__pwn=1>[[[['); await page.fill('#rF', '"><script>window.__pwn=2</script>');
check(await page.evaluate(() => window.__pwn === undefined && document.getElementById('axiom').value.length > 0), 'hostile text typed into the editor runs nothing');
await page.fill('#axiom', 'X'); await page.fill('#rF', ''); await page.fill('#rX', ''); 
check(/Nothing to draw/.test(await page.textContent('#warn')), 'a plant with no F says so');
await page.fill('#axiom', 'F'); await page.fill('#rF', 'F[+F]F[-FL]'); await page.fill('#iter', '3');
check(/flowers/.test(await page.textContent('#stats')) && !/^0 flowers/.test(await page.textContent('#stats').then((t) => t.replace(/^\d+ stems, /, ''))), 'flowers are counted');

// 4. press into the herbarium; survives a reload
await page.click('#press');
let shelf = await page.evaluate(() => window.__herb.shelf());
check(shelf.length === 1 && shelf[0] === 'F|F[+F]F[-FL]|||25|3', 'pressed plant stored: ' + shelf[0]);
check(await page.locator('#shelf .card').count() === 1, 'one card on the shelf');
await page.locator('#grid .tile .press').nth(2).click();
check((await page.evaluate(() => window.__herb.shelf())).length === 2, 'star on a tile presses it too');
await page.locator('#grid .tile .press').nth(2).click();
check((await page.evaluate(() => window.__herb.shelf())).length === 1, 'pressing again removes it');
await page.reload(); await page.waitForFunction(() => window.__herbReady === true);
check((await page.evaluate(() => window.__herb.shelf()))[0] === 'F|F[+F]F[-FL]|||25|3', 'herbarium survives a reload');
check(await page.locator('#shelf .card').count() === 1, 'card shown after reload');

// 5. open a pressed plant, and cross
await page.locator('#shelf .card canvas').first().click();
check(await page.evaluate(() => window.Herb.encode(window.__herb.get().current)) === 'F|F[+F]F[-FL]|||25|3', 'opening a pressed plant loads it');
await page.fill('#axiom', 'X'); await page.fill('#rX', 'F[+X]F[-X]+X'); await page.fill('#rF', 'FF'); await page.fill('#angle', '20'); await page.fill('#iter', '5');
await page.locator('#shelf .card .cr').first().click();
const cr = await page.evaluate(() => window.__herb.tiles().map((g) => window.Herb.encode(g)));
check(new Set(cr).size === 12 && /Crossed/.test(await page.textContent('#gen')), 'cross fills the grid with 12 different plants');

// 6. share link round trip in a fresh page
const link = await page.evaluate(() => location.href);
const p2 = await ctx.newPage(); await p2.goto(link); await p2.waitForFunction(() => window.__herbReady === true);
check(await p2.evaluate(() => window.Herb.encode(window.__herb.get().current)) === await page.evaluate(() => window.Herb.encode(window.__herb.get().current)), 'link opens the same plant in a new page');
const p3 = await ctx.newPage(); await p3.goto(url + '#' + encodeURIComponent('<b>|junk')); await p3.waitForFunction(() => window.__herbReady === true);
check(await p3.evaluate(() => window.__herb.tiles().length === 12), 'a junk link falls back to fresh seeds');
await p2.close(); await p3.close();

// 7. SVG download is the engine's SVG
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#svg')]);
const svgText = readFileSync(await dl.path(), 'utf8');
check(svgText === await page.evaluate(() => window.Herb.toSVG(window.__herb.get().current, 800)), 'downloaded SVG equals the engine SVG (' + svgText.length + ' bytes)');

// 8. growth animation ends on the full drawing
const fullInk = await inked('#big');
await page.click('#grow'); await page.waitForTimeout(150);
const midInk = await inked('#big'); await page.waitForTimeout(4500);
check(midInk < fullInk && await inked('#big') === fullInk, 'animation draws less midway (' + midInk + ') and ends on the full plant (' + fullInk + ')');

// 9. layout and themes
await page.screenshot({ path: shots + '/02-desktop.png', fullPage: true });
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 800 });
  const sw = await page.evaluate(() => document.documentElement.scrollWidth);
  check(sw <= w, 'no sideways scroll at ' + w + ' px (scrollWidth ' + sw + ')');
}
await page.setViewportSize({ width: 375, height: 800 }); await page.screenshot({ path: shots + '/03-phone.png', fullPage: true });
await page.emulateMedia({ colorScheme: 'dark' }); await page.setViewportSize({ width: 1000, height: 1200 });
await page.screenshot({ path: shots + '/04-dark.png', fullPage: true });
const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
check(bg !== 'rgb(246, 241, 228)', 'dark mode changes the background (' + bg + ')');

// 10. keyboard: a tile can be bred from with Enter
await page.emulateMedia({ colorScheme: 'light' });
const t0 = await page.evaluate(() => window.Herb.encode(window.__herb.tiles()[3]));
await page.locator('#grid .tile').nth(3).focus(); await page.keyboard.press('Enter');
check(await page.evaluate(() => window.Herb.encode(window.__herb.tiles()[0])) === t0, 'Enter on a focused tile breeds from it');

// 11. storage blocked or corrupt
const p4 = await ctx.newPage(); await p4.addInitScript(() => localStorage.setItem('herbarium.v1', '{not json'));
await p4.goto(url); await p4.waitForFunction(() => window.__herbReady === true);
check(await p4.evaluate(() => window.__herb.shelf().length === 0), 'corrupt stored data is ignored');
const p5 = await ctx.newPage(); await p5.addInitScript(() => localStorage.setItem('herbarium.v1', JSON.stringify(['F|FF|||25|3', 5, '<b>', 'x|||||'])));  // 'x|||||' has six fields, so it is a legal (empty) plant
await p5.goto(url); await p5.waitForFunction(() => window.__herbReady === true);
check(await p5.evaluate(() => window.__herb.shelf().length === 2), 'junk entries in stored data are dropped (a number, markup), the two well-formed ones kept');
check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
await browser.close();
console.log(fails ? fails + ' FAILED' : 'all browser checks passed'); process.exit(fails ? 1 : 0);
