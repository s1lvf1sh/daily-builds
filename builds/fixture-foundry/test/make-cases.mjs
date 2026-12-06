// Dumps engine output for the Python oracle.
import { writeFileSync } from 'node:fs';
import * as e from '../src/engine.js';
const out = { rr: [], ko: [] };
for (let n = 2; n <= 32; n++) {
  for (const dbl of [false, true]) {
    const s = dbl ? e.doubleRoundRobin(n) : e.roundRobin(n);
    out.rr.push({ n, double: dbl, rounds: s.rounds, byes: s.byes, breaks: e.totalBreaks(s), venues: e.venueStrings(s) });
  }
}
for (let n = 2; n <= 64; n++) { const b = e.bracket(n); out.ko.push({ n, size: b.size, matches: b.matches, byes: b.byes }); }
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify(out));
