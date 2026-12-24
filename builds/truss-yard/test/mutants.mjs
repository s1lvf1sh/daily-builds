// Mutation testing: break the engine in many small ways and require the engine tests to fail each time.
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const src = readFileSync(new URL('../src/truss.js', import.meta.url), 'utf8');
const testFile = fileURLToPath(new URL('./engine.test.mjs', import.meta.url));
const M = [
  ['yield stress changed', 'const SIGMA_Y = 250000;', 'const SIGMA_Y = 240000;'],
  ['Young modulus changed', 'const E = 2e8;', 'const E = 2.1e8;'],
  ['unit weight changed', 'const UNIT_WEIGHT = 78.5;', 'const UNIT_WEIGHT = 77;'],
  ['I factor changed', 'const I_FACTOR = 0.5;', 'const I_FACTOR = 0.4;'],
  ['joint cost changed', 'const JOINT_COST = 4;', 'const JOINT_COST = 5;'],
  ['deck gap limit 5', 'const MAX_DECK_GAP = 4;', 'const MAX_DECK_GAP = 5;'],
  ['deck gap limit 3', 'const MAX_DECK_GAP = 4;', 'const MAX_DECK_GAP = 3;'],
  ['size table changed', 'const SIZES = [4, 8, 16, 32, 64];', 'const SIZES = [4, 8, 16, 32, 60];'],
  ['Euler uses L not L^2', 'E * I / (L * L)', 'E * I / L'],
  ['Euler without pi squared', 'Math.PI * Math.PI * E * I', 'Math.PI * E * I'],
  ['compression ignores buckling', 'C: Math.min(T, euler)', 'C: T'],
  ['compression ignores yield', 'C: Math.min(T, euler)', 'C: euler'],
  ['area in cm2 wrong factor', 'SIZES[s] * 1e-4', 'SIZES[s] * 1e-3'],
  ['bar cost ignores length', 'c += SIZES[b[2]] * barLength(d, b);', 'c += SIZES[b[2]];'],
  ['joint cost counts abutments', 'if (j > 1) c += JOINT_COST', 'c += JOINT_COST'],
  ['joint cost ignores joints', 'if (j > 1) c += JOINT_COST;', ''],
  ['self weight halves wrong', 'weightOf(b[2], barLength(d, b)) / 2', 'weightOf(b[2], barLength(d, b))'],
  ['self weight upward', 'out.push([b[0], 0, -w], [b[1], 0, -w]);', 'out.push([b[0], 0, w], [b[1], 0, w]);'],
  ['truck load upward', 'dead.concat([[j, 0, -o.truck]])', 'dead.concat([[j, 0, o.truck]])'],
  ['truck load halved', 'dead.concat([[j, 0, -o.truck]])', 'dead.concat([[j, 0, -o.truck / 2]])'],
  ['empty-bridge case dropped', "[{ joint: -1, loads: dead }].concat(interior", "[].concat(interior"],
  ['truck skips last deck joint', 'interior.map((j) => ({ joint: j', 'interior.slice(1).map((j) => ({ joint: j'],
  ['self weight option ignored', 'const dead = o.selfWeight ? deadLoads(d) : [];', 'const dead = deadLoads(d);'],
  ['stiffness lacks 1/L', 'const { ex, ey, L, ea } = info[i], k = ea / L;', 'const { ex, ey, L, ea } = info[i], k = ea;'],
  ['stiffness sign', 'const v = [-ex, -ey, ex, ey];\n      for', 'const v = [-ex, ey, ex, -ey];\n      for'],
  ['force sign flipped', 'return (ea / L) * ((ub[0] - ua[0]) * ex + (ub[1] - ua[1]) * ey);', 'return -(ea / L) * ((ub[0] - ua[0]) * ex + (ub[1] - ua[1]) * ey);'],
  ['force ignores x displacement', '((ub[0] - ua[0]) * ex + (ub[1] - ua[1]) * ey)', '((ub[1] - ua[1]) * ey)'],
  ['pin fixes only y', 'const fixX = j === 0, fixY', 'const fixX = false, fixY'],
  ['roller fixes x too', 'const fixX = j === 0, fixY = j === 0 || j === 1;', 'const fixX = j === 0 || j === 1, fixY = j === 0 || j === 1;'],
  ['roller free in y', 'fixY = j === 0 || j === 1;', 'fixY = j === 0;'],
  ['reaction sign', 'r[0] = -r[0]; r[1] = -r[1];', ''],
  ['reaction ignores support loads', "if (j <= 1) { react[j][0] += fx; react[j][1] += fy; }", "if (j <= 1) { }"],
  ['reaction ignores end b', 'if (b[1] <= 1) { react[b[1]][0] -= F * ex; react[b[1]][1] -= F * ey; }', ''],
  ['mechanism tolerance huge', 'rref(rows.length ? rows : [new Array(n).fill(0)], n, 1e-9)', 'rref(rows.length ? rows : [new Array(n).fill(0)], n, 0.9)'],
  ['mechanism ignores a column', 'for (let col = 0; col < n && row < A.length; col++) {', 'for (let col = 0; col < n - 1 && row < A.length; col++) {'],
  ['null space sign', 'v[pc] = -red.rref[r][fc];', 'v[pc] = red.rref[r][fc] * 0;'],
  ['movable threshold huge', 'Math.abs(v[dofs[0]]) > 1e-7', 'Math.abs(v[dofs[0]]) > 5'],
  ['mechanism not blocking analysis', 'if (out.mechanism || !interior.length) return out;', 'if (!interior.length) return out;'],
  ['pass ignores deck issues', 'out.pass = out.issues.length === 0 && out.worstUtil <= 1 + 1e-9;', 'out.pass = out.worstUtil <= 1 + 1e-9;'],
  ['pass tolerance loose', 'out.worstUtil <= 1 + 1e-9;', 'out.worstUtil <= 1.2;'],
  ['envelope tension from compression', 'if (F > tmax) tmax = F; if (-F > cmax) cmax = -F;', 'if (-F > tmax) tmax = -F; if (F > cmax) cmax = F;'],
  ['envelope uses last case only', 'for (const c of out.cases) { const F = c.forces[i];', 'for (const c of out.cases.slice(-1)) { const F = c.forces[i];'],
  ['utilisation ignores buckling', 'Math.max(tmax / cap.T, cmax / cap.C)', 'tmax / cap.T'],
  ['utilisation ignores tension', 'Math.max(tmax / cap.T, cmax / cap.C)', 'cmax / cap.C'],
  ['deck bar not required', 'if (!linked) msgs.push', 'if (false) msgs.push'],
  ['deck gap not checked', 'else if (gap > MAX_DECK_GAP) msgs.push', 'else if (false) msgs.push'],
  ['deck joint y test', 'if (j[1] === 0) out.push(i);', 'if (j[1] <= 0) out.push(i);'],
  ['autosize falls back to thinnest', 'let pick = SIZES.length - 1;\n        for', 'let pick = 0;\n        for'],
  ['autosize skips compression', 'if (e.tmax <= cap.T && e.cmax <= cap.C) { pick = s; break; }', 'if (e.tmax <= cap.T) { pick = s; break; }'],
  ['autosize skips tension', 'if (e.tmax <= cap.T && e.cmax <= cap.C) { pick = s; break; }', 'if (e.cmax <= cap.C) { pick = s; break; }'],
  ['autosize does not iterate', 'for (; it < 40; it++) {', 'for (; it < 1; it++) {'],
  ['autosize starts thin', 'cur.bars.forEach((b) => { b[2] = SIZES.length - 1; });', 'cur.bars.forEach((b) => { b[2] = 0; });'],
  ['feasible always true', 'return { design: cur, analysis: a, iterations: it, feasible: a.pass };', 'return { design: cur, analysis: a, iterations: it, feasible: true };'],
  ['crossing allowed', "if (properCross(p, q, d.joints[e[0]], d.joints[e[1]])) return 'Bars may not cross", "if (false) return 'Bars may not cross"],
  ['through-joint allowed', 'if (onOpenSegment(d.joints[c], p, q)) return', 'if (false) return'],
  ['duplicate bar allowed', "if (d.bars.some((q) => (q[0] === a && q[1] === b) || (q[0] === b && q[1] === a))) return", "if (false) return"],
  ['crossing test only one segment', 'Math.sign(cross(p1, p2, p3)) * Math.sign(cross(p1, p2, p4)) < 0;', 'true;'],
  ['proper crossing missed', 'Math.sign(cross(p3, p4, p1)) * Math.sign(cross(p3, p4, p2)) < 0 &&', 'false &&'],
  ['joint grid x limit', 'x >= GRID.x0 && x <= GRID.x1', 'x >= GRID.x0 && x < GRID.x1'],
  ['joint grid y limit', 'y >= GRID.y0 && y <= GRID.y1', 'y > GRID.y0 && y <= GRID.y1'],
  ['non-integer joint allowed', 'Number.isInteger(x) && Number.isInteger(y) &&', ''],
  ['duplicate joint allowed', "if (findJoint(d, x, y) >= 0) return { error: 'There is already a joint there.' };", ''],
  ['split loses size', 'n.bars.push([Math.min(a, idx), Math.max(a, idx), s], [Math.min(idx, b), Math.max(idx, b), s]);', 'n.bars.push([Math.min(a, idx), Math.max(a, idx), 0], [Math.min(idx, b), Math.max(idx, b), 0]);'],
  ['split does not split', 'for (const i of hit.reverse()) {', 'for (const i of []) {'],
  ['split only first bar', 'for (const i of hit.reverse()) {', 'for (const i of hit.slice(0, 1)) {'],
  ['remove joint keeps bars', 'n.bars = n.bars.filter((b) => b[0] !== j && b[1] !== j).map', 'n.bars = n.bars.map'],
  ['remove joint no renumber', 'b[0] > j ? b[0] - 1 : b[0], b[1] > j ? b[1] - 1 : b[1]', 'b[0], b[1]'],
  ['abutment removable', "if (j < 2) return { error: 'The abutments cannot be removed.' };", ''],
  ['setSize unclamped', 'Math.max(0, Math.min(SIZES.length - 1, s))', 's'],
  ['JSON import skips size check', 'b[2] < 0 || b[2] >= SIZES.length', 'false'],
  ['JSON import skips grid check', "if (!inGrid(p[0], p[1])) return { error: 'A joint is outside the yard.' };", ''],
  ['JSON import skips bar rules', 'const r = addBar(d, b[0], b[1], b[2]);\n      if (r.error) return { error: r.error };\n      d = r.design;', 'd.bars.push(b.slice());'],
  ['isolated joints get DOFs', 'const act = new Set([0, 1]);', 'const act = new Set(d.joints.map((_, i) => i));'],
  ['no-bar design analysed', "if (!d.bars.length) { out.issues.push('Nothing built yet.'); return out; }", ''],
  ['max deflection absent', 'out.maxDeflection = Math.max(...out.cases.map((c) => Math.max(...[...c.disp.values()].map((v) => Math.abs(v[1])))));', 'out.maxDeflection = 0;'],
];
const dir = mkdtempSync(join(tmpdir(), 'mut-'));
const base = spawnSync('node', ['--test', testFile], { encoding: 'utf8' });
if (base.status !== 0) { console.log('Baseline tests fail on the unmutated engine; mutation results would be meaningless.'); process.exit(2); }
let killed = 0, survived = [], notApplied = [];
for (const [name, from, to] of M) {
  if (!src.includes(from)) { notApplied.push(name); continue; }
  if (src.split(from).length !== 2) { notApplied.push(name + ' (ambiguous)'); continue; }
  const f = join(dir, 'm.js'); writeFileSync(f, src.replace(from, to));
  const r = spawnSync('node', ['--test', testFile], { env: { ...process.env, TRUSS_SRC: f }, timeout: 90000, encoding: 'utf8' });
  const died = r.status !== 0 || r.error;
  if (died) killed++; else survived.push(name);
}
console.log(`${killed} of ${M.length - notApplied.length} mutants killed`);
if (survived.length) console.log('SURVIVED:', survived.join('; '));
if (notApplied.length) console.log('NOT APPLIED:', notApplied.join('; '));
process.exit(survived.length || notApplied.length ? 1 : 0);
