// Run: node test/browser.mjs   (needs Playwright with Chromium). Drives the real page.
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const server = http.createServer((q, s) => {
  const p = join(root, q.url.split('?')[0].replace(/^\/$/, '/index.html'));
  if (!p.startsWith(root) || !existsSync(p)) { s.writeHead(404).end(); return; }
  s.writeHead(200, { 'content-type': types[extname(p)] || 'text/plain' }).end(readFileSync(p));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch();
const errors = [];
let ok = 0;
const check = (name, fn) => { try { fn(); ok++; console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
try {
  const pg = await browser.newPage({ viewport: { width: 1000, height: 900 }, deviceScaleFactor: 1 });
  pg.on('pageerror', (e) => errors.push(e.message));
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto(base);
  const verdict = () => pg.textContent('#verdict');
  const pickWires = async (a, b) => { await pg.click(`[data-wire="${a}"] circle`); await pg.click(`[data-wire="${b}"] circle`); };

  assert.match(await verdict(), /Not yet: 10 of 16/);
  ok++; console.log('ok   starts at 10 of 16 failing');

  // build the optimal 4-wire network by clicking wires
  await pickWires(0, 1); // the start already has 0-1, so this one is idle
  assert.equal(await pg.locator('.cmp').count(), 2);
  assert.equal(await pg.locator('.cmp.dead').count(), 1, 'a repeated gate is drawn idle');
  await pg.click('#trim');
  assert.equal(await pg.locator('.cmp').count(), 1);
  ok++; console.log('ok   click-to-place, idle gate dashed, removed by "Remove idle gates"');
  await pickWires(2, 3); await pickWires(0, 2); await pickWires(1, 3); await pickWires(1, 2);
  console.log('     text form:', await pg.inputValue('#text'));
  assert.match(await verdict(), /Sorts every list. 5 gates, 3 layers/);
  assert.match(await pg.textContent('#detail'), /5 gates is the fewest anyone has found for 4 wires/);
  assert.match(await pg.textContent('#detail'), /3 layers is the shallowest possible/);
  ok++; console.log('ok   hand-built 4-wire network sorts and is reported as the known best');

  // remove a gate by clicking it: no longer sorts, and failing chips name inputs
  await pg.locator('.cmp').nth(4).click();
  assert.match(await verdict(), /Not yet/);
  assert.ok((await pg.locator('#bad button').count()) > 0);
  const chip = await pg.locator('#bad button').first().textContent();
  await pg.locator('#bad button').first().click();
  assert.match(await pg.textContent('#stepinfo'), new RegExp('List ' + chip.split('').join(' ')));
  await pg.fill('#step', '4'); // jump to the end
  assert.match(await pg.textContent('#stepinfo'), /UNSORTED/);
  ok++; console.log('ok   removing a gate breaks it; a failing chip loads and ends UNSORTED');

  // hint repeatedly until sorted, for every wire count
  for (let n = 2; n <= 8; n++) {
    await pg.selectOption('#n', String(n));
    let guard = 0;
    while (!(await verdict()).startsWith('Sorts') && guard++ < 40) { await pg.click('#hint'); }
    assert.match(await verdict(), /Sorts every list/, `hint reaches a sorter for n=${n}`);
    console.log(`     hint-only network n=${n}:`, await pg.inputValue('#text'));
  }
  ok++; console.log('ok   Hint alone reaches a sorting network for 2..8 wires');

  // presets
  await pg.selectOption('#n', '8');
  await pg.selectOption('#preset', 'optimal');
  assert.match(await verdict(), /Sorts every list. 19 gates, 6 layers/);
  assert.match(await pg.textContent('#detail'), /fewest anyone has found/);
  await pg.selectOption('#preset', 'bubble');
  assert.match(await verdict(), /Sorts every list. 28 gates/);
  ok++; console.log('ok   presets for 8 wires');

  // text box: good and bad input
  await pg.fill('#text', '3: 0-1 1-2 0-1'); await pg.press('#text', 'Enter');
  await pg.dispatchEvent('#text', 'change');
  assert.match(await verdict(), /Sorts every list. 3 gates, 3 layers/);
  await pg.fill('#text', '3: 0-5'); await pg.dispatchEvent('#text', 'change');
  assert.match(await pg.textContent('#err'), /out of range/);
  assert.match(await verdict(), /Sorts every list. 3 gates/, 'bad text leaves the network alone');
  ok++; console.log('ok   text form accepts good text, refuses bad text with a reason');

  // shared link
  const pg2 = await browser.newPage({ viewport: { width: 390, height: 800 }, deviceScaleFactor: 1 });
  pg2.on('pageerror', (e) => errors.push(e.message));
  await pg2.goto(base + '#5%3A0-1%203-4%202-4%202-3%201-4%200-3%200-2%201-3%201-2');
  assert.match(await pg2.textContent('#verdict'), /Sorts every list. 9 gates, 6 layers/);
  await pg2.goto(base + '#9:0-1'); await pg2.reload();
  assert.match(await pg2.textContent('#err'), /Shared link ignored/);
  assert.equal(await pg2.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), true, 'phone width has no page overflow');
  ok++; console.log('ok   share link loads; bad link is ignored with a message; phone width fits');

  // screenshots
  await pg.selectOption('#n', '6'); await pg.selectOption('#preset', 'optimal');
  await pg.fill('#step', '5');
  await pg.screenshot({ path: join(root, 'screenshot.png') });
  await pg2.goto(base + '#5%3A0-1%203-4%202-4%202-3%201-4%200-3'); 
  await pg2.screenshot({ path: join(root, 'screenshot-phone.png') });
  assert.deepEqual(errors, [], 'no console or page errors');
  ok++; console.log('ok   no console errors; screenshots written');
} catch (e) { console.log('FAIL', e.message); process.exitCode = 1; }
await browser.close(); server.close();
console.log(`${ok} browser checks passed`);
