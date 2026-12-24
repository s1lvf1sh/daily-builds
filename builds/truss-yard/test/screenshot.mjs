// Writes screenshot.png (desktop, a Pratt truss under a 150 kN truck, overloaded bars showing). NODE_PATH=$(npm root -g) node test/screenshot.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 900, height: 1000 }, deviceScaleFactor: 1 });
await p.goto('file://' + fileURLToPath(new URL('../index.html', import.meta.url)));
await p.click('[data-ex=pratt]'); await p.click('#auto');
await p.selectOption('#truck', '150');
await p.fill('#pos', '1');
await p.waitForTimeout(300);
await p.screenshot({ path: fileURLToPath(new URL('../screenshot.png', import.meta.url)) });
await b.close();
