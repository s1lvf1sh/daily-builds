// Curie Dish engine: the 2-D Ising model on an L x L periodic square lattice, J = 1, k_B = 1.
// Spins are +1 / -1 in an Int8Array, index = y * L + x.
export const TC = 2 / Math.log(1 + Math.SQRT2); // Onsager's critical temperature, 2.26918...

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

export function makeLattice(L, fill = 1) { return new Int8Array(L * L).fill(fill); }
export function randomLattice(L, rng) { const s = new Int8Array(L * L); for (let i = 0; i < s.length; i++) s[i] = rng() < 0.5 ? 1 : -1; return s; }

// sum of the four neighbours of site (x, y)
export function nbrSum(s, L, x, y) {
  const xm = x === 0 ? L - 1 : x - 1, xp = x === L - 1 ? 0 : x + 1;
  const ym = y === 0 ? L - 1 : y - 1, yp = y === L - 1 ? 0 : y + 1;
  return s[y * L + xm] + s[y * L + xp] + s[ym * L + x] + s[yp * L + x];
}

// total energy E = -sum over bonds s_i s_j - h sum s_i. Each bond is counted once (right and down neighbours).
export function energy(s, L, h = 0) {
  let e = 0, m = 0;
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const v = s[y * L + x];
    e -= v * (s[y * L + (x === L - 1 ? 0 : x + 1)] + s[(y === L - 1 ? 0 : y + 1) * L + x]);
    m += v;
  }
  return e - h * m;
}
export const magnetization = (s) => { let m = 0; for (let i = 0; i < s.length; i++) m += s[i]; return m / s.length; };

// One Metropolis sweep = L*L attempted flips at random sites. Returns the number of accepted flips.
export function sweep(s, L, T, h, rng) {
  const n = L * L;
  let acc = 0;
  // exp(-dE/T) for dE in {4, 8} (+/- field term) is recomputed per attempt; tables would hide the field.
  for (let k = 0; k < n; k++) {
    const i = Math.floor(rng() * n), x = i % L, y = (i - x) / L;
    const dE = 2 * s[i] * (nbrSum(s, L, x, y) + h);
    if (dE <= 0 || (T > 0 && rng() < Math.exp(-dE / T))) { s[i] = -s[i]; acc++; }
  }
  return acc;
}

// ---- exact results ----
// Complete elliptic integral of the first kind, K(k), by the arithmetic-geometric mean.
export function ellipticK(k) {
  let a = 1, b = Math.sqrt(1 - k * k);
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15; i++) { const t = (a + b) / 2; b = Math.sqrt(a * b); a = t; }
  return Math.PI / (2 * a);
}
// Onsager's spontaneous magnetisation per spin of the infinite lattice (0 at and above Tc).
export function onsagerM(T) {
  if (T >= TC) return 0;
  if (T <= 0) return 1;
  return Math.pow(1 - Math.pow(Math.sinh(2 / T), -4), 1 / 8);
}
// Onsager's internal energy per spin of the infinite lattice at zero field.
export function onsagerE(T) {
  if (T <= 0) return -2;
  const b = 1 / T, s2 = Math.sinh(2 * b), c2 = Math.cosh(2 * b), th = Math.tanh(2 * b);
  const k = 2 * s2 / (c2 * c2);
  const kk = ellipticK(Math.min(k, 1 - 1e-15));
  return -(c2 / s2) * (1 + (2 / Math.PI) * (2 * th * th - 1) * kk);
}

// Exact thermal averages on a small lattice (L <= 4) by summing every state: 2^(L*L) of them.
export function exactSmall(L, T, h = 0) {
  if (L > 4) throw new Error('exact enumeration only for L <= 4');
  const n = L * L, s = new Int8Array(n);
  let Z = 0, E1 = 0, M1 = 0, Ma = 0, E2 = 0, M2 = 0;
  // shift energies by the ground energy so exp() stays in range
  const e0 = -2 * n - Math.abs(h) * n;
  for (let st = 0; st < (1 << n); st++) {
    for (let i = 0; i < n; i++) s[i] = (st >> i) & 1 ? 1 : -1;
    const E = energy(s, L, h), m = magnetization(s);
    const w = Math.exp(-(E - e0) / T);
    Z += w; E1 += w * E; E2 += w * E * E; M1 += w * m; Ma += w * Math.abs(m); M2 += w * m * m;
  }
  const e = E1 / Z / n;
  return { e, m: M1 / Z, absM: Ma / Z, m2: M2 / Z, cv: (E2 / Z - (E1 / Z) ** 2) / (T * T * n) };
}

// ---- helpers for the page ----
export function preset(name, L, rng) {
  const s = new Int8Array(L * L);
  for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) {
    const i = y * L + x;
    if (name === 'hot') s[i] = rng() < 0.5 ? 1 : -1;
    else if (name === 'up') s[i] = 1;
    else if (name === 'down') s[i] = -1;
    else if (name === 'stripes') s[i] = Math.floor(x / (L / 4)) % 2 === 0 ? 1 : -1;
    else if (name === 'checker') s[i] = (x + y) % 2 === 0 ? 1 : -1;
    else if (name === 'disc') { const dx = x - L / 2 + 0.5, dy = y - L / 2 + 0.5; s[i] = dx * dx + dy * dy < (L * L) / 9 ? -1 : 1; }
    else throw new Error('unknown preset ' + name);
  }
  return s;
}
// paint a round brush: mode 'up', 'down' or 'heat' (random spins). Wraps around the edges. Returns sites changed.
export function paint(s, L, cx, cy, r, mode, rng) {
  let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (dx * dx + dy * dy > r * r + r) continue;
    const x = ((cx + dx) % L + L) % L, y = ((cy + dy) % L + L) % L, i = y * L + x;
    const v = mode === 'up' ? 1 : mode === 'down' ? -1 : rng() < 0.5 ? 1 : -1;
    if (s[i] !== v) { s[i] = v; n++; }
  }
  return n;
}
// Mean over a measuring run: equilibrate then average |m|, e, m. Used by the page's traces and by tests.
export function measure(s, L, T, h, rng, burn, samples) {
  for (let i = 0; i < burn; i++) sweep(s, L, T, h, rng);
  let am = 0, mm = 0, ee = 0;
  for (let i = 0; i < samples; i++) {
    sweep(s, L, T, h, rng);
    const m = magnetization(s);
    am += Math.abs(m); mm += m; ee += energy(s, L, h) / (L * L);
  }
  return { absM: am / samples, m: mm / samples, e: ee / samples };
}
