// Prism Path engine: beam tracing, an exact solver and a seeded level generator.
// Plain script: works in the browser (window.Prism) and in Node (module.exports).
(function (root) {
  'use strict';
  // Directions: 0 up, 1 right, 2 down, 3 left.
  var DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  // '/' turns up<->right and down<->left; '\' turns up<->left and down<->right.
  var SLASH = [1, 0, 3, 2], BACK = [3, 2, 1, 0];
  // Cells: '.' empty, '#' wall, 'o' target, '/' and '\' mirrors, 's' and 'z' half-silvered
  // mirrors (the beam goes on straight AND reflects like '/' or '\' respectively), 'S' source.
  function reflect(ch, d) { return (ch === '/' || ch === 's') ? SLASH[d] : BACK[d]; }
  function isMirror(ch) { return ch === '/' || ch === '\\'; }
  function isSplit(ch) { return ch === 's' || ch === 'z'; }

  // board = { w, h, cells: string of w*h chars, source: {x, y, d} }  (source cell holds 'S')
  function parse(rows) {
    var h = rows.length, w = rows[0].length, cells = rows.join(''), src = null;
    for (var i = 0; i < cells.length; i++) if (cells[i] === 'S') src = { x: i % w, y: (i / w) | 0 };
    return { w: w, h: h, cells: cells, source: src };
  }

  // Trace the beam. `placed` maps cell index -> '/' or '\' (player mirrors on empty cells).
  // Returns { lit: Set of cell indexes the beam enters, edges: [[from, to, dir]], loops: boolean }.
  function trace(board, dir, placed) {
    placed = placed || {};
    var w = board.w, h = board.h, lit = new Set(), edges = [], seen = new Set();
    var si = board.source.y * w + board.source.x;
    var stack = [[si, dir]];
    while (stack.length) {
      var st = stack.pop(), idx = st[0], d = st[1];
      var x = idx % w, y = (idx / w) | 0, nx = x + DX[d], ny = y + DY[d];
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      var ni = ny * w + nx, ch = board.cells[ni];
      if (ch === '#' || ch === 'S') continue;
      if (ch === '.' && placed[ni]) ch = placed[ni];
      var outs;
      if (isMirror(ch)) outs = [reflect(ch, d)];
      else if (isSplit(ch)) outs = [d, reflect(ch, d)];
      else outs = [d];
      lit.add(ni);
      for (var k = 0; k < outs.length; k++) {
        edges.push([idx, ni, d]);
        var key = ni * 4 + outs[k];
        if (seen.has(key)) continue;
        seen.add(key); stack.push([ni, outs[k]]);
      }
    }
    return { lit: lit, edges: edges };
  }

  function targets(board) { var t = []; for (var i = 0; i < board.cells.length; i++) if (board.cells[i] === 'o') t.push(i); return t; }
  function solved(board, dir, placed) {
    var lit = trace(board, dir, placed).lit, t = targets(board);
    for (var i = 0; i < t.length; i++) if (!lit.has(t[i])) return false;
    return true;
  }

  // Exact solver: the fewest player mirrors that light every target (or null within `max`).
  // Only cells the beam currently reaches can matter, so it grows the placement one mirror at a
  // time on lit empty cells (iterative deepening). Returns { count, placed } or null.
  function solve(board, dir, max) {
    var seen = new Set();
    for (var k = 0; k <= max; k++) {
      var r = go({}, k); if (r) return { count: k, placed: r };
    }
    return null;
    function go(placed, left) {
      var res = trace(board, dir, placed), t = targets(board), ok = true;
      for (var i = 0; i < t.length; i++) if (!res.lit.has(t[i])) { ok = false; break; }
      if (ok) return placed;
      if (left === 0) return null;
      var key = left + ':' + Object.keys(placed).sort(function (a, b) { return a - b; }).map(function (c) { return c + placed[c]; }).join(',');
      if (seen.has(key)) return null; seen.add(key);
      var cand = Array.from(res.lit).filter(function (c) { return board.cells[c] === '.' && !placed[c]; }).sort(function (a, b) { return a - b; });
      for (var j = 0; j < cand.length; j++) for (var m = 0; m < 2; m++) {
        var p2 = Object.assign({}, placed); p2[cand[j]] = m ? '\\' : '/';
        var r = go(p2, left - 1); if (r) return r;
      }
      return null;
    }
  }

  // Small seeded random generator (mulberry32).
  function rng(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Make a level from a seed: hide a solution, light some cells, ask the solver for the true
  // minimum, and keep only levels needing 3 to 5 mirrors. Budget = that minimum.
  function generate(seed, size) {
    size = size || 8;
    var r = rng(seed * 2654435761 + 12345);
    var ri = function (n) { return Math.floor(r() * n); };
    for (var attempt = 0; attempt < 400; attempt++) {
      var w = size, h = size, cells = [];
      for (var i = 0; i < w * h; i++) cells.push('.');
      var nWalls = 4 + ri(5);
      for (i = 0; i < nWalls; i++) cells[ri(w * h)] = '#';
      // source on an edge, firing inward
      var d = ri(4), sx, sy;
      if (d === 1) { sx = 0; sy = ri(h); } else if (d === 3) { sx = w - 1; sy = ri(h); }
      else if (d === 2) { sy = 0; sx = ri(w); } else { sy = h - 1; sx = ri(w); }
      cells[sy * w + sx] = 'S';
      var nSplit = ri(3) === 0 ? 1 : 0;
      for (i = 0; i < nSplit; i++) { var c = ri(w * h); if (cells[c] === '.') cells[c] = r() < 0.5 ? 's' : 'z'; }
      var board = { w: w, h: h, cells: cells.join(''), source: { x: sx, y: sy } };
      // hide a solution by walking the beam: go a random distance, put a mirror, turn, repeat
      var hidden = {}, m = 4 + ri(3), cx = sx, cy = sy, cd = d;
      for (i = 0; i < m; i++) {
        var len = 1 + ri(5), px = cx, py = cy;
        for (var st = 0; st < len; st++) {
          var tx = px + DX[cd], ty = py + DY[cd];
          if (tx < 0 || ty < 0 || tx >= w || ty >= h || board.cells[ty * w + tx] !== '.') break;
          px = tx; py = ty;
        }
        if (px === cx && py === cy) break;
        var mi = py * w + px, mc = r() < 0.5 ? '/' : '\\';
        hidden[mi] = mc; cd = reflect(mc, cd); cx = px; cy = py;
      }
      var lit = Array.from(trace(board, d, hidden).lit).filter(function (c) { return board.cells[c] === '.' && !hidden[c]; });
      if (lit.length < 10) continue;
      // targets: lit cells, spread out (not neighbours of each other), 3 or 4 of them
      var want = 3 + ri(2), tg = [];
      lit.sort(function (a, b) { return a - b; });
      for (i = lit.length - 1; i > 0; i--) { var jj = ri(i + 1), tmp = lit[i]; lit[i] = lit[jj]; lit[jj] = tmp; } // Fisher-Yates: same result in every engine
      for (i = 0; i < lit.length && tg.length < want; i++) {
        var ok = true;
        for (var j = 0; j < tg.length; j++) if (Math.abs((tg[j] % w) - (lit[i] % w)) + Math.abs(((tg[j] / w) | 0) - ((lit[i] / w) | 0)) < 2) ok = false;
        if (ok) tg.push(lit[i]);
      }
      if (tg.length < want) continue;
      var arr = board.cells.split('');
      tg.forEach(function (c) { arr[c] = 'o'; });
      board.cells = arr.join('');
      var s = solve(board, d, 6);
      if (!s || s.count < 3 || s.count > 5) continue;
      return { board: board, dir: d, budget: s.count, seed: seed };
    }
    return null;
  }

  // Day number for the daily level: the date as YYYYMMDD.
  function dailySeed(date) { return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate(); }

  var api = { DX: DX, DY: DY, parse: parse, trace: trace, targets: targets, solved: solved, solve: solve, generate: generate, rng: rng, dailySeed: dailySeed, reflect: reflect };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Prism = api;
})(typeof window !== 'undefined' ? window : globalThis);
