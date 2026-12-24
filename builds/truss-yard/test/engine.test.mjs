import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const T = createRequire(import.meta.url)(process.env.TRUSS_SRC || '../src/truss.js');
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url)));
const exp = JSON.parse(readFileSync(new URL('./expected.json', import.meta.url)));
const close = (a, b, rel = 1e-7, abs = 1e-6) => Math.abs(a - b) <= abs + rel * Math.max(Math.abs(a), Math.abs(b));
const build = (joints, bars) => {
  let d = T.empty();
  for (const [x, y] of joints) d = T.addJoint(d, x, y).design;
  for (const [a, b, s] of bars) { const r = T.addBar(d, a, b, s); assert.ok(!r.error, r.error); d = r.design; }
  return d;
};

test('hand-worked triangle: apex load 100 kN on a 12 m, 3 m high triangle', () => {
  const d = build([[6, 3]], [[0, 2, 2], [1, 2, 2], [0, 1, 2]]);
  const r = T.solveCase(d, [[2, 0, -100]]);
  // sloping bars: 50 / sin(theta), sin = 3/sqrt(45); deck chord: 50 / tan(theta) = 100 tension
  assert.ok(close(r.forces[0], -50 / (3 / Math.sqrt(45))), 'left sloping bar');
  assert.ok(close(r.forces[1], -50 / (3 / Math.sqrt(45))), 'right sloping bar');
  assert.ok(close(r.forces[2], 100), 'chord in tension');
  assert.ok(close(r.reactions[0][1], 50) && close(r.reactions[1][1], 50), 'reactions');
  assert.ok(close(r.reactions[0][0], 0, 1e-7, 1e-7), 'no horizontal reaction');
  assert.ok(Math.abs(r.reactions[1][0]) < 1e-9, 'a roller cannot push sideways');
});
test('asymmetric load splits reactions by moments', () => {
  const d = build([[3, 3]], [[0, 2, 2], [1, 2, 2], [0, 1, 2]]);
  const r = T.solveCase(d, [[2, 0, -80]]);   // load at x=3 of 12: right reaction 80*3/12 = 20, left 60
  assert.ok(close(r.reactions[0][1], 60) && close(r.reactions[1][1], 20), JSON.stringify(r.reactions));
});
test('capacity: tension yield and Euler buckling by hand', () => {
  const c = T.capacity(2, 4);              // 16 cm^2, 4 m
  assert.ok(close(c.T, 400, 1e-12, 1e-9));
  const euler = Math.PI ** 2 * 2e8 * 0.5 * (16e-4) ** 2 / 16;
  assert.ok(close(c.C, euler, 1e-12, 1e-9) && close(c.C, 157.91, 1e-4, 0.01), String(c.C));
  const stubby = T.capacity(2, 0.5);        // short bar yields before it buckles
  assert.ok(close(stubby.C, 400, 1e-12, 1e-9));
  assert.ok(T.capacity(1, 3).C < T.capacity(2, 3).C);
  assert.ok(T.capacity(2, 2).C > T.capacity(2, 3).C, 'shorter bars buckle later');
});
test('a four-bar rectangle is a mechanism; a diagonal fixes it', () => {
  const box = build([[0, 3], [12, 3]], [[0, 2, 1], [2, 3, 1], [3, 1, 1], [0, 1, 1]]);
  const m = T.mechanism(box);
  assert.equal(m.count, 1);
  assert.deepEqual(m.movable, [2, 3]);
  const braced = T.addBar(box, 0, 3, 1).design;
  assert.equal(T.mechanism(braced).count, 0);
});
test('a dangling bar group not tied to the ground is a mechanism too', () => {
  const d = build([[2, 3], [4, 3], [3, 5]], [[2, 3, 1], [3, 4, 1], [2, 4, 1], [0, 1, 1]]);
  const m = T.mechanism(d);
  assert.ok(m.count >= 1 && m.movable.includes(2) && m.movable.includes(3) && m.movable.includes(4));
});
test('edits: crossing, overlap, through-joint and duplicate bars are refused', () => {
  const d = build([[4, 0], [8, 0], [4, 3], [8, 3]], [[0, 5, 1]]);       // joint 5 is (8,3)? check below
  assert.deepEqual(d.joints.slice(2), [[4, 0], [8, 0], [4, 3], [8, 3]]);
  const x1 = T.addBar(build([[4, 0], [8, 0], [4, 3], [8, 3]], []), 2, 5, 1).design;    // (4,0)-(8,3)
  assert.ok(T.barProblem(x1, 3, 4), 'crossing diagonal (8,0)-(4,3)');
  assert.match(T.barProblem(x1, 2, 5), /already/, 'duplicate');
  assert.ok(T.barProblem(x1, 5, 5), 'same joint');
  assert.match(T.barProblem(x1, 0, 1), /through another joint/);
  assert.equal(T.barProblem(x1, 4, 5), null);
  const col = build([[4, 0], [6, 0]], [[2, 3, 1]]);                     // (4,0)-(6,0); a longer bar along the same ray overlaps
  assert.match(T.barProblem(col, 2, 1) || '', /through|overlap/);
});
test('setSize clamps; an empty design reports nothing built', () => {
  const d = build([[6, 3]], [[0, 2, 1]]);
  assert.equal(T.setSize(d, 0, 9).bars[0][2], 4);
  assert.equal(T.setSize(d, 0, -3).bars[0][2], 0);
  const a = T.analyse(T.empty());
  assert.ok(a.issues.some((m) => /Nothing built/.test(m)) && a.cases.length === 0 && !a.pass);
});
test('deflection matches the virtual-work (energy) sum, which never solves for displacements', () => {
  const d = build([[4, 0], [8, 0], [2, 3], [6, 3], [10, 3]],
    [[0, 2, 2], [2, 3, 2], [3, 1, 2], [0, 4, 2], [4, 2, 2], [2, 5, 2], [5, 3, 2], [3, 6, 2], [6, 1, 2], [4, 5, 2], [5, 6, 2]]);
  const P = 100, real = T.solveCase(d, [[2, 0, -P]]), unit = T.solveCase(d, [[2, 0, -1]]);
  let delta = 0;
  d.bars.forEach((b, i) => { delta += real.forces[i] * unit.forces[i] * T.barLength(d, b) / (T.E * T.area(b[2])); });
  assert.ok(close(-real.disp.get(2)[1], delta, 1e-8, 1e-12), `${-real.disp.get(2)[1]} vs ${delta}`);
  const a = T.analyse(d, { selfWeight: false });
  const wanted = Math.max(...a.cases.map((c) => Math.max(...[...c.disp.values()].map((v) => Math.abs(v[1])))));
  assert.ok(a.maxDeflection > 1e-4 && close(a.maxDeflection, wanted, 1e-12, 1e-15));
  const midspan = T.analyse(d, { selfWeight: false }).cases.find((c) => c.joint === 2);
  assert.ok(close(-midspan.disp.get(2)[1], delta, 1e-8, 1e-12));
});
test('adding a joint on a bar splits it and keeps its size', () => {
  let d = T.addBar(T.empty(), 0, 1, 3).design;
  const r = T.addJoint(d, 5, 0);
  assert.equal(r.split, 1);
  assert.equal(r.design.bars.length, 2);
  assert.ok(r.design.bars.every((b) => b[2] === 3));
  assert.ok(T.addJoint(d, 13, 0).error && T.addJoint(d, 5, 7).error && T.addJoint(d, 5.5, 0).error);
  assert.ok(T.addJoint(r.design, 5, 0).error, 'duplicate place');
});
test('removing a joint removes its bars and renumbers the rest', () => {
  const d = build([[4, 0], [8, 0], [6, 3]], [[0, 2, 1], [2, 3, 1], [3, 1, 1], [0, 4, 1], [4, 1, 1], [2, 4, 1], [3, 4, 1]]);
  const r = T.removeJoint(d, 2).design;
  assert.equal(r.joints.length, d.joints.length - 1);
  assert.ok(r.bars.every((b) => b[0] < r.joints.length && b[1] < r.joints.length));
  assert.equal(r.bars.length, 4);
  assert.ok(T.removeJoint(d, 0).error && T.removeJoint(d, 1).error);
});
test('JSON round trip and bad input', () => {
  const d = build([[4, 0], [8, 0], [6, 3]], [[0, 2, 1], [2, 3, 2]]);
  assert.deepEqual(T.fromJSON(T.toJSON(d)).design, d);
  for (const bad of ['nope', '{}', '{"j":[[0,0,0]],"b":[]}', '{"j":[[99,0]],"b":[]}', '{"j":[[3,0]],"b":[[0,9,1]]}', '{"j":[[3,0]],"b":[[0,2,9]]}', '{"j":[[3,0],[3,0]],"b":[]}'])
    assert.ok(T.fromJSON(bad).error, bad);
});
test('deck rules: a gap, a long panel and a missing road bar are reported', () => {
  const d = build([[6, 3]], [[0, 2, 2], [1, 2, 2]]);
  assert.equal(T.deckProblems(d).length, 1, 'abutments with no road bar between them');
  const d2 = build([[6, 0], [6, 3]], [[0, 2, 2], [0, 3, 2], [1, 3, 2], [2, 3, 2]]);   // 0-2 is a 6 m panel; 2-1 has no road
  const msgs = T.deckProblems(d2);
  assert.equal(msgs.length, 2);
  assert.match(msgs[0] + msgs[1], /6 m/);
  assert.match(msgs[0] + msgs[1], /No deck|add a bar/);
});
test('a complete Warren truss passes; thinner bars fail; autosize is a fixed point and cheaper', () => {
  const d = build([[4, 0], [8, 0], [2, 3], [6, 3], [10, 3]],
    [[0, 2, 2], [2, 3, 2], [3, 1, 2], [0, 4, 2], [4, 2, 2], [2, 5, 2], [5, 3, 2], [3, 6, 2], [6, 1, 2], [4, 5, 2], [5, 6, 2]]);
  const a = T.analyse(d);
  assert.deepEqual(a.issues, []);
  assert.ok(a.pass && a.worstUtil < 1);
  const thin = { joints: d.joints, bars: d.bars.map((b) => [b[0], b[1], 0]) };
  assert.ok(!T.analyse(thin).pass);
  const r = T.autosize(d);
  assert.ok(r.feasible && r.analysis.pass);
  assert.ok(r.analysis.cost < T.analyse({ joints: d.joints, bars: d.bars.map((b) => [b[0], b[1], 4]) }).cost);
  // fixed point: no bar can drop a size and still carry the final envelope
  r.design.bars.forEach((b, i) => {
    if (b[2] === 0) return;
    const smaller = T.capacity(b[2] - 1, T.barLength(r.design, b)), e = r.analysis.envelope[i];
    assert.ok(e.tmax > smaller.T || e.cmax > smaller.C, `bar ${i} could be smaller`);
  });
  // a heavier truck needs a dearer bridge
  assert.ok(T.autosize(d, { truck: 150 }).analysis.cost > r.analysis.cost);
});
test('autosize on a hopeless design says so and leaves the thickest bars on overloaded members', () => {
  const d = build([[4, 0], [8, 0], [6, 1]], [[0, 2, 0], [2, 3, 0], [3, 1, 0], [0, 4, 0], [2, 4, 0], [3, 4, 0], [4, 1, 0]]);
  const r = T.autosize(d, { truck: 5000 });
  assert.equal(r.feasible, false);
  assert.ok(T.autosize(d, { truck: 150 }).feasible, 'the same shape is fine for a lighter truck');
  assert.ok(r.analysis.envelope.some((e, i) => e.util > 1 && r.design.bars[i][2] === 4));
});
test('self weight matters and the truck position envelope covers every deck joint', () => {
  const d = build([[4, 0], [8, 0], [6, 3]], [[0, 2, 2], [2, 3, 2], [3, 1, 2], [0, 4, 2], [4, 1, 2], [2, 4, 2], [3, 4, 2]]);
  const a = T.analyse(d), b = T.analyse(d, { selfWeight: false });
  assert.equal(a.cases.length, 3);        // empty bridge + two interior deck joints
  assert.ok(a.cases.every((c, k) => equilibriumResidual(d, k === 0 ? T.deadLoads(d) : T.deadLoads(d).concat([[c.joint, 0, -100]]), c) < 1e-8));
  assert.ok(a.envelope[1].tmax > b.envelope[1].tmax);
  const total = a.cases[1].reactions[0][1] + a.cases[1].reactions[1][1];
  const w = d.bars.reduce((s, x) => s + T.weightOf(x[2], T.barLength(d, x)), 0) + 100;
  assert.ok(close(total, w), `${total} vs ${w}`);
});

// ---- against the independent Python oracle ----
// Largest unbalanced force at any joint, computed here from the bar forces and reactions, not taken from the engine.
function equilibriumResidual(d, loads, cs) {
  const net = d.joints.map(() => [0, 0]);
  d.bars.forEach((b, i) => {
    const p = d.joints[b[0]], q = d.joints[b[1]], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const ex = (q[0] - p[0]) / L, ey = (q[1] - p[1]) / L, F = cs.forces[i];
    net[b[0]][0] += F * ex; net[b[0]][1] += F * ey; net[b[1]][0] -= F * ex; net[b[1]][1] -= F * ey;
  });
  for (const [j, fx, fy] of loads) { net[j][0] += fx; net[j][1] += fy; }
  net[0][0] += cs.reactions[0][0]; net[0][1] += cs.reactions[0][1]; net[1][0] += cs.reactions[1][0]; net[1][1] += cs.reactions[1][1];
  return Math.max(...net.map((v) => Math.hypot(v[0], v[1])));
}
test('oracle: edit validity matches on all 300 candidate bars', () => {
  cases.edits.forEach((c, i) => {
    const mine = T.barProblem(c.design, c.a, c.b) !== null;
    assert.equal(mine, exp.edits[i], `edit ${i}`);
  });
});
test('oracle: joint splitting matches on all 150 candidate joints', () => {
  cases.splits.forEach((c, i) => {
    const r = T.addJoint(c.design, c.x, c.y), e = exp.splits[i];
    if (e === null) { assert.ok(r.error, `split ${i} should be refused`); return; }
    assert.ok(!r.error, `split ${i}`);
    assert.deepEqual(r.design.joints, e.joints);
    assert.deepEqual(r.design.bars.map((b) => b.slice()).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]),
      e.bars.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]));
    assert.equal(r.split, e.split);
  });
});
test('oracle: mechanisms, forces, reactions, envelopes, cost and pass/fail on 400 designs', () => {
  let analysed = 0, mech = 0, passes = 0, fails = 0;
  cases.cases.forEach((c, i) => {
    const e = exp.cases[i];
    const a = T.analyse(c.design, { truck: c.truck, selfWeight: c.selfWeight });
    const deck = T.deckProblems(c.design).length;
    assert.equal(deck, e.deckProblems, `case ${i} deck problems`);
    if (e.status === 'empty') { assert.ok(!a.pass); return; }
    assert.equal(T.mechanism(c.design).count, e.mechanismCount, `case ${i} mechanism count`);
    assert.deepEqual(T.mechanism(c.design).movable, e.movable, `case ${i} movable joints`);
    assert.ok(close(a.cost, e.cost, 1e-9, 1e-9), `case ${i} cost`);
    if (e.status !== 'analysed') { mech++; assert.ok(!a.pass && a.cases.length === 0, `case ${i} must not pass`); return; }
    analysed++;
    assert.equal(a.cases.length, e.cases.length);
    a.cases.forEach((cs, k) => {
      assert.equal(cs.joint, e.cases[k].joint);
      cs.forces.forEach((f, m) => assert.ok(close(f, e.cases[k].forces[m], 1e-6, 1e-5), `case ${i}/${k} bar ${m}: ${f} vs ${e.cases[k].forces[m]}`));
      for (let s = 0; s < 2; s++) for (let q = 0; q < 2; q++) assert.ok(close(cs.reactions[s][q], e.cases[k].reactions[s][q], 1e-6, 1e-5), `case ${i}/${k} reaction ${s}${q}: ${cs.reactions[s][q]} vs ${e.cases[k].reactions[s][q]}`);
      const loads = (c.selfWeight ? T.deadLoads(c.design) : []).concat(cs.joint >= 0 ? [[cs.joint, 0, -c.truck]] : []);
      assert.ok(equilibriumResidual(c.design, loads, cs) < 1e-7, `case ${i}/${k} joints do not balance`);
    });
    a.envelope.forEach((en, m) => {
      const o = e.envelope[m];
      assert.ok(close(en.tmax, o.tmax, 1e-6, 1e-5) && close(en.cmax, o.cmax, 1e-6, 1e-5), `case ${i} envelope ${m}`);
      assert.ok(close(en.cap.T, o.T, 1e-9, 1e-9) && close(en.cap.C, o.C, 1e-9, 1e-9), `case ${i} capacity ${m}`);
      assert.ok(close(en.util, o.util, 1e-6, 1e-6), `case ${i} util ${m}`);
    });
    assert.ok(close(a.worstUtil, e.worstUtil, 1e-6, 1e-6));
    // pass/fail must agree unless the utilisation sits within 1e-6 of 1
    if (Math.abs(e.worstUtil - 1) > 1e-6) assert.equal(a.pass, e.pass, `case ${i} pass`);
    e.pass ? passes++ : fails++;
  });
  assert.ok(analysed >= 200 && mech >= 50 && passes >= 10 && fails >= 100, `coverage ${analysed}/${mech}/${passes}/${fails}`);
});
test('oracle: the exact tension-coefficient method agrees with the stiffness method on determinate designs', () => {
  const an = exp.cases.filter((o) => o.status === 'analysed' && o.determinate);
  assert.ok(an.length >= 150);
  assert.ok(an.every((o) => o.tensionCoeffAgreement < 1e-9));
});
test('autosize on 100 oracle designs: result is feasible when the oracle agrees, and a fixed point', () => {
  let checked = 0;
  cases.cases.forEach((c, i) => {
    if (exp.cases[i].status !== 'analysed' || T.deckProblems(c.design).length) return;
    const r = T.autosize(c.design, { truck: c.truck, selfWeight: c.selfWeight });
    const a = r.analysis;
    if (r.feasible) {
      assert.ok(a.worstUtil <= 1 + 1e-9, `case ${i}`);
      r.design.bars.forEach((b, m) => {
        if (b[2] === 0) return;
        const s = T.capacity(b[2] - 1, T.barLength(r.design, b)), e = a.envelope[m];
        assert.ok(e.tmax > s.T - 1e-9 || e.cmax > s.C - 1e-9, `case ${i} bar ${m} not minimal`);
      });
      checked++;
    } else {
      assert.ok(a.worstUtil > 1, `case ${i} claimed infeasible but passes`);
    }
  });
  assert.ok(checked >= 20, `only ${checked} feasible autosized designs`);
});
