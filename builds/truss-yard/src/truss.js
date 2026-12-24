// Truss Yard engine: a 2-D pin-jointed truss analysed by the direct stiffness method.
// Units: kN, m. y points up. No dependencies; works in the browser (window.Truss) and Node (module.exports).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Truss = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SPAN = 12;                 // abutments at (0,0) pin and (12,0) roller
  const GRID = { x0: 0, x1: 12, y0: -3, y1: 6 };
  const MAX_DECK_GAP = 4;          // deck joints may be at most 4 m apart
  const E = 2e8;                   // kN/m^2 (steel)
  const SIGMA_Y = 250000;          // kN/m^2 yield stress
  const UNIT_WEIGHT = 78.5;        // kN/m^3
  const I_FACTOR = 0.5;            // second moment of area I = 0.5 * A^2 (a slender tube)
  const SIZES = [4, 8, 16, 32, 64]; // cross-section areas in cm^2
  const JOINT_COST = 4;            // cost units per joint; a bar costs (cm^2 * metres)

  const area = (s) => SIZES[s] * 1e-4;                       // m^2
  const barLength = (d, b) => {
    const p = d.joints[b[0]], q = d.joints[b[1]];
    return Math.hypot(q[0] - p[0], q[1] - p[1]);
  };
  // Capacities in kN: tension yields; compression is the smaller of yield and Euler buckling (pinned ends).
  function capacity(size, L) {
    const A = area(size), I = I_FACTOR * A * A;
    const T = SIGMA_Y * A;
    const euler = Math.PI * Math.PI * E * I / (L * L);
    return { T, C: Math.min(T, euler), euler };
  }
  const weightOf = (size, L) => UNIT_WEIGHT * area(size) * L;
  function cost(d) {
    let c = 0;
    for (const b of d.bars) c += SIZES[b[2]] * barLength(d, b);
    const used = new Set();
    for (const b of d.bars) { used.add(b[0]); used.add(b[1]); }
    for (const j of used) if (j > 1) c += JOINT_COST;
    return c;
  }

  // ---------- design editing (pure: each returns a new design or {error}) ----------
  const clone = (d) => ({ joints: d.joints.map((j) => j.slice()), bars: d.bars.map((b) => b.slice()) });
  const empty = () => ({ joints: [[0, 0], [SPAN, 0]], bars: [] });
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const within = (p, a, b) => Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) &&
                              Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
  const onOpenSegment = (p, a, b) => cross(a, b, p) === 0 && within(p, a, b) &&
    !(p[0] === a[0] && p[1] === a[1]) && !(p[0] === b[0] && p[1] === b[1]);
  // Two bars that share no joint can only meet by crossing: a joint lying on the other bar is refused earlier.
  function properCross(p1, p2, p3, p4) {
    return Math.sign(cross(p3, p4, p1)) * Math.sign(cross(p3, p4, p2)) < 0 &&
           Math.sign(cross(p1, p2, p3)) * Math.sign(cross(p1, p2, p4)) < 0;
  }
  function inGrid(x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && x >= GRID.x0 && x <= GRID.x1 && y >= GRID.y0 && y <= GRID.y1;
  }
  function findJoint(d, x, y) { return d.joints.findIndex((j) => j[0] === x && j[1] === y); }

  // Why a bar a-b cannot be added, or null if it can.
  function barProblem(d, a, b) {
    if (a === b || !d.joints[a] || !d.joints[b]) return 'A bar needs two different joints.';
    if (d.bars.some((q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a))) return 'There is already a bar there.';
    const p = d.joints[a], q = d.joints[b];
    for (let c = 0; c < d.joints.length; c++) {
      if (c === a || c === b) continue;
      if (onOpenSegment(d.joints[c], p, q)) return 'That bar would pass through another joint. Connect to it instead.';
    }
    // Bars from a common joint cannot overlap (the nearer far end would sit on the longer bar, refused above) and
    // cannot properly cross; bars that merely share a joint give a sign of 0 below, so no filter is needed.
    for (const e of d.bars) {
      if (properCross(p, q, d.joints[e[0]], d.joints[e[1]])) return 'Bars may not cross. Add a joint where they would meet.';
    }
    return null;
  }
  function addBar(d, a, b, size) {
    const why = barProblem(d, a, b);
    if (why) return { error: why };
    const n = clone(d);
    n.bars.push([Math.min(a, b), Math.max(a, b), size === undefined ? 1 : size]);
    return { design: n };
  }
  // Adding a joint on a bar splits that bar in two (same size).
  function addJoint(d, x, y) {
    if (!inGrid(x, y)) return { error: 'That point is outside the yard.' };
    if (findJoint(d, x, y) >= 0) return { error: 'There is already a joint there.' };
    const n = clone(d);
    const idx = n.joints.push([x, y]) - 1;
    const hit = [];
    n.bars.forEach((b, i) => { if (onOpenSegment([x, y], n.joints[b[0]], n.joints[b[1]])) hit.push(i); });
    for (const i of hit.reverse()) {
      const [a, b, s] = n.bars[i];
      n.bars.splice(i, 1);
      n.bars.push([Math.min(a, idx), Math.max(a, idx), s], [Math.min(idx, b), Math.max(idx, b), s]);
    }
    return { design: n, index: idx, split: hit.length };
  }
  function removeBar(d, i) { const n = clone(d); n.bars.splice(i, 1); return n; }
  function removeJoint(d, j) {
    if (j < 2) return { error: 'The abutments cannot be removed.' };
    const n = clone(d);
    n.bars = n.bars.filter((b) => b[0] !== j && b[1] !== j).map((b) => [b[0] > j ? b[0] - 1 : b[0], b[1] > j ? b[1] - 1 : b[1], b[2]]);
    n.joints.splice(j, 1);
    return { design: n };
  }
  function setSize(d, i, s) { const n = clone(d); n.bars[i][2] = Math.max(0, Math.min(SIZES.length - 1, s)); return n; }

  // ---------- linear algebra ----------
  // Row-reduce an m x n matrix (array of Float arrays). Returns {pivots, free, rref}.
  function rref(M, n, tol) {
    const A = M.map((r) => r.slice());
    const pivots = [];
    let row = 0;
    for (let col = 0; col < n && row < A.length; col++) {
      let best = row, bv = Math.abs(A[row][col]);
      for (let r = row + 1; r < A.length; r++) if (Math.abs(A[r][col]) > bv) { bv = Math.abs(A[r][col]); best = r; }
      if (bv < tol) continue;
      [A[row], A[best]] = [A[best], A[row]];
      const pv = A[row][col];
      for (let c = col; c < n; c++) A[row][c] /= pv;
      for (let r = 0; r < A.length; r++) {
        if (r === row) continue;
        const f = A[r][col];
        if (f !== 0) for (let c = col; c < n; c++) A[r][c] -= f * A[row][c];
      }
      pivots.push(col);
      row++;
    }
    const free = [];
    for (let c = 0; c < n; c++) if (!pivots.includes(c)) free.push(c);
    return { pivots, free, rref: A };
  }
  function solveDense(K, f) {
    const n = f.length;
    const A = K.map((r, i) => r.concat([f[i]]));
    for (let c = 0; c < n; c++) {
      let best = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[best][c])) best = r;
      [A[c], A[best]] = [A[best], A[c]];
      const pv = A[c][c];
      for (let r = c + 1; r < n; r++) {
        const m = A[r][c] / pv;
        if (m !== 0) for (let k = c; k <= n; k++) A[r][k] -= m * A[c][k];
      }
    }
    const x = new Array(n).fill(0);
    for (let r = n - 1; r >= 0; r--) {
      let s = A[r][n];
      for (let k = r + 1; k < n; k++) s -= A[r][k] * x[k];
      x[r] = s / A[r][r];
    }
    return x;
  }

  // ---------- structure ----------
  function activeJoints(d) {
    const act = new Set([0, 1]);
    for (const b of d.bars) { act.add(b[0]); act.add(b[1]); }
    return act;
  }
  // DOF numbering over active joints; supports remove DOFs. Joint 0 pin (x,y), joint 1 roller (y).
  function dofMap(d) {
    const act = [...activeJoints(d)].sort((a, b) => a - b);
    const map = new Map(); let n = 0;
    for (const j of act) {
      const fixX = j === 0, fixY = j === 0 || j === 1;
      map.set(j, [fixX ? -1 : n++, fixY ? -1 : n++]);
    }
    return { map, n, act };
  }

  // Which joints could move without stretching any bar (a mechanism)? Float null space of the compatibility matrix.
  function mechanism(d) {
    const { map, n } = dofMap(d);
    if (n === 0) return { movable: [], count: 0 };
    const rows = d.bars.map((b) => {
      const p = d.joints[b[0]], q = d.joints[b[1]];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const ex = (q[0] - p[0]) / L, ey = (q[1] - p[1]) / L;
      const r = new Array(n).fill(0);
      const ma = map.get(b[0]), mb = map.get(b[1]);
      if (ma[0] >= 0) r[ma[0]] -= ex; if (ma[1] >= 0) r[ma[1]] -= ey;
      if (mb[0] >= 0) r[mb[0]] += ex; if (mb[1] >= 0) r[mb[1]] += ey;
      return r;
    });
    const red = rref(rows.length ? rows : [new Array(n).fill(0)], n, 1e-9);
    const free = red.free;
    if (!free.length) return { movable: [], count: 0 };
    const moved = new Set();
    for (const fc of free) {
      const v = new Array(n).fill(0); v[fc] = 1;
      red.pivots.forEach((pc, r) => { v[pc] = -red.rref[r][fc]; });
      for (const [j, dofs] of map) {
        if ((dofs[0] >= 0 && Math.abs(v[dofs[0]]) > 1e-7) || (dofs[1] >= 0 && Math.abs(v[dofs[1]]) > 1e-7)) moved.add(j);
      }
    }
    return { movable: [...moved].sort((a, b) => a - b), count: free.length };
  }

  function deckJoints(d) {
    const out = [];
    d.joints.forEach((j, i) => { if (j[1] === 0) out.push(i); });
    return out.sort((a, b) => d.joints[a][0] - d.joints[b][0]);
  }
  // Problems that stop the deck being a deck.
  function deckProblems(d) {
    const dj = deckJoints(d), msgs = [];
    for (let i = 0; i + 1 < dj.length; i++) {
      const a = dj[i], b = dj[i + 1];
      const gap = d.joints[b][0] - d.joints[a][0];
      const linked = d.bars.some((q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a));
      if (!linked) msgs.push(`No deck between x=${d.joints[a][0]} and x=${d.joints[b][0]}: add a bar along the road.`);
      else if (gap > MAX_DECK_GAP) msgs.push(`The deck between x=${d.joints[a][0]} and x=${d.joints[b][0]} is ${gap} m; a deck panel can span at most ${MAX_DECK_GAP} m.`);
    }
    return msgs;
  }

  // Solve one load case. loads: Map joint -> [fx, fy]. Returns {forces, disp, reactions}.
  function solveCase(d, loadList) {
    const { map, n } = dofMap(d);
    const K = Array.from({ length: n }, () => new Array(n).fill(0));
    const info = d.bars.map((b) => {
      const p = d.joints[b[0]], q = d.joints[b[1]];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return { ex: (q[0] - p[0]) / L, ey: (q[1] - p[1]) / L, L, ea: E * area(b[2]) };
    });
    d.bars.forEach((b, i) => {
      const { ex, ey, L, ea } = info[i], k = ea / L;
      const dofs = [map.get(b[0])[0], map.get(b[0])[1], map.get(b[1])[0], map.get(b[1])[1]];
      const v = [-ex, -ey, ex, ey];
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++)
        if (dofs[r] >= 0 && dofs[c] >= 0) K[dofs[r]][dofs[c]] += k * v[r] * v[c];
    });
    const f = new Array(n).fill(0);
    for (const [j, fx, fy] of loadList) {
      const m = map.get(j);
      if (!m) continue;
      if (m[0] >= 0) f[m[0]] += fx;
      if (m[1] >= 0) f[m[1]] += fy;
    }
    const u = n ? solveDense(K, f) : [];
    const disp = new Map();
    for (const [j, m] of map) disp.set(j, [m[0] >= 0 ? u[m[0]] : 0, m[1] >= 0 ? u[m[1]] : 0]);
    const forces = d.bars.map((b, i) => {
      const { ex, ey, L, ea } = info[i];
      const ua = disp.get(b[0]), ub = disp.get(b[1]);
      return (ea / L) * ((ub[0] - ua[0]) * ex + (ub[1] - ua[1]) * ey);
    });
    // reactions: what the supports must push with so every joint balances
    const react = [[0, 0], [0, 0]];
    d.bars.forEach((b, i) => {
      const { ex, ey } = info[i], F = forces[i];
      if (b[0] <= 1) { react[b[0]][0] += F * ex; react[b[0]][1] += F * ey; }
      if (b[1] <= 1) { react[b[1]][0] -= F * ex; react[b[1]][1] -= F * ey; }
    });
    for (const [j, fx, fy] of loadList) if (j <= 1) { react[j][0] += fx; react[j][1] += fy; }
    for (const r of react) { r[0] = -r[0]; r[1] = -r[1]; }   // force the support applies to the truss (up is positive)
    return { forces, disp, reactions: react };
  }

  function deadLoads(d) {
    const out = [];
    d.bars.forEach((b) => {
      const w = weightOf(b[2], barLength(d, b)) / 2;
      out.push([b[0], 0, -w], [b[1], 0, -w]);
    });
    return out;
  }

  // Full analysis: every truck position (each interior deck joint) plus the empty bridge.
  function analyse(d, opts) {
    const o = Object.assign({ truck: 100, selfWeight: true }, opts || {});
    const out = { issues: [], mechanism: null, cases: [], envelope: [], cost: cost(d), pass: false, worstUtil: Infinity, truck: o.truck };
    out.issues.push(...deckProblems(d));
    if (!d.bars.length) { out.issues.push('Nothing built yet.'); return out; }
    const mech = mechanism(d);
    if (mech.count) { out.mechanism = mech; out.issues.push(`Mechanism: ${mech.movable.length} joint${mech.movable.length === 1 ? '' : 's'} can move freely, so the bridge would fold. Add bars so every part is triangulated and tied to both abutments.`); }
    const interior = deckJoints(d).filter((j) => j > 1);
    if (!interior.length) out.issues.push('There is no joint on the road to carry the truck.');
    if (out.mechanism || !interior.length) return out;
    const dead = o.selfWeight ? deadLoads(d) : [];
    const cases = [{ joint: -1, loads: dead }].concat(interior.map((j) => ({ joint: j, loads: dead.concat([[j, 0, -o.truck]]) })));
    for (const c of cases) { const r = solveCase(d, c.loads); out.cases.push(Object.assign({ joint: c.joint }, r)); }
    out.envelope = d.bars.map((b, i) => {
      let tmax = 0, cmax = 0;
      for (const c of out.cases) { const F = c.forces[i]; if (F > tmax) tmax = F; if (-F > cmax) cmax = -F; }
      const cap = capacity(b[2], barLength(d, b));
      const util = Math.max(tmax / cap.T, cmax / cap.C);
      return { tmax, cmax, cap, util, mode: util === tmax / cap.T && tmax > 0 ? 'tension' : 'buckling' };
    });
    out.worstUtil = Math.max(...out.envelope.map((e) => e.util));
    out.pass = out.issues.length === 0 && out.worstUtil <= 1 + 1e-9;
    if (out.issues.length === 0 && !out.pass) out.issues.push(`${out.envelope.filter((e) => e.util > 1 + 1e-9).length} bar(s) are overloaded.`);
    out.maxDeflection = Math.max(...out.cases.map((c) => Math.max(...[...c.disp.values()].map((v) => Math.abs(v[1])))));
    return out;
  }

  // Give every bar the smallest size that carries its worst force; repeat because weight changes forces.
  function autosize(d, opts) {
    let cur = clone(d);
    cur.bars.forEach((b) => { b[2] = SIZES.length - 1; });
    let a = analyse(cur, opts);
    if (a.mechanism || a.issues.length && !a.envelope.length) return { design: cur, analysis: a, iterations: 0, feasible: false };
    let it = 0;
    for (; it < 40; it++) {
      let changed = false;
      cur.bars.forEach((b, i) => {
        const L = barLength(cur, b), e = a.envelope[i];
        let pick = SIZES.length - 1;
        for (let s = 0; s < SIZES.length; s++) {
          const cap = capacity(s, L);
          if (e.tmax <= cap.T && e.cmax <= cap.C) { pick = s; break; }
        }
        if (pick !== b[2]) { b[2] = pick; changed = true; }
      });
      if (!changed) break;
      a = analyse(cur, opts);
    }
    a = analyse(cur, opts);
    return { design: cur, analysis: a, iterations: it, feasible: a.pass };
  }

  const toJSON = (d) => JSON.stringify({ j: d.joints.slice(2), b: d.bars });
  function fromJSON(s) {
    let o; try { o = JSON.parse(s); } catch (e) { return { error: 'Not valid JSON.' }; }
    if (!o || !Array.isArray(o.j) || !Array.isArray(o.b)) return { error: 'Expected {"j":[...],"b":[...]}.' };
    if (o.j.length > 60 || o.b.length > 200) return { error: 'That design is too large.' };
    let d = empty();
    for (const p of o.j) {
      if (!Array.isArray(p) || p.length !== 2) return { error: 'A joint must be [x,y].' };
      if (!inGrid(p[0], p[1])) return { error: 'A joint is outside the yard.' };
      if (findJoint(d, p[0], p[1]) >= 0) return { error: 'Two joints share a place.' };
      d.joints.push([p[0], p[1]]);
    }
    for (const b of o.b) {
      if (!Array.isArray(b) || b.length !== 3 || !Number.isInteger(b[0]) || !Number.isInteger(b[1]) || !Number.isInteger(b[2]) || b[2] < 0 || b[2] >= SIZES.length) return { error: 'A bar must be [a,b,size].' };
      const r = addBar(d, b[0], b[1], b[2]);
      if (r.error) return { error: r.error };
      d = r.design;
    }
    return { design: d };
  }

  return { SPAN, GRID, MAX_DECK_GAP, E, SIGMA_Y, UNIT_WEIGHT, I_FACTOR, SIZES, JOINT_COST,
    area, barLength, capacity, weightOf, cost, clone, empty, barProblem, addBar, addJoint, removeBar, removeJoint, setSize,
    mechanism, deckJoints, deckProblems, solveCase, deadLoads, analyse, autosize, toJSON, fromJSON, inGrid, findJoint, rref };
});
