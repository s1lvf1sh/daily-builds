// Reads a JSON list of cases on stdin, runs the engine, prints the results as JSON (used by oracle.py).
import { createRequire } from 'node:module';
const C = createRequire(import.meta.url)('../src/engine.js');
let buf = ''; process.stdin.on('data', (d) => (buf += d)); process.stdin.on('end', () => {
  const out = JSON.parse(buf).map((c) => {
    const t = C.parseTarget(c.target), set = C.parseTeeth(c.teeth);
    if (!t || !set) return { bad: true };
    const r = C.search(t, set, { maxStages: c.stages, keep: c.keep, coaxial: c.coaxial });
    return { set, truncated: r.info.truncated, results: r.results.map((x) => ({ n: x.d === 0 ? 0 : x.n, d: x.d, stages: x.stages.map((s) => [s.a, s.b]), teeth: x.teeth })) };
  });
  process.stdout.write(JSON.stringify(out));
});
