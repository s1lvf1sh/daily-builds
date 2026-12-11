// Prints the engine's answers for a job file, for oracle.py. Not a test by itself.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const W = require(process.env.ENGINE || '../src/engine.js');
const job = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = job.drafts.map((d) => {
  const dd = W.drawdown(d), f = W.floats(dd), r = W.repeat(dd);
  const wif = W.toWIF(d, 'T');
  let back = null; try { back = W.drawdown(W.fromWIF(job.wifs ? wif : wif)); } catch (e) { back = String(e); }
  return { dd: dd.map((r) => r.map((x) => (x ? 1 : 0))), warp: f.warp, weft: f.weft, maxWarp: f.maxWarp, maxWeft: f.maxWeft, rep: [r.ends, r.picks], inter: W.interlacements(dd), used: W.shaftsUsed(d), wif, back: Array.isArray(back) ? back.map((r) => r.map((x) => (x ? 1 : 0))) : back };
});
// Python-written WIFs read by the engine
const fromPy = (job.pyWifs || []).map((t) => { try { return W.drawdown(W.fromWIF(t)).map((r) => r.map((x) => (x ? 1 : 0))); } catch (e) { return String(e); } });
console.log(JSON.stringify({ out, fromPy }));
