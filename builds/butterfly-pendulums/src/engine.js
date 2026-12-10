// Double pendulum engine: equal masses, equal lengths (1), angles from straight down.
// State [t1, t2, w1, w2]. Fixed-step RK4. Works as a browser global and a CommonJS module.
(function (root) {
  'use strict';
  const G = 9.81;

  // Accelerations from the 2x2 system [2, c; c, 1][a1; a2] = [r1; r2].
  function deriv(s, out) {
    const t1 = s[0], t2 = s[1], w1 = s[2], w2 = s[3];
    const d = t1 - t2, c = Math.cos(d), sn = Math.sin(d);
    const r1 = -w2 * w2 * sn - 2 * G * Math.sin(t1);
    const r2 = w1 * w1 * sn - G * Math.sin(t2);
    const det = 2 - c * c;
    out[0] = w1; out[1] = w2;
    out[2] = (r1 - c * r2) / det;
    out[3] = (2 * r2 - c * r1) / det;
  }

  const k1 = new Float64Array(4), k2 = new Float64Array(4), k3 = new Float64Array(4), k4 = new Float64Array(4), tmp = new Float64Array(4);
  function step(s, h) {
    deriv(s, k1);
    for (let i = 0; i < 4; i++) tmp[i] = s[i] + 0.5 * h * k1[i];
    deriv(tmp, k2);
    for (let i = 0; i < 4; i++) tmp[i] = s[i] + 0.5 * h * k2[i];
    deriv(tmp, k3);
    for (let i = 0; i < 4; i++) tmp[i] = s[i] + h * k3[i];
    deriv(tmp, k4);
    for (let i = 0; i < 4; i++) s[i] += h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  }

  function energy(s) {
    const d = s[0] - s[1];
    return s[2] * s[2] + 0.5 * s[3] * s[3] + s[2] * s[3] * Math.cos(d) - 2 * G * Math.cos(s[0]) - G * Math.cos(s[1]);
  }

  // Advance a state by time T using steps no larger than dt.
  function advance(s, T, dt) {
    const n = Math.max(1, Math.ceil(T / dt - 1e-9));
    const h = T / n;
    for (let i = 0; i < n; i++) step(s, h);
    return s;
  }

  // Time until either arm first passes over the top (|angle| > pi), or Infinity if not by tmax.
  // Linear interpolation inside the step that crosses.
  function flipTime(t1, t2, tmax, dt) {
    const s = new Float64Array([t1, t2, 0, 0]);
    const n = Math.ceil(tmax / dt);
    for (let i = 0; i < n; i++) {
      step(s, dt);
      if (Math.abs(s[0]) > Math.PI || Math.abs(s[1]) > Math.PI) return (i + 1) * dt;
    }
    return Infinity;
  }

  // Fan: n pendulums, equal angle spacing eps along the (t1) axis, all at rest.
  function makeFan(n, t1, t2, eps) {
    const arr = new Float64Array(n * 4);
    for (let i = 0; i < n; i++) {
      arr[4 * i] = t1 + eps * (i - (n - 1) / 2);
      arr[4 * i + 1] = t2;
    }
    return arr;
  }

  function stepFan(arr, h) {
    const s = new Float64Array(4);
    for (let i = 0; i < arr.length; i += 4) {
      s[0] = arr[i]; s[1] = arr[i + 1]; s[2] = arr[i + 2]; s[3] = arr[i + 3];
      step(s, h);
      arr[i] = s[0]; arr[i + 1] = s[1]; arr[i + 2] = s[2]; arr[i + 3] = s[3];
    }
  }

  // Positions of the two bobs (x right, y up), pivot at origin.
  function bobs(s) {
    const x1 = Math.sin(s[0]), y1 = -Math.cos(s[0]);
    return [x1, y1, x1 + Math.sin(s[1]), y1 - Math.cos(s[1])];
  }

  // Phase-space distance between two states (angles wrapped, velocities scaled by 1/sqrt(g)).
  function wrap(a) { a = (a + Math.PI) % (2 * Math.PI); if (a < 0) a += 2 * Math.PI; return a - Math.PI; }
  function separation(a, b) {
    const d1 = wrap(a[0] - b[0]), d2 = wrap(a[1] - b[1]);
    const e1 = (a[2] - b[2]) / Math.sqrt(G), e2 = (a[3] - b[3]) / Math.sqrt(G);
    return Math.sqrt(d1 * d1 + d2 * d2 + e1 * e1 + e2 * e2);
  }

  // Least-squares slope of ln(sep) against time over samples where 1e-9 < sep < cap.
  function growthRate(times, seps, lo, hi) {
    let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    for (let i = 0; i < times.length; i++) {
      if (!(seps[i] > lo && seps[i] < hi)) continue;
      const x = times[i], y = Math.log(seps[i]);
      n++; sx += x; sy += y; sxx += x * x; sxy += x * y;
    }
    if (n < 3) return null;
    const den = n * sxx - sx * sx;
    if (den === 0) return null;
    return (n * sxy - sx * sy) / den;
  }

  // Colour of a flip time for the map: HSL string. Never flips -> dark.
  function flipColor(t, tmax) {
    if (!isFinite(t)) return [20, 20, 40];
    const u = Math.min(1, Math.log(1 + t) / Math.log(1 + tmax));
    const h = 300 - 280 * u; // purple -> orange/yellow
    return hsl(h, 85, 25 + 40 * (1 - u));
  }
  function hsl(h, s, l) {
    s /= 100; l /= 100;
    const k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(255 * f(0)), Math.round(255 * f(8)), Math.round(255 * f(4))];
  }

  const api = { G, deriv, step, energy, advance, flipTime, makeFan, stepFan, bobs, separation, wrap, growthRate, flipColor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Pend = api;
})(typeof self !== 'undefined' ? self : this);
