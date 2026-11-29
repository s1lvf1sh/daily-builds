// Perihelion engine: a probe moves under gravity from fixed wells and moons on
// circular orbits (moon positions are analytic, so they never drift).
// Integrator: leapfrog (kick-drift-kick), fixed step. No DOM here.

export const DT = 0.02;
export const SPEED_MIN = 4;
export const SPEED_MAX = 36;
export const HIT_MARGIN = 0.8; // the solver only counts hits inside 80% of the target radius

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Positions of every attracting body at time t: [{x, y, gm, r}]
export function bodiesAt(level, t) {
  const out = level.wells.map((w) => ({ x: w.x, y: w.y, gm: w.gm, r: w.r }));
  for (const m of level.moons) {
    const w = level.wells[m.well];
    const omega = Math.sqrt(w.gm / (m.a * m.a * m.a));
    const ang = m.phase + omega * t;
    out.push({ x: w.x + m.a * Math.cos(ang), y: w.y + m.a * Math.sin(ang), gm: m.gm, r: m.r });
  }
  return out;
}

export function accel(level, x, y, t) {
  const eps2 = (level.eps ?? 0) ** 2;
  let ax = 0, ay = 0;
  for (const b of bodiesAt(level, t)) {
    const dx = b.x - x, dy = b.y - y;
    const d2 = dx * dx + dy * dy + eps2;
    const inv = b.gm / (d2 * Math.sqrt(d2));
    ax += dx * inv;
    ay += dy * inv;
  }
  return [ax, ay];
}

export function launchVelocity(angle, speed) {
  return [Math.cos(angle) * speed, Math.sin(angle) * speed];
}

// Fly one shot. Returns {result: 'hit'|'crash'|'lost'|'timeout', t, steps, minTarget, x, y, path?}
// hitScale shrinks the target (1 = the real target).
export function simulate(level, angle, speed, opts = {}) {
  const dt = opts.dt ?? DT;
  const hitScale = opts.hitScale ?? 1;
  const keep = opts.path ? Math.max(1, opts.pathEvery ?? 1) : 0;
  const { w, h } = level.bounds;
  const pad = level.pad ?? 20;
  let x = level.start.x, y = level.start.y;
  let [vx, vy] = launchVelocity(angle, speed);
  let t = 0, steps = 0, minTarget = Infinity;
  const path = keep ? [[x, y, t]] : null;
  const tr = level.target.r * hitScale;
  let [ax, ay] = accel(level, x, y, t);
  const maxSteps = Math.round(level.tmax / dt);
  let result = 'timeout';
  while (steps < maxSteps) {
    vx += 0.5 * dt * ax; vy += 0.5 * dt * ay;
    x += dt * vx; y += dt * vy;
    t += dt; steps++;
    [ax, ay] = accel(level, x, y, t);
    vx += 0.5 * dt * ax; vy += 0.5 * dt * ay;
    if (keep && steps % keep === 0) path.push([x, y, t]);
    const dtg = Math.hypot(x - level.target.x, y - level.target.y);
    if (dtg < minTarget) minTarget = dtg;
    if (dtg <= tr) { result = 'hit'; break; }
    let crashed = false;
    for (const b of bodiesAt(level, t)) {
      if (Math.hypot(x - b.x, y - b.y) <= b.r) { crashed = true; break; }
    }
    if (crashed) { result = 'crash'; break; }
    if (x < -pad || x > w + pad || y < -pad || y > h + pad) { result = 'lost'; break; }
  }
  if (keep && path[path.length - 1][2] !== t) path.push([x, y, t]);
  return { result, t, steps, minTarget, x, y, path };
}

// Scan angles x speeds. Returns every shot that hits inside HIT_MARGIN * radius.
export function findSolutions(level, opts = {}) {
  const nA = opts.nAngles ?? 360;
  const nS = opts.nSpeeds ?? 25;
  const stopAt = opts.stopAt ?? Infinity;
  const sols = [];
  let tried = 0;
  for (let j = 0; j < nS; j++) {
    const speed = SPEED_MIN + ((SPEED_MAX - SPEED_MIN) * j) / (nS - 1);
    for (let i = 0; i < nA; i++) {
      const angle = (2 * Math.PI * i) / nA - Math.PI;
      tried++;
      const r = simulate(level, angle, speed, { hitScale: HIT_MARGIN });
      if (r.result === 'hit') {
        sols.push({ angle, speed, t: r.t });
        if (sols.length >= stopAt) return { sols, tried };
      }
    }
  }
  return { sols, tried };
}

export function straightShotWins(level, nSpeeds = 25) {
  const dir = Math.atan2(level.target.y - level.start.y, level.target.x - level.start.x);
  for (let j = 0; j < nSpeeds; j++) {
    const speed = SPEED_MIN + ((SPEED_MAX - SPEED_MIN) * j) / (nSpeeds - 1);
    if (simulate(level, dir, speed).result === 'hit') return true;
  }
  return false;
}

export function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

// Build level number n (deterministic). Retries internally until the level
// is solvable but not trivial: the straight, gravity-free line to the target
// must be blocked by a body.
export function generateLevel(n, opts = {}) {
  const rng = mulberry32(n * 7919 + 12345);
  const W = 160, H = 100;
  for (let attempt = 0; attempt < 400; attempt++) {
    const nWells = 2 + (rng() < 0.45 ? 1 : 0) + (n > 6 && rng() < 0.4 ? 1 : 0);
    const level = {
      id: n,
      bounds: { w: W, h: H },
      start: { x: 14, y: 15 + rng() * 70 },
      target: { x: 146, y: 15 + rng() * 70, r: 4.5 },
      wells: [], moons: [], eps: 0.4, tmax: 40, pad: 20,
    };
    let ok = true;
    for (let k = 0; k < nWells && ok; k++) {
      let placed = false;
      for (let tries = 0; tries < 40 && !placed; tries++) {
        const w = { x: 40 + rng() * 80, y: 12 + rng() * 76, gm: Math.round(50 + rng() * 150), r: 3 + rng() * 2 };
        if (level.wells.every((o) => dist(o, w) > 28) && dist(w, level.start) > 24 && dist(w, level.target) > 20) {
          level.wells.push(w); placed = true;
        }
      }
      if (!placed) ok = false;
    }
    if (!ok) continue;
    if (rng() < 0.55) {
      const wi = Math.floor(rng() * level.wells.length);
      const w = level.wells[wi];
      level.moons.push({ well: wi, a: 12 + rng() * 8, phase: rng() * 2 * Math.PI, gm: Math.round(8 + rng() * 14), r: 1.6 });
    }
    if (straightShotWins(level)) continue; // not trivial: aiming straight at the ring must fail at every speed
    const { sols, tried } = findSolutions(level, { nAngles: opts.nAngles ?? 360, nSpeeds: opts.nSpeeds ?? 25 });
    if (sols.length < 3) continue; // too fragile to be fun
    level.difficulty = sols.length / tried;
    level.solution = sols[Math.floor(sols.length / 2)];
    level.attempts = attempt + 1;
    return level;
  }
  throw new Error('could not generate level ' + n);
}

// Specific energy and angular momentum about a point, for tests.
export function energy(level, x, y, vx, vy, t) {
  let pot = 0;
  const eps2 = (level.eps ?? 0) ** 2;
  for (const b of bodiesAt(level, t)) pot -= b.gm / Math.sqrt((x - b.x) ** 2 + (y - b.y) ** 2 + eps2);
  return 0.5 * (vx * vx + vy * vy) + pot;
}
