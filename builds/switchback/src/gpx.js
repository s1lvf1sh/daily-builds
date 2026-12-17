// Switchback engine: GPX parsing, distance, elevation gain with a noise floor, climbs, splits.
// Plain script: works in the browser (global Switchback) and in Node (module.exports).
(function (root) {
  'use strict';
  var R = 6371008.8; // mean Earth radius, metres

  function haversine(a, b) {
    var p1 = a.lat * Math.PI / 180, p2 = b.lat * Math.PI / 180;
    var dp = p2 - p1, dl = (b.lon - a.lon) * Math.PI / 180;
    var h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  function attr(tag, name) {
    var m = new RegExp('(?:^|\\s)' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')').exec(tag);
    return m ? parseFloat(m[1] !== undefined ? m[1] : m[2]) : NaN;
  }
  function child(body, name) {
    var m = new RegExp('<' + name + '(?:\\s[^>]*)?>\\s*([^<]*?)\\s*</' + name + '>').exec(body);
    return m ? m[1] : null;
  }

  // Parse track points (trkpt), falling back to route points (rtept). Points without valid lat/lon are skipped.
  function parseGpx(text) {
    var out = [], skipped = 0, kind = 'trkpt';
    var src = String(text).replace(/<!--[\s\S]*?-->/g, '');
    for (var pass = 0; pass < 2 && !out.length; pass++) {
      kind = pass ? 'rtept' : 'trkpt';
      var re = new RegExp('<' + kind + '(\\s[^>]*?)?(/>|>([\\s\\S]*?)</' + kind + '>)', 'g'), m;
      while ((m = re.exec(src))) {
        var lat = attr(m[1] || '', 'lat'), lon = attr(m[1] || '', 'lon');
        if (!(lat >= -90 && lat <= 90) || !(lon >= -180 && lon <= 180)) { skipped++; continue; }
        var body = m[3] || '', e = child(body, 'ele'), t = child(body, 'time');
        var ele = e === null ? null : parseFloat(e);
        var tm = t === null ? null : Date.parse(t);
        out.push({ lat: lat, lon: lon, ele: (ele !== null && isFinite(ele)) ? ele : null, t: (tm !== null && isFinite(tm)) ? tm : null });
      }
    }
    return { points: out, skipped: skipped, kind: kind };
  }

  function cumulative(points) {
    var d = [0];
    for (var i = 1; i < points.length; i++) d.push(d[i - 1] + haversine(points[i - 1], points[i]));
    return d;
  }

  // Turning points of a series: a reversal counts only once it exceeds thr, so wobble smaller than thr
  // is ignored. The first pivot is the extreme (lowest or highest point) from which the first leg
  // starts; a trailing wobble after the last turning point is dropped. A series that never moves
  // thr away from its extremes has no legs and returns [].
  function pivots(v, thr) {
    var n = v.length;
    if (n < 2) return [];
    var piv = [], lo = 0, hi = 0, dir = 0, ext = 0;
    for (var i = 1; i < n; i++) {
      var e = v[i];
      if (dir === 0) {
        if (e < v[lo]) lo = i;
        if (e > v[hi]) hi = i;
        if (e - v[lo] >= thr && e > v[lo]) { dir = 1; piv.push(lo); ext = i; }
        else if (v[hi] - e >= thr && e < v[hi]) { dir = -1; piv.push(hi); ext = i; }
      } else if (dir === 1) {
        if (e > v[ext]) ext = i;
        else if (v[ext] - e >= thr) { piv.push(ext); dir = -1; ext = i; }
      } else {
        if (e < v[ext]) ext = i;
        else if (e - v[ext] >= thr) { piv.push(ext); dir = 1; ext = i; }
      }
    }
    if (dir !== 0) piv.push(ext);
    return piv;
  }

  // Gain and loss with a noise floor: only reversals of at least thr count.
  // thr = 0 is the raw sum of every rise and fall.
  function gainLoss(v, thr) {
    var gain = 0, loss = 0, i;
    if (!(thr > 0)) {
      for (i = 1; i < v.length; i++) { var d = v[i] - v[i - 1]; if (d > 0) gain += d; else loss -= d; }
      return { gain: gain, loss: loss };
    }
    var p = pivots(v, thr);
    for (i = 1; i < p.length; i++) { var dd = v[p[i]] - v[p[i - 1]]; if (dd > 0) gain += dd; else loss -= dd; }
    return { gain: gain, loss: loss };
  }

  // Resample (dist, ele) to a uniform step by linear interpolation.
  function resample(dist, ele, step) {
    var total = dist[dist.length - 1], out = [], j = 0;
    var n = Math.floor(total / step + 1e-9);
    for (var k = 0; k <= n; k++) {
      var x = k * step;
      while (j < dist.length - 2 && dist[j + 1] < x) j++;
      var span = dist[j + 1] - dist[j];
      var f = span > 0 ? (x - dist[j]) / span : 0;
      f = Math.max(0, Math.min(1, f));
      out.push(ele[j] + (ele[j + 1] - ele[j]) * f);
    }
    return out;
  }

  function medianFilter(v, w) {
    if (w < 3) return v.slice();
    var h = (w - 1) >> 1, out = [];
    for (var i = 0; i < v.length; i++) {
      var a = Math.max(0, i - h), b = Math.min(v.length - 1, i + h);
      var win = v.slice(a, b + 1).sort(function (x, y) { return x - y; });
      var m = win.length >> 1;
      out.push(win.length % 2 ? win[m] : (win[m - 1] + win[m]) / 2);
    }
    return out;
  }

  // Climbs: up-legs between pivots (tolerating dips under dipTol) that are big and steep enough.
  function findClimbs(z, step, opts) {
    var piv = pivots(z, opts.dipTol), out = [];
    for (var i = 1; i < piv.length; i++) {
      var a = piv[i - 1], b = piv[i], w0 = Math.max(1, Math.round(100 / step));
      if (z[b] <= z[a]) continue;
      // trim flat lead-in and run-out: a climb starts where the next 50 m rises at half the climb's own
      // average grade (at least 1 percent), and ends where the last 50 m no longer does
      var tw = Math.max(1, Math.round(50 / step)), tg = Math.max(0.01, 0.5 * (z[b] - z[a]) / ((b - a) * step));
      while (a + tw <= b && (z[a + tw] - z[a]) / (tw * step) < tg) a++;
      while (b - tw >= a && (z[b] - z[b - tw]) / (tw * step) < tg) b--;
      var gain = z[b] - z[a];
      if (gain <= 0) continue;
      var len = (b - a) * step, grade = len > 0 ? gain / len * 100 : 0;
      if (gain < opts.minGain || grade < opts.minGrade) continue;
      var win = Math.max(1, Math.round(100 / step)), maxG = 0;
      for (var k = a; k + win <= b; k++) maxG = Math.max(maxG, (z[k + win] - z[k]) / (win * step) * 100);
      if (b - a < win) maxG = grade;
      out.push({ startDist: a * step, endDist: b * step, startEle: z[a], endEle: z[b], gain: gain, length: len, avgGrade: grade, maxGrade100: maxG });
    }
    return out;
  }

  function valueAt(z, step, x) {
    var f = Math.max(0, Math.min(z.length - 1, x / step)), i = Math.floor(f);
    if (i >= z.length - 1) return z[z.length - 1];
    return z[i] + (z[i + 1] - z[i]) * (f - i);
  }

  function splits(z, step, total, unit, tAt) {
    var out = [], k = 0;
    while (k * unit < total - 1e-9) {
      var a = k * unit, b = Math.min(total, (k + 1) * unit);
      var seg = [], x;
      for (x = a; x < b; x += step) seg.push(valueAt(z, step, x));
      seg.push(valueAt(z, step, b));
      var gl = gainLoss(seg, 0);
      var s = { index: k + 1, from: a, to: b, length: b - a, gain: gl.gain, loss: gl.loss,
        avgGrade: b > a ? (seg[seg.length - 1] - seg[0]) / (b - a) * 100 : 0, seconds: null };
      if (tAt) { var t0 = tAt(a), t1 = tAt(b); if (t0 !== null && t1 !== null) s.seconds = (t1 - t0) / 1000; }
      out.push(s); k++;
    }
    return out;
  }

  function timeAtDistanceFn(points, dist) {
    var ok = points.every(function (p) { return p.t !== null; });
    if (!ok || points.length < 2) return null;
    return function (x) {
      var j = 0;
      while (j < dist.length - 2 && dist[j + 1] < x) j++;
      var span = dist[j + 1] - dist[j], f = span > 0 ? Math.max(0, Math.min(1, (x - dist[j]) / span)) : 0;
      return points[j].t + (points[j + 1].t - points[j].t) * f;
    };
  }

  var DEFAULTS = { step: 10, medianWindow: 5, noise: 3, dipTol: 10, minGain: 25, minGrade: 3, unit: 1000 };

  function analyse(points, options) {
    var o = {}, k;
    for (k in DEFAULTS) o[k] = DEFAULTS[k];
    for (k in (options || {})) if (options[k] !== undefined) o[k] = options[k];
    var res = { options: o, count: points.length, hasEle: false, hasTime: false, warnings: [] };
    if (points.length < 2) { res.warnings.push('Need at least two points.'); res.distance = 0; return res; }
    var dist = cumulative(points);
    res.distance = dist[dist.length - 1];
    res.dist = dist;
    var haveEle = points.filter(function (p) { return p.ele !== null; }).length;
    if (haveEle < 2) { res.warnings.push('No elevation data in this file: distance only.'); }
    else {
      if (haveEle < points.length) res.warnings.push((points.length - haveEle) + ' points lack elevation and were skipped for the profile.');
      var d2 = [], e2 = [], i;
      for (i = 0; i < points.length; i++) if (points[i].ele !== null) { d2.push(dist[i]); e2.push(points[i].ele); }
      // collapse duplicate distances (a stopped device) so interpolation is well defined
      var dd = [d2[0]], ee = [e2[0]];
      for (i = 1; i < d2.length; i++) { if (d2[i] > dd[dd.length - 1]) { dd.push(d2[i]); ee.push(e2[i]); } }
      if (dd.length < 2) { res.warnings.push('Not enough movement to build a profile.'); return res; }
      res.hasEle = true;
      res.rawGain = gainLoss(e2, 0).gain;
      res.rawLoss = gainLoss(e2, 0).loss;
      var z = medianFilter(resample(dd, ee, o.step), o.medianWindow);
      res.profile = z;
      res.profileStep = o.step;
      res.profileLength = (z.length - 1) * o.step;
      var gl = gainLoss(z, o.noise);
      res.gain = gl.gain; res.loss = gl.loss;
      res.minEle = Math.min.apply(null, z); res.maxEle = Math.max.apply(null, z);
      res.sensitivity = [0, 1, 2, 3, 4, 5, 6, 8, 10, 15, 20].map(function (t) { return { noise: t, gain: gainLoss(z, t).gain }; });
      res.climbs = findClimbs(z, o.step, o);
      res.splits = splits(z, o.step, res.profileLength, o.unit, timeAtDistanceFn(points, dist) ? (function (f) { var sc = res.profileLength > 0 ? res.distance / res.profileLength : 1; return function (x) { return f(x * sc); }; })(timeAtDistanceFn(points, dist)) : null);
    }
    var allT = points.every(function (p) { return p.t !== null; });
    if (allT) {
      res.hasTime = true;
      res.elapsed = (points[points.length - 1].t - points[0].t) / 1000;
      var mv = 0;
      for (var j = 1; j < points.length; j++) {
        var dt = (points[j].t - points[j - 1].t) / 1000, ds = dist[j] - dist[j - 1];
        if (dt > 0 && dt <= 30 && ds / dt >= 0.3) mv += dt;
      }
      res.moving = mv;
    }
    return res;
  }

  var api = { haversine: haversine, parseGpx: parseGpx, cumulative: cumulative, pivots: pivots, gainLoss: gainLoss,
    resample: resample, medianFilter: medianFilter, findClimbs: findClimbs, splits: splits, analyse: analyse, DEFAULTS: DEFAULTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Switchback = api;
})(typeof self !== 'undefined' ? self : this);
