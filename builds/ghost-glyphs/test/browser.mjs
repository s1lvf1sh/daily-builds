// Drives the real page in headless Chromium. Run: node test/browser.mjs  (screenshots go to the folder in SHOTS, default test/shots)
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const here = fileURLToPath(new URL('.', import.meta.url));
const shots = process.env.SHOTS || here + 'shots';
mkdirSync(shots, { recursive: true });
const url = process.env.BASE || pathToFileURL(here + '../index.html').href;
let fails = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__ghostReady === true);

check(/2 flagged/.test(await page.textContent('#headline')), 'opens on the fake-login sample with 2 flagged');
check((await page.locator('#xray .look').count()) === 2, 'x-ray shows 2 lookalike marks');
check((await page.inputValue('#out')).includes('https://paypal.com/login'), 'cleaned text has the real ASCII domain');

for (const [label, expect] of [['Hidden message', async () => {
  check(!(await page.locator('#msgcard').isHidden()), 'hidden-message card appears');
  check((await page.textContent('#msg')) === 'This sentence carries a hidden note.', 'hidden message is decoded exactly');
  check((await page.inputValue('#out')) === 'Nothing unusual about this sentence.', 'cleaned text is the innocent sentence');
}], ['Code that lies', async () => {
  check((await page.locator('#xray .k-bidi').count()) === 4, 'four direction controls marked');
  check(!(await page.inputValue('#out')).includes('‮'), 'cleaned code has no override');
}], ['Pasted from a chatbot', async () => {
  check(/10 flagged/.test(await page.textContent('#headline')), 'chatbot sample: 10 flagged');
}]]) {
  await page.getByRole('button', { name: label }).click();
  await expect();
  await page.screenshot({ path: shots + '/' + label.replace(/\W+/g, '-').toLowerCase() + '.png', fullPage: true });
}

// typing replaces the text; an all-ASCII text reads Clean
await page.fill('#inp', 'Just plain words.');
check(/Clean/.test(await page.textContent('#headline')), 'plain text reads Clean');
check((await page.locator('#xray .g').count()) === 0, 'no marks on plain text');
await page.fill('#inp', '');
check(/Paste or type/.test(await page.textContent('#headline')), 'empty input gives the prompt');

// untrusted text is shown as text, never as markup
await page.fill('#inp', '<img src=x onerror="window.__pwn=1">​');
check(!(await page.evaluate(() => window.__pwn)), 'markup in the input is not executed');
check((await page.locator('#xray img').count()) === 0, 'no element created from input');

// reuse button
await page.getByRole('button', { name: 'Fake login link' }).click();
await page.getByRole('button', { name: 'Use cleaned text as input' }).click();
check(/Clean/.test(await page.textContent('#headline')), 'cleaned text re-analyses as clean');

// options: typographic quotes
await page.getByRole('button', { name: 'Pasted from a chatbot' }).click();
await page.locator('input[data-kind="typographic"]').check();
check(!/[‘’“”—…]/.test(await page.inputValue('#out')), 'typographic option straightens quotes');

// phone width: no sideways scroll
for (const w of [375, 320]) {
  await page.setViewportSize({ width: w, height: 800 });
  await page.getByRole('button', { name: 'Code that lies' }).click();
  const sw = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  check(sw[0] <= sw[1], `no horizontal scroll at ${w}px (scrollWidth ${sw[0]})`);
}
await page.screenshot({ path: shots + '/phone-375.png', fullPage: true });

// Do the lookalike letters really look alike? Draw each one and its Latin twin and compare the ink.
await page.setViewportSize({ width: 1000, height: 900 });
const sim = await page.evaluate(() => {
  const G = window.GhostGlyphs;
  const SZ = 48;
  const ink = (ch) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#000';
    x.font = SZ + 'px "DejaVu Sans"'; x.textBaseline = 'alphabetic'; x.fillText(ch, 8, 50);
    const d = x.getImageData(0, 0, 64, 64).data, o = new Uint8Array(64 * 64);
    for (let i = 0; i < 4096; i++) o[i] = d[i * 4] < 128 ? 1 : 0;
    return o;
  };
  const iou = (a, b) => { let i = 0, u = 0; for (let k = 0; k < a.length; k++) { i += a[k] & b[k]; u += a[k] | b[k]; } return u ? i / u : 0; };
  const rows = Object.entries(G.LOOKALIKES).map(([cp, t]) => ({ cp: +cp, t, s: iou(ink(String.fromCodePoint(+cp)), ink(t)) }));
  const letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const base = []; for (const a of letters) for (const b of letters) if (a !== b && a.toLowerCase() !== b.toLowerCase()) base.push(iou(ink(a), ink(b)));
  base.sort((x, y) => x - y);
  return { rows, baseMedian: base[base.length >> 1], baseP99: base[Math.floor(base.length * 0.99)], baseMax: base[base.length - 1] };
});
const low = sim.rows.filter((r) => r.s < 0.6);
console.log('lookalike overlap: min ' + Math.min(...sim.rows.map((r) => r.s)).toFixed(2) + ', median ' + sim.rows.map((r) => r.s).sort()[sim.rows.length >> 1].toFixed(2) + '; unrelated Latin pairs: median ' + sim.baseMedian.toFixed(2) + ', 99th pct ' + sim.baseP99.toFixed(2) + ', max ' + sim.baseMax.toFixed(2));
console.log('low overlap: ' + low.map((r) => 'U+' + r.cp.toString(16).toUpperCase() + '->' + r.t + ' ' + r.s.toFixed(2)).join(', '));
check(sim.rows.every((r) => r.s > 0.5), 'every lookalike overlaps its Latin twin by more than 0.5 (unrelated letter pairs: median ' + sim.baseMedian.toFixed(2) + ')');

check(errors.length === 0, 'no console or page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
process.exit(fails ? 1 : 0);
