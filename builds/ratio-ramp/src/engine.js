// Ratio Ramp engine: colour maths and ramp construction. No DOM, no dependencies.
// A ramp has N steps whose WCAG relative luminances Y_k satisfy
//   (Y_k + 0.05) = 1.05 / r^k,  r = 21^(1/(N-1)),
// so the contrast between steps i and j is exactly r^|i-j|, whatever their hues.

export const STEPS = 11;

export function toLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
export function toGamma(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }

export function parseHex(s) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(s).trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.split('').map((x) => x + x).join('');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function toHex(rgb) { return '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join(''); }

export function luminance(rgb8) {
  const [r, g, b] = rgb8.map((v) => toLinear(v / 255));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a8, b8) {
  const ya = luminance(a8), yb = luminance(b8);
  return (Math.max(ya, yb) + 0.05) / (Math.min(ya, yb) + 0.05);
}

// linear sRGB <-> OKLab (Ottosson)
export function linToOklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
}
export function oklabToLin([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
}
export function oklchToLin(L, C, hDeg) {
  const h = hDeg * Math.PI / 180;
  return oklabToLin([L, C * Math.cos(h), C * Math.sin(h)]);
}
export function rgb8ToOklch(rgb8) {
  const [L, a, b] = linToOklab(rgb8.map((v) => toLinear(v / 255)));
  const C = Math.hypot(a, b);
  let h = Math.atan2(b, a) * 180 / Math.PI; if (h < 0) h += 360;
  return { L, C, h };
}
const EPS = 1e-7;
const inGamut = (lin) => lin.every((v) => v >= -EPS && v <= 1 + EPS);
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lumLin = (lin) => 0.2126 * clamp01(lin[0]) + 0.7152 * clamp01(lin[1]) + 0.0722 * clamp01(lin[2]);

// largest chroma at (L, h) that fits in sRGB
export function maxChroma(L, hDeg) {
  if (L <= 0 || L >= 1) return 0;
  let lo = 0, hi = 0.5;
  for (let i = 0; i < 28; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(oklchToLin(L, mid, hDeg))) lo = mid; else hi = mid;
  }
  return lo;
}

// ideal (unquantised) colour: hue h, chroma min(cReq, gamut), luminance exactly Y
export function idealAt(hDeg, cReq, Y) {
  if (Y >= 1) return { L: 1, C: 0, lin: [1, 1, 1] };
  if (Y <= 0) return { L: 0, C: 0, lin: [0, 0, 0] };
  const at = (L) => { const C = Math.min(cReq, maxChroma(L, hDeg)); return { L, C, lin: oklchToLin(L, C, hDeg) }; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (lumLin(at(mid).lin) < Y) lo = mid; else hi = mid;
  }
  return at((lo + hi) / 2);
}

// the 8-bit colour near the ideal whose luminance is closest to Y
export function quantise(ideal, Y) {
  const base = ideal.lin.map((v) => Math.round(toGamma(clamp01(v)) * 255));
  const idealLab = linToOklab(ideal.lin.map(clamp01));
  let best = null;
  if (ideal.C === 0) { // a neutral request stays exactly grey
    let bv = 0, be = Infinity;
    for (let v = 0; v < 256; v++) {
      const e = Math.abs(Math.log((luminance([v, v, v]) + 0.05) / (Y + 0.05)));
      if (e < be) { be = e; bv = v; }
    }
    return [bv, bv, bv];
  }
  for (let dr = -1; dr <= 1; dr++) for (let dg = -1; dg <= 1; dg++) for (let db = -1; db <= 1; db++) {
    const c = [base[0] + dr, base[1] + dg, base[2] + db];
    if (c.some((v) => v < 0 || v > 255)) continue;
    const logErr = Math.abs(Math.log((luminance(c) + 0.05) / (Y + 0.05)));
    const lab = linToOklab(c.map((v) => toLinear(v / 255)));
    const cost = logErr * 20 + Math.hypot(lab[0] - idealLab[0], lab[1] - idealLab[1], lab[2] - idealLab[2]);
    if (!best || cost < best.cost) best = { cost, c };
  }
  return best.c;
}

export function ratio(n = STEPS) { return Math.pow(21, 1 / (n - 1)); }
export function targetY(k, n = STEPS) { return 1.05 / Math.pow(ratio(n), k) - 0.05; }
// the contrast two steps d apart are designed to have
export function designContrast(d, n = STEPS) { return Math.pow(ratio(n), d); }

export function makeRamp({ hue, chroma }, n = STEPS) {
  const out = [];
  for (let k = 0; k < n; k++) {
    const Y = targetY(k, n);
    const rgb = quantise(idealAt(hue, chroma, Y), Y);
    const lch = rgb8ToOklch(rgb);
    out.push({ step: k, targetY: Y, rgb, hex: toHex(rgb), Y: luminance(rgb), C: lch.C, h: lch.h });
  }
  return out;
}

// where a colour falls on the ladder: fractional step from its luminance
export function stepOf(rgb8, n = STEPS) {
  const Y = luminance(rgb8);
  return Math.log(1.05 / (Y + 0.05)) / Math.log(ratio(n));
}
// smallest step distance whose designed contrast reaches `min`
export function distanceFor(min, n = STEPS) { return Math.ceil(Math.log(min) / Math.log(ratio(n)) - 1e-9); }

export function levels(c) {
  return { aaa: c >= 7, aa: c >= 4.5, ui: c >= 3 };
}

export function cssVars(name, ramp) { return ramp.map((s) => `  --${name}-${s.step}: ${s.hex};`).join('\n'); }

export function encodeState(ramps) {
  return ramps.map((r) => `${encodeURIComponent(r.name)}.${Math.round(r.hue)}.${Math.round(r.chroma * 1000)}`).join('~');
}
export function decodeState(s) {
  if (!s) return null;
  const out = [];
  for (const part of s.split('~').slice(0, 8)) {
    const [n, h, c] = part.split('.');
    const hue = Number(h), chroma = Number(c) / 1000;
    if (!Number.isFinite(hue) || !Number.isFinite(chroma) || hue < 0 || hue > 360 || chroma < 0 || chroma > 0.4) return null;
    let name; try { name = decodeURIComponent(n || ''); } catch { return null; }
    name = name.replace(/[^a-z0-9-]/gi, '').slice(0, 16) || 'ramp';
    out.push({ name, hue, chroma });
  }
  return out.length ? out : null;
}
