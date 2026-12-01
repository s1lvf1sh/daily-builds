// Three Shadows engine: voxels in an n*n*n cube, three shadows (silhouettes).
// A voxel is index x + n*(y + n*z): x = left-right, y = depth (front to back), z = height.
// top[x,y]   = any voxel in the column over (x,y)    (looking down)
// front[x,z] = any voxel along depth for (x,z)       (looking from the front)
// side[y,z]  = any voxel along x for (y,z)           (looking from the right)

export const idx = (n, x, y, z) => x + n * (y + n * z);

export function shadows(n, vox) {
  const top = new Uint8Array(n * n), front = new Uint8Array(n * n), side = new Uint8Array(n * n);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!vox[idx(n, x, y, z)]) continue;
    top[x + n * y] = 1; front[x + n * z] = 1; side[y + n * z] = 1;
  }
  return { top, front, side };
}

export function sameShadows(a, b) {
  for (const k of ['top', 'front', 'side']) {
    if (a[k].length !== b[k].length) return false;
    for (let i = 0; i < a[k].length; i++) if (a[k][i] !== b[k][i]) return false;
  }
  return true;
}

// Largest figure with these shadows: every cell whose three shadow cells are all lit.
export function maxVoxels(n, t) {
  const out = new Uint8Array(n * n * n);
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++)
    if (t.top[x + n * y] && t.front[x + n * z] && t.side[y + n * z]) out[idx(n, x, y, z)] = 1;
  return out;
}

// Does any figure have these shadows? Yes iff the maximal figure reproduces them.
export function feasible(n, t) { return sameShadows(shadows(n, maxVoxels(n, t)), t); }

// Exact count of figures with exactly these shadows, and the fewest voxels in any of them.
// Depth-first over the cells of the maximal figure, pruning when some lit shadow cell
// can no longer be covered. Stops counting at `limit` solutions (then `capped` is true);
// min is exact while the search finishes, and `exact` says whether it did.
export function solve(n, t, limit = 1e6, nodeLimit = 5e6) {
  const cells = [];
  const mx = maxVoxels(n, t);
  for (let i = 0; i < mx.length; i++) if (mx[i]) cells.push(i);
  const m = cells.length;
  const cover = cells.map(i => {
    const x = i % n, y = ((i / n) | 0) % n, z = (i / (n * n)) | 0;
    return [x + n * y, x + n * z, y + n * z];
  });
  // need[k][s] = how many lit shadow cells remain uncovered; avail[k][s] = undecided cells that could cover.
  const lit = [t.top, t.front, t.side];
  const cnt = [new Int32Array(n * n), new Int32Array(n * n), new Int32Array(n * n)];
  const avail = [new Int32Array(n * n), new Int32Array(n * n), new Int32Array(n * n)];
  for (let c = 0; c < m; c++) for (let k = 0; k < 3; k++) avail[k][cover[c][k]]++;
  let uncovered = 0;
  for (let k = 0; k < 3; k++) for (let s = 0; s < n * n; s++) if (lit[k][s]) uncovered++;
  let count = 0, min = Infinity, nodes = 0, capped = false, exact = true;
  const pick = []; let witness = null;
  const rec = (c, chosen) => {
    if (capped || !exact) return;
    if (++nodes > nodeLimit) { exact = false; return; }
    if (uncovered === 0) {
      // every remaining cell may be in or out freely
      const free = m - c;
      if (chosen < min) { min = chosen; witness = new Uint8Array(n * n * n); for (const ci of pick) witness[cells[ci]] = 1; }
      count += 2 ** free; // free cells keep all shadows (more voxels cannot leave the maximal figure)
      if (count >= limit) { capped = true; }
      return;
    }
    if (c === m) return;
    const [a, b, d] = cover[c];
    // include
    cnt[0][a]++; cnt[1][b]++; cnt[2][d]++;
    avail[0][a]--; avail[1][b]--; avail[2][d]--;
    let u = 0;
    if (cnt[0][a] === 1) u++; if (cnt[1][b] === 1) u++; if (cnt[2][d] === 1) u++;
    uncovered -= u;
    pick.push(c); rec(c + 1, chosen + 1); pick.pop();
    uncovered += u;
    cnt[0][a]--; cnt[1][b]--; cnt[2][d]--;
    // exclude: legal only if each shadow cell still has cover or is already covered
    if ((cnt[0][a] > 0 || avail[0][a] > 0) && (cnt[1][b] > 0 || avail[1][b] > 0) && (cnt[2][d] > 0 || avail[2][d] > 0)) rec(c + 1, chosen);
    avail[0][a]++; avail[1][b]++; avail[2][d]++;
  };
  // Cells with an unlit-impossible shadow are excluded already (maximal figure). Start:
  let ok = true;
  for (let k = 0; k < 3; k++) for (let s = 0; s < n * n; s++) if (lit[k][s] && avail[k][s] === 0) ok = false;
  if (ok) rec(0, 0);
  let minExact = exact && !capped;
  if (ok && !minExact) { // counting stopped early: find the fewest cubes with branch and bound
    const r2 = minimum(n, t, cells, cover, nodeLimit);
    min = r2.min; witness = r2.witness; minExact = r2.exact;
  }
  return { minExact, max: m, min: count ? min : null, count, capped, exact, feasible: ok && count > 0, witness };
}

// Fewest cubes: branch and bound. Each cube covers at most one new cell per shadow, so
// chosen + (largest remaining uncovered count in any one shadow) is a lower bound.
function minimum(n, t, cells, cover, nodeLimit) {
  const m = cells.length, lit = [t.top, t.front, t.side];
  const cnt = [0, 1, 2].map(() => new Int32Array(n * n)), avail = [0, 1, 2].map(() => new Int32Array(n * n));
  for (let c = 0; c < m; c++) for (let k = 0; k < 3; k++) avail[k][cover[c][k]]++;
  const unc = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (let q = 0; q < n * n; q++) if (lit[k][q]) unc[k]++;
  let best = m + 1, witness = null, nodes = 0, exact = true; const pick = [];
  const rec = c => {
    if (!exact) return;
    if (++nodes > nodeLimit) { exact = false; return; }
    const need = Math.max(unc[0], unc[1], unc[2]);
    if (pick.length + need >= best) { if (!(need === 0 && pick.length < best)) return; }
    if (need === 0) { best = pick.length; witness = new Uint8Array(n * n * n); for (const ci of pick) witness[cells[ci]] = 1; return; }
    if (c === m) return;
    const cv = cover[c];
    for (let k = 0; k < 3; k++) { cnt[k][cv[k]]++; avail[k][cv[k]]--; if (cnt[k][cv[k]] === 1) unc[k]--; }
    pick.push(c); rec(c + 1); pick.pop();
    for (let k = 0; k < 3; k++) { if (cnt[k][cv[k]] === 1) unc[k]++; cnt[k][cv[k]]--; }
    if ([0, 1, 2].every(k => cnt[k][cv[k]] > 0 || avail[k][cv[k]] > 0)) rec(c + 1);
    for (let k = 0; k < 3; k++) avail[k][cv[k]]++;
  };
  rec(0);
  return { min: witness ? best : null, witness, exact };
}

// Seeded generator.
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// A puzzle: shadows of a random figure grown from a seed, so at least one solution exists.
export function makePuzzle(n, seed, fill = 0.3) {
  const r = rng(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const vox = new Uint8Array(n * n * n);
    const target = Math.max(n + 1, Math.round(n * n * n * fill));
    let placed = 0;
    vox[idx(n, (r() * n) | 0, (r() * n) | 0, 0)] = 1; placed = 1;
    while (placed < target) {
      const i = (r() * vox.length) | 0;
      if (vox[i]) continue;
      const x = i % n, y = ((i / n) | 0) % n, z = (i / (n * n)) | 0;
      const nb = [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].some(([a, b, c]) => {
        const X = x + a, Y = y + b, Z = z + c;
        return X >= 0 && Y >= 0 && Z >= 0 && X < n && Y < n && Z < n && vox[idx(n, X, Y, Z)];
      });
      if (nb) { vox[i] = 1; placed++; }
    }
    const t = shadows(n, vox);
    const s = solve(n, t, 1e5, 3e6);
    if (s.exact && s.minExact && s.count >= 2) return { n, seed, target: t, info: s, source: vox };
  }
  throw new Error('no puzzle');
}

export function encode(n, t) { // compact text: n, then three n*n bit strings
  return n + '.' + ['top', 'front', 'side'].map(k => Array.from(t[k]).join('')).join('.');
}
export function decode(str) {
  const p = String(str).split('.');
  const n = +p[0];
  if (!(n >= 2 && n <= 6) || p.length !== 4) return null;
  const arr = s => (s.length === n * n && /^[01]+$/.test(s)) ? Uint8Array.from(s, c => +c) : null;
  const top = arr(p[1]), front = arr(p[2]), side = arr(p[3]);
  return top && front && side ? { n, target: { top, front, side } } : null;
}
