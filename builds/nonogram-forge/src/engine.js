// Nonogram Forge engine: clues, a line solver, a solution counter, a generator and a repair search.
// Cell states in a solver grid: -1 unknown, 0 empty, 1 filled.

export function runs(line) {
  const out = [];
  let r = 0;
  for (const v of line) {
    if (v === 1) r++;
    else if (r) { out.push(r); r = 0; }
  }
  if (r) out.push(r);
  return out;
}

export function cluesOf(grid) {
  const h = grid.length, w = h ? grid[0].length : 0;
  const rows = grid.map(runs);
  const cols = [];
  for (let x = 0; x < w; x++) cols.push(runs(grid.map(r => r[x])));
  return { rows, cols };
}

// Which values can each cell take, over all arrangements of `clue` consistent with `line`?
// Returns null on contradiction, else a new line with every forced cell filled in.
export function solveLine(clue, line) {
  const n = line.length, m = clue.length;
  // ok[i][j]: cells i.. can hold blocks j.. (cell i may start a block)
  const ok = Array.from({ length: n + 2 }, () => new Uint8Array(m + 2));
  ok[n][m] = 1;
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m; j >= 0; j--) {
      let v = 0;
      if (line[i] !== 1 && ok[i + 1][j]) v = 1;
      if (!v && j < m) {
        const b = clue[j];
        if (i + b <= n) {
          let free = true;
          for (let k = i; k < i + b; k++) if (line[k] === 0) { free = false; break; }
          if (free) {
            if (i + b === n) v = ok[n][j + 1];
            else if (line[i + b] !== 1) v = ok[i + b + 1][j + 1];
          }
        }
      }
      ok[i][j] = v;
    }
  }
  if (!ok[0][0]) return null;
  const reach = Array.from({ length: n + 2 }, () => new Uint8Array(m + 2));
  reach[0][0] = 1;
  const can0 = new Uint8Array(n), can1 = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= m; j++) {
      if (!reach[i][j]) continue;
      if (line[i] !== 1 && ok[i + 1][j]) { reach[i + 1][j] = 1; can0[i] = 1; }
      if (j < m) {
        const b = clue[j];
        if (i + b <= n) {
          let free = true;
          for (let k = i; k < i + b; k++) if (line[k] === 0) { free = false; break; }
          if (free) {
            let good = false, next = -1;
            if (i + b === n) { good = !!ok[n][j + 1]; next = n; }
            else if (line[i + b] !== 1) { good = !!ok[i + b + 1][j + 1]; next = i + b + 1; }
            if (good) {
              for (let k = i; k < i + b; k++) can1[k] = 1;
              if (i + b < n) can0[i + b] = 1;
              reach[next][j + 1] = 1;
            }
          }
        }
      }
    }
  }
  const out = new Array(n);
  for (let i = 0; i < n; i++) {
    if (can0[i] && can1[i]) out[i] = -1;
    else if (can1[i]) out[i] = 1;
    else if (can0[i]) out[i] = 0;
    else return null;
  }
  return out;
}

// Repeat line solving over rows and columns until nothing changes.
// Returns { grid, ok, passes } where ok=false means a contradiction.
export function propagate(clues, start) {
  const h = clues.rows.length, w = clues.cols.length;
  const g = start ? start.map(r => r.slice()) : Array.from({ length: h }, () => new Array(w).fill(-1));
  let passes = 0, changed = true;
  while (changed) {
    changed = false;
    let any = false;
    for (let y = 0; y < h; y++) {
      const res = solveLine(clues.rows[y], g[y]);
      if (!res) return { grid: g, ok: false, passes };
      for (let x = 0; x < w; x++) if (res[x] !== g[y][x]) { g[y][x] = res[x]; changed = true; any = true; }
    }
    for (let x = 0; x < w; x++) {
      const col = g.map(r => r[x]);
      const res = solveLine(clues.cols[x], col);
      if (!res) return { grid: g, ok: false, passes };
      for (let y = 0; y < h; y++) if (res[y] !== g[y][x]) { g[y][x] = res[y]; changed = true; any = true; }
    }
    if (any) passes++;
  }
  return { grid: g, ok: true, passes };
}

const unknownCount = g => g.reduce((s, r) => s + r.filter(v => v === -1).length, 0);

// Count solutions up to `limit` by propagation plus branching. Returns
// { count, capped, solution, byLogic, passes, nodes }.
// byLogic: line logic alone fixes every cell (so no guessing is ever needed).
export function analyse(clues, limit = 2, nodeLimit = 200000) {
  const first = propagate(clues);
  const res = { count: 0, capped: false, solution: null, byLogic: false, passes: first.passes, nodes: 0, truncated: false };
  if (first.ok && unknownCount(first.grid) === 0) {
    res.count = 1; res.solution = first.grid; res.byLogic = true; return res;
  }
  function rec(g) {
    if (res.count >= limit) { res.capped = true; return; }
    if (++res.nodes > nodeLimit) { res.truncated = true; return; }
    const p = propagate(clues, g);
    if (!p.ok) return;
    const s = p.grid;
    // pick the unknown cell in the most constrained line (fewest unknowns)
    let best = null, bestScore = 1e9;
    for (let y = 0; y < s.length; y++) for (let x = 0; x < s[0].length; x++) {
      if (s[y][x] !== -1) continue;
      let u = 0;
      for (let k = 0; k < s[0].length; k++) if (s[y][k] === -1) u++;
      for (let k = 0; k < s.length; k++) if (s[k][x] === -1) u++;
      if (u < bestScore) { bestScore = u; best = [y, x]; }
    }
    if (!best) {
      res.count++;
      if (!res.solution) res.solution = s.map(r => r.slice());
      return;
    }
    for (const v of [1, 0]) {
      const t = s.map(r => r.slice());
      t[best[0]][best[1]] = v;
      rec(t);
      if (res.count >= limit || res.truncated) return;
    }
  }
  if (first.ok) rec(first.grid);
  return res;
}

// ---------- seeded randomness ----------
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

function blob(rand, w, h, density, mirror) {
  let g = Array.from({ length: h }, () => Array.from({ length: w }, () => (rand() < density ? 1 : 0)));
  for (let pass = 0; pass < 2; pass++) {
    g = g.map((row, y) => row.map((v, x) => {
      let s = v, c = 1;
      for (const [dy, dx] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const yy = y + dy, xx = x + dx;
        if (yy >= 0 && yy < h && xx >= 0 && xx < w) { s += g[yy][xx]; c++; }
      }
      return s * 2 > c ? 1 : s * 2 < c ? 0 : v;
    }));
  }
  if (mirror) for (let y = 0; y < h; y++) for (let x = 0; x < Math.floor(w / 2); x++) g[y][w - 1 - x] = g[y][x];
  return g;
}

// A puzzle whose solution is unique and found by line logic alone (no guessing).
export function generate(seed, w, h, tries = 400) {
  const rand = rng(seed);
  for (let t = 0; t < tries; t++) {
    const density = 0.42 + rand() * 0.16;
    const grid = blob(rand, w, h, density, rand() < 0.4);
    const fill = grid.flat().reduce((a, b) => a + b, 0);
    if (fill < w * h * 0.35 || fill > w * h * 0.65) continue;
    // keep pictures with some texture: at most one solid row and one solid column
    if (grid.filter(r => r.every(v => v)).length > 1) continue;
    if (grid[0].filter((_, x) => grid.every(r => r[x])).length > 1) continue;
    if (grid.some(r => !r.some(v => v)) || grid[0].some((_, x) => !grid.some(r => r[x]))) continue;
    const a = analyse(cluesOf(grid), 2);
    if (a.byLogic) return { grid, tries: t + 1 };
  }
  return null;
}

// One logically forced cell the player has not got right yet, or null.
// `player`: 1 filled, 0 crossed, -1 blank (crosses are only the player's notes).
export function hint(clues, player) {
  const p = propagate(clues);
  if (!p.ok) return null;
  const h = clues.rows.length, w = clues.cols.length;
  let best = null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const want = p.grid[y][x];
    if (want === -1) continue;
    const have = player[y][x];
    if (have === want) continue;
    if (have === 0 && want === 1 || have === 1 && want === 0 || have === -1) {
      // prefer cells in the line with the fewest remaining unknowns
      let u = 0;
      for (let k = 0; k < w; k++) if (p.grid[y][k] === -1) u++;
      const score = have !== -1 ? -1 : u;
      if (best === null || score < best.score) best = { y, x, value: want, score };
    }
  }
  return best;
}

// Does the player's filled set satisfy every clue? (Any grid that does is a win.)
export function satisfies(clues, player) {
  const grid = player.map(r => r.map(v => (v === 1 ? 1 : 0)));
  const c = cluesOf(grid);
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  return c.rows.every((r, i) => same(r, clues.rows[i])) && c.cols.every((r, i) => same(r, clues.cols[i]));
}

// Mistakes: filled cells that are empty in every solution, crossed cells that are filled in
// every solution. Needs the set of solutions (up to a few); here we use forced cells only.
export function wrongCells(clues, player) {
  const p = propagate(clues);
  const bad = [];
  if (!p.ok) return bad;
  for (let y = 0; y < player.length; y++) for (let x = 0; x < player[0].length; x++) {
    const f = p.grid[y][x];
    if (f === -1) continue;
    if (player[y][x] === 1 && f === 0) bad.push([y, x]);
    if (player[y][x] === 0 && f === 1) bad.push([y, x]);
  }
  return bad;
}

// Smallest-looking edit that turns a drawing into a puzzle solvable by logic: greedy search
// over single-cell flips, scoring by solution count then by cells left unknown.
// Returns { grid, flips, byLogic }.
export function repair(grid, maxFlips = 6) {
  let cur = grid.map(r => r.slice());
  const flips = [];
  const score = g => {
    const c = cluesOf(g);
    if (g.every(r => !r.some(v => v)) ) return [1e9, 1e9];
    const a = analyse(c, 3, 3000);
    if (a.byLogic) return [0, 0];
    const p = propagate(c);
    return [a.count === 0 ? 3 : a.count, unknownCount(p.grid)];
  };
  let s = score(cur);
  for (let n = 0; n < maxFlips && s[0] !== 0; n++) {
    let bestG = null, bestS = s, bestPos = null;
    for (let y = 0; y < cur.length; y++) for (let x = 0; x < cur[0].length; x++) {
      cur[y][x] ^= 1;
      const t = score(cur);
      cur[y][x] ^= 1;
      if (t[0] < bestS[0] || (t[0] === bestS[0] && t[1] < bestS[1])) { bestS = t; bestPos = [y, x]; }
    }
    if (!bestPos) break;
    cur[bestPos[0]][bestPos[1]] ^= 1;
    flips.push(bestPos);
    s = bestS;
  }
  return { grid: cur, flips, byLogic: s[0] === 0 };
}

// ---------- share codec: grid <-> short text ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const MAX_SIDE = 25;
export function encodeGrid(grid) {
  const h = grid.length, w = grid[0].length;
  const bits = grid.flat();
  let s = B64[w] + B64[h];
  for (let i = 0; i < bits.length; i += 6) {
    let v = 0;
    for (let k = 0; k < 6; k++) v = (v << 1) | (bits[i + k] || 0);
    s += B64[v];
  }
  return s;
}
export function decodeGrid(s) {
  if (typeof s !== 'string' || s.length < 3) return null;
  const w = B64.indexOf(s[0]), h = B64.indexOf(s[1]);
  if (w < 1 || h < 1 || w > MAX_SIDE || h > MAX_SIDE) return null;
  const need = Math.ceil((w * h) / 6);
  if (s.length !== 2 + need) return null;
  const bits = [];
  for (let i = 0; i < need; i++) {
    const v = B64.indexOf(s[2 + i]);
    if (v < 0) return null;
    for (let k = 5; k >= 0; k--) bits.push((v >> k) & 1);
  }
  const grid = [];
  for (let y = 0; y < h; y++) grid.push(bits.slice(y * w, y * w + w));
  return grid;
}
