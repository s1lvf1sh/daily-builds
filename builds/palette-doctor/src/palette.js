// Palette Doctor engine: colour parsing, colour-vision-deficiency simulation, CIEDE2000 distance,
// a pair-by-pair collision report, a minimal-change repair and a palette generator.
// Plain script: works in the browser (window.Palette) and in Node (module.exports).
(function (root) {
  'use strict';
  var KINDS = ['normal', 'protan', 'deutan', 'tritan'];
  // Machado, Oliveira and Fernandes (2009), severity 1.0, applied to linear sRGB.
  var CVD = {
    protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
  };
  var WHITE = [0.95047, 1, 1.08883]; // D65

  function toLin(c) { c = c / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function fromLin(v) { v = v < 0 ? 0 : v > 1 ? 1 : v; return 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055); }
  function hex(rgb) { return '#' + rgb.map(function (v) { var n = Math.round(Math.max(0, Math.min(255, v))); return (n < 16 ? '0' : '') + n.toString(16); }).join(''); }

  // Parse a list of colours separated by spaces, commas, semicolons or lines. Accepts #rgb, #rrggbb, with or without '#'.
  function parseList(text) {
    var out = [], errors = [], toks = String(text).split(/[\s,;]+/);
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i]; if (!t) continue;
      var m = /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.exec(t);
      if (!m) { errors.push(t.slice(0, 20)); continue; }
      var h = m[1].toLowerCase(); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      out.push([parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
    }
    return { colors: out, errors: errors };
  }

  function lin3(rgb) { return [toLin(rgb[0]), toLin(rgb[1]), toLin(rgb[2])]; }
  function simulate(rgb, kind) {
    if (kind === 'normal') return [rgb[0], rgb[1], rgb[2]];
    var m = CVD[kind], l = lin3(rgb);
    return [0, 1, 2].map(function (r) { return fromLin(m[r][0] * l[0] + m[r][1] * l[1] + m[r][2] * l[2]); });
  }
  function toLab(rgb) {
    var l = lin3(rgb);
    var X = 0.4124564 * l[0] + 0.3575761 * l[1] + 0.1804375 * l[2];
    var Y = 0.2126729 * l[0] + 0.7151522 * l[1] + 0.0721750 * l[2];
    var Z = 0.0193339 * l[0] + 0.1191920 * l[1] + 0.9503041 * l[2];
    function f(t) { return t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116; }
    var fx = f(X / WHITE[0]), fy = f(Y / WHITE[1]), fz = f(Z / WHITE[2]);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }

  // CIEDE2000 (Sharma, Wu, Dalal 2005), radians throughout.
  function deltaE(a, b) {
    var L1 = a[0], a1 = a[1], b1 = a[2], L2 = b[0], a2 = b[1], b2 = b[2];
    var C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
    var G = 0.5 * (1 - Math.sqrt(Math.pow(Cm, 7) / (Math.pow(Cm, 7) + Math.pow(25, 7))));
    var ap1 = (1 + G) * a1, ap2 = (1 + G) * a2;
    var Cp1 = Math.hypot(ap1, b1), Cp2 = Math.hypot(ap2, b2);
    var hp1 = Cp1 === 0 ? 0 : (Math.atan2(b1, ap1) + 2 * Math.PI) % (2 * Math.PI);
    var hp2 = Cp2 === 0 ? 0 : (Math.atan2(b2, ap2) + 2 * Math.PI) % (2 * Math.PI);
    var dL = L2 - L1, dC = Cp2 - Cp1, dh;
    if (Cp1 * Cp2 === 0) dh = 0;
    else { dh = hp2 - hp1; if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI; }
    var dH = 2 * Math.sqrt(Cp1 * Cp2) * Math.sin(dh / 2);
    var Lm = (L1 + L2) / 2, Cpm = (Cp1 + Cp2) / 2, hm;
    if (Cp1 * Cp2 === 0) hm = hp1 + hp2;
    else if (Math.abs(hp1 - hp2) <= Math.PI) hm = (hp1 + hp2) / 2;
    else hm = (hp1 + hp2 < 2 * Math.PI) ? (hp1 + hp2 + 2 * Math.PI) / 2 : (hp1 + hp2 - 2 * Math.PI) / 2;
    var T = 1 - 0.17 * Math.cos(hm - Math.PI / 6) + 0.24 * Math.cos(2 * hm) + 0.32 * Math.cos(3 * hm + Math.PI / 30) - 0.20 * Math.cos(4 * hm - 63 * Math.PI / 180);
    var dTheta = 30 * Math.PI / 180 * Math.exp(-Math.pow((hm * 180 / Math.PI - 275) / 25, 2));
    var Rc = 2 * Math.sqrt(Math.pow(Cpm, 7) / (Math.pow(Cpm, 7) + Math.pow(25, 7)));
    var Sl = 1 + 0.015 * Math.pow(Lm - 50, 2) / Math.sqrt(20 + Math.pow(Lm - 50, 2));
    var Sc = 1 + 0.045 * Cpm, Sh = 1 + 0.015 * Cpm * T, Rt = -Math.sin(2 * dTheta) * Rc;
    return Math.sqrt(Math.pow(dL / Sl, 2) + Math.pow(dC / Sc, 2) + Math.pow(dH / Sh, 2) + Rt * (dC / Sc) * (dH / Sh));
  }

  function lumin(rgb) { var l = lin3(rgb); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; }
  function contrast(a, b) { var x = lumin(a), y = lumin(b); if (x < y) { var t = x; x = y; y = t; } return (x + 0.05) / (y + 0.05); }

  function labsOf(rgb, kinds) { return kinds.map(function (k) { return toLab(simulate(rgb, k)); }); }
  function pairDistances(la, lb) { return la.map(function (x, k) { return deltaE(x, lb[k]); }); }

  // Report on every pair: its distance under each vision, the worst one, and whether it is below the threshold.
  function analyse(colors, threshold, kinds) {
    kinds = kinds || KINDS; threshold = threshold == null ? 10 : threshold;
    var labs = colors.map(function (c) { return labsOf(c, kinds); }), pairs = [];
    for (var i = 0; i < colors.length; i++) for (var j = i + 1; j < colors.length; j++) {
      var d = pairDistances(labs[i], labs[j]), w = 0;
      for (var k = 1; k < d.length; k++) if (d[k] < d[w]) w = k;
      pairs.push({ i: i, j: j, by: d, min: d[w], kind: kinds[w], bad: d[w] < threshold });
    }
    pairs.sort(function (p, q) { return p.min - q.min || p.i - q.i || p.j - q.j; });
    var bad = pairs.filter(function (p) { return p.bad; }).length;
    return { pairs: pairs, worst: pairs.length ? pairs[0].min : Infinity, bad: bad, ok: bad === 0, threshold: threshold };
  }

  // Energy: the sum over pairs and visions of the squared shortfall below the target. Zero means every pair passes.
  function energy(labs, T) {
    var e = 0;
    for (var i = 0; i < labs.length; i++) for (var j = i + 1; j < labs.length; j++) {
      var d = pairDistances(labs[i], labs[j]);
      for (var k = 0; k < d.length; k++) if (d[k] < T) e += (T - d[k]) * (T - d[k]);
    }
    return e;
  }

  // True when colour i is closer than T to some other colour under some vision.
  function short(labs, i, T) {
    for (var o = 0; o < labs.length; o++) if (o !== i) { var d = pairDistances(labs[i], labs[o]); for (var k = 0; k < d.length; k++) if (d[k] < T) return true; }
    return false;
  }

  var grid = null;
  function candidates(kinds) {
    if (grid && grid.key === kinds.join()) return grid;
    var rgbs = [], labs = [], v = []; for (var s = 0; s < 24; s++) v.push(Math.round(s * 255 / 23));
    for (var r = 0; r < 24; r++) for (var g = 0; g < 24; g++) for (var b = 0; b < 24; b++) { var c = [v[r], v[g], v[b]]; rgbs.push(c); labs.push(labsOf(c, kinds)); }
    grid = { key: kinds.join(), rgbs: rgbs, labs: labs }; return grid;
  }

  // Repair: move colours as little as needed until every pair is at least `threshold` apart under every vision.
  // locked[i] true keeps colour i exactly. Coordinate descent on the shortfall energy plus a small penalty for moving.
  function repair(colors, threshold, locked, kinds) {
    kinds = kinds || KINDS; locked = locked || []; var T = threshold, cand = candidates(kinds);
    var cur = colors.map(function (c) { return c.slice(); });
    var orig = colors.map(function (c) { return toLab(c); });
    var labs = cur.map(function (c) { return labsOf(c, kinds); });
    var moves = 0, startEnergy = energy(labs, T);
    for (var iter = 0; iter < 40; iter++) {
      var e0 = energy(labs, T); if (e0 === 0) break;
      var bestScore = null, best = null;
      for (var i = 0; i < cur.length; i++) {
        if (locked[i]) continue;
        if (!short(labs, i, T)) continue; // only colours that are part of a failing pair are moved
        // the energy contributed by colour i against all others, for each candidate
        var rest = 0; for (var a = 0; a < cur.length; a++) for (var b = a + 1; b < cur.length; b++) if (a !== i && b !== i) {
          var dd = pairDistances(labs[a], labs[b]); for (var k = 0; k < dd.length; k++) if (dd[k] < T) rest += (T - dd[k]) * (T - dd[k]);
        }
        for (var n = 0; n < cand.rgbs.length; n++) {
          var e = rest;
          for (var o = 0; o < cur.length && e < (bestScore == null ? Infinity : bestScore); o++) if (o !== i) {
            var d = pairDistances(cand.labs[n], labs[o]); for (var q = 0; q < d.length; q++) if (d[q] < T) e += (T - d[q]) * (T - d[q]);
          }
          var move = deltaE(orig[i], cand.labs[n][0]); var score = e + 0.05 * move * move;
          if (bestScore == null || score < bestScore - 1e-12) { bestScore = score; best = { i: i, n: n, e: e }; }
        }
      }
      if (!best) break;
      var cand2 = cand.rgbs[best.n]; if (cand2[0] === cur[best.i][0] && cand2[1] === cur[best.i][1] && cand2[2] === cur[best.i][2]) break;
      var oldLabs = labs[best.i]; labs[best.i] = cand.labs[best.n]; var e1 = energy(labs, T);
      if (e1 >= e0 - 1e-9) { labs[best.i] = oldLabs; break; }
      cur[best.i] = cand2.slice(); moves++;
    }
    var after = analyse(cur, T, kinds), before = analyse(colors, T, kinds);
    return { colors: cur, ok: after.ok, moves: moves, before: before, after: after, startEnergy: startEnergy, endEnergy: energy(labs, T) };
  }

  // Generate n colours that are far apart under every vision AND far from the background colour.
  // Greedy farthest-point choice over a 12-level-per-channel grid; deterministic.
  function generate(n, bg, fixed, kinds) {
    kinds = kinds || KINDS; bg = bg || [255, 255, 255]; fixed = fixed || [];
    var v = []; for (var s = 0; s < 12; s++) v.push(Math.round(s * 255 / 11));
    var pool = [];
    for (var r = 0; r < 12; r++) for (var g = 0; g < 12; g++) for (var b = 0; b < 12; b++) {
      var c = [v[r], v[g], v[b]], labs = labsOf(c, kinds); if (labs[0][0] < 20 || labs[0][0] > 92) continue; pool.push({ rgb: c, labs: labs });
    }
    var refs = [bg].concat(fixed).map(function (c) { return labsOf(c, kinds); }), out = [];
    for (var step = 0; step < n; step++) {
      var best = null, bs = -1;
      for (var p = 0; p < pool.length; p++) {
        var m = Infinity; for (var q = 0; q < refs.length; q++) { var d = pairDistances(pool[p].labs, refs[q]); for (var k = 0; k < d.length; k++) if (d[k] < m) m = d[k]; }
        if (m > bs + 1e-12) { bs = m; best = p; }
      }
      out.push(pool[best].rgb.slice()); refs.push(pool[best].labs);
    }
    return out;
  }

  var api = { KINDS: KINDS, CVD: CVD, parseList: parseList, simulate: simulate, toLab: toLab, deltaE: deltaE, contrast: contrast, hex: hex, analyse: analyse, energy: energy, repair: repair, generate: generate, labsOf: labsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Palette = api;
})(typeof window !== 'undefined' ? window : globalThis);
