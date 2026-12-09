// Prints the engine's answers for a job file, for oracle.py. Not a test by itself.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const G = require(process.env.ENGINE || '../src/engine.js');
const job = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const str = (cps) => cps.map((c) => String.fromCodePoint(c)).join('');
const cpsOf = (s) => Array.from(s).map((ch) => ch.codePointAt(0));
const out = { cases: [], sweep: {}, names: {}, unicode: process.versions.unicode };
for (const c of job.cases) {
  const s = str(c.cps);
  const a = G.analyze(s);
  out.cases.push({ kinds: a.chars.map((x) => x.kind), clean: cpsOf(G.clean(s, c.opts)), hidden: a.hidden });
}
if (job.sweep) {
  for (const [name, [pre, post]] of [['ascii', [97, 98]], ['nonascii', [0xE9, 0xE9]]]) {
    const m = {};
    const A = String.fromCodePoint(pre), B = String.fromCodePoint(post);
    for (let c = 0; c < 0x110000; c++) {
      const a = G.analyze(A + String.fromCodePoint(c) + B);
      const k = a.chars[1].kind;
      if (k !== null) m[c] = k;
    }
    out.sweep[name] = m;
  }
  for (const k of Object.keys(G.NAMES)) out.names[k] = G.NAMES[k];
}
process.stdout.write(JSON.stringify(out));
