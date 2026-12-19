(function () {
  'use strict';
  var S = window.Snip, $ = function (id) { return document.getElementById(id); };
  var wc = $('wedge'), sc = $('sheet'), wx = wc.getContext('2d'), sx = sc.getContext('2d');
  var state = { n: 6, polys: [], cur: [], hover: null };
  var PALETTE = ['#c9553f', '#2f7f9e', '#6a9a3a', '#b8851f', '#7b5aa6', '#c2487f', '#3a8f7d', '#8a6d4f'];
  var ANALYSIS_N = 300;
  var sel = $('n');
  for (var i = 2; i <= 12; i++) { var o = document.createElement('option'); o.value = i; o.textContent = i + (i === 6 ? ' (classic snowflake)' : ''); sel.appendChild(o); }

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function size(c) { var r = c.getBoundingClientRect(), d = window.devicePixelRatio || 1; var w = Math.max(200, Math.round(r.width * d)); if (c.width !== w || c.height !== w) { c.width = w; c.height = w; } return w; }

  // Wedge view: rotate so the wedge's bisector points up, fit its bounding box.
  function view(W) {
    var a = S.wedgeAngle(state.n), phi = Math.PI / 2 - a / 2, pts = [[0, 0]];
    for (var k = 0; k <= 40; k++) pts.push([Math.cos(a * k / 40), Math.sin(a * k / 40)]);
    var minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    pts.forEach(function (p) { var x = p[0] * Math.cos(phi) - p[1] * Math.sin(phi), y = p[0] * Math.sin(phi) + p[1] * Math.cos(phi); minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); });
    var pad = W * 0.06, sc_ = Math.min((W - 2 * pad) / (maxx - minx), (W - 2 * pad) / (maxy - miny));
    var ox = W / 2 - (minx + maxx) / 2 * sc_, oy = W / 2 + (miny + maxy) / 2 * sc_;
    return {
      toScreen: function (p) { var x = p[0] * Math.cos(phi) - p[1] * Math.sin(phi), y = p[0] * Math.sin(phi) + p[1] * Math.cos(phi); return [ox + x * sc_, oy - y * sc_]; },
      toWedge: function (sx_, sy_) { var x = (sx_ - ox) / sc_, y = -(sy_ - oy) / sc_; return [x * Math.cos(-phi) - y * Math.sin(-phi), x * Math.sin(-phi) + y * Math.cos(-phi)]; },
      scale: sc_
    };
  }

  function drawWedge() {
    var W = size(wc), v = view(W), a = S.wedgeAngle(state.n);
    wx.clearRect(0, 0, W, W);
    wx.beginPath(); var p0 = v.toScreen([0, 0]); wx.moveTo(p0[0], p0[1]);
    for (var k = 0; k <= 60; k++) { var q = v.toScreen([Math.cos(a * k / 60), Math.sin(a * k / 60)]); wx.lineTo(q[0], q[1]); }
    wx.closePath(); wx.fillStyle = css('--paper'); wx.fill();
    wx.lineWidth = 2 * (W / 500); wx.strokeStyle = css('--mute'); wx.setLineDash([8, 6]); wx.stroke(); wx.setLineDash([]);
    function path(poly, close) { poly.forEach(function (p, i) { var q = v.toScreen(p); i ? wx.lineTo(q[0], q[1]) : (wx.beginPath(), wx.moveTo(q[0], q[1])); }); if (close) wx.closePath(); }
    state.polys.forEach(function (p) { path(p, true); wx.fillStyle = css('--hole'); wx.fill(); });
    if (state.cur.length) {
      path(state.cur, false); if (state.hover) { var h = v.toScreen(state.hover); wx.lineTo(h[0], h[1]); }
      wx.strokeStyle = css('--acc'); wx.lineWidth = 2.5 * (W / 500); wx.stroke();
      state.cur.forEach(function (p, i) { var q = v.toScreen(p); wx.beginPath(); wx.arc(q[0], q[1], (i === 0 ? 7 : 4) * (W / 500), 0, 7); wx.fillStyle = css('--acc'); wx.fill(); });
    }
  }

  var last = null;
  function drawSheet() {
    var W = size(sc), h = W / 2, R = h * 0.96;
    sx.clearRect(0, 0, W, W);
    var an = S.analyse(state.polys, state.n, ANALYSIS_N); last = an;
    sx.beginPath(); sx.arc(h, h, R, 0, 7); sx.fillStyle = css('--paper'); sx.fill();
    function pt(q) { return [h + q[0] * R, h - q[1] * R]; }
    state.polys.forEach(function (p) {
      S.images(p, state.n).forEach(function (im) {
        sx.beginPath(); im.forEach(function (q, i) { var s = pt(q); i ? sx.lineTo(s[0], s[1]) : sx.moveTo(s[0], s[1]); }); sx.closePath();
        sx.save(); sx.globalCompositeOperation = 'destination-out'; sx.fill('evenodd'); sx.lineWidth = 1; sx.strokeStyle = '#000'; sx.stroke(); sx.restore();
      });
    });
    // Falling apart: tint each separate piece.
    if (an.pieces > 1) {
      var tmp = document.createElement('canvas'); tmp.width = tmp.height = ANALYSIS_N; var tx = tmp.getContext('2d'), id = tx.createImageData(ANALYSIS_N, ANALYSIS_N);
      var colour = {}; an.ids.forEach(function (lab, k) { var hx = PALETTE[k % PALETTE.length]; colour[lab] = [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16)]; });
      for (var i = 0; i < an.labels.length; i++) { var c = colour[an.labels[i]]; if (an.grid[i] === 1 && c) { id.data[4 * i] = c[0]; id.data[4 * i + 1] = c[1]; id.data[4 * i + 2] = c[2]; id.data[4 * i + 3] = 150; } }
      tx.putImageData(id, 0, 0);
      sx.save(); sx.imageSmoothingEnabled = true; sx.drawImage(tmp, h - R, h - R, 2 * R, 2 * R); sx.restore();
    }
    var vd = $('verdict');
    if (!state.polys.length) { vd.textContent = 'Uncut paper'; vd.className = 'verdict'; }
    else if (an.pieces <= 1) { vd.textContent = 'Holds together'; vd.className = 'verdict ok'; }
    else { vd.textContent = 'Falls into ' + an.pieces + ' pieces'; vd.className = 'verdict bad'; }
    $('cutpct').textContent = 'Cut away: ' + (an.cutFrac * 100).toFixed(1) + '%';
    $('shapes').textContent = state.polys.length + (state.polys.length === 1 ? ' shape' : ' shapes') + ' x ' + (2 * state.n) + ' copies' + (an.specks ? ', ' + an.specks + ' loose speck' + (an.specks > 1 ? 's' : '') : '');
  }

  function persist() { var h = '#' + S.encode(state.polys, state.n); try { history.replaceState(null, '', h); } catch (e) {} }
  function redraw() { drawWedge(); drawSheet(); }
  function commitChange() { persist(); redraw(); }

  function eventPoint(e) {
    var r = wc.getBoundingClientRect(), d = wc.width / r.width, v = view(wc.width);
    var p = v.toWedge((e.clientX - r.left) * d, (e.clientY - r.top) * d), q = S.clampToWedge(p[0], p[1], state.n);
    // stick to fold edges and to the centre
    var a = S.wedgeAngle(state.n), rad = Math.hypot(q[0], q[1]), th = Math.atan2(q[1], q[0]), tol = 14 / v.scale;
    if (rad * Math.abs(Math.sin(th)) < tol) q = [rad * Math.cos(th), 0];
    if (rad * Math.abs(Math.sin(a - th)) < tol && rad > 0) { var dd = rad * Math.cos(a - th); q = [dd * Math.cos(a), dd * Math.sin(a)]; }
    if (rad < tol) q = [0, 0];
    return { p: q, near0: state.cur.length > 2 && Math.hypot(v.toScreen(q)[0] - v.toScreen(state.cur[0])[0], v.toScreen(q)[1] - v.toScreen(state.cur[0])[1]) < 14 * (wc.width / 500) };
  }
  function closeShape() {
    if (state.cur.length >= 3 && S.polyArea(state.cur) > 1e-5 && state.polys.length < S.MAX_POLYS) state.polys.push(state.cur);
    else if (state.cur.length) msg('That shape was too small or you have too many shapes, so it was dropped.');
    state.cur = []; commitChange();
  }
  function msg(t) { $('msg').textContent = t; }
  wc.addEventListener('pointerdown', function (e) {
    e.preventDefault(); wc.focus(); msg('');
    var ev = eventPoint(e);
    if (ev.near0) { closeShape(); return; }
    if (state.cur.length >= S.MAX_VERTS) { closeShape(); return; }
    state.cur.push(ev.p); drawWedge();
  });
  wc.addEventListener('pointermove', function (e) { if (!state.cur.length) return; state.hover = eventPoint(e).p; drawWedge(); });
  wc.addEventListener('dblclick', function () { if (state.cur.length > 3) { state.cur.pop(); } closeShape(); });
  wc.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') closeShape();
    else if (e.key === 'Escape') { state.cur = []; drawWedge(); }
  });
  $('undo').onclick = function () { if (state.cur.length) state.cur.pop(); else state.polys.pop(); commitChange(); };
  $('clear').onclick = function () { state.polys = []; state.cur = []; commitChange(); };
  var seed = (Date.now() % 100000);
  $('surprise').onclick = function () { state.cur = []; state.polys = S.surprise(state.n, seed++); commitChange(); };
  sel.onchange = function () {
    var n = parseInt(sel.value, 10); state.cur = [];
    state.polys = state.polys.map(function (p) { return p.map(function (q) { return S.clampToWedge(q[0], q[1], n); }); }).filter(function (p) { return S.polyArea(p) > 1e-5; });
    state.n = n; commitChange();
  };
  function download(name, type, data) { var a = document.createElement('a'), u = typeof data === 'string' ? URL.createObjectURL(new Blob([data], { type: type })) : data; a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  $('svg').onclick = function () { download('snipfold.svg', 'image/svg+xml', S.toSVG(state.polys, state.n, 600)); };
  $('png').onclick = function () { download('snipfold.png', 'image/png', sc.toDataURL('image/png')); };
  $('share').onclick = function () { persist(); var u = location.href; if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { msg('Link copied.'); }, function () { msg(u); }); else msg(u); };
  window.addEventListener('resize', redraw);
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);

  var init = S.decode(location.hash);
  if (init) { state.n = init.n; state.polys = init.polys; }
  else { state.polys = [[[0.45, 0.0], [0.7, 0.0], [0.62, 0.17]], [[0.82, 0.0], [0.95, 0.0], [0.9, 0.12]]]; }
  sel.value = state.n;
  window.__snip = { state: state, S: S, view: view, redraw: redraw, last: function () { return last; } };
  redraw();
})();
