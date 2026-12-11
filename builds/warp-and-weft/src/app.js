(function () {
  'use strict';
  var W = window.Weave, PAL = W.PAL;
  var $ = function (id) { return document.getElementById(id); };
  var draft, undoStack = [], brush = 1, limit = 5, preset = 'twill';
  var cv = $('draft'), cx = cv.getContext('2d'), cloth = $('cloth'), cc = cloth.getContext('2d');
  var geo = null, hot = null;

  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }
  function say(t) { $('msg').textContent = t; }
  function push() { undoStack.push(JSON.stringify(draft)); if (undoStack.length > 60) undoStack.shift(); }
  function setDraft(d) { draft = d; sync(); }
  function save() { try { history.replaceState(null, '', '#' + W.encode(draft)); } catch (e) {} }

  // ---- layout ----
  function layout() {
    var E = draft.threading.length, P = draft.treadling.length, S = draft.shafts, T = draft.treadles;
    var avail = Math.min(cv.parentElement.clientWidth - 24, 900);
    var c = Math.max(6, Math.min(18, Math.floor(avail / (E + T + 3))));
    var g = c; // gap
    var g0 = { c: c, E: E, P: P, S: S, T: T };
    g0.warpY = 0; g0.thrY = c + 2; g0.ddY = g0.thrY + S * c + g; g0.ddX = 0;
    g0.tieX = E * c + g; g0.wefX = g0.tieX + T * c + 2;
    g0.w = g0.wefX + c; g0.h = g0.ddY + P * c;
    return g0;
  }
  function draw() {
    geo = layout();
    var g = geo, c = g.c, dpr = window.devicePixelRatio || 1;
    cv.width = g.w * dpr; cv.height = g.h * dpr; cv.style.width = g.w + 'px'; cv.style.height = g.h + 'px';
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var line = css('--line'), ink = css('--ink'), acc = css('--acc'), warn = css('--warn');
    cx.clearRect(0, 0, g.w, g.h);
    var dd = W.drawdown(draft), fl = W.floats(dd);
    // colour strips
    for (var i = 0; i < g.E; i++) { cx.fillStyle = PAL[draft.warpColors[i]]; cx.fillRect(i * c, g.warpY, c, c); cx.strokeStyle = line; cx.strokeRect(i * c + .5, g.warpY + .5, c - 1, c - 1); }
    for (var j = 0; j < g.P; j++) { cx.fillStyle = PAL[draft.weftColors[j]]; cx.fillRect(g.wefX, g.ddY + j * c, c, c); cx.strokeStyle = line; cx.strokeRect(g.wefX + .5, g.ddY + j * c + .5, c - 1, c - 1); }
    // threading (shaft 0 at the bottom)
    function sy(s) { return g.thrY + (g.S - 1 - s) * c; }
    cx.strokeStyle = line; cx.lineWidth = 1;
    for (var s = 0; s < g.S; s++) for (var i2 = 0; i2 < g.E; i2++) { cx.strokeRect(i2 * c + .5, sy(s) + .5, c - 1, c - 1); }
    cx.fillStyle = ink;
    for (var i3 = 0; i3 < g.E; i3++) { var sh = draft.threading[i3]; if (sh >= 0) cx.fillRect(i3 * c + 1, sy(sh) + 1, c - 2, c - 2); }
    // tie-up
    for (var t = 0; t < g.T; t++) for (var s2 = 0; s2 < g.S; s2++) {
      var x = g.tieX + t * c, y = sy(s2); cx.strokeRect(x + .5, y + .5, c - 1, c - 1);
      if (draft.tieup[t][s2]) { cx.fillStyle = acc; cx.fillRect(x + 1, y + 1, c - 2, c - 2); }
    }
    // treadling
    for (var j2 = 0; j2 < g.P; j2++) for (var t2 = 0; t2 < g.T; t2++) {
      var x2 = g.tieX + t2 * c, y2 = g.ddY + j2 * c; cx.strokeStyle = line; cx.strokeRect(x2 + .5, y2 + .5, c - 1, c - 1);
      if (draft.treadling[j2].indexOf(t2) >= 0) { cx.fillStyle = acc; cx.fillRect(x2 + 1, y2 + 1, c - 2, c - 2); }
    }
    // drawdown
    for (var j3 = 0; j3 < g.P; j3++) for (var i4 = 0; i4 < g.E; i4++) {
      cx.fillStyle = dd[j3][i4] ? PAL[draft.warpColors[i4]] : PAL[draft.weftColors[j3]];
      cx.fillRect(i4 * c, g.ddY + j3 * c, c, c);
    }
    cx.strokeStyle = 'rgba(0,0,0,.18)';
    for (var j4 = 0; j4 < g.P; j4++) for (var i5 = 0; i5 < g.E; i5++) cx.strokeRect(i5 * c + .5, g.ddY + j4 * c + .5, c - 1, c - 1);
    // long floats: outline whole run
    cx.strokeStyle = warn; cx.lineWidth = 2;
    for (var i6 = 0; i6 < g.E; i6++) { var run = 0; for (var j5 = 0; j5 <= g.P; j5++) { if (j5 < g.P && dd[j5][i6]) run++; else { if (run > limit) cx.strokeRect(i6 * c + 1, g.ddY + (j5 - run) * c + 1, c - 2, run * c - 2); run = 0; } } }
    for (var j6 = 0; j6 < g.P; j6++) { var r = 0; for (var i7 = 0; i7 <= g.E; i7++) { if (i7 < g.E && !dd[j6][i7]) r++; else { if (r > limit) cx.strokeRect((i7 - r) * c + 1, g.ddY + j6 * c + 1, r * c - 2, c - 2); r = 0; } } }
    cx.lineWidth = 1;
    drawCloth(dd);
    stats(dd, fl);
  }
  function drawCloth(dd) {
    var E = draft.threading.length, P = draft.treadling.length;
    var px = 8, w = Math.min(424, Math.max(200, cloth.parentElement.clientWidth - 24)), h = Math.round(w * 0.8);
    var dpr = window.devicePixelRatio || 1;
    cloth.width = w * dpr; cloth.height = h * dpr; cloth.style.width = w + 'px'; cloth.style.height = h + 'px';
    cc.setTransform(dpr, 0, 0, dpr, 0, 0);
    cc.fillStyle = '#000'; cc.fillRect(0, 0, w, h);
    for (var y = 0; y * px < h; y++) for (var x = 0; x * px < w; x++) {
      var j = y % P, i = x % E, up = dd[j][i], col = up ? PAL[draft.warpColors[i]] : PAL[draft.weftColors[j]];
      cc.fillStyle = col;
      // a thread is a short rounded bar, vertical for warp, horizontal for weft
      var X = x * px, Y = y * px;
      cc.beginPath();
      if (up) cc.roundRect(X + 1, Y, px - 2, px, 2); else cc.roundRect(X, Y + 1, px, px - 2, 2);
      cc.fill();
      cc.fillStyle = 'rgba(255,255,255,.16)';
      if (up) cc.fillRect(X + 2, Y, 1, px); else cc.fillRect(X, Y + 2, px, 1);
    }
  }
  function stats(dd, fl) {
    var rp = W.repeat(dd), used = W.shaftsUsed(draft), E = draft.threading.length, P = draft.treadling.length;
    var blankPick = draft.treadling.filter(function (t) { return !t.length; }).length, blankEnd = draft.threading.filter(function (s) { return s < 0; }).length;
    var warnW = fl.maxWarp > limit, warnF = fl.maxWeft > limit;
    var inter = W.interlacements(dd), maxI = (E - 1) * P + E * (P - 1), dens = Math.round(100 * inter / maxI);
    var h = '';
    h += '<div class="stat"><b>' + rp.ends + ' × ' + rp.picks + '</b><span>pattern repeat (ends × picks)</span></div>';
    h += '<div class="stat"><b>' + used + ' of ' + draft.shafts + '</b><span>shafts used</span></div>';
    h += '<div class="stat"><b class="' + (warnW ? 'warn' : 'good') + '">' + fl.maxWarp + '</b><span>longest warp float' + (warnW ? ' (over ' + limit + ')' : '') + '</span></div>';
    h += '<div class="stat"><b class="' + (warnF ? 'warn' : 'good') + '">' + fl.maxWeft + '</b><span>longest weft float' + (warnF ? ' (over ' + limit + ')' : '') + '</span></div>';
    h += '<div class="stat"><b>' + dens + '%</b><span>interlacement (higher is firmer cloth)</span></div>';
    if (blankPick || blankEnd) h += '<div class="stat"><b class="warn">' + (blankEnd + blankPick) + '</b><span>' + blankEnd + ' unthreaded ends, ' + blankPick + ' picks with no treadle</span></div>';
    $('stats').innerHTML = h;
  }

  // ---- UI wiring ----
  function fillSel(id, vals, cur) { var s = $(id); s.innerHTML = vals.map(function (v) { return '<option' + (v === cur ? ' selected' : '') + '>' + v + '</option>'; }).join(''); }
  function sync() {
    fillSel('ends', [8, 12, 16, 24, 32, 40, 48, 64, 96], draft.threading.length);
    fillSel('picks', [8, 12, 16, 24, 32, 40, 48, 64, 96], draft.treadling.length);
    fillSel('shafts', [2, 3, 4, 5, 6, 8, 10, 12, 16], draft.shafts);
    fillSel('treadles', [2, 3, 4, 5, 6, 8, 10, 12, 16], draft.treadles);
    var sel = function (id, v) { var s = $(id); if (!Array.prototype.some.call(s.options, function (o) { return +o.value === v; })) { var o = document.createElement('option'); o.textContent = v; o.value = v; s.appendChild(o); } s.value = v; };
    sel('ends', draft.threading.length); sel('picks', draft.treadling.length); sel('shafts', draft.shafts); sel('treadles', draft.treadles);
    $('shed').textContent = draft.sinking ? 'Sinking shed' : 'Rising shed'; $('shed').setAttribute('aria-pressed', draft.sinking);
    draw(); save();
  }
  function mkPresets() {
    $('presets').innerHTML = W.PRESETS.map(function (p) { return '<button data-p="' + p + '">' + p[0].toUpperCase() + p.slice(1) + '</button>'; }).join('');
    $('presets').onclick = function (e) {
      var p = e.target.getAttribute && e.target.getAttribute('data-p'); if (!p) return;
      push(); preset = p; var E = draft.threading.length, P = draft.treadling.length;
      setDraft(W.build(p, E, P)); say(p[0].toUpperCase() + p.slice(1) + ' loaded. Change one square in a grid to see what it does.');
      Array.prototype.forEach.call($('presets').children, function (b) { b.classList.toggle('on', b.getAttribute('data-p') === p); });
    };
  }
  function mkSwatches() {
    $('sw').innerHTML = PAL.map(function (c, i) { return '<button data-c="' + i + '" style="background:' + c + '" aria-label="Colour ' + (i + 1) + '"' + (i === brush ? ' class="on"' : '') + '></button>'; }).join('');
    $('sw').onclick = function (e) { var c = e.target.getAttribute && e.target.getAttribute('data-c'); if (c == null) return; brush = +c; Array.prototype.forEach.call($('sw').children, function (b) { b.classList.toggle('on', +b.getAttribute('data-c') === brush); }); say('Painting with colour ' + (brush + 1) + '. Click or drag along a colour strip.'); };
  }
  function hit(ev) {
    var r = cv.getBoundingClientRect(), x = (ev.clientX - r.left) * (geo.w / r.width), y = (ev.clientY - r.top) * (geo.h / r.height), g = geo, c = g.c;
    if (y >= g.warpY && y < g.warpY + c && x >= 0 && x < g.E * c) return { k: 'warpc', i: Math.floor(x / c) };
    if (y >= g.thrY && y < g.thrY + g.S * c && x >= 0 && x < g.E * c) return { k: 'thr', i: Math.floor(x / c), s: g.S - 1 - Math.floor((y - g.thrY) / c) };
    if (y >= g.thrY && y < g.thrY + g.S * c && x >= g.tieX && x < g.tieX + g.T * c) return { k: 'tie', t: Math.floor((x - g.tieX) / c), s: g.S - 1 - Math.floor((y - g.thrY) / c) };
    if (y >= g.ddY && y < g.ddY + g.P * c && x >= g.tieX && x < g.tieX + g.T * c) return { k: 'tread', t: Math.floor((x - g.tieX) / c), j: Math.floor((y - g.ddY) / c) };
    if (y >= g.ddY && y < g.ddY + g.P * c && x >= g.wefX && x < g.wefX + c) return { k: 'weftc', j: Math.floor((y - g.ddY) / c) };
    if (y >= g.ddY && y < g.ddY + g.P * c && x >= 0 && x < g.E * c) return { k: 'dd', i: Math.floor(x / c), j: Math.floor((y - g.ddY) / c) };
    return null;
  }
  function apply(h, drag) {
    if (!h) return;
    if (h.k === 'warpc') draft.warpColors[h.i] = brush;
    else if (h.k === 'weftc') draft.weftColors[h.j] = brush;
    else if (drag) return;
    else if (h.k === 'thr') draft.threading[h.i] = draft.threading[h.i] === h.s ? -1 : h.s;
    else if (h.k === 'tie') draft.tieup[h.t][h.s] = draft.tieup[h.t][h.s] ? 0 : 1;
    else if (h.k === 'tread') { var a = draft.treadling[h.j], p = a.indexOf(h.t); if (p >= 0) a.splice(p, 1); else a.push(h.t); }
    else if (h.k === 'dd') { var d0 = W.drawdown(draft)[h.j][h.i]; say('The cloth is drawn from the three grids. Edit the threading, tie-up or treadling. This square shows ' + (d0 ? 'warp' : 'weft') + ' on top.'); return; }
    draw(); save();
  }
  var down = false, last = null;
  cv.addEventListener('pointerdown', function (e) { var h = hit(e); if (!h) return; if (h.k !== 'dd') push(); down = true; cv.setPointerCapture(e.pointerId); last = JSON.stringify(h); apply(h, false); });
  cv.addEventListener('pointermove', function (e) { if (!down) return; var h = hit(e); if (!h) return; var k = JSON.stringify(h); if (k === last) return; last = k; apply(h, true); });
  cv.addEventListener('pointerup', function () { down = false; });
  cv.addEventListener('pointercancel', function () { down = false; });

  function resizeTo() { push(); var d = W.resize(draft, +$('ends').value, +$('picks').value); setDraft(d); }
  $('ends').onchange = resizeTo; $('picks').onchange = resizeTo;
  function reshape() {
    push(); var S = +$('shafts').value, T = +$('treadles').value, d = JSON.parse(JSON.stringify(draft));
    d.shafts = S; d.treadles = T;
    d.threading = d.threading.map(function (s) { return s < S ? s : -1; });
    d.tieup = Array.from({ length: T }, function (_, t) { return Array.from({ length: S }, function (_, s) { return d.tieup[t] && d.tieup[t][s] ? 1 : 0; }); });
    d.treadling = d.treadling.map(function (a) { return a.filter(function (t) { return t < T; }); });
    setDraft(d);
  }
  $('shafts').onchange = reshape; $('treadles').onchange = reshape;
  $('shed').onclick = function () { push(); draft.sinking = !draft.sinking; sync(); say(draft.sinking ? 'Sinking shed: lifted shafts go down, so the cloth inverts.' : 'Rising shed: lifted shafts bring the warp to the top.'); };
  $('mirrorT').onclick = function () { push(); W.mirrorThreading(draft); sync(); say('Second half of the threading now mirrors the first: a point draft.'); };
  $('mirrorP').onclick = function () {
    push(); var n = draft.treadling.length, h = Math.ceil(n / 2);
    for (var j = h; j < n; j++) draft.treadling[j] = draft.treadling[n - 1 - j].slice();
    sync(); say('Second half of the treadling now mirrors the first.');
  };
  $('rand').onclick = function () {
    push(); var d = W.blank(draft.shafts, draft.treadles, draft.threading.length, draft.treadling.length), S = d.shafts, T = d.treadles;
    var rnd = function (n) { return Math.floor(Math.random() * n); };
    var run = Math.max(3, S), th = []; for (var i = 0; i < run; i++) th.push(rnd(S));
    d.threading = d.threading.map(function (_, i) { return th[i % run]; });
    for (var t = 0; t < T; t++) { var any = false; for (var s = 0; s < S; s++) { d.tieup[t][s] = Math.random() < 0.5 ? 1 : 0; any = any || d.tieup[t][s]; } if (!any) d.tieup[t][rnd(S)] = 1; }
    var pk = []; for (var j = 0; j < Math.max(4, T); j++) pk.push(rnd(T));
    d.treadling = d.treadling.map(function (_, j) { return [pk[j % pk.length]]; });
    d.warpColors = draft.warpColors.slice(); d.weftColors = draft.weftColors.slice();
    d.sinking = draft.sinking; setDraft(d); say('A random draft. Press again for another, or mirror the threading to tidy it.');
  };
  $('clear').onclick = function () { push(); var d = W.blank(draft.shafts, draft.treadles, draft.threading.length, draft.treadling.length); d.warpColors = draft.warpColors.slice(); d.weftColors = draft.weftColors.slice(); setDraft(d); say('Cleared. Thread a few ends and press a treadle.'); };
  $('undo').onclick = function () { if (!undoStack.length) return say('Nothing to undo.'); setDraft(W.sanitize(JSON.parse(undoStack.pop()))); };
  $('lim').oninput = function () { var v = Math.trunc(+$('lim').value); if (v >= 2 && v <= 40) { limit = v; draw(); } };

  function download(name, blob) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  $('wif').onclick = function () { download('draft.wif', new Blob([W.toWIF(draft, 'Warp and Weft draft')], { type: 'text/plain' })); say('Saved draft.wif.'); };
  $('wifin').onchange = function (e) {
    var f = e.target.files[0]; if (!f) return;
    if (f.size > 500000) return say('That file is too large for a draft.');
    f.text().then(function (t) { try { push(); setDraft(W.fromWIF(t)); say('Opened ' + f.name.replace(/[^\w. -]/g, '') + '.'); } catch (err) { undoStack.pop(); say('Could not read that file as a WIF draft.'); } });
  };
  $('png').onclick = function () { cloth.toBlob(function (b) { download('cloth.png', b); }); say('Saved cloth.png.'); };
  $('share').onclick = function () { save(); var u = location.href; if (navigator.clipboard) navigator.clipboard.writeText(u).then(function () { say('Link copied. The draft is in the address.'); }, function () { say('Copy the address bar: the draft is in it.'); }); else say('Copy the address bar: the draft is in it.'); };
  window.addEventListener('resize', function () { draw(); });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', draw);

  mkPresets(); mkSwatches();
  var start;
  try { start = location.hash.length > 1 ? W.decode(location.hash.slice(1)) : null; } catch (e) { start = null; }
  if (!start) { start = W.build('twill', 32, 32); start.warpColors = start.warpColors.map(function (_, i) { return i % 8 < 4 ? 0 : 3; }); }
  draft = start; sync();
  Array.prototype.forEach.call($('presets').children, function (b) { b.classList.toggle('on', !location.hash && b.getAttribute('data-p') === 'twill'); });
  window.__weave = { get: function () { return JSON.parse(JSON.stringify(draft)); }, set: function (d) { setDraft(W.sanitize(d)); }, geo: function () { return geo; } };
  window.__weaveReady = true;
})();
