import * as E from './engine.js';

const $ = id => document.getElementById(id);
const board = $('board');
let mode = 'daily';             // daily | 5 | 10 | 15 | draw | shared
let puzzle = null;              // { grid, clues }
let player = [];                // -1 blank, 1 fill, 0 cross
let draw = null;                // drawing grid in draw mode
let tool = 1;                   // 1 fill, 0 cross
let start = Date.now(), timerId = null, won = false;
let hintCell = null, badCells = [], used = { hint: 0, check: 0 };
let seedBump = 0;
let dw = 8, dh = 8;

function today() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('nonogram-forge:' + k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('nonogram-forge:' + k, JSON.stringify(v)); } catch { /* storage may be blocked */ } }
};
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const say = (t, cls = '') => { const s = $('status'); s.textContent = t; s.className = cls; };

function cellSize(w, h) {
  const avail = Math.min(window.innerWidth - 32, 820);
  const maxClueCols = Math.ceil(w / 2) + 1;
  const cs = Math.floor((avail - 6 * maxClueCols * 0.5 - 40) / Math.max(w, h) / 1.0);
  return Math.max(16, Math.min(34, Math.floor((avail - 120) / w), cs + 14, 34));
}

function newPuzzle() {
  won = false; hintCell = null; badCells = []; used = { hint: 0, check: 0 };
  let seed, w, h;
  if (mode === 'daily') { seed = E.hashString('daily-' + today()); w = h = 10; }
  else { w = h = +mode; seed = (Date.now() + (seedBump++) * 7919) >>> 0; }
  const g = E.generate(seed, w, h);
  puzzle = { grid: g.grid, clues: E.cluesOf(g.grid), label: mode === 'daily' ? "Today's puzzle, " + today() : w + '×' + h };
  resetPlayer();
}

function resetPlayer() {
  const h = puzzle.clues.rows.length, w = puzzle.clues.cols.length;
  player = Array.from({ length: h }, () => new Array(w).fill(-1));
  won = false; hintCell = null; badCells = [];
  start = Date.now();
  render();
  say(puzzle.label + (mode === 'daily' && (store.get('daily') || {})[today()] ? ' (already solved today: ' + fmt((store.get('daily') || {})[today()]) + ')' : ''));
}

function lineDone(clue, line) {
  const r = E.runs(line.map(v => (v === 1 ? 1 : 0)));
  return r.length === clue.length && r.every((v, i) => v === clue[i]);
}

function render() {
  const grid = mode === 'draw' ? draw : null;
  const clues = mode === 'draw' ? E.cluesOf(draw) : puzzle.clues;
  const h = clues.rows.length, w = clues.cols.length;
  const cs = cellSize(w, h);
  board.style.setProperty('--cs', cs + 'px');
  board.className = 'board' + (won ? ' won' : '');
  const maxCol = Math.max(1, ...clues.cols.map(c => c.length));
  let html = '<tr><td></td>';
  for (let x = 0; x < w; x++) {
    const c = clues.cols[x].length ? clues.cols[x] : [0];
    const done = mode !== 'draw' && lineDone(clues.cols[x], player.map(r => r[x]));
    html += '<td class="cluec' + (x % 5 === 4 ? ' g5-r' : '') + '" data-col="' + x + '">' + c.map(v => '<div class="' + (done ? 'done' : '') + '">' + v + '</div>').join('') + '</td>';
  }
  html += '</tr>';
  for (let y = 0; y < h; y++) {
    const c = clues.rows[y].length ? clues.rows[y] : [0];
    const done = mode !== 'draw' && lineDone(clues.rows[y], player[y]);
    html += '<tr><td class="cluer" data-row="' + y + '">' + c.map(v => '<span class="' + (done ? 'done' : '') + '">' + v + '</span>').join('') + '</td>';
    for (let x = 0; x < w; x++) {
      const v = mode === 'draw' ? (grid[y][x] ? 1 : -1) : player[y][x];
      const cls = ['cell', v === 1 ? 'f' : v === 0 ? 'x' : '', x % 5 === 4 && x < w - 1 ? 'g5-r' : '', y % 5 === 4 && y < h - 1 ? 'g5-b' : ''];
      if (hintCell && hintCell.y === y && hintCell.x === x) cls.push('hint');
      if (badCells.some(b => b[0] === y && b[1] === x)) cls.push('bad');
      html += '<td><button class="' + cls.join(' ') + '" data-y="' + y + '" data-x="' + x + '" aria-label="Row ' + (y + 1) + ' column ' + (x + 1) + ': ' + (v === 1 ? 'filled' : v === 0 ? 'crossed' : 'empty') + '"></button></td>';
    }
    html += '</tr>';
  }
  board.innerHTML = html;
  $('playbar').hidden = mode === 'draw';
  $('drawbar').hidden = mode !== 'draw';
  $('drawinfo').hidden = mode !== 'draw';
  $('size-label').textContent = 'width ' + dw;
  $('hlabel').textContent = 'height ' + dh;
  $('tool').textContent = 'Tool: ' + (tool === 1 ? 'fill' : 'cross');
  $('tool').setAttribute('aria-pressed', String(tool === 0));
  for (const m of ['daily', '5', '10', '15', 'draw']) $('m-' + m).setAttribute('aria-pressed', String(mode === m || (mode === 'shared' && false)));
  if (mode === 'draw') verdict();
}

function verdict() {
  const grid = draw;
  const filled = grid.flat().reduce((a, b) => a + b, 0);
  const v = $('verdict'), v2 = $('verdict2');
  if (!filled) { v.className = 'verdict'; v.textContent = 'Click cells to draw.'; v2.textContent = ''; return; }
  const a = E.analyse(E.cluesOf(grid), 50, 20000);
  $('dfix').disabled = a.byLogic;
  if (a.byLogic) {
    v.className = 'verdict u'; v.textContent = 'A good puzzle: one answer, and logic alone finds it.';
    v2.textContent = 'Line logic needed ' + a.passes + ' round' + (a.passes === 1 ? '' : 's') + ' of passes over rows and columns.';
  } else if (a.count === 1) {
    v.className = 'verdict g'; v.textContent = 'One answer, but you have to guess to find it.';
    v2.textContent = 'Line logic gets stuck. "Fix it for me" changes the fewest cells it can find so that logic finishes the job.';
  } else if (a.truncated) {
    v.className = 'verdict m'; v.textContent = 'Not checked fully: too many possibilities for this size.';
    v2.textContent = 'Try "Fix it for me", or shrink the picture.';
  } else {
    v.className = 'verdict m';
    v.textContent = (a.capped ? 'At least 50' : String(a.count)) + ' different pictures have these clues.';
    v2.textContent = 'Anyone solving it can end up with a different picture from yours. "Fix it for me" flips a few cells to make it unique.';
  }
}

// ----- input -----
let dragging = null;
function cellOf(ev) {
  const el = document.elementFromPoint(ev.clientX, ev.clientY);
  const c = el && el.closest && el.closest('.cell');
  return c ? { y: +c.dataset.y, x: +c.dataset.x } : null;
}
function applyPaint(c, value) {
  if (mode === 'draw') {
    if (draw[c.y][c.x] === value) return;
    draw[c.y][c.x] = value; saveDraft(); render(); return;
  }
  if (won) return;
  if (player[c.y][c.x] === value) return;
  player[c.y][c.x] = value;
  hintCell = null; badCells = [];
  render();
  if (E.satisfies(puzzle.clues, player)) win();
}
function target(c, button) {
  const cur = mode === 'draw' ? (draw[c.y][c.x] ? 1 : -1) : player[c.y][c.x];
  if (mode === 'draw') return cur === 1 ? 0 : 1;
  const want = button === 2 ? 0 : tool;
  return cur === want ? -1 : want;
}
board.addEventListener('contextmenu', e => e.preventDefault());
board.addEventListener('pointerdown', e => {
  const c = cellOf(e); if (!c) return;
  e.preventDefault();
  const value = target(c, e.button);
  dragging = { value, button: e.button };
  applyPaint(c, value);
  try { board.setPointerCapture(e.pointerId); } catch { /* capture can fail for synthetic events */ }
});
board.addEventListener('pointermove', e => {
  if (!dragging) return;
  const c = cellOf(e); if (!c) return;
  if (mode !== 'draw') {
    const cur = player[c.y][c.x];
    // painting never overwrites the other mark
    if (dragging.value !== -1 && cur !== -1 && cur !== dragging.value) return;
  }
  applyPaint(c, dragging.value);
});
const stop = () => { dragging = null; };
board.addEventListener('pointerup', stop);
board.addEventListener('pointercancel', stop);
board.addEventListener('keydown', e => {
  const t = e.target;
  if (!t.classList || !t.classList.contains('cell')) return;
  const y = +t.dataset.y, x = +t.dataset.x;
  const d = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key];
  if (d) {
    const n = board.querySelector('.cell[data-y="' + (y + d[0]) + '"][data-x="' + (x + d[1]) + '"]');
    if (n) n.focus();
    e.preventDefault();
  } else if (e.key === 'x' || e.key === 'X') { applyPaint({ y, x }, mode === 'draw' ? 0 : (player[y][x] === 0 ? -1 : 0)); refocus(y, x); e.preventDefault(); }
  else if (e.key === ' ' || e.key === 'Enter') { applyPaint({ y, x }, target({ y, x }, 0)); refocus(y, x); e.preventDefault(); }
});
function refocus(y, x) { const n = board.querySelector('.cell[data-y="' + y + '"][data-x="' + x + '"]'); if (n) n.focus(); }

function win() {
  won = true;
  const secs = Math.round((Date.now() - start) / 1000);
  render();
  let msg = 'Solved in ' + fmt(secs) + (used.hint ? ' with ' + used.hint + ' hint' + (used.hint > 1 ? 's' : '') : '') + '.';
  if (mode === 'daily') {
    const rec = store.get('daily') || {};
    if (!rec[today()] || secs < rec[today()]) rec[today()] = secs;
    store.set('daily', rec);
    const days = Object.keys(rec).length;
    msg += ' You have solved ' + days + ' daily puzzle' + (days > 1 ? 's' : '') + ' here. A new one tomorrow.';
  }
  say(msg, 'good');
}

// ----- buttons -----
function setMode(m) {
  mode = m;
  if (m === 'draw') { if (!draw) loadDraft(); say('Click or drag to draw. The verdict below updates as you go.'); render(); history.replaceState(null, '', '#d=' + E.encodeGrid(draw)); }
  else { newPuzzle(); history.replaceState(null, '', location.pathname + location.search); }
}
for (const m of ['daily', '5', '10', '15', 'draw']) $('m-' + m).addEventListener('click', () => setMode(m));
$('tool').addEventListener('click', () => { tool = tool === 1 ? 0 : 1; render(); });
$('check').addEventListener('click', () => {
  if (won) return;
  badCells = E.wrongCells(puzzle.clues, player); used.check++;
  hintCell = null; render();
  say(badCells.length ? badCells.length + ' cell' + (badCells.length > 1 ? 's are' : ' is') + ' ruled out by the clues (red).' : 'Nothing is ruled out so far. Keep going.', badCells.length ? 'warn' : 'good');
});
$('hintb').addEventListener('click', () => {
  if (won) return;
  const h = E.hint(puzzle.clues, player);
  if (!h) { say('Nothing left to hint: your board already satisfies every clue.'); return; }
  hintCell = h; used.hint++; badCells = []; render();
  say('Hint: the highlighted cell must be ' + (h.value === 1 ? 'filled' : 'empty') + '. Logic on its row and column forces it.');
});
$('reset').addEventListener('click', () => resetPlayer());
$('newp').addEventListener('click', () => { if (mode === 'daily') { say("There is one daily puzzle. Pick a size for another."); return; } newPuzzle(); });
$('copy').addEventListener('click', async () => {
  const grid = mode === 'draw' ? draw : puzzle.grid;
  const url = location.origin + location.pathname + '#' + (mode === 'draw' ? 'd=' : 'p=') + E.encodeGrid(grid);
  try { await navigator.clipboard.writeText(url); $('copied').textContent = 'Copied.'; }
  catch { $('copied').textContent = url; }
});
function saveDraft() { store.set('draft', E.encodeGrid(draw)); history.replaceState(null, '', '#d=' + E.encodeGrid(draw)); }
function loadDraft() {
  const d = E.decodeGrid(store.get('draft'));
  if (d) { draw = d; dh = d.length; dw = d[0].length; }
  else draw = Array.from({ length: dh }, () => new Array(dw).fill(0));
}
function resize(nw, nh) {
  nw = Math.max(2, Math.min(20, nw)); nh = Math.max(2, Math.min(20, nh));
  draw = Array.from({ length: nh }, (_, y) => Array.from({ length: nw }, (_, x) => (draw[y] && draw[y][x]) || 0));
  dw = nw; dh = nh; saveDraft(); render();
}
$('size-minus').addEventListener('click', () => resize(dw - 1, dh));
$('size-plus').addEventListener('click', () => resize(dw + 1, dh));
$('hminus').addEventListener('click', () => resize(dw, dh - 1));
$('hplus').addEventListener('click', () => resize(dw, dh + 1));
$('dclear').addEventListener('click', () => { draw = draw.map(r => r.map(() => 0)); saveDraft(); render(); });
$('dfix').addEventListener('click', () => {
  const r = E.repair(draw, 10);
  draw = r.grid; saveDraft(); render();
  say(r.byLogic ? (r.flips.length ? 'Changed ' + r.flips.length + ' cell' + (r.flips.length > 1 ? 's' : '') + '.' : 'Nothing to change.') : 'Could not fully fix it with a few edits. Try changing the picture by hand.', r.byLogic ? 'good' : 'warn');
});
$('dplay').addEventListener('click', () => {
  if (!draw.flat().some(Boolean)) { say('Draw something first.', 'warn'); return; }
  puzzle = { grid: draw.map(r => r.slice()), clues: E.cluesOf(draw), label: 'Your drawing, ' + dw + '×' + dh };
  const code = E.encodeGrid(draw);
  mode = 'shared'; resetPlayer(); history.replaceState(null, '', '#p=' + code);
});
setInterval(() => { if (mode !== 'draw' && !won) $('timer').textContent = fmt(Math.round((Date.now() - start) / 1000)); }, 500);
window.addEventListener('resize', () => render());

// ----- boot -----
(function boot() {
  const m = /^#([pd])=([A-Za-z0-9_-]+)$/.exec(location.hash);
  const g = m && E.decodeGrid(m[2]);
  if (g && m[1] === 'd') { draw = g; dh = g.length; dw = g[0].length; mode = 'draw'; render(); say('Drawing loaded from a link.'); }
  else if (g) { puzzle = { grid: g, clues: E.cluesOf(g), label: 'Shared puzzle, ' + g[0].length + '×' + g.length }; mode = 'shared'; resetPlayer(); }
  else setMode('daily');
  window.__nf = { get puzzle() { return puzzle; }, get player() { return player; }, get draw() { return draw; }, get mode() { return mode; }, get won() { return won; } };
})();
