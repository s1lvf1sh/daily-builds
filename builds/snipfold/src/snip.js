// Snipfold engine: fold-and-cut geometry on a unit disc of paper.
// Paper is folded into a wedge of angle PI/n (n mirror folds, dihedral symmetry of order 2n).
// A cut is a polygon inside the wedge; the unfolded paper is cut wherever the folded point lies in a polygon (even-odd).
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var MAX_POLYS = 40, MAX_VERTS = 60;

  function wedgeAngle(n) { return Math.PI / n; }

  // Map any point to the wedge [0, PI/n] by rotating into [0, 2PI/n) and mirroring the upper half.
  function fold(x, y, n) {
    var sector = TAU / n;
    var th = Math.atan2(y, x); if (th < 0) th += TAU;
    var t = th - Math.floor(th / sector) * sector;
    if (t > sector / 2) t = sector - t;
    var r = Math.hypot(x, y);
    return [r * Math.cos(t), r * Math.sin(t)];
  }

  // Even-odd point in polygon (ray to +x).
  function inPoly(poly, x, y) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }

  function isCut(polys, n, x, y) {
    var f = fold(x, y, n);
    for (var k = 0; k < polys.length; k++) if (inPoly(polys[k], f[0], f[1])) return true;
    return false;
  }

  // Keep a point inside the wedge and the disc.
  function clampToWedge(x, y, n) {
    var a = wedgeAngle(n), r = Math.hypot(x, y);
    if (r < 1e-12) return [0, 0];
    var th = Math.atan2(y, x);
    if (th > a) th = a; else if (th < 0) th = 0;
    if (r > 1) r = 1;
    return [r * Math.cos(th), r * Math.sin(th)];
  }

  function polyArea(p) {
    var s = 0;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
    return Math.abs(s) / 2;
  }

  // The 2n images of a polygon: rotations by 2PI k/n, and mirrored then rotated.
  function images(poly, n) {
    var out = [];
    for (var k = 0; k < n; k++) {
      var c = Math.cos(TAU * k / n), s = Math.sin(TAU * k / n);
      out.push(poly.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c]; }));
      out.push(poly.map(function (q) { return [q[0] * c + q[1] * s, q[0] * s - q[1] * c]; }));
    }
    return out;
  }

  // Raster of the unfolded sheet: N x N pixel centres over [-1,1]^2. 0 outside disc, 1 paper, 2 cut.
  function raster(polys, n, N) {
    var g = new Uint8Array(N * N);
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var x = -1 + (2 * i + 1) / N, y = -1 + (2 * j + 1) / N;
      if (x * x + y * y > 1) continue;
      g[j * N + i] = isCut(polys, n, x, y) ? 2 : 1;
    }
    return g;
  }

  // Label 4-connected paper regions. Pieces smaller than minPx pixels are counted as specks.
  function pieces(g, N, minPx) {
    var lab = new Int32Array(N * N), sizes = [0], cnt = 0, stack = [];
    for (var s = 0; s < N * N; s++) {
      if (g[s] !== 1 || lab[s]) continue;
      cnt++; var size = 0; lab[s] = cnt; stack.push(s);
      while (stack.length) {
        var p = stack.pop(); size++;
        var px = p % N, py = (p - px) / N;
        if (px > 0 && g[p - 1] === 1 && !lab[p - 1]) { lab[p - 1] = cnt; stack.push(p - 1); }
        if (px < N - 1 && g[p + 1] === 1 && !lab[p + 1]) { lab[p + 1] = cnt; stack.push(p + 1); }
        if (py > 0 && g[p - N] === 1 && !lab[p - N]) { lab[p - N] = cnt; stack.push(p - N); }
        if (py < N - 1 && g[p + N] === 1 && !lab[p + N]) { lab[p + N] = cnt; stack.push(p + N); }
      }
      sizes.push(size);
    }
    var big = 0, specks = 0, bigIds = [];
    for (var k = 1; k <= cnt; k++) { if (sizes[k] >= minPx) { big++; bigIds.push(k); } else specks++; }
    return { labels: lab, sizes: sizes, count: big, specks: specks, ids: bigIds };
  }

  function analyse(polys, n, N, minFrac) {
    N = N || 300;
    var g = raster(polys, n, N), disc = 0, cut = 0;
    for (var i = 0; i < g.length; i++) { if (g[i]) disc++; if (g[i] === 2) cut++; }
    var minPx = Math.max(1, Math.ceil((minFrac === undefined ? 0.001 : minFrac) * disc));
    var pc = pieces(g, N, minPx);
    return { grid: g, N: N, disc: disc, cut: cut, cutFrac: disc ? cut / disc : 0, pieces: pc.count, specks: pc.specks, labels: pc.labels, sizes: pc.sizes, ids: pc.ids, minPx: minPx };
  }

  function fmt(v) { return String(Math.round(v * 10000) / 10000); }

  // SVG for printing or laser cutting: a disc with the cut shapes drawn in the background colour.
  function toSVG(polys, n, size) {
    size = size || 600; var h = size / 2;
    function pt(q) { return fmt(h + q[0] * h * 0.98) + ',' + fmt(h - q[1] * h * 0.98); }
    var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '">';
    s += '<rect width="' + size + '" height="' + size + '" fill="#ffffff"/>';
    s += '<circle cx="' + h + '" cy="' + h + '" r="' + fmt(h * 0.98) + '" fill="#000000"/>';
    polys.forEach(function (p) {
      images(p, n).forEach(function (im) {
        s += '<polygon fill="#ffffff" fill-rule="evenodd" stroke="#ffffff" stroke-width="0.4" points="' + im.map(pt).join(' ') + '"/>';
      });
    });
    return s + '</svg>';
  }

  // Share format: n=6&p=x,y;x,y|x,y;... with 3 decimals. Returns null on anything malformed.
  function encode(polys, n) {
    return 'n=' + n + '&p=' + polys.map(function (p) { return p.map(function (q) { return (Math.round(q[0] * 1000) / 1000) + ',' + (Math.round(q[1] * 1000) / 1000); }).join(';'); }).join('|');
  }
  function decode(str) {
    try {
      var m = /^#?n=(\d{1,2})&p=([-0-9.,;|e]*)$/.exec(str || '');
      if (!m) return null;
      var n = parseInt(m[1], 10); if (n < 2 || n > 12) return null;
      var polys = [];
      if (m[2]) {
        var parts = m[2].split('|'); if (parts.length > MAX_POLYS) return null;
        for (var a = 0; a < parts.length; a++) {
          var pts = parts[a].split(';'); if (pts.length < 3 || pts.length > MAX_VERTS) return null;
          var poly = [];
          for (var b = 0; b < pts.length; b++) {
            var xy = pts[b].split(',');
            if (xy.length !== 2) return null;
            var x = Number(xy[0]), y = Number(xy[1]);
            if (!isFinite(x) || !isFinite(y)) return null;
            poly.push(clampToWedge(x, y, n));
          }
          polys.push(poly);
        }
      }
      return { n: n, polys: polys };
    } catch (e) { return null; }
  }

  // Small deterministic generator for "surprise me" (mulberry32).
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // Random cuts: a few triangles/quads placed in the wedge, some touching a fold line. Always valid.
  function surprise(n, seed) {
    var r = rng(seed), a = wedgeAngle(n), polys = [], k = 2 + Math.floor(r() * 3);
    for (var i = 0; i < k; i++) {
      var rad = 0.15 + r() * 0.75, th = r() * a, sz = 0.06 + r() * 0.16, nv = 3 + Math.floor(r() * 2), poly = [];
      var cx = rad * Math.cos(th), cy = rad * Math.sin(th), rot = r() * TAU;
      for (var v = 0; v < nv; v++) {
        var ang = rot + TAU * v / nv, rr = sz * (0.6 + 0.8 * r());
        poly.push(clampToWedge(cx + rr * Math.cos(ang), cy + rr * Math.sin(ang), n));
      }
      if (polyArea(poly) > 1e-4) polys.push(poly);
    }
    return polys;
  }

  var api = { fold: fold, inPoly: inPoly, isCut: isCut, clampToWedge: clampToWedge, polyArea: polyArea, images: images, raster: raster, pieces: pieces, analyse: analyse, toSVG: toSVG, encode: encode, decode: decode, surprise: surprise, rng: rng, wedgeAngle: wedgeAngle, MAX_POLYS: MAX_POLYS, MAX_VERTS: MAX_VERTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Snip = api;
})(typeof self !== 'undefined' ? self : this);
