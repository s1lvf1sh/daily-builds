// Projection Fit engine: sphere projections, local distortion, region scoring.
// Pure functions, no DOM. Angles in radians unless a name ends in Deg.
const PI = Math.PI, R2D = 180 / PI, D2R = PI / 180;
export const rad = (d) => d * D2R;
export const deg = (r) => r * R2D;

export function wrap(l) { // to (-PI, PI]
  l = ((l + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
  return l === -PI ? PI : l;
}

// ---- projections: f(lam, phi, p) -> [x, y] or null.  lam is relative to the central meridian.
// p = { phi0, phi1, phi2 } centre latitude and standard parallels (radians).
const mercY = (phi) => Math.log(Math.tan(PI / 4 + phi / 2));

function mollweideTheta(phi) {
  if (Math.abs(phi) >= PI / 2 - 1e-9) return Math.sign(phi) * PI / 2;
  let t = phi;
  for (let i = 0; i < 60; i++) {
    const d = (2 * t + Math.sin(2 * t) - PI * Math.sin(phi)) / (2 + 2 * Math.cos(2 * t));
    t -= d;
    if (Math.abs(d) < 1e-14) break;
  }
  return t;
}

const A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796;

function conic(kind, p) { // returns {n, rho(phi), rho0}
  const { phi0, phi1, phi2 } = p;
  const same = Math.abs(phi1 - phi2) < 1e-9;
  if (kind === 'lcc') {
    const t = (f) => Math.tan(PI / 4 + f / 2);
    const n = same ? Math.sin(phi1) : Math.log(Math.cos(phi1) / Math.cos(phi2)) / Math.log(t(phi2) / t(phi1));
    const F = Math.cos(phi1) * Math.pow(t(phi1), n) / n;
    return { n, rho: (f) => (t(f) <= 1e-9 ? null : F / Math.pow(t(f), n)), rho0: F / Math.pow(t(phi0), n) };
  }
  if (kind === 'albers') {
    const n = (Math.sin(phi1) + Math.sin(phi2)) / 2;
    const C = Math.cos(phi1) ** 2 + 2 * n * Math.sin(phi1);
    return { n, rho: (f) => Math.sqrt(Math.max(0, C - 2 * n * Math.sin(f))) / n, rho0: Math.sqrt(C - 2 * n * Math.sin(phi0)) / n };
  }
  const n = same ? Math.sin(phi1) : (Math.cos(phi1) - Math.cos(phi2)) / (phi2 - phi1);
  const G = Math.cos(phi1) / n + phi1;
  return { n, rho: (f) => G - f, rho0: G - phi0 };
}

function conicProj(kind) {
  return (lam, phi, p) => {
    const c = conic(kind, p);
    if (Math.abs(c.n) < 0.12) return null; // cone too flat: use a cylinder
    const rho = c.rho(phi);
    if (rho === null || !isFinite(rho) || Math.abs(rho) > 20) return null;
    return [rho * Math.sin(c.n * lam), c.rho0 - rho * Math.cos(c.n * lam)];
  };
}

function azimuthal(kind) {
  return (lam, phi, p) => {
    const cosc = Math.sin(p.phi0) * Math.sin(phi) + Math.cos(p.phi0) * Math.cos(phi) * Math.cos(lam);
    if (cosc < -0.985) return null;
    let k;
    if (kind === 'stereo') k = 2 / (1 + cosc);
    else if (kind === 'laea') k = Math.sqrt(2 / (1 + cosc));
    else { const c = Math.acos(Math.min(1, cosc)); k = c < 1e-9 ? 1 : c / Math.sin(c); }
    return [k * Math.cos(phi) * Math.sin(lam),
      k * (Math.cos(p.phi0) * Math.sin(phi) - Math.sin(p.phi0) * Math.cos(phi) * Math.cos(lam))];
  };
}

export const PROJECTIONS = [
  { id: 'equirect', name: 'Equirectangular', family: 'cylindrical', tags: ['equidistant meridians'], f: (l, f) => [l, f] },
  { id: 'mercator', name: 'Mercator', family: 'cylindrical', tags: ['conformal'], f: (l, f) => (Math.abs(f) > rad(85) ? null : [l, mercY(f)]) },
  { id: 'tmerc', name: 'Transverse Mercator', family: 'cylindrical', tags: ['conformal'], f: (l, f) => {
    const pt = Math.asin(Math.cos(f) * Math.sin(l));
    if (Math.abs(pt) > 1.5) return null;
    return [mercY(pt), Math.atan2(Math.sin(f), Math.cos(f) * Math.cos(l))];
  } },
  { id: 'miller', name: 'Miller', family: 'cylindrical', tags: [], f: (l, f) => (Math.abs(f) > rad(85) ? null : [l, 1.25 * mercY(0.8 * f)]) },
  { id: 'gall', name: 'Gall stereographic', family: 'cylindrical', tags: [], f: (l, f) => [l / Math.SQRT2, (1 + Math.SQRT2 / 2) * Math.tan(f / 2)] },
  { id: 'cea', name: 'Lambert cylindrical equal-area', family: 'cylindrical', tags: ['equal-area'], f: (l, f) => [l, Math.sin(f)] },
  { id: 'sinusoidal', name: 'Sinusoidal', family: 'pseudocylindrical', tags: ['equal-area'], f: (l, f) => [l * Math.cos(f), f] },
  { id: 'mollweide', name: 'Mollweide', family: 'pseudocylindrical', tags: ['equal-area'], f: (l, f) => {
    const t = mollweideTheta(f);
    return [(2 * Math.SQRT2 / PI) * l * Math.cos(t), Math.SQRT2 * Math.sin(t)];
  } },
  { id: 'equalearth', name: 'Equal Earth', family: 'pseudocylindrical', tags: ['equal-area'], f: (l, f) => {
    const t = Math.asin(Math.sqrt(3) / 2 * Math.sin(f)), t2 = t * t, t6 = t2 ** 3;
    return [2 * Math.sqrt(3) * l * Math.cos(t) / (3 * (A1 + 3 * A2 * t2 + t6 * (7 * A3 + 9 * A4 * t2))),
      t * (A1 + A2 * t2 + t6 * (A3 + A4 * t2))];
  } },
  { id: 'winkel', name: 'Winkel tripel', family: 'compromise', tags: [], f: (l, f) => {
    const a = Math.acos(Math.cos(f) * Math.cos(l / 2)), s = a < 1e-9 ? 1 : Math.sin(a) / a;
    return [0.5 * (l * (2 / PI) + 2 * Math.cos(f) * Math.sin(l / 2) / s), 0.5 * (f + Math.sin(f) / s)];
  } },
  { id: 'lcc', name: 'Lambert conformal conic', family: 'conic', tags: ['conformal'], f: conicProj('lcc') },
  { id: 'albers', name: 'Albers equal-area conic', family: 'conic', tags: ['equal-area'], f: conicProj('albers') },
  { id: 'eqdconic', name: 'Equidistant conic', family: 'conic', tags: ['equidistant meridians'], f: conicProj('eqd') },
  { id: 'stereo', name: 'Stereographic', family: 'azimuthal', tags: ['conformal'], f: azimuthal('stereo') },
  { id: 'laea', name: 'Lambert azimuthal equal-area', family: 'azimuthal', tags: ['equal-area'], f: azimuthal('laea') },
  { id: 'aeqd', name: 'Azimuthal equidistant', family: 'azimuthal', tags: ['equidistant from centre'], f: azimuthal('aeqd') },
];
export const byId = (id) => PROJECTIONS.find((p) => p.id === id);

// ---- region: { w, s, e, n } degrees. e may be < w for a box crossing the antimeridian.
export function normRegion(r) {
  let { w, s, e, n } = r;
  s = Math.max(-90, Math.min(90, s)); n = Math.max(-90, Math.min(90, n));
  if (s > n) [s, n] = [n, s];
  let span = e - w; // allow e < w: wrap
  span = span <= 0 ? span + 360 : span;
  if (r.e - r.w === 360 || span > 360) span = 360;
  return { w, s, n, span, e: w + span };
}

export function paramsFor(region) {
  const r = normRegion(region);
  const lam0 = rad(r.w + r.span / 2);
  const phi0 = rad((r.s + r.n) / 2);
  const range = r.n - r.s;
  let p1 = rad(r.s + range / 6), p2 = rad(r.n - range / 6);
  if (range < 1e-6) { p1 = p2 = phi0; }
  return { lam0, phi0, phi1: p1, phi2: p2 };
}

// project a lon/lat in degrees
export function project(proj, lonDeg, latDeg, params) {
  return proj.f(wrap(rad(lonDeg) - params.lam0), rad(latDeg), params);
}

// ---- local distortion by numerical differentiation of the forward map only.
export function distortionAt(proj, lam, phi, params) {
  const h = 1e-5;
  const ph = Math.max(-PI / 2 + 2 * h, Math.min(PI / 2 - 2 * h, phi));
  const c = Math.cos(ph);
  const a = proj.f(lam + h, ph, params), b = proj.f(lam - h, ph, params);
  const d = proj.f(lam, ph + h, params), e = proj.f(lam, ph - h, params);
  if (!a || !b || !d || !e) return null;
  const j00 = (d[0] - e[0]) / (2 * h), j10 = (d[1] - e[1]) / (2 * h);
  const j01 = (a[0] - b[0]) / (2 * h * c), j11 = (a[1] - b[1]) / (2 * h * c);
  const F2 = j00 * j00 + j01 * j01 + j10 * j10 + j11 * j11;
  const det = Math.abs(j00 * j11 - j01 * j10);
  const sp = Math.sqrt(Math.max(0, F2 + 2 * det)), sm = Math.sqrt(Math.max(0, F2 - 2 * det));
  const big = (sp + sm) / 2, small = (sp - sm) / 2;
  if (!isFinite(big) || !(small > 1e-12)) return null;
  const omega = 2 * Math.asin(Math.min(1, (big - small) / (big + small)));
  return { a: big, b: small, area: det, omega };
}

// ---- score a projection over a region. Sample grid weighted by cos(lat) (true area on the sphere).
export function sampleRegion(region, nLat = 13, nLon = 13) {
  const r = normRegion(region);
  const pts = [];
  for (let i = 0; i < nLat; i++) {
    const lat = r.s + (r.n - r.s) * (nLat === 1 ? 0.5 : i / (nLat - 1));
    const wgt = Math.max(Math.cos(rad(Math.min(89.5, Math.abs(lat)))), 1e-3);
    for (let j = 0; j < nLon; j++) {
      const lon = r.w + r.span * (nLon === 1 ? 0.5 : j / (nLon - 1));
      pts.push({ lon, lat, w: wgt });
    }
  }
  return pts;
}

export function score(proj, region, samples) {
  const params = paramsFor(region);
  const pts = samples || sampleRegion(region);
  const rows = [];
  for (const q of pts) {
    const d = distortionAt(proj, wrap(rad(q.lon) - params.lam0), rad(q.lat), params);
    if (!d) return { ok: false, reason: 'cannot show part of this region' };
    rows.push({ ...d, w: q.w });
  }
  let W = 0, sShape = 0, sArea = 0, sArea2 = 0, sLog = 0, sLog2 = 0, omMax = 0, omW = 0;
  for (const r of rows) {
    W += r.w;
    const la = Math.log(r.a), lb = Math.log(r.b);
    sShape += r.w * (la - lb) ** 2;
    sArea += r.w * (la + lb); sArea2 += r.w * (la + lb) ** 2;
    sLog += r.w * (la + lb) / 2; // mean log scale
    omW += r.w * r.omega; omMax = Math.max(omMax, r.omega);
  }
  const meanArea = sArea / W, meanLog = sLog / W; // note: mean log scale = meanArea/2
  let dist = 0, areaVar = 0, minA = Infinity, maxA = -Infinity, minS = Infinity, maxS = -Infinity;
  for (const r of rows) {
    const la = Math.log(r.a), lb = Math.log(r.b);
    dist += r.w * ((la - meanLog) ** 2 + (lb - meanLog) ** 2) / 2;
    areaVar += r.w * (la + lb - meanArea) ** 2;
    minA = Math.min(minA, la + lb); maxA = Math.max(maxA, la + lb);
    minS = Math.min(minS, la, lb); maxS = Math.max(maxS, la, lb);
  }
  const shape = Math.sqrt(sShape / W), area = Math.sqrt(areaVar / W), distance = Math.sqrt(dist / W);
  return {
    ok: true, shape, area, distance,
    balanced: Math.sqrt(shape * shape + area * area + distance * distance),
    omegaMeanDeg: deg(omW / W), omegaMaxDeg: deg(omMax),
    areaRatio: Math.exp(maxA - minA), scaleRatio: Math.exp(maxS - minS),
  };
}

export const CRITERIA = { shape: 'Shape', area: 'Area', distance: 'Distance', balanced: 'Balanced' };

const tie = (v) => Math.round(v * 1e6); // differences below 1e-6 are numerical noise: treat as ties

export function rank(region, criterion = 'balanced', samples) {
  const pts = samples || sampleRegion(region);
  const out = PROJECTIONS.map((proj) => ({ proj, s: score(proj, region, pts) }));
  const good = out.filter((o) => o.s.ok).sort((x, y) => tie(x.s[criterion]) - tie(y.s[criterion]) || x.s.balanced - y.s.balanced || x.proj.name.localeCompare(y.proj.name));
  return { ranked: good, unavailable: out.filter((o) => !o.s.ok) };
}

// destination point on the unit sphere: start (lon,lat) deg, bearing rad, angular distance rad
export function destination(lonDeg, latDeg, bearing, dist) {
  const f1 = rad(latDeg), l1 = rad(lonDeg);
  const f2 = Math.asin(Math.sin(f1) * Math.cos(dist) + Math.cos(f1) * Math.sin(dist) * Math.cos(bearing));
  const l2 = l1 + Math.atan2(Math.sin(bearing) * Math.sin(dist) * Math.cos(f1), Math.cos(dist) - Math.sin(f1) * Math.sin(f2));
  return [deg(wrap(l2)), deg(f2)];
}

export const PRESETS = [
  { name: 'Europe', w: -11, s: 35, e: 40, n: 71 },
  { name: 'Contiguous USA', w: -125, s: 24, e: -66, n: 50 },
  { name: 'Chile (long and thin)', w: -76, s: -56, e: -66, n: -17 },
  { name: 'Australia', w: 112, s: -44, e: 154, n: -10 },
  { name: 'Africa', w: -18, s: -35, e: 52, n: 38 },
  { name: 'Japan', w: 122, s: 24, e: 146, n: 46 },
  { name: 'Indonesia (on the equator)', w: 95, s: -11, e: 141, n: 6 },
  { name: 'Alaska to Kamchatka (crosses 180°)', w: 160, s: 50, e: -130, n: 72 },
  { name: 'Greenland and the Arctic', w: -75, s: 58, e: -10, n: 84 },
  { name: 'The whole world', w: -180, s: -85, e: 180, n: 85 },
];
