// Drives the real page in headless Chromium. Serve the repo root first:
//   python3 -m http.server 8123   (from the repository root)
//   BASE=http://localhost:8123/builds/rhythm-rings/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import * as E from '../src/engine.js';
const { chromium } = createRequire(import.meta.url)('playwright');
const BASE = process.env.BASE || 'http://localhost:8123/builds/rhythm-rings/';
const shots = process.argv[2];
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const ctx = await browser.newContext({ viewport: { width: 1100, height: 800 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(BASE);
ok(await page.locator('.ring').count() === 3, 'three default rings');
ok(await page.locator('.dot').count() === 8 + 12 + 16, 'one dot per step');
const filled = () => page.evaluate(() => [...document.querySelectorAll('.dot')].filter((d) => d.getAttribute('fill') !== 'var(--bg)').length);
ok(await filled() === 3 + 7 + 9, 'filled dots equal the hits');
// click a rest step in ring 0 -> becomes a hit, ring marked edited
await page.locator('.dot[data-ring="0"][data-step="1"]').click();
ok(await filled() === 20, 'clicking a rest adds a hit');
ok((await page.locator('.ring').nth(0).locator('.meta').textContent()).includes('edited'), 'ring marked edited');
await page.locator('.ring').nth(0).locator('[data-f=even]').click();
ok(await filled() === 20 && !(await page.locator('.ring').nth(0).locator('.meta').textContent()).includes('edited'), 'Re-even makes the ring Euclidean again, keeping its hit count');
// edit hits via the number box
const k = page.locator('.ring').nth(1).locator('[data-f=k]');
await k.fill('5'); await k.dispatchEvent('input');
ok((await page.locator('.ring').nth(1).locator('.pat').textContent()).split('x').length - 1 === 5, 'hits box changes the pattern to 5 hits');
await k.fill('7'); await k.dispatchEvent('input');
// keyboard toggle
const before = await filled();
await page.locator('.dot[data-ring="2"][data-step="1"]').focus(); await page.keyboard.press('Enter');
ok(Math.abs((await filled()) - before) === 1, 'keyboard Enter flips exactly one step');
await page.locator('.ring').nth(2).locator('[data-f=even]').click();
// play
await page.locator('#play').click();
await page.waitForTimeout(900);
ok((await page.locator('#play').textContent()).includes('Stop'), 'play button flips to Stop');
const handOpacity = await page.evaluate(() => +document.querySelector('#hand').getAttribute('opacity'));
ok(handOpacity > 0, 'playhead visible while playing');
const halo = await page.evaluate(() => [...document.querySelectorAll('.halo')].map((h) => +h.getAttribute('opacity')));
ok(halo.some((v) => v > 0.05), 'a step halo is lit while playing');
const a1 = await page.evaluate(() => document.querySelector('#hand').getAttribute('transform'));
await page.waitForTimeout(300);
const a2 = await page.evaluate(() => document.querySelector('#hand').getAttribute('transform'));
ok(a1 && a2 && a1 !== a2, 'playhead moves');
if (shots) await page.screenshot({ path: shots + '/desktop-playing.png' });
await page.keyboard.press('Space');
await page.waitForTimeout(100);
ok((await page.locator('#play').textContent()).includes('Play'), 'space stops');
// mode switch changes the info text
await page.locator('#m-pulse').click();
ok((await page.locator('#info').textContent()).includes('repeats every'), 'pulse mode explains its loop length');
await page.locator('#m-bar').click();
// MIDI download equals the engine's bytes for the page's state
const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#midi').click()]);
const bytes = readFileSync(await dl.path());
const st = await page.evaluate(() => window.__rr.state);
const want = E.toMidi(st.rings, st.mode, st.bpm, 4);
ok(Buffer.compare(bytes, Buffer.from(want)) === 0, 'downloaded MIDI is byte-identical to the engine output for the on-page state');
ok(dl.suggestedFilename() === 'rhythm-rings.mid', 'MIDI file name');
const [dl2] = await Promise.all([page.waitForEvent('download'), page.locator('#wav').click()]);
const wav = readFileSync(await dl2.path());
ok(wav.slice(0, 4).toString() === 'RIFF' && wav.length > 100000, 'WAV downloads');
// share link survives reload
const url = page.url();
ok(url.includes('#'), 'link holds the state');
await page.goto('about:blank'); await page.goto(url);
const st2 = await page.evaluate(() => window.__rr.state);
ok(E.encode(st2) === E.encode(st) && E.encode(st).length > 10, 'reload restores the same state');
// hostile hash falls back to the default
await page.goto(BASE + '#' + encodeURIComponent('<img src=x onerror=alert(1)>|bar|100'));
ok(await page.locator('.ring').count() === 3, 'bad hash falls back to default');
// add rings to the max
for (let i = 0; i < 3; i++) await page.locator("#add").click();
ok(await page.locator('.ring').count() === 6 && await page.locator('#add').isDisabled(), 'six rings max');
// phone width: no horizontal overflow
const phone = await browser.newContext({ viewport: { width: 375, height: 800 }, deviceScaleFactor: 2 });
const pp = await phone.newPage(); await pp.goto(BASE);
const over = await pp.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
ok(over <= 0, 'no horizontal overflow at 375px (' + over + ')');
if (shots) { await pp.screenshot({ path: shots + '/phone.png', fullPage: true }); await page.goto(BASE); await page.screenshot({ path: shots + '/desktop.png' }); }
ok(errors.length === 0, 'no console errors: ' + errors.join(' | '));
await browser.close();
console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
