import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateLevel, simulate, bodiesAt, accel, findSolutions, straightShotWins, mulberry32, energy, DT, HIT_MARGIN, SPEED_MIN, SPEED_MAX } from '../src/orbit.js';

const here = dirname(fileURLToPath(import.meta.url));
const oracle = (cases) => JSON.parse(execFileSync('python3', ['-I', join(here, 'oracle.py')], { input: JSON.stringify(cases), maxBuffer: 1 << 28 }));

// A single well with no softening, a probe far from the edges, for textbook orbits.
const kepler = (gm = 100) => ({
  bounds: { w: 400, h: 400 }, pad: 400, start: { x: 200, y: 220 }, target: { x: 0, y: 0, r: 0.001 },
  wells: [{ x: 200, y: 200, gm, r: 0.5 }], moons: [], eps: 0, tmax: 200,
});

function run(level, angle, speed, T) {
  // integrate by hand with the engine's own step to sample state over time
  const lv = { ...level, tmax: T };
  return simulate(lv, angle, speed, { path: true });
}

test('circular orbit: period matches Kepler 2*pi*sqrt(r^3/GM)', () => {
  const L = kepler(100), r = 20, v = Math.sqrt(100 / r);
  const period = 2 * Math.PI * Math.sqrt(r ** 3 / 100);
  // launch tangentially (start is straight above the well: +y direction is "down", tangent is +x)
  const p = run(L, 0, v, period * 3).path;
  // find successive returns to the start angle (crossing of the +y axis going +x)
  const cross = [];
  for (let i = 1; i < p.length; i++) {
    const a0 = Math.atan2(p[i - 1][1] - 200, p[i - 1][0] - 200), a1 = Math.atan2(p[i][1] - 200, p[i][0] - 200);
    if (a0 < Math.PI / 2 && a1 >= Math.PI / 2) cross.push(p[i][2]);
  }
  assert.ok(cross.length >= 2);
  const measured = cross[1] - cross[0];
  assert.ok(Math.abs(measured / period - 1) < 0.002, `period ${measured} vs ${period}`);
  // and the orbit stays circular
  const radii = p.map(([x, y]) => Math.hypot(x - 200, y - 200));
  assert.ok(Math.max(...radii) - Math.min(...radii) < 0.02 * r);
});

test('elliptic orbit: apsides follow vis-viva, energy and angular momentum are conserved', () => {
  const gm = 100, r0 = 20, v0 = 0.7 * Math.sqrt(gm / r0);   // launched at apoapsis (tangential)
  const L = kepler(gm);
  const E = 0.5 * v0 * v0 - gm / r0, a = -gm / (2 * E);
  const rPeri = 2 * a - r0;                                   // since r_a + r_p = 2a
  const T = 2 * Math.PI * Math.sqrt(a ** 3 / gm);
  const p = run(L, 0, v0, T * 4).path;
  const rs = p.map(([x, y]) => Math.hypot(x - 200, y - 200));
  assert.ok(Math.abs(Math.min(...rs) - rPeri) / rPeri < 0.02, `peri ${Math.min(...rs)} vs ${rPeri}`);
  assert.ok(Math.abs(Math.max(...rs) - r0) / r0 < 0.005);
  // energy / momentum from successive positions (finite difference velocity)
  const Es = [], Hs = [];
  for (let i = 1; i < p.length - 1; i++) {
    const dt = p[i + 1][2] - p[i - 1][2];
    const vx = (p[i + 1][0] - p[i - 1][0]) / dt, vy = (p[i + 1][1] - p[i - 1][1]) / dt;
    const x = p[i][0] - 200, y = p[i][1] - 200;
    Es.push(0.5 * (vx * vx + vy * vy) - gm / Math.hypot(x, y)); Hs.push(x * vy - y * vx);
  }
  const rel = (arr) => (Math.max(...arr) - Math.min(...arr)) / Math.abs(arr[0]);
  assert.ok(rel(Es) < 0.01, 'energy drift ' + rel(Es));
  assert.ok(rel(Hs) < 1e-4, 'angular momentum drift ' + rel(Hs));
});

test('moons move on their analytic circles with Kepler angular speed', () => {
  const L = { ...kepler(100), moons: [{ well: 0, a: 15, phase: 0.3, gm: 5, r: 1 }] };
  const period = 2 * Math.PI * Math.sqrt(15 ** 3 / 100);
  const b0 = bodiesAt(L, 0)[1], bP = bodiesAt(L, period)[1], bH = bodiesAt(L, period / 2)[1];
  assert.ok(Math.hypot(b0.x - bP.x, b0.y - bP.y) < 1e-9);
  assert.ok(Math.abs(Math.hypot(bH.x - 200, bH.y - 200) - 15) < 1e-9);
  assert.ok(Math.abs((bH.x - 200) + (b0.x - 200)) < 1e-9);          // half a period = opposite side
});

test('acceleration is inverse-square and points at the body', () => {
  const L = kepler(100);
  const [ax, ay] = accel(L, 200, 220, 0);
  assert.ok(Math.abs(ax) < 1e-12 && Math.abs(ay + 100 / 400) < 1e-12);
  const [, ay2] = accel(L, 200, 240, 0);
  assert.ok(Math.abs(ay2 / ay - 0.25) < 1e-12);
});

test('level generation is deterministic and every level has a verified solution', () => {
  for (let n = 1; n <= 30; n++) {
    const a = generateLevel(n), b = generateLevel(n);
    assert.deepEqual(a, b, 'level ' + n + ' not deterministic');
    const r = simulate(a, a.solution.angle, a.solution.speed);
    assert.equal(r.result, 'hit', 'level ' + n + ' stored solution fails: ' + r.result);
    // the straight shot at the target must not already win
    const dir = Math.atan2(a.target.y - a.start.y, a.target.x - a.start.x);
    for (let sp = SPEED_MIN; sp <= SPEED_MAX; sp += 1.3) assert.notEqual(simulate(a, dir, sp).result, 'hit', 'level ' + n + ' trivial at speed ' + sp);
    assert.ok(a.difficulty > 0 && a.difficulty < 0.05);
  }
});

test('bodies are separated from the launch dot and the target (no unfair starts)', () => {
  for (let n = 1; n <= 30; n++) {
    const L = generateLevel(n);
    for (const b of bodiesAt(L, 0)) {
      assert.ok(Math.hypot(b.x - L.start.x, b.y - L.start.y) > b.r + 10, `level ${n} body too close to start`);
    }
  }
});

test('ORACLE: independent RK4 (dt 0.01) agrees on trajectories and outcomes for 120 random shots', () => {
  const rng = mulberry32(2024);
  const cases = [];
  for (let i = 0; i < 120; i++) {
    const level = generateLevel(1 + Math.floor(rng() * 25));
    cases.push({ level, angle: (rng() - 0.5) * 2 * Math.PI, speed: SPEED_MIN + rng() * (SPEED_MAX - SPEED_MIN) });
  }
  const ref = oracle(cases);
  let compared = 0, agree = 0, ambiguous = 0;
  for (let i = 0; i < cases.length; i++) {
    const { level, angle, speed } = cases[i];
    const mine = simulate(level, angle, speed);
    const theirs = ref[i];
    // snapshot positions while both are still flying (before any close encounter they should be near-identical)
    for (const s of [1, 2, 3]) {
      if (theirs.snaps[s] && mine.t >= s) {
        const p = simulate({ ...level, tmax: s }, angle, speed);
        compared++;
        assert.ok(Math.hypot(p.x - theirs.snaps[s][0], p.y - theirs.snaps[s][1]) < 0.15, `case ${i} t=${s}`);
      }
    }
    // outcome: allow disagreement only when the shot grazes something (min distance to target within 0.3 of the ring)
    // or the outcome flips between crash/lost close to a boundary; count those.
    if (mine.result === theirs.result) agree++;
    else {
      ambiguous++;
      assert.ok(Math.abs(mine.minTarget - level.target.r) < 0.6 || Math.abs(theirs.min - level.target.r) < 0.6 || mine.result === 'crash' || theirs.result === 'crash' || mine.result === 'lost' || theirs.result === 'lost', `case ${i}: ${mine.result} vs ${theirs.result}`);
    }
  }
  assert.ok(compared > 100, 'compared ' + compared);
  assert.ok(agree >= 112, `agree ${agree}/120 (ambiguous ${ambiguous})`);
  console.log(`  oracle: ${agree}/120 outcomes equal, ${compared} position checks`);
});

test('ORACLE: every solution found by the solver is also a hit in the independent integrator (real target size)', () => {
  const cases = [];
  for (let n = 1; n <= 20; n++) {
    const level = generateLevel(n);
    const { sols } = findSolutions(level, { nAngles: 180, nSpeeds: 13 });
    for (const s of sols.slice(0, 3)) cases.push({ level, angle: s.angle, speed: s.speed });
  }
  assert.ok(cases.length >= 30, 'cases ' + cases.length);
  const ref = oracle(cases);
  const bad = ref.filter((r) => r.result !== 'hit').length;
  assert.equal(bad, 0, `${bad}/${cases.length} solver solutions fail in the oracle`);
  console.log(`  oracle: ${cases.length} solver solutions all hit`);
});

test('ORACLE (negative control): a solution aimed 3 degrees off no longer reliably hits, and the oracle says so too', () => {
  const level = generateLevel(3);
  const s = level.solution;
  const off = (d) => ({ level, angle: s.angle + d * Math.PI / 180, speed: s.speed });
  const ds = [-6, -3, 3, 6];
  const ref = oracle(ds.map(off));
  const mine = ds.map((d) => simulate(level, s.angle + d * Math.PI / 180, s.speed).result);
  assert.deepEqual(ref.map((r) => r.result === 'hit'), mine.map((m) => m === 'hit'));
  assert.ok(mine.some((m) => m !== 'hit'), 'every offset still hit, so the test cannot fail');
});

test('simulate: outcomes are classified (hit, crash, lost, timeout)', () => {
  const L = kepler(100);
  assert.equal(simulate(L, -Math.PI / 2, 2).result, 'crash');                     // falls into the well
  assert.equal(simulate({ ...L, pad: 5 }, 0, 30).result, 'lost');                  // leaves the board
  assert.equal(simulate({ ...L, tmax: 0.5 }, 0, 4).result, 'timeout');
  const T = { ...L, wells: [{ x: 200, y: 100, gm: 0.0001, r: 0.5 }], target: { x: 260, y: 220, r: 3 } };
  assert.equal(simulate(T, 0, 10).result, 'hit');
});

test('ranges: speed limits and hit margin are what the page assumes', () => {
  assert.equal(SPEED_MIN, 4); assert.equal(SPEED_MAX, 36); assert.equal(HIT_MARGIN, 0.8); assert.equal(DT, 0.02);
});

test('energy helper: conserved within 1% along a long bound orbit', () => {
  const L = kepler(100), v = 0.8 * Math.sqrt(100 / 20);
  const r = run(L, 0, v, 120).path;
  const es = [];
  for (let i = 1; i < r.length - 1; i += 25) {
    const dt = r[i + 1][2] - r[i - 1][2];
    es.push(energy(L, r[i][0], r[i][1], (r[i + 1][0] - r[i - 1][0]) / dt, (r[i + 1][1] - r[i - 1][1]) / dt, r[i][2]));
  }
  assert.ok((Math.max(...es) - Math.min(...es)) / Math.abs(es[0]) < 0.01);
});

test('straightShotWins detects a trivial level (and the check can fail)', () => {
  const open = { ...kepler(0.0001), start: { x: 20, y: 200 }, target: { x: 150, y: 200, r: 4 }, bounds: { w: 160, h: 400 }, pad: 20 };
  assert.equal(straightShotWins(open), true);
  const blocked = { ...open, wells: [{ x: 85, y: 200, gm: 0.0001, r: 8 }] };
  assert.equal(straightShotWins(blocked), false);
});
