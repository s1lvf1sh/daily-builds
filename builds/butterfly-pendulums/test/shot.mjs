import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const url = process.env.URL || 'http://localhost:8124/builds/butterfly-pendulums/';
const b = await chromium.launch(); 
for (const [name, vp] of [['desktop',{width:1100,height:1000}],['phone',{width:375,height:900}]]) {
  const p = await b.newPage({ viewport: vp }); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
  await p.goto(url); await p.waitForTimeout(9000);
  await p.screenshot({ path: process.env.OUT + '/' + name + '.png', fullPage: true });
  console.log(name, errs, await p.evaluate(()=>document.documentElement.scrollWidth+'/'+innerWidth), await p.textContent('#readout'), await p.textContent('#mapstat'));
}
await b.close();
