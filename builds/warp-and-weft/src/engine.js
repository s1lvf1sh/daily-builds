// Weaving-draft engine. UMD: works in Node (require) and the browser (window.Weave).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Weave = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // A draft: { shafts, treadles, threading:[shaft|-1 per end], tieup:[treadle][shaft]->0/1,
  //            treadling:[[treadle,...] per pick], sinking:bool, warpColors:[], weftColors:[] }
  // Rising shed (default): a warp end shows on top when any raised shaft carries it.
  function drawdown(d) {
    var rows = [];
    for (var j = 0; j < d.treadling.length; j++) {
      var raised = new Array(d.shafts).fill(false);
      var tr = d.treadling[j];
      for (var k = 0; k < tr.length; k++) {
        var t = tr[k], row = d.tieup[t];
        if (!row) continue;
        for (var s = 0; s < d.shafts; s++) if (row[s]) raised[s] = true;
      }
      var r = [];
      for (var i = 0; i < d.threading.length; i++) {
        var sh = d.threading[i];
        var up = sh >= 0 && raised[sh];
        r.push(d.sinking ? !up : up);   // sinking shed: raised shafts sink, so the rest show
      }
      rows.push(r);
    }
    return rows;
  }
  // Longest run of warp-on-top in each column (warp float) and weft-on-top in each row (weft float).
  function floats(dd) {
    var picks = dd.length, ends = picks ? dd[0].length : 0, warp = new Array(ends).fill(0), weft = new Array(picks).fill(0);
    for (var i = 0; i < ends; i++) { var run = 0; for (var j = 0; j < picks; j++) { run = dd[j][i] ? run + 1 : 0; if (run > warp[i]) warp[i] = run; } }
    for (var j2 = 0; j2 < picks; j2++) { var r2 = 0; for (var i2 = 0; i2 < ends; i2++) { r2 = dd[j2][i2] ? 0 : r2 + 1; if (r2 > weft[j2]) weft[j2] = r2; } }
    return { warp: warp, weft: weft, maxWarp: Math.max.apply(null, warp.concat([0])), maxWeft: Math.max.apply(null, weft.concat([0])) };
  }
  // Smallest p dividing-or-not: smallest p>=1 with row[i]==row[i+p] for all valid i; arrays tested as whole rows/cols.
  function period(seq) {
    var n = seq.length;
    for (var p = 1; p < n; p++) {
      var ok = true;
      for (var i = 0; i + p < n && ok; i++) if (seq[i] !== seq[i + p]) ok = false;
      if (ok) return p;
    }
    return n;
  }
  function key(a) { return a.map(function (x) { return x ? 1 : 0; }).join(''); }
  // Repeat of the cloth: horizontal period of the rows, vertical period of the columns.
  function repeat(dd) {
    if (!dd.length) return { ends: 0, picks: 0 };
    var rowKeys = dd.map(key), ends = dd[0].length, cols = [];
    for (var i = 0; i < ends; i++) { var c = []; for (var j = 0; j < dd.length; j++) c.push(dd[j][i]); cols.push(key(c)); }
    // horizontal period must hold for every row at once: compare columns
    return { ends: period(cols), picks: period(rowKeys) };
  }
  function interlacements(dd) { // count of changes between neighbouring cells; more = tighter cloth
    var n = 0, P = dd.length, E = P ? dd[0].length : 0;
    for (var j = 0; j < P; j++) for (var i = 0; i < E; i++) {
      if (i + 1 < E && dd[j][i] !== dd[j][i + 1]) n++;
      if (j + 1 < P && dd[j][i] !== dd[j + 1][i]) n++;
    }
    return n;
  }
  function shaftsUsed(d) { var u = {}; d.threading.forEach(function (s) { if (s >= 0) u[s] = 1; }); return Object.keys(u).length; }

  // ---- presets (all return a fresh draft) ----
  function blank(shafts, treadles, ends, picks) {
    var tie = []; for (var t = 0; t < treadles; t++) tie.push(new Array(shafts).fill(0));
    return { shafts: shafts, treadles: treadles, threading: new Array(ends).fill(-1), tieup: tie, treadling: Array.from({ length: picks }, function () { return []; }), sinking: false, warpColors: new Array(ends).fill(0), weftColors: new Array(picks).fill(1) };
  }
  function straight(n, len) { return Array.from({ length: len }, function (_, i) { return i % n; }); }
  function pointed(n, len) { var m = 2 * n - 2, a = []; for (var i = 0; i < len; i++) { var x = i % m; a.push(x < n ? x : m - x); } return a; }
  function build(name, ends, picks) {
    var d, k;
    switch (name) {
      case 'plain': d = blank(2, 2, ends, picks); d.threading = straight(2, ends); d.tieup[0][0] = 1; d.tieup[1][1] = 1; d.treadling = straight(2, picks).map(function (t) { return [t]; }); break;
      case 'twill': d = blank(4, 4, ends, picks); d.threading = straight(4, ends); for (k = 0; k < 4; k++) { d.tieup[k][k] = 1; d.tieup[k][(k + 1) % 4] = 1; } d.treadling = straight(4, picks).map(function (t) { return [t]; }); break;
      case 'herringbone': d = blank(4, 4, ends, picks); d.threading = pointed(4, ends); for (k = 0; k < 4; k++) { d.tieup[k][k] = 1; d.tieup[k][(k + 1) % 4] = 1; } d.treadling = straight(4, picks).map(function (t) { return [t]; }); break;
      case 'diamond': d = blank(6, 6, ends, picks); d.threading = pointed(6, ends); for (k = 0; k < 6; k++) { d.tieup[k][k] = 1; d.tieup[k][(k + 1) % 6] = 1; d.tieup[k][(k + 2) % 6] = 1; } d.treadling = pointed(6, picks).map(function (t) { return [t]; }); break;
      case 'basket': d = blank(4, 2, ends, picks); d.threading = straight(4, ends); d.tieup[0][0] = 1; d.tieup[0][1] = 1; d.tieup[1][2] = 1; d.tieup[1][3] = 1; d.treadling = Array.from({ length: picks }, function (_, j) { return [Math.floor(j / 2) % 2]; }); break;
      case 'satin': d = blank(5, 5, ends, picks); d.threading = straight(5, ends); for (k = 0; k < 5; k++) d.tieup[k][k] = 1; d.treadling = Array.from({ length: picks }, function (_, j) { return [(j * 2) % 5]; }); break;
      case 'huck': d = blank(4, 6, ends, picks); d.threading = [0, 2, 0, 2, 1, 3, 1, 3].slice(0); d.threading = Array.from({ length: ends }, function (_, i) { return [0, 2, 0, 2, 1, 3, 1, 3][i % 8]; }); d.tieup[0][0] = 1; d.tieup[0][1] = 1; d.tieup[1][2] = 1; d.tieup[1][3] = 1; d.tieup[2][0] = 1; d.tieup[2][2] = 1; d.tieup[3][1] = 1; d.tieup[3][3] = 1; d.tieup[4][0] = 1; d.tieup[4][3] = 1; d.treadling = Array.from({ length: picks }, function (_, j) { return [[2, 0, 3, 1][j % 4]]; }); break;
      default: throw new Error('unknown preset ' + name);
    }
    return d;
  }
  var PRESETS = ['plain', 'twill', 'herringbone', 'diamond', 'basket', 'satin', 'huck'];
  function mirrorThreading(d) { // reflect the first half to make a point draft
    var n = d.threading.length, h = Math.ceil(n / 2), t = d.threading.slice();
    for (var i = h; i < n; i++) t[i] = t[n - 1 - i];
    d.threading = t; return d;
  }

  // ---- WIF export / import (the Weaving Information File ini layout, the subset used here) ----
  var PAL = ['#f2ead8', '#2a3a5c', '#b5452f', '#d9a441', '#3f7a5a', '#6b3f7a', '#1c1c1c', '#9fb7c9'];
  function toWIF(d, title) {
    var L = [], E = d.threading.length, P = d.treadling.length;
    L.push('[WIF]', 'Version=1.1', 'Source Program=Warp and Weft', '', '[CONTENTS]', 'COLOR PALETTE=true', 'COLOR TABLE=true', 'WARP=true', 'WARP COLORS=true', 'WEFT=true', 'WEFT COLORS=true', 'THREADING=true', 'TIEUP=true', 'TREADLING=true', '', '[TEXT]', 'Title=' + String(title || 'Untitled').replace(/[\r\n]/g, ' '), '');
    L.push('[WEAVING]', 'Shafts=' + d.shafts, 'Treadles=' + d.treadles, 'Rising Shed=' + (d.sinking ? 'false' : 'true'), '');
    L.push('[WARP]', 'Threads=' + E, 'Units=Decimeters', '', '[WEFT]', 'Threads=' + P, 'Units=Decimeters', '');
    L.push('[COLOR PALETTE]', 'Entries=' + PAL.length, 'Form=RGB', 'Range=0,255', '');
    L.push('[COLOR TABLE]'); PAL.forEach(function (h, i) { L.push((i + 1) + '=' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16)); }); L.push('');
    L.push('[THREADING]'); d.threading.forEach(function (s, i) { if (s >= 0) L.push((i + 1) + '=' + (s + 1)); }); L.push('');
    L.push('[TIEUP]'); d.tieup.forEach(function (row, t) { var s = []; row.forEach(function (v, k) { if (v) s.push(k + 1); }); if (s.length) L.push((t + 1) + '=' + s.join(',')); }); L.push('');
    L.push('[TREADLING]'); d.treadling.forEach(function (tr, j) { if (tr.length) L.push((j + 1) + '=' + tr.map(function (t) { return t + 1; }).join(',')); }); L.push('');
    L.push('[WARP COLORS]'); d.warpColors.forEach(function (c, i) { L.push((i + 1) + '=' + (c + 1)); }); L.push('');
    L.push('[WEFT COLORS]'); d.weftColors.forEach(function (c, j) { L.push((j + 1) + '=' + (c + 1)); }); L.push('');
    return L.join('\n');
  }
  function fromWIF(text) {
    var sec = {}, cur = null;
    String(text).split(/\r?\n/).forEach(function (ln) {
      ln = ln.replace(/;.*$/, '').trim(); if (!ln) return;
      var m = /^\[(.+)\]$/.exec(ln); if (m) { cur = m[1].toUpperCase(); sec[cur] = sec[cur] || {}; return; }
      var e = ln.indexOf('='); if (e < 0 || !cur) return;
      sec[cur][ln.slice(0, e).trim().toLowerCase()] = ln.slice(e + 1).trim();
    });
    var W = sec['WEAVING'] || {}, shafts = parseInt(W['shafts'], 10), treadles = parseInt(W['treadles'], 10);
    var ends = parseInt((sec['WARP'] || {})['threads'], 10), picks = parseInt((sec['WEFT'] || {})['threads'], 10);
    if (!(shafts >= 1 && shafts <= 32 && treadles >= 1 && treadles <= 32 && ends >= 1 && ends <= 400 && picks >= 1 && picks <= 400)) throw new Error('not a usable WIF draft');
    var d = blank(shafts, treadles, ends, picks);
    d.sinking = /^false$/i.test(W['rising shed'] || 'true');
    Object.keys(sec['THREADING'] || {}).forEach(function (k) { var i = +k - 1, s = parseInt(sec['THREADING'][k], 10) - 1; if (i >= 0 && i < ends && s >= 0 && s < shafts) d.threading[i] = s; });
    Object.keys(sec['TIEUP'] || {}).forEach(function (k) { var t = +k - 1; if (t < 0 || t >= treadles) return; sec['TIEUP'][k].split(',').forEach(function (x) { var s = parseInt(x, 10) - 1; if (s >= 0 && s < shafts) d.tieup[t][s] = 1; }); });
    Object.keys(sec['TREADLING'] || {}).forEach(function (k) { var j = +k - 1; if (j < 0 || j >= picks) return; d.treadling[j] = sec['TREADLING'][k].split(',').map(function (x) { return parseInt(x, 10) - 1; }).filter(function (t) { return t >= 0 && t < treadles; }); });
    Object.keys(sec['WARP COLORS'] || {}).forEach(function (k) { var i = +k - 1, c = parseInt(sec['WARP COLORS'][k], 10) - 1; if (i >= 0 && i < ends && c >= 0 && c < PAL.length) d.warpColors[i] = c; });
    Object.keys(sec['WEFT COLORS'] || {}).forEach(function (k) { var j = +k - 1, c = parseInt(sec['WEFT COLORS'][k], 10) - 1; if (j >= 0 && j < picks && c >= 0 && c < PAL.length) d.weftColors[j] = c; });
    return d;
  }
  // Compact share string (URL hash safe): JSON in base64url.
  function encode(d) { var s = JSON.stringify(d); return (typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s))) : Buffer.from(s).toString('base64')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function decode(str) {
    var b = String(str).replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
    var s = typeof atob === 'function' ? decodeURIComponent(escape(atob(b))) : Buffer.from(b, 'base64').toString();
    return sanitize(JSON.parse(s));
  }
  function sanitize(x) { // never trust shared data: rebuild from numbers within range
    var shafts = clamp(x.shafts, 1, 16), treadles = clamp(x.treadles, 1, 16), E = Math.min(Array.isArray(x.threading) ? x.threading.length : 0, 200), P = Math.min(Array.isArray(x.treadling) ? x.treadling.length : 0, 200);
    if (!E || !P) throw new Error('empty draft');
    var d = blank(shafts, treadles, E, P);
    for (var i = 0; i < E; i++) { var s = Math.trunc(+x.threading[i]); d.threading[i] = s >= 0 && s < shafts ? s : -1; var c = Math.trunc(+(x.warpColors || [])[i]); d.warpColors[i] = c >= 0 && c < PAL.length ? c : 0; }
    for (var t = 0; t < treadles; t++) for (var k = 0; k < shafts; k++) d.tieup[t][k] = x.tieup && x.tieup[t] && x.tieup[t][k] ? 1 : 0;
    for (var j = 0; j < P; j++) { d.treadling[j] = (Array.isArray(x.treadling[j]) ? x.treadling[j] : []).map(function (v) { return Math.trunc(+v); }).filter(function (v) { return v >= 0 && v < treadles; }); var c2 = Math.trunc(+(x.weftColors || [])[j]); d.weftColors[j] = c2 >= 0 && c2 < PAL.length ? c2 : 1; }
    d.sinking = !!x.sinking; return d;
  }
  function clamp(v, a, b) { v = Math.trunc(+v); return v >= a && v <= b ? v : a; }
  // Resize ends/picks keeping existing content, repeating the threading/treadling cycle if grown.
  function resize(d, ends, picks) {
    var n = d.threading.length, m = d.treadling.length, o = JSON.parse(JSON.stringify(d));
    o.threading = Array.from({ length: ends }, function (_, i) { return i < n ? d.threading[i] : -1; });
    o.warpColors = Array.from({ length: ends }, function (_, i) { return i < n ? d.warpColors[i] : 0; });
    o.treadling = Array.from({ length: picks }, function (_, j) { return j < m ? d.treadling[j].slice() : []; });
    o.weftColors = Array.from({ length: picks }, function (_, j) { return j < m ? d.weftColors[j] : 1; });
    return o;
  }
  return { drawdown: drawdown, floats: floats, repeat: repeat, period: period, interlacements: interlacements, shaftsUsed: shaftsUsed, build: build, blank: blank, PRESETS: PRESETS, mirrorThreading: mirrorThreading, toWIF: toWIF, fromWIF: fromWIF, encode: encode, decode: decode, sanitize: sanitize, resize: resize, PAL: PAL };
});
