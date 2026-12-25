// Stipple Works engine: image -> weights -> dots -> weighted Lloyd relaxation -> SVG.
// Pixel (x, y) has its centre at (x + 0.5, y + 0.5). No DOM use, so Node can run it.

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

// RGBA bytes -> luminance 0..1 (Rec. 709 weights on the stored sRGB values), alpha composited over white.
export function lumaFromRGBA(data, w, h) {
  const out = new Float64Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = data[i * 4 + 3] / 255;
    const r = (data[i * 4] * a + 255 * (1 - a)) / 255;
    const g = (data[i * 4 + 1] * a + 255 * (1 - a)) / 255;
    const b = (data[i * 4 + 2] * a + 255 * (1 - a)) / 255;
    out[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  return out;
}

export const FLOOR = 0.002; // every pixel keeps a little weight so blank paper still gets spread-out dots

// Dark pixels get high weight. gamma > 1 sharpens contrast, < 1 flattens it.
export function weightsFromLuma(luma, { gamma = 1, invert = false } = {}) {
  const out = new Float64Array(luma.length);
  for (let i = 0; i < luma.length; i++) {
    const dark = invert ? luma[i] : 1 - luma[i];
    out[i] = FLOOR + Math.pow(Math.min(1, Math.max(0, dark)), gamma);
  }
  return out;
}

// n dots drawn with probability proportional to weight (rejection sampling on pixels).
export function initialPoints(weights, w, h, n, seed) {
  const rnd = mulberry32(seed);
  let wmax = 0;
  for (let i = 0; i < weights.length; i++) if (weights[i] > wmax) wmax = weights[i];
  const pts = [];
  while (pts.length < n) {
    const x = Math.floor(rnd() * w), y = Math.floor(rnd() * h);
    if (rnd() * wmax <= weights[y * w + x]) pts.push([x + rnd(), y + rnd()]);
  }
  return pts;
}

// Nearest dot to every pixel centre, ties to the lowest dot index. Uses a bucket grid and
// stops searching once no unsearched bucket can hold a closer dot.
export function assign(points, w, h) {
  const n = points.length, owner = new Int32Array(w * h);
  const s = Math.max(2, Math.ceil(Math.sqrt((w * h) / n) * 1.5));
  const gw = Math.ceil(w / s), gh = Math.ceil(h / s);
  const cells = Array.from({ length: gw * gh }, () => []);
  for (let i = 0; i < n; i++) {
    const cx = Math.min(gw - 1, Math.max(0, Math.floor(points[i][0] / s)));
    const cy = Math.min(gh - 1, Math.max(0, Math.floor(points[i][1] / s)));
    cells[cy * gw + cx].push(i);
  }
  const maxR = Math.max(gw, gh);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5, py = y + 0.5;
      const cx = Math.floor(x / s), cy = Math.floor(y / s);
      let best = Infinity, bi = -1;
      for (let r = 0; r <= maxR; r++) {
        for (let gy = cy - r; gy <= cy + r; gy++) {
          if (gy < 0 || gy >= gh) continue;
          const edge = gy === cy - r || gy === cy + r;
          for (let gx = cx - r; gx <= cx + r; gx += edge ? 1 : 2 * r || 1) {
            if (gx < 0 || gx >= gw) continue;
            const list = cells[gy * gw + gx];
            for (let k = 0; k < list.length; k++) {
              const i = list[k], dx = px - points[i][0], dy = py - points[i][1];
              const d = dx * dx + dy * dy;
              if (d < best || (d === best && i < bi)) { best = d; bi = i; }
            }
          }
        }
        if (bi >= 0 && best <= (r * s) * (r * s)) break;
      }
      owner[y * w + x] = bi;
    }
  }
  return owner;
}

// One weighted Lloyd step: every dot moves to the weighted centre of the pixels nearest to it.
// A dot whose cell has no pixels stays where it is. energy is sum of weight * squared distance
// for the dots as given (before they move); moved is the mean distance the dots travelled.
export function lloydStep(points, weights, w, h) {
  const n = points.length, owner = assign(points, w, h);
  const sw = new Float64Array(n), sx = new Float64Array(n), sy = new Float64Array(n);
  let energy = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = owner[y * w + x], wt = weights[y * w + x];
      const px = x + 0.5, py = y + 0.5;
      sw[i] += wt; sx[i] += wt * px; sy[i] += wt * py;
      const dx = px - points[i][0], dy = py - points[i][1];
      energy += wt * (dx * dx + dy * dy);
    }
  }
  let travelled = 0;
  const next = points.map((p, i) => {
    if (sw[i] <= 0) return [p[0], p[1]];
    const q = [sx[i] / sw[i], sy[i] / sw[i]];
    travelled += Math.hypot(q[0] - p[0], q[1] - p[1]);
    return q;
  });
  return { points: next, energy, moved: travelled / n, owner };
}

export function relax(points, weights, w, h, steps) {
  let pts = points;
  const energies = [];
  for (let s = 0; s < steps; s++) {
    const r = lloydStep(pts, weights, w, h);
    energies.push(r.energy);
    pts = r.points;
  }
  return { points: pts, energies };
}

// Energy of a set of dots as they stand (no move).
export function energyOf(points, weights, w, h) {
  return lloydStep(points, weights, w, h).energy;
}

const f2 = (v) => (Math.round(v * 100) / 100).toString();

// Radius per dot. 'fixed': one size. 'tone': bigger dots where the picture is darker
// (weight sampled at the pixel the dot sits on, floor removed, square-rooted).
export function radii(points, weights, w, h, { size = 1.2, mode = 'fixed' } = {}) {
  return points.map((p) => {
    if (mode !== 'tone') return size;
    const x = Math.min(w - 1, Math.max(0, Math.floor(p[0]))), y = Math.min(h - 1, Math.max(0, Math.floor(p[1])));
    const d = Math.min(1, Math.max(0, (weights[y * w + x] - FLOOR) / (1 + 0)));
    return size * (0.5 + Math.sqrt(d));
  });
}

export function toSVG(points, rs, w, h, { paper = '#fbf7ee', ink = '#1b1b1f', scale = 1 } = {}) {
  const W = f2(w * scale), H = f2(h * scale);
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${W}" height="${H}">`,
    `<rect width="${w}" height="${h}" fill="${paper}"/>`, `<g fill="${ink}">`];
  for (let i = 0; i < points.length; i++) parts.push(`<circle cx="${f2(points[i][0])}" cy="${f2(points[i][1])}" r="${f2(rs[i])}"/>`);
  parts.push('</g>', '</svg>');
  return parts.join('\n');
}

// Pull the circles back out of an SVG made above (used by tests).
export function parseSVG(svg) {
  const out = [];
  const re = /<circle cx="([-\d.]+)" cy="([-\d.]+)" r="([-\d.]+)"\/>/g;
  let m;
  while ((m = re.exec(svg))) out.push([+m[1], +m[2], +m[3]]);
  return out;
}

// Procedural sample pictures so the page works with no file.
export function samplePicture(name, w, h) {
  const g = new Float64Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = (x + 0.5) / w * 2 - 1, v = (y + 0.5) / h * 2 - 1;
      let l = 1;
      if (name === 'moon') {
        const r2 = u * u + v * v;
        if (r2 < 0.64) {
          const z = Math.sqrt(0.64 - r2);
          const lit = (-0.5 * u - 0.5 * v + 0.7 * z) / 0.8;
          l = 0.06 + 0.9 * Math.max(0, lit);
          const crater = Math.hypot(u - 0.2, v + 0.15);
          if (crater < 0.17) l *= 0.7 + 0.3 * Math.min(1, Math.abs(crater - 0.12) * 12);
        } else l = 1;
      } else if (name === 'rings') {
        const d = Math.hypot(u, v);
        l = d < 0.9 ? 0.5 + 0.5 * Math.cos(d * 22) * (1 - d * 0.5) : 1;
      } else {
        l = 0.25 + 0.75 * ((x / (w - 1)) ** 1.5); // 'ramp': dark left to light right
      }
      g[y * w + x] = Math.min(1, Math.max(0, l));
    }
  }
  return g;
}
