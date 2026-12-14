// Reads cases.json (from oracle.py), runs the engine on each and prints JSON. Used only by the oracle.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const R = createRequire(import.meta.url)('../src/engine.js');
const C = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = { dates: C.dates.map((s) => { const p = R.parseDate(s); return p ? { p, doy: R.dayOfYear(s), slot: R.slotOf(s), ord: R.ordinal(s), add: C.offsets.map((k) => R.addDays(s, k)) } : null; }),
  slots: C.slotYears.map((y) => Array.from({ length: 366 }, (_, s) => R.slotDate(y, s))),
  stores: C.stores.map((c) => {
    const { store } = R.normalise(c.rows); const csv = R.toCSV(store); const g = R.build(store, c.opts);
    const st = R.stats(store, c.today);
    return { store, csv, back: R.fromCSV(csv), fromPy: R.fromCSV(c.pycsv), stats: st, years: g.years, R: g.R, max: g.max, area: g.years.map((_, i) => R.ringArea(g, i)),
      idx: R.widthIndex(g), hits: c.points.map(([x, y]) => R.hit(g, x * g.max, y * g.max)), rejected: R.normalise(c.rows).rejected };
  }),
  demos: C.demos.map(([y, n, s]) => R.demo(y, n, s)) };
process.stdout.write(JSON.stringify(out));
