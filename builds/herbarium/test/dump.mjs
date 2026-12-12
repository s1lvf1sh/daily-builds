// Prints the engine's answers for a job file, for oracle.py. Not a test by itself.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const H = require(process.env.ENGINE || '../src/engine.js');
const job = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const r6 = (v) => Math.round(v * 1e9) / 1e9;
const growths = job.genomes.map((enc) => {
  const g = H.decode(enc);
  if (!g) return null;
  const t = H.grow(g);
  return { enc: H.encode(g), s: t.s, n: t.generations, capped: t.capped, segs: t.segs.map((a) => a.map(r6)), leaves: t.leaves.map((a) => a.map(r6)), b: [t.bounds.minx, t.bounds.maxx, t.bounds.miny, t.bounds.maxy].map(r6), maxDepth: t.maxDepth };
});
const clean = job.hostile.map((h) => H.cleanString(h.s, h.max));
const children = job.seeds.map((sd) => {
  const rng = H.mulberry32(sd), g = H.randomGenome(rng), c = H.mutate(g, rng), x = H.cross(g, c, rng);
  return { parent: H.encode(g), child: H.encode(c), cross: H.encode(x) };
});
const svgs = job.genomes.slice(0, 20).map((enc) => H.toSVG(H.decode(enc), 300));
console.log(JSON.stringify({ growths, clean, children, svgs }));
