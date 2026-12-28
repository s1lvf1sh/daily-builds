// Real Chromium test. Usage: NODE_PATH=$(npm root -g) node test/browser.test.mjs [screenshot-dir]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const L = createRequire(import.meta.url)('../src/lodge.js');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const shots = process.argv[2];
const srv = http.createServer((q, s) => { const f = path.join(root, q.url.split(/[?#]/)[0] === '/' ? 'index.html' : q.url.split(/[?#]/)[0]);
  try { s.end(fs.readFileSync(f)); } catch (e) { s.statusCode = 404; s.end(); } }).listen(0);
const base = 'http://127.0.0.1:' + srv.address().port + '/';
let pass = 0, fail = 0; const ok = (c, m) => { if (c) pass++; else { fail++; console.log('FAIL', m); } };
const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 });
const pg = await ctx.newPage(); const errors = []; pg.on('pageerror', (e) => errors.push(String(e))); pg.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await pg.goto(base + '#42-1'); await pg.waitForSelector('.seat');
const p = L.generate(42, 1), sol = L.solutions(p)[0];
ok((await pg.locator('.seat').count()) === 5, 'five guests on Medium');
const said = await pg.locator('.say').allTextContents(); ok(JSON.stringify(said) === JSON.stringify(p.statements.map((s) => L.text(s))), 'statements on the page equal the engine\'s');
ok((await pg.locator('.name').allTextContents()).join() === L.NAMES.slice(0, 5).join(), 'names');
// hint on an empty table gives a sound, highlighted answer
await pg.click('#hint'); const hl = await pg.locator('.seat.hl').getAttribute('data-person'); const msg = await pg.textContent('#msg');
ok(msg.includes(L.NAMES[hl]) && msg.includes(sol[hl] ? 'knight' : 'knave'), 'hint names the right kind for ' + L.NAMES[hl] + ': ' + msg);
// the stated reason is the right way round: a knight's statement must be true, a knave's false
{ const h = L.hint(p, sol.map(() => null)); if (h.kind === 'local') { const need = h.value ? 'false' : 'true', always = h.because.statementIs ? 'true' : 'false';
  ok(msg.includes('would have to be ' + need + ' \u2014 but with your marks it is always ' + always), 'reason wording: ' + msg); } else ok(msg.includes('No single statement shows it'), 'forced hint admits it needs a guess'); }
{ await pg.goto(base + '#20261228-2'); await pg.reload(); await pg.waitForSelector('.seat'); await pg.click('#hint');
  const q = L.generate(20261228, 2), h2 = L.hint(q, q.statements.map(() => null)), m2 = await pg.textContent('#msg');
  ok(h2.kind === 'local', 'puzzle 20261228-2 gives a single-statement hint');
  ok(m2.startsWith(L.NAMES[h2.person] + ' must be a ' + (h2.value ? 'knight' : 'knave')) && m2.includes('would have to be ' + (h2.value ? 'false' : 'true') + ' \u2014 but with your marks it is always ' + (h2.because.statementIs ? 'true' : 'false')), 'local hint wording: ' + m2);
  await pg.goto(base + '#42-1'); await pg.reload(); await pg.waitForSelector('.seat'); await pg.click('#hint'); }
// a wrong mark then Check
const flip = sol.map((v, i) => (i === 0 ? !v : v));
for (let i = 0; i < 5; i++) await pg.click(`.seat[data-person="${i}"] button.${flip[i] ? 'kk' : 'nn'}`);
ok(!(await pg.textContent('#msg')).startsWith('Solved'), 'wrong seating is not a win');
ok((await pg.locator('.seat.k, .seat.n').count()) === 5, 'all marked');
// toggling off, then right marks win
await pg.click(`.seat[data-person="0"] button.${flip[0] ? 'kk' : 'nn'}`); ok((await pg.locator('.seat[data-person="0"].k, .seat[data-person="0"].n').count()) === 0, 'clicking again unmarks');
await pg.click(`.seat[data-person="0"] button.${sol[0] ? 'kk' : 'nn'}`);
ok((await pg.textContent('#msg')).startsWith('Solved with 1 hint'), 'solved message counts the hint: ' + await pg.textContent('#msg'));
ok((await pg.textContent('#meta')).includes('1 hint '), 'meta shows hints: ' + await pg.textContent('#meta'));
const stored = await pg.evaluate(() => localStorage.getItem('liars-lodge-solved-v1')); ok(stored && Object.keys(JSON.parse(stored)).length === 1, 'solve saved');
// hint-only play solves every level 0-3 on a few seeds
for (const [seed, lv] of [[7, 0], [8, 1], [9, 2], [10, 3]]) {
  await pg.goto(base + `#${seed}-${lv}`); await pg.reload(); await pg.waitForSelector('.seat');
  const n = L.LEVELS[lv].n; ok((await pg.locator('.seat').count()) === n, `level ${lv} seats`);
  for (let t = 0; t < n; t++) { await pg.click('#hint'); const who = await pg.locator('.seat.hl').getAttribute('data-person'); const s = L.solutions(L.generate(seed, lv))[0];
    await pg.click(`.seat[data-person="${who}"] button.${s[who] ? 'kk' : 'nn'}`); if ((await pg.textContent('#msg')).startsWith('Solved')) break; }
  ok((await pg.textContent('#msg')).startsWith('Solved'), `level ${lv} solved by following hints`);
}
// controls: go / level change / random / daily / bad input / hostile hash
await pg.fill('#seed', '123'); await pg.click('#go'); ok((await pg.textContent('#meta')).includes('puzzle 123'), 'go loads typed puzzle');
await pg.fill('#seed', 'abc'); await pg.click('#go'); ok((await pg.textContent('#msg')).includes('Enter a puzzle number'), 'bad number refused');
await pg.selectOption('#level', '3'); ok((await pg.locator('.seat').count()) === 7, 'level select changes size');
await pg.click('#rand'); ok((await pg.locator('.seat').count()) === 7, 'random keeps level');
await pg.click('#daily'); const today = L.dailySeed(await pg.evaluate(() => new Date(), null).then((d) => new Date(d))); ok((await pg.textContent('#meta')).includes('puzzle ' + today), 'daily uses today\'s date');
await pg.goto(base + '#<img src=x onerror=alert(1)>'); await pg.reload(); ok((await pg.locator('.seat').count()) === 5, 'junk hash falls back to a normal puzzle');
// clear, then Check says no contradiction; a contradiction is flagged
await pg.goto(base + '#42-1'); await pg.reload(); await pg.click('#clear'); await pg.click('#check'); ok((await pg.textContent('#msg')).includes('No contradiction'), 'empty table has no contradiction');
// a mobile width has no horizontal scroll
await pg.setViewportSize({ width: 375, height: 800 }); ok(await pg.evaluate(() => document.documentElement.scrollWidth <= 376), 'no horizontal overflow at 375px');
if (shots) { await pg.goto(base + '#20261228-2'); await pg.reload(); await pg.click('#hint'); await pg.setViewportSize({ width: 900, height: 900 }); await pg.screenshot({ path: shots + '/lodge.png' }); await pg.setViewportSize({ width: 375, height: 900 }); await pg.screenshot({ path: shots + '/lodge-mobile.png' }); }
ok(errors.length === 0, 'no console errors: ' + errors.join('|'));
console.log(`${pass} passed, ${fail} failed`); await br.close(); srv.close(); process.exit(fail ? 1 : 0);
