(function () {
  'use strict';
  var P = window.Prism, $ = function (id) { return document.getElementById(id); };
  var cv = $('board'), ctx = cv.getContext('2d');
  var level, placed, cursor = 0, solution = null, hinted = {}, flash = '', t0 = performance.now();
  var KEY = 'prism-path-solved-v1';
  function solvedLog() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } }
  function saveSolved(seed, n) { try { var s = solvedLog(); s[seed] = n; localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
  function dayStr(seed) { var s = String(seed); return s.slice(0, 4) + '-' + s.slice(4, 6) + '-' + s.slice(6); }
  function streak() {
    var s = solvedLog(), d = new Date(), n = 0;
    if (!s[P.dailySeed(d)]) d.setDate(d.getDate() - 1);
    while (s[P.dailySeed(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  function load(seed) {
    level = P.generate(seed); placed = {}; hinted = {}; solution = null; flash = '';
    location.replace('#' + seed);
    $('seed').value = seed;
    $('title').textContent = seed >= 20000101 && seed <= 99991231 ? 'Level of ' + dayStr(seed) : 'Level ' + seed;
    refresh();
  }
  function used() { return Object.keys(placed).length; }
  function state() { return P.trace(level.board, level.dir, placed); }
  function isWon() { return P.solved(level.board, level.dir, placed); }

  function refresh() {
    var res = state(), tg = P.targets(level.board), lit = tg.filter(function (c) { return res.lit.has(c); }).length;
    var won = lit === tg.length;
    $('used').textContent = used() + ' of ' + level.budget;
    $('lit').textContent = lit + ' of ' + tg.length;
    var msg = won ? 'Solved with ' + used() + ' mirror' + (used() === 1 ? '' : 's') + '. That is the fewest possible.' : (flash || 'Light every ring. Click a square to place or turn a mirror.');
    $('status').textContent = msg; $('status').className = won ? 'win' : '';
    cv.setAttribute('aria-label', 'Puzzle board, ' + level.board.w + ' by ' + level.board.h + '. ' + lit + ' of ' + tg.length + ' targets lit, ' + used() + ' of ' + level.budget + ' mirrors used.');
    cv.dataset.lit = lit; cv.dataset.targets = tg.length; cv.dataset.used = used(); cv.dataset.budget = level.budget; cv.dataset.won = won ? '1' : '0';
    if (won && !solutionShown) saveSolved(level.seed, used());
    $('streak').textContent = streak() ? streak() + '-day streak' : 'no streak yet';
    draw();
  }
  var solutionShown = false;

  function cycle(i) {
    var ch = level.board.cells[i]; if (ch !== '.') return;
    var cur = placed[i];
    if (!cur) { if (used() >= level.budget) { flash = 'All ' + level.budget + ' mirrors are on the board. Remove one first (click until the square is empty).'; refresh(); return; } placed[i] = '/'; }
    else if (cur === '/') placed[i] = '\\'; else delete placed[i];
    flash = ''; solutionShown = false; refresh();
  }

  // ---- drawing ----
  function layout() {
    var cs = Math.min(cv.clientWidth, 640) / level.board.w; return cs;
  }
  function resize() {
    var w = Math.min($('wrap').clientWidth, 640), dpr = window.devicePixelRatio || 1;
    cv.style.width = w + 'px'; cv.style.height = w * level.board.h / level.board.w + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(w * level.board.h / level.board.w * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }
  function draw() {
    if (!level) return;
    var b = level.board, w = parseFloat(cv.style.width) || cv.clientWidth, cs = w / b.w, res = state();
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#0d1020'; ctx.fillRect(0, 0, w, cs * b.h);
    for (var i = 0; i < b.cells.length; i++) {
      var x = (i % b.w) * cs, y = Math.floor(i / b.w) * cs, ch = b.cells[i];
      ctx.fillStyle = (((i % b.w) + Math.floor(i / b.w)) & 1) ? '#12172b' : '#10142a'; ctx.fillRect(x, y, cs, cs);
      if (ch === '#') { ctx.fillStyle = '#2a2f4a'; ctx.fillRect(x + 2, y + 2, cs - 4, cs - 4); ctx.strokeStyle = '#3d4466'; ctx.lineWidth = 1; for (var k = -cs; k < cs; k += 8) { ctx.beginPath(); ctx.moveTo(x + 2 + Math.max(0, k), y + 2 + Math.max(0, -k)); ctx.lineTo(x + 2 + Math.min(cs - 4, k + cs - 4), y + 2 + Math.min(cs - 4, cs - 4 - k)); ctx.stroke(); } }
    }
    ctx.strokeStyle = '#1f2540'; ctx.lineWidth = 1;
    for (i = 0; i <= b.w; i++) { ctx.beginPath(); ctx.moveTo(i * cs, 0); ctx.lineTo(i * cs, b.h * cs); ctx.stroke(); }
    for (i = 0; i <= b.h; i++) { ctx.beginPath(); ctx.moveTo(0, i * cs); ctx.lineTo(b.w * cs, i * cs); ctx.stroke(); }
    // hint rings
    Object.keys(hinted).forEach(function (c) { ctx.strokeStyle = '#ffd36b'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.strokeRect((c % b.w) * cs + 3, Math.floor(c / b.w) * cs + 3, cs - 6, cs - 6); ctx.setLineDash([]); });
    // beam
    var ph = ((performance.now() - t0) / 40) % 16;
    function ctr(c) { return [(c % b.w + 0.5) * cs, (Math.floor(c / b.w) + 0.5) * cs]; }
    function seg(e, w1, col, dash) {
      var a = ctr(e[0]), z = ctr(e[1]); ctx.strokeStyle = col; ctx.lineWidth = w1; ctx.lineCap = 'round';
      ctx.setLineDash(dash || []); ctx.lineDashOffset = -ph; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(z[0], z[1]); ctx.stroke(); ctx.setLineDash([]);
    }
    res.edges.forEach(function (e) { seg(e, cs * 0.26, 'rgba(255,200,90,0.16)'); });
    res.edges.forEach(function (e) { seg(e, cs * 0.09, '#ffd36b'); });
    res.edges.forEach(function (e) { seg(e, cs * 0.03, '#fff7dc', [cs * .12, cs * .16]); });
    // pieces
    for (i = 0; i < b.cells.length; i++) {
      var ch2 = b.cells[i] === '.' && placed[i] ? placed[i] : b.cells[i], cx = ctr(i)[0], cy = ctr(i)[1], r = cs * 0.34;
      if (ch2 === '/' || ch2 === '\\' || ch2 === 's' || ch2 === 'z') {
        var sl = ch2 === '/' || ch2 === 's', fixed = b.cells[i] !== '.';
        ctx.strokeStyle = ch2 === 's' || ch2 === 'z' ? '#9ee6ff' : (fixed ? '#c9d2ff' : '#6fe3b0'); ctx.lineWidth = cs * 0.09; ctx.lineCap = 'round';
        ctx.setLineDash(ch2 === 's' || ch2 === 'z' ? [cs * .1, cs * .07] : []);
        ctx.beginPath(); ctx.moveTo(cx - r, sl ? cy + r : cy - r); ctx.lineTo(cx + r, sl ? cy - r : cy + r); ctx.stroke(); ctx.setLineDash([]);
      } else if (ch2 === 'o') {
        var on = res.lit.has(i);
        ctx.beginPath(); ctx.arc(cx, cy, cs * 0.26, 0, 7); ctx.fillStyle = on ? '#ffd36b' : 'rgba(0,0,0,0)'; if (on) { ctx.shadowColor = '#ffd36b'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0; }
        ctx.strokeStyle = on ? '#fff7dc' : '#ff7a90'; ctx.lineWidth = cs * 0.07; ctx.stroke();
      } else if (ch2 === 'S') {
        ctx.fillStyle = '#ff9d4a'; ctx.beginPath(); ctx.arc(cx, cy, cs * 0.28, 0, 7); ctx.fill();
        ctx.fillStyle = '#0d1020'; ctx.beginPath(); var d = level.dir, ax = [[0, -1], [1, 0], [0, 1], [-1, 0]][d];
        ctx.moveTo(cx + ax[0] * cs * .2, cy + ax[1] * cs * .2); ctx.lineTo(cx - ax[1] * cs * .12 - ax[0] * cs * .08, cy + ax[0] * cs * .12 - ax[1] * cs * .08); ctx.lineTo(cx + ax[1] * cs * .12 - ax[0] * cs * .08, cy - ax[0] * cs * .12 - ax[1] * cs * .08); ctx.fill();
      }
    }
    // keyboard cursor
    if (document.activeElement === cv) { ctx.strokeStyle = '#8ab4ff'; ctx.lineWidth = 3; ctx.strokeRect((cursor % b.w) * cs + 2, Math.floor(cursor / b.w) * cs + 2, cs - 4, cs - 4); }
  }
  function loop() { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) draw(); requestAnimationFrame(loop); }

  // ---- input ----
  cv.addEventListener('click', function (e) {
    var r = cv.getBoundingClientRect(), cs = r.width / level.board.w;
    var x = Math.floor((e.clientX - r.left) / cs), y = Math.floor((e.clientY - r.top) / cs);
    if (x < 0 || y < 0 || x >= level.board.w || y >= level.board.h) return;
    cursor = y * level.board.w + x; cycle(cursor);
  });
  cv.addEventListener('keydown', function (e) {
    var w = level.board.w, h = level.board.h, x = cursor % w, y = Math.floor(cursor / w), used = true;
    if (e.key === 'ArrowRight') x = Math.min(w - 1, x + 1); else if (e.key === 'ArrowLeft') x = Math.max(0, x - 1);
    else if (e.key === 'ArrowDown') y = Math.min(h - 1, y + 1); else if (e.key === 'ArrowUp') y = Math.max(0, y - 1);
    else if (e.key === ' ' || e.key === 'Enter') { cycle(cursor); e.preventDefault(); return; }
    else if (e.key === 'Backspace' || e.key === 'Delete') { delete placed[cursor]; refresh(); e.preventDefault(); return; }
    else used = false;
    if (used) { cursor = y * w + x; e.preventDefault(); draw(); }
  });
  cv.addEventListener('focus', draw); cv.addEventListener('blur', draw);
  $('reset').onclick = function () { placed = {}; hinted = {}; flash = ''; refresh(); };
  $('hint').onclick = function () {
    // Ask the solver from the current position first; if the player's mirrors can't lead to a
    // solution, say so and fall back to the full solution.
    var s = P.solve(level.board, level.dir, level.budget);
    var cur = Object.keys(placed), good = null;
    if (s) {
      // find one solution cell not yet matching the player's board
      var keys = Object.keys(s.placed).filter(function (c) { return placed[c] !== s.placed[c]; });
      if (keys.length) good = keys[0];
    }
    hinted = {}; if (good !== null) { hinted[good] = 1; flash = 'A mirror belongs in the dashed square' + (placed[good] ? ' (turn it the other way).' : '.'); } else flash = 'Nothing to hint.';
    refresh();
  };
  $('show').onclick = function () {
    var s = P.solve(level.board, level.dir, level.budget); placed = Object.assign({}, s.placed); hinted = {}; solutionShown = true; flash = ''; refresh();
    $('status').textContent = 'Solution shown (' + level.budget + ' mirrors). It does not count towards your streak.';
  };
  $('go').onclick = function () { var v = parseInt($('seed').value, 10); if (v > 0) load(v); };
  $('seed').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('go').click(); });
  $('daily').onclick = function () { load(P.dailySeed(new Date())); };
  $('rand').onclick = function () { load(1 + Math.floor(Math.random() * 99999)); };
  $('copy').onclick = function () {
    var url = location.href.split('#')[0] + '#' + level.seed, txt = 'Prism Path ' + $('title').textContent + ': ' + level.budget + ' mirrors, ' + level.board.w + 'x' + level.board.h + '. ' + url;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { $('status').textContent = 'Link copied.'; }, function () { $('status').textContent = txt; });
  };
  window.addEventListener('resize', resize);
  var h = parseInt(location.hash.slice(1), 10);
  load(h > 0 ? h : P.dailySeed(new Date())); resize(); requestAnimationFrame(loop);
  window.__prism = { get level() { return level; }, get placed() { return placed; }, state: state };
})();
