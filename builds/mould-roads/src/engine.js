// Mould Roads engine: the Tero/Bonifaci adaptive-network model of slime mould on a jittered triangular lattice.
// Each step sends one unit of current from a source town to a sink town through conductances D (edge e has
// conductance D_e / length_e), then updates D_e += dt * (|Q_e|^gamma - D_e). With gamma = 1 and one pair the network
// provably converges to the shortest path. Works in the browser (window.MouldRoads) and Node (require).
(function (root) {
  'use strict';
  const FLOOR = 1e-6;

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---- lattice: W columns, H rows, odd rows shifted half a step; each node joins its 6 neighbours.
  function buildGraph(W, H, seed, jitter) {
    if (jitter == null) jitter = 0.28;
    const rnd = mulberry32(seed >>> 0);
    const n = W * H, x = new Float64Array(n), y = new Float64Array(n);
    const S3 = Math.sqrt(3) / 2;
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = r * W + c;
      x[i] = c + (r & 1) * 0.5 + (rnd() - 0.5) * 2 * jitter;
      y[i] = r * S3 + (rnd() - 0.5) * 2 * jitter * S3;
    }
    const edges = [];
    for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
      const i = r * W + c;
      if (c + 1 < W) edges.push([i, i + 1]);
      if (r + 1 < H) {
        const odd = r & 1;
        const a = c + (odd ? 0 : -1), b = c + (odd ? 1 : 0);
        if (a >= 0 && a < W) edges.push([i, (r + 1) * W + a]);
        if (b >= 0 && b < W && b !== a) edges.push([i, (r + 1) * W + b]);
      }
    }
    const len = new Float64Array(edges.length);
    const inc = Array.from({ length: n }, () => []);
    edges.forEach(([i, j], e) => { len[e] = Math.hypot(x[i] - x[j], y[i] - y[j]); inc[i].push(e); inc[j].push(e); });
    return { W, H, n, x, y, edges, len, inc };
  }

  // ---- simulation state
  function createSim(graph, opts) {
    opts = opts || {};
    const m = graph.edges.length;
    const sim = {
      g: graph, gamma: opts.gamma == null ? 1 : opts.gamma, dt: opts.dt == null ? 0.5 : opts.dt,
      D: new Float64Array(m).fill(1), blocked: new Uint8Array(graph.n), foods: [], k: 0, lastSolve: null,
    };
    return sim;
  }
  const usable = (sim, e) => !sim.blocked[sim.g.edges[e][0]] && !sim.blocked[sim.g.edges[e][1]];
  function resetD(sim) { sim.D.fill(1); sim.k = 0; }

  // ---- connected component of s over usable edges
  function component(sim, s) {
    const g = sim.g, seen = new Uint8Array(g.n), q = [s]; seen[s] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      for (const e of g.inc[i]) {
        if (!usable(sim, e)) continue;
        const j = g.edges[e][0] === i ? g.edges[e][1] : g.edges[e][0];
        if (!seen[j]) { seen[j] = 1; q.push(j); }
      }
    }
    return seen;
  }

  // ---- solve potentials for unit current src -> snk by Jacobi-preconditioned conjugate gradients
  // returns {p, Q (signed flow per edge, 0 on unusable), iters, resid} or null when snk is unreachable
  function solve(sim, src, snk) {
    const g = sim.g, n = g.n, m = g.edges.length;
    if (src === snk || sim.blocked[src] || sim.blocked[snk]) return null;
    const comp = component(sim, src);
    if (!comp[snk]) return null;
    const w = new Float64Array(m);
    for (let e = 0; e < m; e++) w[e] = usable(sim, e) ? Math.max(sim.D[e], FLOOR) / g.len[e] : 0;
    const diag = new Float64Array(n);
    for (let e = 0; e < m; e++) { diag[g.edges[e][0]] += w[e]; diag[g.edges[e][1]] += w[e]; }
    const apply = (v, out) => {
      for (let i = 0; i < n; i++) out[i] = diag[i] * v[i];
      for (let e = 0; e < m; e++) {
        const a = g.edges[e][0], b = g.edges[e][1];
        out[a] -= w[e] * v[b]; out[b] -= w[e] * v[a];
      }
    };
    const b = new Float64Array(n); b[src] = 1; b[snk] = -1;
    const p = new Float64Array(n), r = Float64Array.from(b), z = new Float64Array(n), d = new Float64Array(n), Ad = new Float64Array(n);
    const pre = (i) => (comp[i] && diag[i] > 0 ? 1 / diag[i] : 0);
    for (let i = 0; i < n; i++) { z[i] = r[i] * pre(i); d[i] = z[i]; }
    let rz = 0; for (let i = 0; i < n; i++) rz += r[i] * z[i];
    let iters = 0, resid = 1;
    const maxIt = 6 * n;
    while (iters < maxIt) {
      apply(d, Ad);
      let dAd = 0; for (let i = 0; i < n; i++) dAd += d[i] * Ad[i];
      if (!(dAd > 0)) break;
      const al = rz / dAd;
      let rr = 0;
      for (let i = 0; i < n; i++) { p[i] += al * d[i]; r[i] -= al * Ad[i]; rr += r[i] * r[i]; }
      iters++; resid = Math.sqrt(rr);
      if (resid < 1e-13) break;
      let rz2 = 0; for (let i = 0; i < n; i++) { z[i] = r[i] * pre(i); rz2 += r[i] * z[i]; }
      const be = rz2 / rz; rz = rz2;
      for (let i = 0; i < n; i++) d[i] = z[i] + be * d[i];
    }
    const Q = new Float64Array(m);
    for (let e = 0; e < m; e++) if (w[e]) Q[e] = w[e] * (p[g.edges[e][0]] - p[g.edges[e][1]]);
    return { p, Q, iters, resid };
  }

  // ---- one update for one pair; returns largest change in D (or -1 if the pair is unreachable)
  function stepPair(sim, src, snk) {
    const s = solve(sim, src, snk);
    sim.lastSolve = s;
    if (!s) return -1;
    const m = sim.D.length; let ch = 0;
    for (let e = 0; e < m; e++) {
      if (!usable(sim, e)) { sim.D[e] = 0; continue; }
      const f = sim.gamma === 1 ? Math.abs(s.Q[e]) : Math.pow(Math.abs(s.Q[e]), sim.gamma);
      let nd = sim.D[e] + sim.dt * (f - sim.D[e]);
      if (nd < FLOOR) nd = FLOOR;
      ch = Math.max(ch, Math.abs(nd - sim.D[e]));
      sim.D[e] = nd;
    }
    return ch;
  }

  // all unordered pairs of towns in index order; step k uses pair k mod count
  function pairList(foods) {
    const f = foods.slice().sort((a, b) => a - b), out = [];
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) out.push([f[i], f[j]]);
    return out;
  }
  function advance(sim) {
    const ps = pairList(sim.foods);
    if (!ps.length) return -1;
    const [a, b] = ps[sim.k % ps.length];
    sim.k++;
    return stepPair(sim, a, b);
  }

  // ---- reading the network
  function maxD(sim) { let mx = 0; for (let e = 0; e < sim.D.length; e++) if (usable(sim, e) && sim.D[e] > mx) mx = sim.D[e]; return mx; }
  function activeEdges(sim, frac) {
    if (frac == null) frac = 0.03;
    const mx = maxD(sim), out = [];
    for (let e = 0; e < sim.D.length; e++) if (usable(sim, e) && mx > 0 && sim.D[e] >= frac * mx) out.push(e);
    return out;
  }
  function dijkstra(g, n, edgeIds, src) {
    const adj = Array.from({ length: n }, () => []);
    for (const e of edgeIds) { const [a, b] = g.edges[e]; adj[a].push([b, g.len[e]]); adj[b].push([a, g.len[e]]); }
    const dist = new Float64Array(n).fill(Infinity); dist[src] = 0;
    const done = new Uint8Array(n);
    for (;;) {
      let u = -1, best = Infinity;
      for (let i = 0; i < n; i++) if (!done[i] && dist[i] < best) { best = dist[i]; u = i; }
      if (u < 0) break;
      done[u] = 1;
      for (const [v, l] of adj[u]) if (dist[u] + l < dist[v]) dist[v] = dist[u] + l;
    }
    return dist;
  }
  function euclid(g, a, b) { return Math.hypot(g.x[a] - g.x[b], g.y[a] - g.y[b]); }
  function mstLength(g, nodes) {
    if (nodes.length < 2) return 0;
    const inT = new Set([nodes[0]]); let tot = 0;
    while (inT.size < nodes.length) {
      let best = Infinity, pick = -1;
      for (const a of inT) for (const b of nodes) if (!inT.has(b)) { const d = euclid(g, a, b); if (d < best) { best = d; pick = b; } }
      inT.add(pick); tot += best;
    }
    return tot;
  }
  function metrics(sim, frac) {
    const g = sim.g, act = activeEdges(sim, frac);
    let length = 0; for (const e of act) length += g.len[e];
    const foods = sim.foods.slice().sort((a, b) => a - b);
    let pairs = 0, linked = 0, detourSum = 0, detourMax = 0;
    for (let i = 0; i < foods.length; i++) {
      const dist = dijkstra(g, g.n, act, foods[i]);
      for (let j = i + 1; j < foods.length; j++) {
        pairs++;
        if (dist[foods[j]] < Infinity) {
          linked++;
          const dt = dist[foods[j]] / euclid(g, foods[i], foods[j]);
          detourSum += dt; if (dt > detourMax) detourMax = dt;
        }
      }
    }
    const mst = mstLength(g, foods);
    return {
      roads: act.length, length, mst, ratio: mst > 0 ? length / mst : null,
      pairs, linked, meanDetour: linked ? detourSum / linked : null, maxDetour: linked ? detourMax : null,
    };
  }

  // nearest node to a point in lattice units (null if farther than maxDist)
  function nearest(g, px, py, maxDist) {
    let best = -1, bd = Infinity;
    for (let i = 0; i < g.n; i++) { const d = Math.hypot(g.x[i] - px, g.y[i] - py); if (d < bd) { bd = d; best = i; } }
    return bd <= (maxDist == null ? 0.7 : maxDist) ? best : -1;
  }

  const api = { FLOOR, mulberry32, buildGraph, createSim, resetD, solve, stepPair, pairList, advance, component, usable,
    maxD, activeEdges, dijkstra, euclid, mstLength, metrics, nearest };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.MouldRoads = api;
})(typeof window !== 'undefined' ? window : globalThis);
