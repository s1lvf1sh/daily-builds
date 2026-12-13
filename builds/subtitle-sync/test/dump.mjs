// Reads cases.json (from oracle.py), runs the engine on each and prints JSON. Used only by the oracle.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const S = createRequire(import.meta.url)('../src/engine.js');
const cases = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = cases.map((c) => {
  const p = S.parse(c.text), cs = p.cues, o = c.o || undefined, fx = S.fix(cs, o);
  return { format: p.format, cues: cs, skipped: p.skipped, srt: S.format(cs, 'srt'), vtt: S.format(cs, 'vtt'), shift: S.shift(cs, c.d),
    resync: S.resync(cs, c.a1, c.b1, c.a2, c.b2), refps: S.refps(cs, c.f, c.t), lint: S.lint(cs, o), fix: fx, fixlint: S.lint(fx, o),
    reparse: S.parse(S.format(cs, 'srt')).cues, cps: cs.map((x) => { const v = S.cps(x); return Number.isFinite(v) ? v : null; }) };
});
process.stdout.write(JSON.stringify(out));
