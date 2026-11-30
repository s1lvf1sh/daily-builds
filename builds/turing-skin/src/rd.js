// Gray-Scott reaction-diffusion on a torus. Pure functions, no DOM.
//   du/dt = Du * lap(u) - u v^2 + F (1 - u)
//   dv/dt = Dv * lap(v) + u v^2 - (F + K) v
// Forward Euler, unit grid spacing, five-point Laplacian. Float64 so a
// second implementation in another language can agree digit for digit.

export const DU = 0.16, DV = 0.08, DT = 1;

export const PRESETS = [
  { id: 'spots', name: 'Spots', f: 0.035, k: 0.065, note: 'isolated dots that settle into a loose lattice' },
  { id: 'mitosis', name: 'Cell division', f: 0.0367, k: 0.0649, note: 'spots swell, pinch and split' },
  { id: 'stripes', name: 'Stripes', f: 0.058, k: 0.0615, note: 'bands that branch, bend and fill the dish' },
  { id: 'coral', name: 'Coral', f: 0.0545, k: 0.062, note: 'branching growth that fills the dish' },
  { id: 'maze', name: 'Maze', f: 0.029, k: 0.057, note: 'a labyrinth of winding walls' },
  { id: 'solitons', name: 'Solitons', f: 0.03, k: 0.06, note: 'pulsing dots, some alive, some dying' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createSim(w, h, f, k, du = DU, dv = DV) {
  const n = w * h;
  const s = { w, h, f, k, du, dv, u: new Float64Array(n).fill(1), v: new Float64Array(n), u2: new Float64Array(n), v2: new Float64Array(n), t: 0 };
  return s;
}

export function step(s, count = 1) {
  const { w, h, f, k, du, dv } = s;
  const fk = f + k;
  for (let c = 0; c < count; c++) {
    const { u, v, u2, v2 } = s;
    for (let y = 0; y < h; y++) {
      const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, row = y * w;
      for (let x = 0; x < w; x++) {
        const xl = (x + w - 1) % w, xr = (x + 1) % w, i = row + x;
        const uu = u[i], vv = v[i];
        const lu = u[row + xl] + u[row + xr] + u[yu + x] + u[yd + x] - 4 * uu;
        const lv = v[row + xl] + v[row + xr] + v[yu + x] + v[yd + x] - 4 * vv;
        const r = uu * vv * vv;
        u2[i] = uu + (du * lu - r + f * (1 - uu)) * DT;
        const nv = vv + (dv * lv + r - fk * vv) * DT;
        v2[i] = nv < 1e-30 ? 0 : nv; // flush dying V to zero: denormal floats make the loop 8x slower
      }
    }
    s.u = u2; s.v = v2; s.u2 = u; s.v2 = v;
    s.t++;
  }
}

// Put chemical V on a soft disc (strength 0..1). mode 'add' seeds, 'erase' clears it.
export function brush(s, cx, cy, radius, mode = 'add') {
  const { w, h } = s;
  const r2 = radius * radius;
  const ext = Math.ceil(radius);
  for (let dy = -ext; dy <= ext; dy++) {
    for (let dx = -ext; dx <= ext; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const x = (((Math.round(cx) + dx) % w) + w) % w, y = (((Math.round(cy) + dy) % h) + h) % h, i = y * w + x;
      if (mode === 'add') { s.u[i] = 0.5; s.v[i] = 0.25; } else { s.u[i] = 1; s.v[i] = 0; }
    }
  }
}

export function reset(s) { s.u.fill(1); s.v.fill(0); s.t = 0; }

// A small noisy square in the middle: enough to start a pattern.
export function seedCentre(s, seed = 1, size = 10) {
  const rnd = mulberry32(seed);
  const x0 = (s.w - size) >> 1, y0 = (s.h - size) >> 1;
  for (let y = y0; y < y0 + size; y++) for (let x = x0; x < x0 + size; x++) {
    const i = y * s.w + x;
    s.u[i] = 0.5 + 0.02 * (rnd() - 0.5);
    s.v[i] = 0.25 + 0.02 * (rnd() - 0.5);
  }
}

export function stats(s) {
  let sv = 0, su = 0, cover = 0, vmax = 0;
  for (let i = 0; i < s.v.length; i++) { sv += s.v[i]; su += s.u[i]; if (s.v[i] > 0.15) cover++; if (s.v[i] > vmax) vmax = s.v[i]; }
  const n = s.v.length;
  return { meanV: sv / n, meanU: su / n, cover: cover / n, vmax, finite: Number.isFinite(sv) && Number.isFinite(su) };
}

// Classify what the dish is doing, from numbers only.
export function classify(s) {
  const st = stats(s);
  if (!st.finite) return 'broken';
  if (st.vmax < 0.02) return 'empty';
  if (st.vmax < 0.1) return 'fading';
  if (st.cover > 0.97) return 'flooded';
  return 'patterned';
}

// ---- spectrum: dominant wavelength of V, by an explicit 2D DFT of the row/column sums ----
// Uses the full 2D DFT over wavevectors (m, n) with 0 < |k| <= w/2 and returns the power-weighted peak.
export function powerSpectrum(field, w, h) {
  const out = [];
  const cosX = [], sinX = [], cosY = [], sinY = [];
  for (let m = 0; m <= w / 2; m++) { cosX.push(new Float64Array(w)); sinX.push(new Float64Array(w)); for (let x = 0; x < w; x++) { cosX[m][x] = Math.cos(2 * Math.PI * m * x / w); sinX[m][x] = Math.sin(2 * Math.PI * m * x / w); } }
  for (let n = -h / 2; n <= h / 2; n++) { const idx = n + h / 2; cosY[idx] = new Float64Array(h); sinY[idx] = new Float64Array(h); for (let y = 0; y < h; y++) { cosY[idx][y] = Math.cos(2 * Math.PI * n * y / h); sinY[idx][y] = Math.sin(2 * Math.PI * n * y / h); } }
  let mean = 0; for (let i = 0; i < field.length; i++) mean += field[i]; mean /= field.length;
  // Transform rows first (for each m), then columns.
  const rowRe = [], rowIm = [];
  for (let m = 0; m <= w / 2; m++) {
    const re = new Float64Array(h), im = new Float64Array(h);
    for (let y = 0; y < h; y++) { let a = 0, b = 0; for (let x = 0; x < w; x++) { const val = field[y * w + x] - mean; a += val * cosX[m][x]; b -= val * sinX[m][x]; } re[y] = a; im[y] = b; }
    rowRe.push(re); rowIm.push(im);
  }
  for (let m = 0; m <= w / 2; m++) for (let n = -h / 2; n <= h / 2; n++) {
    if (m === 0 && n <= 0) continue;
    const idx = n + h / 2; let a = 0, b = 0;
    for (let y = 0; y < h; y++) { const c = cosY[idx][y], s2 = -sinY[idx][y]; a += rowRe[m][y] * c - rowIm[m][y] * s2; b += rowRe[m][y] * s2 + rowIm[m][y] * c; }
    out.push({ m, n, power: (a * a + b * b) / (field.length * field.length) });
  }
  return out;
}

// Dominant feature size in cells (wavelength of the strongest Fourier mode), or null if flat or a lone blob (longer than maxLen).
export function dominantWavelength(field, w, h, maxLen = w / 4) {
  const spec = powerSpectrum(field, w, h);
  let best = null;
  for (const p of spec) if (!best || p.power > best.power) best = p;
  if (!best || best.power < 1e-12) return null;
  const kx = best.m / w, ky = best.n / h;
  const len = 1 / Math.hypot(kx, ky);
  return len <= maxLen ? len : null; // a lone blob has no repeat length
}

// ---- linear stability theory (for the independent checks) ----
export function fixedPoints(f, k) {
  const a = f + k, d = f * f - 4 * f * a * a;
  const pts = [{ u: 1, v: 0 }];
  if (d >= 0) for (const sg of [1, -1]) { const v = (f + sg * Math.sqrt(d)) / (2 * a); pts.push({ u: a / v, v }); }
  return pts;
}
export function jacobian(f, k, u, v) { return [[-v * v - f, -2 * u * v], [v * v, 2 * u * v - (f + k)]]; }
// Laplacian eigenvalue (negated) of mode (m, n) for the five-point stencil on a w x h torus.
export function lapEig(m, n, w, h) { return 4 - 2 * Math.cos(2 * Math.PI * m / w) - 2 * Math.cos(2 * Math.PI * n / h); }
// Per-step amplification (largest real eigenvalue of I + dt*(J - D q)); NaN if complex pair (use modulus then).
export function amplification(J, q, du = DU, dv = DV) {
  const a = 1 + DT * (J[0][0] - du * q), b = DT * J[0][1], c = DT * J[1][0], d = 1 + DT * (J[1][1] - dv * q);
  const tr = a + d, det = a * d - b * c, disc = tr * tr / 4 - det;
  return disc >= 0 ? tr / 2 + Math.sqrt(disc) : Math.sqrt(det);
}
