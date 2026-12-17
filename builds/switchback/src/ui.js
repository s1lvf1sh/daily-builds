(function () {
  'use strict';
  var S = window.Switchback, $ = function (id) { return document.getElementById(id); };
  var points = null, res = null;
  var NS = 'http://www.w3.org/2000/svg';

  function fmtDist(m) { return m >= 1000 ? (m / 1000).toFixed(2) + ' km' : Math.round(m) + ' m'; }
  function fmtTime(s) { if (s === null || s === undefined || !isFinite(s)) return '–'; s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); }
  function fmtPace(sec, m) { if (!sec || !m) return '–'; var p = sec / (m / 1000); return fmtTime(p) + '/km'; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function opts() {
    return { noise: +$('noise').value, medianWindow: Math.max(1, Math.round(+$('smooth').value)), minGain: +$('minGain').value, minGrade: +$('minGrade').value, unit: +$('unit').value };
  }
  function status(t, warn) { var e = $('status'); e.textContent = t; e.className = 'msg' + (warn ? ' warn' : ''); }

  function load(text, label) {
    var p = S.parseGpx(text);
    if (p.points.length < 2) { status('No track or route points found (' + p.points.length + ' parsed, ' + p.skipped + ' skipped). Is this a GPX file?', true); $('out').hidden = true; return; }
    points = p.points;
    status(label + ': ' + p.points.length + ' ' + (p.kind === 'trkpt' ? 'track' : 'route') + ' points' + (p.skipped ? ', ' + p.skipped + ' invalid skipped' : '') + '.');
    render();
  }

  function stat(v, l) { return '<div class="stat"><b>' + v + '</b><span>' + l + '</span></div>'; }

  function render() {
    if (!points) return;
    var o = opts();
    $('noiseV').textContent = o.noise; $('smoothV').textContent = o.medianWindow * 10; $('minGainV').textContent = o.minGain; $('minGradeV').textContent = o.minGrade;
    res = S.analyse(points, o);
    $('out').hidden = false;
    var h = stat(fmtDist(res.distance), 'distance');
    if (res.hasEle) {
      h += stat(Math.round(res.gain) + ' m', 'climbed (noise floor ' + o.noise + ' m)') + stat(Math.round(res.loss) + ' m', 'descended') +
        stat(Math.round(res.rawGain) + ' m', 'raw sum of every rise') + stat(Math.round(res.minEle) + '–' + Math.round(res.maxEle) + ' m', 'elevation range');
      h += stat((res.climbs.length) + '', 'climbs found');
    }
    if (res.hasTime) h += stat(fmtTime(res.elapsed), 'elapsed') + stat(fmtTime(res.moving), 'moving');
    $('stats').innerHTML = h;
    if (res.warnings.length) status(res.warnings.join(' '), true);
    if (!res.hasEle) { $('profile').innerHTML = ''; $('sens').innerHTML = ''; $('climbs').textContent = 'No elevation data.'; $('splits').textContent = ''; return; }
    drawProfile(); drawSens(); drawClimbs(); drawSplits();
  }

  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }

  function drawProfile() {
    var svg = $('profile'); svg.innerHTML = '';
    var z = res.profile, step = res.profileStep, W = 900, H = 280, L = 46, B = 24, T = 10, Rr = 22;
    var lo = Math.floor(res.minEle / 50) * 50, hi = Math.ceil(res.maxEle / 50) * 50; if (hi - lo < 100) hi = lo + 100;
    var X = function (m) { return L + m / res.profileLength * (W - L - Rr); }, Y = function (e) { return T + (1 - (e - lo) / (hi - lo)) * (H - T - B); };
    for (var g = lo; g <= hi; g += 50) { el('line', { x1: L, x2: W - Rr, y1: Y(g), y2: Y(g), stroke: 'var(--line)' }, svg); var t = el('text', { x: L - 6, y: Y(g) + 4, 'text-anchor': 'end', fill: 'var(--mute)', 'font-size': 11 }, svg); t.textContent = g; }
    var km = res.profileLength / 1000, kstep = km > 40 ? 10 : km > 15 ? 5 : km > 6 ? 2 : 1;
    for (var k = 0; k <= km; k += kstep) { var tx = el('text', { x: X(k * 1000), y: H - 6, 'text-anchor': 'middle', fill: 'var(--mute)', 'font-size': 11 }, svg); tx.textContent = k + ' km'; }
    var d = 'M' + X(0) + ',' + Y(lo);
    z.forEach(function (e, i) { d += 'L' + X(i * step).toFixed(1) + ',' + Y(e).toFixed(1); });
    d += 'L' + X((z.length - 1) * step) + ',' + Y(lo) + 'Z';
    el('path', { d: d, fill: 'var(--fill)' }, svg);
    res.climbs.forEach(function (c, ix) {
      var a = Math.round(c.startDist / step), b = Math.round(c.endDist / step), dd = 'M' + X(c.startDist) + ',' + Y(lo);
      for (var i = a; i <= b; i++) dd += 'L' + X(i * step).toFixed(1) + ',' + Y(z[i]).toFixed(1);
      dd += 'L' + X(c.endDist) + ',' + Y(lo) + 'Z';
      el('path', { d: dd, fill: 'var(--up)', 'fill-opacity': 0.45, class: 'climb' }, svg);
      var lb = el('text', { x: X((c.startDist + c.endDist) / 2), y: Y(c.endEle) - 6, 'text-anchor': 'middle', fill: 'var(--ink)', 'font-size': 12, 'font-weight': 600 }, svg); lb.textContent = (ix + 1);
    });
    var line = 'M'; z.forEach(function (e, i) { line += (i ? 'L' : '') + X(i * step).toFixed(1) + ',' + Y(e).toFixed(1); });
    el('path', { d: line, fill: 'none', stroke: 'var(--ink)', 'stroke-width': 1.5 }, svg);
    var cur = el('line', { x1: 0, x2: 0, y1: T, y2: H - B, stroke: 'var(--accent)', visibility: 'hidden' }, svg);
    var hit = el('rect', { x: L, y: T, width: W - L - Rr, height: H - T - B, fill: 'transparent' }, svg);
    function move(ev) {
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, m = (x - L) / (W - L - Rr) * res.profileLength;
      m = Math.max(0, Math.min(res.profileLength, m)); var i = Math.min(z.length - 1, Math.round(m / step)), w = Math.max(1, Math.round(100 / step));
      var j = Math.min(z.length - 1, i + w), i0 = Math.max(0, j - w), gr = (z[j] - z[i0]) / ((j - i0) * step) * 100;
      cur.setAttribute('x1', X(i * step)); cur.setAttribute('x2', X(i * step)); cur.setAttribute('visibility', 'visible');
      $('tip').textContent = (i * step / 1000).toFixed(2) + ' km · ' + z[i].toFixed(0) + ' m · grade ' + gr.toFixed(1) + '% (100 m)';
    }
    hit.addEventListener('mousemove', move); hit.addEventListener('touchmove', function (e) { move(e.touches[0]); });
  }

  function drawSens() {
    var svg = $('sens'); svg.innerHTML = ''; var s = res.sensitivity, W = 900, H = 200, L = 46, B = 26, T = 10, Rr = 20;
    var max = Math.max.apply(null, s.map(function (p) { return p.gain; })) || 1, maxN = s[s.length - 1].noise;
    var X = function (n) { return L + n / maxN * (W - L - Rr); }, Y = function (g) { return T + (1 - g / max) * (H - T - B); };
    s.forEach(function (p) { var t = el('text', { x: X(p.noise), y: H - 8, 'text-anchor': 'middle', fill: 'var(--mute)', 'font-size': 11 }, svg); t.textContent = p.noise; });
    var t0 = el('text', { x: L - 6, y: Y(max) + 4, 'text-anchor': 'end', fill: 'var(--mute)', 'font-size': 11 }, svg); t0.textContent = Math.round(max);
    var t1 = el('text', { x: L - 6, y: Y(0) + 4, 'text-anchor': 'end', fill: 'var(--mute)', 'font-size': 11 }, svg); t1.textContent = 0;
    var d = ''; s.forEach(function (p, i) { d += (i ? 'L' : 'M') + X(p.noise).toFixed(1) + ',' + Y(p.gain).toFixed(1); });
    el('path', { d: d, fill: 'none', stroke: 'var(--up)', 'stroke-width': 2 }, svg);
    s.forEach(function (p) { var c = el('circle', { cx: X(p.noise), cy: Y(p.gain), r: 3.5, fill: 'var(--up)' }, svg); var tt = el('title', {}, c); tt.textContent = 'noise floor ' + p.noise + ' m: ' + Math.round(p.gain) + ' m gain'; });
    var cur = el('line', { x1: X(res.options.noise), x2: X(res.options.noise), y1: T, y2: H - B, stroke: 'var(--accent)', 'stroke-dasharray': '4 3' }, svg);
    cur.setAttribute('class', 'cur');
  }

  function drawClimbs() {
    if (!res.climbs.length) { $('climbs').textContent = 'No climbs meet the current minimums.'; return; }
    var h = '<table><tr><th>#</th><th>Start</th><th>Length</th><th>Gain</th><th>Avg grade</th><th>Steepest 100 m</th><th>Top</th></tr>';
    res.climbs.forEach(function (c, i) { h += '<tr><td>' + (i + 1) + '</td><td>' + (c.startDist / 1000).toFixed(2) + ' km</td><td>' + fmtDist(c.length) + '</td><td>' + Math.round(c.gain) + ' m</td><td>' + c.avgGrade.toFixed(1) + '%</td><td>' + c.maxGrade100.toFixed(1) + '%</td><td>' + Math.round(c.endEle) + ' m</td></tr>'; });
    $('climbs').innerHTML = h + '</table>';
  }

  function drawSplits() {
    var u = res.options.unit, name = u === 1609.344 ? 'Mile' : u === 5000 ? '5 km' : 'Km';
    var h = '<table><tr><th>' + name + '</th><th>Gain</th><th>Loss</th><th>Net grade</th>' + (res.hasTime ? '<th>Time</th><th>Pace</th>' : '') + '</tr>';
    res.splits.forEach(function (s) { h += '<tr><td>' + s.index + (s.length < u - 1 ? ' (' + fmtDist(s.length) + ')' : '') + '</td><td>' + Math.round(s.gain) + ' m</td><td>' + Math.round(s.loss) + ' m</td><td>' + s.avgGrade.toFixed(1) + '%</td>' + (res.hasTime ? '<td>' + fmtTime(s.seconds) + '</td><td>' + fmtPace(s.seconds, s.length) + '</td>' : '') + '</tr>'; });
    $('splits').innerHTML = h + '</table>';
  }

  function summary() {
    var o = res.options, l = ['Distance ' + fmtDist(res.distance)];
    if (res.hasEle) {
      l.push('Climbed ' + Math.round(res.gain) + ' m, descended ' + Math.round(res.loss) + ' m (noise floor ' + o.noise + ' m, smoothing ' + o.medianWindow * 10 + ' m; raw sum of rises ' + Math.round(res.rawGain) + ' m)');
      res.climbs.forEach(function (c, i) { l.push('Climb ' + (i + 1) + ': km ' + (c.startDist / 1000).toFixed(2) + ', ' + fmtDist(c.length) + ', +' + Math.round(c.gain) + ' m, ' + c.avgGrade.toFixed(1) + '%'); });
    }
    return l.join('\n');
  }

  $('file').addEventListener('change', function (e) { var f = e.target.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { load(String(r.result), 'File'); }; r.onerror = function () { status('Could not read that file.', true); }; r.readAsText(f); });
  $('sample').addEventListener('click', function () { load(window.SwitchbackSample.sampleGpx(), 'Synthetic sample'); });
  $('paste-toggle').addEventListener('click', function () { $('paste').hidden = !$('paste').hidden; });
  $('parse').addEventListener('click', function () { load($('text').value, 'Pasted text'); });
  ['noise', 'smooth', 'minGain', 'minGrade', 'unit'].forEach(function (id) { $(id).addEventListener('input', render); });
  $('copy').addEventListener('click', function () { var t = summary(); if (navigator.clipboard) navigator.clipboard.writeText(t).then(function () { $('copied').textContent = 'Copied.'; }, function () { $('copied').textContent = 'Copy blocked by the browser.'; }); else $('copied').textContent = 'Clipboard unavailable.'; });
  window.__switchback = { summary: function () { return summary(); }, result: function () { return res; } };
})();
