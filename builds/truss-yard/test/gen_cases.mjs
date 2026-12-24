// Generates random designs for the oracle. Deterministic (seeded). Writes cases.json.
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const T = createRequire(import.meta.url)('../src/truss.js');
let seed = 20261224;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];

function tryBar(d, a, b, s) { const r = T.addBar(d, a, b, s); return r.error ? d : r.design; }

// Random raw design: arbitrary joints and bars (many mechanisms, some overloaded).
function rawDesign() {
  let d = T.empty();
  const nj = ri(2, 8);
  for (let i = 0; i < nj; i++) { const r = T.addJoint(d, ri(0, 12), ri(-2, 5)); if (!r.error) d = r.design; }
  const nb = ri(3, 18);
  for (let i = 0; i < nb; i++) d = tryBar(d, ri(0, d.joints.length - 1), ri(0, d.joints.length - 1), ri(0, 4));
  return d;
}
// A bridge-like design grown the way a determinate truss grows: start with the deck bar, then either add a joint
// tied by two bars to existing joints, or add a deck joint (it splits the deck bar) tied by one bar to an upper joint.
function bridgeDesign(extraBars, big, fill) {
  const sz = () => (big ? ri(2, 4) : ri(0, 4));
  let d = T.addBar(T.empty(), 0, 1, 1).design;
  const steps = ri(3, 9);
  for (let s = 0; s < steps; s++) {
    const n = d.joints.length;
    const uppers = d.joints.map((j, i) => (j[1] !== 0 ? i : -1)).filter((i) => i >= 0);
    if (uppers.length && rnd() < 0.45) {
      const x = ri(1, 11);
      const r = T.addJoint(d, x, 0);
      if (r.error) continue;
      let e = T.addBar(r.design, r.index, pick(uppers), sz());
      if (e.error) continue;
      d = e.design;
    } else {
      const r = T.addJoint(d, ri(0, 12), pick([1, 2, 3, 4, 5, -1, -2]));
      if (r.error) continue;
      let t = r.design;
      const a = ri(0, n - 1); let b = ri(0, n - 1);
      let e1 = T.addBar(t, r.index, a, sz()); if (e1.error) continue;
      let e2 = T.addBar(e1.design, r.index, b, sz()); if (e2.error) continue;
      d = e2.design;
    }
  }
  // optionally fill deck gaps wider than 4 m with deck joints hung from an upper joint
  for (let pass = 0; fill && pass < 6; pass++) {
    const dj = T.deckJoints(d);
    const gapAt = dj.findIndex((j, k) => k + 1 < dj.length && d.joints[dj[k + 1]][0] - d.joints[j][0] > 4);
    if (gapAt < 0) break;
    const uppers = d.joints.map((j, i) => (j[1] !== 0 ? i : -1)).filter((i) => i >= 0);
    if (!uppers.length) break;
    const x = d.joints[dj[gapAt]][0] + 3;
    const r = T.addJoint(d, x, 0); if (r.error) break;
    const e = T.addBar(r.design, r.index, pick(uppers), sz()); if (e.error) break;
    d = e.design;
  }
  for (let i = 0; i < extraBars; i++) d = tryBar(d, ri(0, d.joints.length - 1), ri(0, d.joints.length - 1), ri(0, 4));
  return d;
}
const cases = [];
for (let i = 0; i < 120; i++) cases.push({ kind: 'raw', design: rawDesign(), truck: pick([60, 100, 150]), selfWeight: rnd() < 0.8 });
for (let i = 0; i < 280; i++) cases.push({ kind: 'bridge', design: bridgeDesign(i % 3 === 0 ? ri(1, 3) : 0, i % 2 === 0, i % 4 !== 3), truck: pick([60, 100, 150]), selfWeight: rnd() < 0.8 });

// Edit-validation cases: a base design plus candidate bar additions; the oracle decides accept/reject by exact integer geometry.
const edits = [];
for (let i = 0; i < 300; i++) {
  const d = i % 2 ? rawDesign() : bridgeDesign(0, false, false);
  const a = ri(0, d.joints.length - 1), b = ri(0, d.joints.length - 1);
  edits.push({ design: d, a, b, error: T.barProblem(d, a, b) !== null });
}
// Joint-split cases
const splits = [];
for (let i = 0; i < 150; i++) {
  const d = bridgeDesign(ri(0, 3));
  const x = ri(0, 12), y = ri(-3, 6);
  const r = T.addJoint(d, x, y);
  splits.push({ design: d, x, y, result: r.error ? null : { design: r.design, split: r.split } });
}
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify({ cases, edits, splits }));
console.log('cases', cases.length, 'edits', edits.length, 'splits', splits.length);
