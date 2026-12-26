import * as T from './tiles.js';
const $ = (id) => document.getElementById(id);
const NS = 'http://www.w3.org/2000/svg';
const PENS = ['#1b1b1f', '#b2452f', '#2c6e49', '#2a5db0', '#f4f0e6', '#e0a526'];
const ui = { fill: '#d9b779', tint: '2', outline: true, across: 4, pen: PENS[0], width: 4, draw: false };
let st = T.wobble('para', 1), seed = 1, drag = null, stroke = null, view = null;
window.__tiles = { get st() { return st; }, ui, T };

function el(name, attrs, parent) { const e = document.createElementNS(NS, name); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function fit() {
  const b = T.bbox(T.analyse(st).pts), w = b.x1 - b.x0, h = b.y1 - b.y0, s = Math.max(w, h) * 1.55, cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  view = { x: cx - s / 2, y: cy - s / 2, s };
}
// Handles: {kind, key, pos, free}. Dots on edges are draggable offsets; corners are draggable vectors.
function handles() {
  const V = T.vertices(st), out = [], twins = [];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const edgeSpec = [];
  if (st.type === 'para') edgeSpec.push([0, V[0], V[1], 0], [1, V[0], V[3], 0]);
  else if (st.type === 'hex') edgeSpec.push([0, V[0], V[1], 0], [1, V[1], V[2], 0], [2, V[2], V[3], 0]);
  else for (let k = 0; k < 4; k++) edgeSpec.push([k, V[k], V[(k + 1) % 4], 1]);
  for (const [k, A, B, half] of edgeSpec) {
    const offs = half ? T.expandHalf(st.edges[k]) : st.edges[k], m = offs.length, ctrl = T.edgeCtrl(A, B, offs);
    for (let i = 0; i < (half ? 2 : m); i++) out.push({ kind: 'edge', k, i, pos: ctrl[i + 1] });
    if (half) twins.push(ctrl[3], ctrl[4], ctrl[5]); // the mirrored half and the pivot
  }
  // twins for the translated edges
  const [u, v] = T.lattice(st);
  if (st.type === 'para') { for (const h of out) twins.push(h.k === 0 ? add(h.pos, v) : add(h.pos, u)); }
  if (st.type === 'hex') {
    const [e1, e2, e3] = st.corners;
    const tr = [add(e2, e3), [e3[0] - e1[0], e3[1] - e1[1]], [-(e1[0] + e2[0]), -(e1[1] + e2[1])]];
    // edge 0 copy sits on D-E, edge 1 on F-E, edge 2 on A-F; place twins by translating the draggable dot
    for (const h of out) { const t = tr[h.k]; twins.push([h.pos[0] + t[0], h.pos[1] + t[1]]); }
  }
  if (st.type === 'hex') { out.push({ kind: 'corner', i: 0, pos: V[1] }, { kind: 'corner', i: 1, pos: V[2] }, { kind: 'corner', i: 2, pos: V[3] }); }
  else { out.push({ kind: 'corner', i: 0, pos: V[1] }, { kind: 'corner', i: 1, pos: V[3] }); }
  return { list: out, twins };
}
function setHandle(h, p) {
  if (h.kind === 'corner') {
    if (st.type === 'hex') {
      const V = T.vertices(st), c = st.corners;
      if (h.i === 0) c[0] = p.slice(); else if (h.i === 1) c[1] = [p[0] - c[0][0], p[1] - c[0][1]]; else c[2] = [p[0] - V[2][0], p[1] - V[2][1]];
    } else st.corners[h.i] = p.slice();
    return;
  }
  const V = T.vertices(st);
  let A, B;
  if (st.type === 'para') { A = V[0]; B = h.k === 0 ? V[1] : V[3]; } else if (st.type === 'hex') { A = V[h.k]; B = V[h.k + 1]; } else { A = V[h.k]; B = V[(h.k + 1) % 4]; }
  const m = st.type === 'half' ? 5 : st.edges[h.k].length, t = (h.i + 1) / (m + 1);
  st.edges[h.k][h.i] = [p[0] - (A[0] + (B[0] - A[0]) * t), p[1] - (A[1] + (B[1] - A[1]) * t)];
}
function renderEditor() {
  const svg = $('ed'), an = T.analyse(st), box = T.bbox(an.pts);
  svg.replaceChildren();
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.s} ${view.s}`);
  const r = view.s / 60;
  const defs = el('defs', {}, svg), cp = el('clipPath', { id: 'edclip' }, defs); el('path', { d: T.pathD(an.pts) }, cp);
  const ghosts = el('g', { opacity: '.28' }, svg);
  for (const { i, j, m } of T.placements(st, { x0: view.x, y0: view.y, x1: view.x + view.s, y1: view.y + view.s }, box)) {
    if (i === 0 && j === 0) continue;
    el('path', { d: T.pathD(an.pts), transform: T.matrixStr(m), fill: T.tintColour(ui.fill, T.tintIndex(ui.tint, i, j)), stroke: '#00000066', 'stroke-width': r / 4 }, ghosts);
  }
  el('path', { d: T.pathD(an.pts), fill: ui.fill, stroke: '#1b1b1f', 'stroke-width': r / 3, 'stroke-linejoin': 'round' }, svg);
  const g = el('g', { 'clip-path': 'url(#edclip)' }, svg);
  for (const s of [...st.strokes, ...(stroke ? [stroke] : [])]) el('path', { d: T.strokeD(s), fill: 'none', stroke: s.color, 'stroke-width': s.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  // crossings: mark both segments in red
  for (const [a, b] of an.crossings) for (const k of [a, b]) { const p = an.pts[k], q = an.pts[(k + 1) % an.pts.length]; el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: '#d00', 'stroke-width': r * 0.9, 'stroke-linecap': 'round' }, svg); }
  if (!ui.draw) {
    const { list, twins } = handles();
    for (const t of twins) el('circle', { cx: t[0], cy: t[1], r: r * 0.7, fill: 'none', stroke: '#1b1b1f', 'stroke-width': r / 4, 'stroke-dasharray': `${r / 2} ${r / 3}`, 'pointer-events': 'none' }, svg);
    list.forEach((h, n) => {
      const c = h.kind === 'corner' ? el('rect', { x: h.pos[0] - r, y: h.pos[1] - r, width: 2 * r, height: 2 * r, fill: '#fff', stroke: '#b2452f', 'stroke-width': r / 3 }, svg)
        : el('circle', { cx: h.pos[0], cy: h.pos[1], r: r * 0.95, fill: '#fff', stroke: '#1b1b1f', 'stroke-width': r / 3 }, svg);
      c.classList.add('handle'); c.dataset.h = n; c.setAttribute('tabindex', '0'); c.setAttribute('role', 'slider'); c.setAttribute('aria-label', h.kind === 'corner' ? 'Corner ' + (h.i + 1) : `Edge ${h.k + 1} point ${h.i + 1}`);
    });
    svg._handles = list;
  }
  const A = $('status');
  A.className = an.valid ? 'ok' : 'bad';
  A.textContent = an.valid ? `Fits: the tile's area (${an.area.toFixed(0)}) equals one cell of the pattern (${an.cell.toFixed(0)}), so copies leave no gaps.`
    : an.cell <= 1e-6 ? 'The corners are in a line, so there is no tile. Drag a corner away.' : `The outline crosses itself in ${an.crossings.length} place${an.crossings.length > 1 ? 's' : ''} (red). Copies would overlap: drag a dot back.`;
  $('rule').textContent = st.type === 'half' ? 'Each edge is turned half a turn about its middle (the dashed dots are its mirror), so neighbours alternate upside-down.' : 'Dashed dots show where each dot is copied on the opposite edge. Square handles change the tile\'s shape.';
}
function renderTiling() {
  const svg = $('tiling'), an = T.analyse(st), box = T.bbox(an.pts), [u, v] = T.lattice(st);
  const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2, span = Math.max(Math.hypot(...u), Math.hypot(...v)) * ui.across;
  const vw = { x0: cx - span / 2, y0: cy - span / 2, x1: cx + span / 2, y1: cy + span / 2 };
  svg.replaceChildren(); svg.setAttribute('viewBox', `${vw.x0} ${vw.y0} ${span} ${span}`);
  const defs = el('defs', {}, svg), cp = el('clipPath', { id: 'tclip' }, defs); el('path', { d: T.pathD(an.pts) }, cp);
  const sym = el('g', { id: 'tile' }, defs);
  el('path', { d: T.pathD(an.pts), fill: 'currentColor', stroke: ui.outline ? '#00000066' : 'none', 'stroke-width': span / 700 }, sym);
  const g = el('g', { 'clip-path': 'url(#tclip)' }, sym);
  for (const s of st.strokes) el('path', { d: T.strokeD(s), fill: 'none', stroke: s.color, 'stroke-width': s.width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  let n = 0;
  for (const { i, j, m } of T.placements(st, vw, box)) {
    const bb = T.bbox([[box.x0, box.y0], [box.x1, box.y0], [box.x1, box.y1], [box.x0, box.y1]].map((p) => T.applyM(m, p)));
    if (bb.x1 < vw.x0 || bb.x0 > vw.x1 || bb.y1 < vw.y0 || bb.y0 > vw.y1) continue;
    const u2 = el('use', { href: '#tile', transform: T.matrixStr(m) }, svg); u2.style.color = T.tintColour(ui.fill, T.tintIndex(ui.tint, i, j)); n++;
  }
  $('note').textContent = `${n} copies drawn.` + (an.valid ? '' : ' (This shape overlaps itself, so the picture is not a true tiling.)');
}
function render() { renderEditor(); renderTiling(); save(); }
function save() { try { history.replaceState(null, '', '#' + T.encode(st, { fill: ui.fill, tint: ui.tint, outline: ui.outline, across: ui.across })); } catch {} }
function toTile(ev) { const svg = $('ed'), pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; }

$('ed').addEventListener('pointerdown', (ev) => {
  const t = ev.target;
  if (ui.draw) { stroke = { color: ui.pen, width: ui.width, pts: [toTile(ev)] }; $('ed').setPointerCapture(ev.pointerId); return; }
  if (t.dataset && t.dataset.h !== undefined) { drag = $('ed')._handles[+t.dataset.h]; drag.n = +t.dataset.h; $('ed').setPointerCapture(ev.pointerId); ev.preventDefault(); }
});
$('ed').addEventListener('pointermove', (ev) => {
  if (stroke) { const p = toTile(ev), l = stroke.pts[stroke.pts.length - 1]; if (Math.hypot(p[0] - l[0], p[1] - l[1]) > view.s / 400) { stroke.pts.push(p); renderEditor(); } }
  else if (drag) { setHandle(drag, toTile(ev)); const k = drag.n; renderEditor(); renderTiling(); const h = $('ed').querySelector(`[data-h="${k}"]`); if (h) h.classList.add('active'); drag = $('ed')._handles[k] ? Object.assign($('ed')._handles[k], { n: k }) : drag; }
});
const endDrag = () => {
  if (stroke) { if (stroke.pts.length === 1) stroke.pts.push([stroke.pts[0][0] + 0.01, stroke.pts[0][1]]); st.strokes.push(stroke); stroke = null; render(); }
  if (drag) { drag = null; fit(); render(); }
};
$('ed').addEventListener('pointerup', endDrag); $('ed').addEventListener('pointercancel', endDrag);
$('ed').addEventListener('keydown', (ev) => {
  const t = ev.target; if (!t.dataset || t.dataset.h === undefined) return;
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!d) return;
  const k = +t.dataset.h, h = $('ed')._handles[k], step = ev.shiftKey ? 1 : 4;
  setHandle(h, [h.pos[0] + d[0] * step, h.pos[1] + d[1] * step]); ev.preventDefault(); render(); $('ed').querySelector(`[data-h="${k}"]`)?.focus();
});

function setType(t, s) { seed = s ?? seed; st = T.wobble(t, seed, +$('amt').value); document.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === t))); fit(); render(); }
document.querySelectorAll('[data-type]').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
$('shuffle').addEventListener('click', () => { seed = (seed * 7 + 13) % 100000; const old = st.strokes; setType(st.type, seed); st.strokes = old; render(); });
$('amt').addEventListener('change', () => { const old = st.strokes; setType(st.type); st.strokes = old; render(); });
$('reset').addEventListener('click', () => { const old = st.strokes; st = T.baseState(st.type); st.strokes = old; fit(); render(); });
$('mode').addEventListener('click', () => { ui.draw = !ui.draw; $('mode').setAttribute('aria-pressed', String(ui.draw)); $('mode').textContent = 'Mode: ' + (ui.draw ? 'draw' : 'reshape'); $('ed').classList.toggle('draw', ui.draw); render(); });
$('undo').addEventListener('click', () => { st.strokes.pop(); render(); }); $('clear').addEventListener('click', () => { st.strokes = []; render(); });
$('fill').addEventListener('input', () => { ui.fill = $('fill').value; render(); });
$('tint').addEventListener('change', () => { ui.tint = $('tint').value; render(); });
$('outl').addEventListener('change', () => { ui.outline = $('outl').checked; render(); });
$('across').addEventListener('input', () => { ui.across = +$('across').value; render(); });
$('pw').addEventListener('input', () => { ui.width = +$('pw').value; });
for (const c of PENS) { const b = document.createElement('button'); b.className = 'sw'; b.style.background = c; b.setAttribute('aria-label', 'Pen colour ' + c); b.setAttribute('aria-pressed', String(c === ui.pen)); b.dataset.pen = c; b.addEventListener('click', () => { ui.pen = c; document.querySelectorAll('[data-pen]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.pen === c))); }); $('pens').appendChild(b); }
function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
$('saveTiling').addEventListener('click', () => download('wobble-tiling.svg', T.tilingSVG(st, { across: ui.across, fill: ui.fill, tint: ui.tint, outline: ui.outline ? '#00000066' : '#00000000' }), 'image/svg+xml'));
$('saveTile').addEventListener('click', () => download('wobble-tile.svg', T.tileSVG(st), 'image/svg+xml'));
$('link').addEventListener('click', async () => { try { await navigator.clipboard.writeText(location.href); $('link').textContent = 'Link copied'; } catch { $('link').textContent = 'Copy it from the address bar'; } setTimeout(() => { $('link').textContent = 'Copy link'; }, 2000); });

const loaded = location.hash.length > 1 ? T.decode(location.hash.slice(1)) : null;
if (loaded) {
  st = loaded.st; Object.assign(ui, { fill: /^#[0-9a-f]{6}$/i.test(loaded.ui.fill) ? loaded.ui.fill : ui.fill, tint: ['none', '2', '3'].includes(loaded.ui.tint) ? loaded.ui.tint : ui.tint, outline: loaded.ui.outline !== false, across: Math.min(7, Math.max(2, +loaded.ui.across || 4)) });
  $('fill').value = ui.fill; $('tint').value = ui.tint; $('outl').checked = ui.outline; $('across').value = ui.across;
  document.querySelectorAll('[data-type]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === st.type)));
}
fit(); render();
