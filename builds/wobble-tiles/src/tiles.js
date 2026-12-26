// Wobble Tiles engine: build a tile whose edges are paired so copies fit with no gap or overlap.
// Pure functions, no DOM. Units are arbitrary (the page uses about 100 per tile).
export const SEG = 8; // samples per spline segment
export const TYPES = {
  para: { name: 'Parallelogram', pairs: 'opposite edges are copies of each other', counts: [3, 3] },
  hex: { name: 'Hexagon', pairs: 'opposite edges are copies of each other', counts: [3, 3, 3] },
  half: { name: 'Half-turn', pairs: 'each edge is its own mirror through its middle', counts: [2, 2, 2, 2] },
};
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];

// Uniform Catmull-Rom through control points; returns the full polyline including both ends.
export function spline(ctrl) {
  const n = ctrl.length - 1, out = [];
  for (let k = 0; k < n; k++) {
    const p0 = ctrl[Math.max(0, k - 1)], p1 = ctrl[k], p2 = ctrl[k + 1], p3 = ctrl[Math.min(n, k + 2)];
    for (let s = 0; s < SEG; s++) {
      const t = s / SEG, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  out.push([ctrl[n][0], ctrl[n][1]]);
  return out;
}
// Control points of an edge from A to B: baseline points plus offsets.
export function edgeCtrl(A, B, off) {
  const m = off.length, pts = [[A[0], A[1]]];
  for (let k = 0; k < m; k++) { const t = (k + 1) / (m + 1); pts.push([A[0] + (B[0] - A[0]) * t + off[k][0], A[1] + (B[1] - A[1]) * t + off[k][1]]); }
  pts.push([B[0], B[1]]);
  return pts;
}
// Half-turn edges store 2 free offsets; the full 5 are [d0, d1, 0, -d1, -d0] (point symmetry about the middle).
export function expandHalf(free) { return [free[0], free[1], [0, 0], [-free[1][0], -free[1][1]], [-free[0][0], -free[0][1]]]; }

// state = { type, corners, edges }. corners: para/half [u, v]; hex [e1, e2, e3].
export function vertices(st) {
  const [c0, c1, c2] = st.corners, O = [0, 0];
  if (st.type === 'hex') return [O, c0, add(c0, c1), add(add(c0, c1), c2), add(c1, c2), c2];
  return [O, c0, add(c0, c1), c1];
}
export function lattice(st) {
  const [c0, c1, c2] = st.corners;
  if (st.type === 'hex') return [add(c1, c2), add(c0, c1)];
  return [c0, c1];
}
// The sampled outline of the base tile (closed, last point not repeated) and, per edge, the control points used.
export function outline(st) {
  const V = vertices(st), E = st.edges, parts = [];
  const rev = (pl) => pl.slice().reverse();
  if (st.type === 'para') {
    const [P0, P1, P2, P3] = V, B = E[0], L = E[1];
    parts.push(spline(edgeCtrl(P0, P1, B)), spline(edgeCtrl(P1, P2, L)), rev(spline(edgeCtrl(P3, P2, B))), rev(spline(edgeCtrl(P0, P3, L))));
  } else if (st.type === 'hex') {
    const [A, B, C, D, Ee, F] = V;
    parts.push(spline(edgeCtrl(A, B, E[0])), spline(edgeCtrl(B, C, E[1])), spline(edgeCtrl(C, D, E[2])),
      rev(spline(edgeCtrl(Ee, D, E[0]))), rev(spline(edgeCtrl(F, Ee, E[1]))), rev(spline(edgeCtrl(A, F, E[2]))));
  } else {
    for (let k = 0; k < 4; k++) parts.push(spline(edgeCtrl(V[k], V[(k + 1) % 4], expandHalf(E[k]))));
  }
  const pts = [];
  for (const p of parts) for (let i = 0; i < p.length - 1; i++) pts.push(p[i]);
  return pts;
}
export function polygonArea(pts) { let s = 0; for (let i = 0; i < pts.length; i++) s += cross(pts[i], pts[(i + 1) % pts.length]); return s / 2; }
export function cellArea(st) { const [a, b] = lattice(st); return Math.abs(cross(a, b)); }
export function bbox(pts) { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1 }; }

// Proper crossings between non-adjacent segments (touching at an end is not counted). Returns [[i, j], ...].
export function crossings(pts) {
  const n = pts.length, out = [];
  const o = (a, b, c) => Math.sign(cross(sub(b, a), sub(c, a)));
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c = pts[j], d = pts[(j + 1) % n];
      if (o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0) out.push([i, j]);
    }
  }
  return out;
}
export function analyse(st) {
  const pts = outline(st), cell = cellArea(st), area = polygonArea(pts), x = crossings(pts);
  const ok = Math.abs(Math.abs(area) - cell) <= 1e-9 * Math.max(1, cell);
  return { pts, area: Math.abs(area), cell, areaMatchesCell: ok, crossings: x, valid: x.length === 0 && cell > 1e-6 };
}

// Placements of the tile (copies) as SVG matrices [a, b, c, d, e, f], covering a view rectangle.
export function placements(st, view, tileBox) {
  const [a, b] = lattice(st), det = cross(a, b);
  if (Math.abs(det) < 1e-9) return [];
  const co = (p) => [(p[0] * b[1] - p[1] * b[0]) / det, (a[0] * p[1] - a[1] * p[0]) / det]; // lattice coords of a point
  const ext = [[view.x0 - tileBox.x1, view.y0 - tileBox.y1], [view.x1 - tileBox.x0, view.y0 - tileBox.y1], [view.x0 - tileBox.x1, view.y1 - tileBox.y0], [view.x1 - tileBox.x0, view.y1 - tileBox.y0]].map(co);
  const i0 = Math.floor(Math.min(...ext.map((e) => e[0]))) - 1, i1 = Math.ceil(Math.max(...ext.map((e) => e[0]))) + 1;
  const j0 = Math.floor(Math.min(...ext.map((e) => e[1]))) - 1, j1 = Math.ceil(Math.max(...ext.map((e) => e[1]))) + 1;
  const [u, v] = lattice(st), out = [];
  if ((i1 - i0 + 1) * (j1 - j0 + 1) > 4000) return [];
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const tx = i * u[0] + j * v[0], ty = i * u[1] + j * v[1];
    if (st.type === 'half' && ((i + j) % 2 !== 0)) out.push({ i, j, m: [-1, 0, 0, -1, tx + u[0] + v[0], ty + u[1] + v[1]] });
    else out.push({ i, j, m: [1, 0, 0, 1, tx, ty] });
  }
  return out;
}
export function applyM(m, p) { return [m[0] * p[0] + m[2] * p[1] + m[4], m[1] * p[0] + m[3] * p[1] + m[5]]; }
export function matrixStr(m) { return `matrix(${m.map((x) => +x.toFixed(4)).join(' ')})`; }

// Point-in-polygon (even-odd) and the number of copies that contain a point.
export function inside(pts, x, y) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
export function coverage(st, x, y, an = analyse(st)) {
  const box = bbox(an.pts), R = 200, ms = placements(st, { x0: x - 1e-6, y0: y - 1e-6, x1: x + 1e-6, y1: y + 1e-6 }, box);
  let n = 0;
  for (const { m } of ms) {
    const det = m[0] * m[3] - m[1] * m[2], dx = x - m[4], dy = y - m[5];
    const lx = (m[3] * dx - m[2] * dy) / det, ly = (-m[1] * dx + m[0] * dy) / det;
    if (inside(an.pts, lx, ly)) n++;
  }
  return n;
}

// Seeded generator (mulberry32) and a random wobble that keeps the tile valid when it can.
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function baseState(type) {
  const c = type === 'hex' ? [[50, 0], [25, 43.3], [-25, 43.3]] : [[100, 0], [0, 100]];
  const edges = TYPES[type].counts.map((n) => Array.from({ length: n }, () => [0, 0]));
  return { type, corners: c, edges, strokes: [] };
}
export function wobble(type, seed, amount = 1) {
  const st = baseState(type), r = rng(seed);
  const len = type === 'hex' ? 50 : 100;
  for (let tries = 0; tries < 60; tries++) {
    for (const e of st.edges) for (const o of e) { o[0] = (r() - 0.5) * 0.5 * len * amount; o[1] = (r() - 0.5) * 0.5 * len * amount; }
    if (analyse(st).valid) return st;
    amount *= 0.93;
  }
  return baseState(type);
}

// Colour for a copy: a base #rrggbb lightened or darkened by the copy's tint index.
export function tintIndex(mode, i, j) { if (mode === '2') return (((i + j) % 2) + 2) % 2; if (mode === '3') return (((i - j) % 3) + 3) % 3; return 0; }
export function tintColour(hex, idx) {
  const n = parseInt(hex.slice(1), 16), ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const f = [0, 0.28, -0.22][idx] || 0;
  return '#' + ch.map((c) => Math.round(f >= 0 ? c + (255 - c) * f : c * (1 + f)).toString(16).padStart(2, '0')).join('');
}

// SVG text. d path for the base tile; strokes clipped to the tile; one <use> per copy.
export function pathD(pts) { return 'M' + pts.map((p) => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join('L') + 'Z'; }
export function strokeD(s) { return 'M' + s.pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'); }
const esc = (s) => String(s).replace(/[^#\w.-]/g, '');
export function tilingSVG(st, opt) {
  const an = analyse(st), box = bbox(an.pts), [u, v] = lattice(st);
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, span = Math.max(Math.hypot(...u), Math.hypot(...v)) * opt.across;
  const view = { x0: cx - span / 2, y0: cy - span / 2, x1: cx + span / 2, y1: cy + span / 2 };
  const ps = placements(st, view, box).filter(({ m }) => { const bb = bbox([[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]].map((p) => applyM(m, p))); return bb.x1 >= view.x0 && bb.x0 <= view.x1 && bb.y1 >= view.y0 && bb.y0 <= view.y1; });
  const fill = esc(opt.fill), out = esc(opt.outline || '#00000055');
  const body = ps.map(({ i, j, m }) => `<use href="#t" transform="${matrixStr(m)}" fill="${tintColour(fill, tintIndex(opt.tint, i, j))}"/>`).join('');
  const strokes = (st.strokes || []).map((s) => `<path d="${strokeD(s)}" fill="none" stroke="${esc(s.color)}" stroke-width="${+s.width || 3}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.x0.toFixed(2)} ${view.y0.toFixed(2)} ${(view.x1 - view.x0).toFixed(2)} ${(view.y1 - view.y0).toFixed(2)}" width="800" height="800"><defs><clipPath id="c"><path d="${pathD(an.pts)}"/></clipPath><g id="t"><path d="${pathD(an.pts)}" stroke="${out}" stroke-width="0.6" stroke-linejoin="round"/><g clip-path="url(#c)">${strokes}</g></g></defs><rect x="${view.x0.toFixed(2)}" y="${view.y0.toFixed(2)}" width="${(view.x1 - view.x0).toFixed(2)}" height="${(view.y1 - view.y0).toFixed(2)}" fill="#fbf7ee"/>${body}</svg>`;
}
export function tileSVG(st) {
  const an = analyse(st), b = bbox(an.pts), m = 6;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${(b.x0 - m).toFixed(2)} ${(b.y0 - m).toFixed(2)} ${(b.x1 - b.x0 + 2 * m).toFixed(2)} ${(b.y1 - b.y0 + 2 * m).toFixed(2)}"><path d="${pathD(an.pts)}" fill="none" stroke="#000" stroke-width="0.5"/></svg>`;
}

// Share link payload. Numbers are rounded; load() validates everything and falls back to null.
const r1 = (x) => Math.round(x * 10) / 10;
export function encode(st, ui) {
  const o = { t: st.type, c: st.corners.map((p) => p.map(r1)), e: st.edges.map((e) => e.map((p) => p.map(r1))), s: (st.strokes || []).map((s) => ({ k: s.color, w: s.width, p: s.pts.map((p) => p.map(r1)) })), u: ui || {} };
  return btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const num = (x) => typeof x === 'number' && Number.isFinite(x) && Math.abs(x) <= 2000;
const pt = (p) => Array.isArray(p) && p.length === 2 && num(p[0]) && num(p[1]);
export function decode(str) {
  try {
    const o = JSON.parse(atob(String(str).replace(/-/g, '+').replace(/_/g, '/')));
    if (!TYPES[o.t]) return null;
    const cnt = TYPES[o.t].counts, nc = o.t === 'hex' ? 3 : 2;
    if (!Array.isArray(o.c) || o.c.length !== nc || !o.c.every(pt)) return null;
    if (!Array.isArray(o.e) || o.e.length !== cnt.length || !o.e.every((e, k) => Array.isArray(e) && e.length === cnt[k] && e.every(pt))) return null;
    const strokes = (Array.isArray(o.s) ? o.s : []).slice(0, 200).filter((s) => s && /^#[0-9a-f]{6}$/i.test(s.k) && num(s.w) && s.w > 0 && s.w < 50 && Array.isArray(s.p) && s.p.length <= 2000 && s.p.every(pt)).map((s) => ({ color: s.k, width: s.w, pts: s.p }));
    const st = { type: o.t, corners: o.c, edges: o.e, strokes };
    if (cellArea(st) < 1) return null;
    return { st, ui: o.u && typeof o.u === 'object' ? o.u : {} };
  } catch { return null; }
}
