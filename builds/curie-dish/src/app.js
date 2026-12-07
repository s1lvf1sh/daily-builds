import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const seed = /^\d{1,9}$/.test(q.get('seed') || '') ? +q.get('seed') : (Date.now() % 1e9);
const rng = E.mulberry32(seed);
const dish = $('dish'), dctx = dish.getContext('2d');
const plot = $('plot'), pctx = plot.getContext('2d');
const st = {
  L: 64, s: null, T: 3, h: 0, run: true, brush: 'up', spd: 2, sweeps: 0,
  tab: 'T', pts: { T: [], H: [] }, trace: null,
};
const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const hex = (c) => { const v = parseInt(c.slice(1), 16); return [v >> 16, (v >> 8) & 255, v & 255]; };

function setSize(L) {
  st.L = L; dish.width = dish.height = L;
  st.s = E.preset('hot', L, rng); st.sweeps = 0; st.trace = null;
}
function draw() {
  const L = st.L, img = dctx.createImageData(L, L), up = hex(css('--up')), dn = hex(css('--down'));
  for (let i = 0; i < L * L; i++) { const c = st.s[i] > 0 ? up : dn; img.data.set(c, i * 4); img.data[i * 4 + 3] = 255; }
  dctx.putImageData(img, 0, 0);
}
function readouts() {
  const L = st.L, m = E.magnetization(st.s), e = E.energy(st.s, L, st.h) / (L * L);
  $('Tv').textContent = st.T.toFixed(2); $('Hv').textContent = st.h.toFixed(2);
  $('m').textContent = m.toFixed(3); $('e').textContent = e.toFixed(3);
  if (st.h === 0 && L > 4) {
    $('xl').textContent = 'Exact, infinite grid (|m|, e)';
    $('x').textContent = `${E.onsagerM(st.T).toFixed(3)}, ${E.onsagerE(st.T).toFixed(3)}`;
  } else if (L === 4) {
    const x = E.exactSmall(4, st.T, st.h);
    $('xl').textContent = 'Exact average, this 4×4 (|m|, e)';
    $('x').textContent = `${x.absM.toFixed(3)}, ${x.e.toFixed(3)}`;
  } else { $('xl').textContent = 'Exact'; $('x').textContent = 'none with a field'; }
  $('msg').textContent = st.h !== 0 ? 'A field makes every magnet lean one way, so there is no sharp critical temperature.'
    : st.T < E.TC ? `Below ${E.TC.toFixed(3)}: order is allowed. Big domains form and shrink slowly.` : `Above ${E.TC.toFixed(3)}: heat wins, and m hovers near 0.`;
}

// ---- plots ----
const PAD = { l: 48, r: 14, t: 14, b: 38 };
function axes(xmin, xmax, ymin, ymax, xl, yl) {
  const w = plot.width, h = plot.height, c = pctx;
  c.clearRect(0, 0, w, h); c.font = '17px system-ui'; c.lineWidth = 1;
  const X = (v) => PAD.l + (v - xmin) / (xmax - xmin) * (w - PAD.l - PAD.r);
  const Y = (v) => h - PAD.b - (v - ymin) / (ymax - ymin) * (h - PAD.t - PAD.b);
  c.strokeStyle = css('--line'); c.fillStyle = css('--mute');
  for (let i = 0; i <= 4; i++) {
    const xv = xmin + (xmax - xmin) * i / 4, yv = ymin + (ymax - ymin) * i / 4;
    c.beginPath(); c.moveTo(X(xv), Y(ymin)); c.lineTo(X(xv), Y(ymax)); c.stroke();
    c.beginPath(); c.moveTo(X(xmin), Y(yv)); c.lineTo(X(xmax), Y(yv)); c.stroke();
    c.textAlign = 'center'; c.fillText(+xv.toFixed(2), X(xv), h - PAD.b + 16);
    c.textAlign = 'right'; c.fillText(+yv.toFixed(2), PAD.l - 6, Y(yv) + 4);
  }
  c.textAlign = 'center'; c.fillText(xl, (w + PAD.l) / 2, h - 6);
  c.save(); c.translate(12, h / 2); c.rotate(-Math.PI / 2); c.fillText(yl, 0, 0); c.restore();
  return { X, Y };
}
function drawPlot() {
  const c = pctx;
  if (st.tab === 'T') {
    const { X, Y } = axes(0.5, 4, 0, 1, 'temperature', '|m|');
    c.strokeStyle = css('--ok'); c.lineWidth = 2; c.beginPath();
    for (let T = 0.5; T <= 4.0001; T += 0.01) { const v = E.onsagerM(T); T === 0.5 ? c.moveTo(X(T), Y(v)) : c.lineTo(X(T), Y(v)); }
    c.stroke();
    c.setLineDash([4, 4]); c.strokeStyle = css('--acc'); c.beginPath(); c.moveTo(X(E.TC), Y(0)); c.lineTo(X(E.TC), Y(1)); c.stroke(); c.setLineDash([]);
    c.fillStyle = css('--acc');
    for (const p of st.pts.T) { c.beginPath(); c.arc(X(p.x), Y(p.y), 4, 0, 7); c.fill(); }
    c.fillStyle = css('--ink'); c.beginPath(); c.arc(X(Math.min(4, Math.max(0.5, st.T))), Y(Math.abs(E.magnetization(st.s))), 5, 0, 7); c.fill();
    $('pnote').textContent = 'Green: Onsager\'s exact curve for an infinite grid. Dots: what this grid measured. Black dot: now. Small grids blur the corner; slow cooling is needed to avoid stripes.';
  } else {
    const { X, Y } = axes(-2, 2, -1, 1, 'field', 'm');
    c.fillStyle = css('--acc');
    for (const p of st.pts.H) { c.beginPath(); c.arc(X(p.x), Y(p.y), 3, 0, 7); c.fill(); }
    c.fillStyle = css('--ink'); c.beginPath(); c.arc(X(st.h), Y(E.magnetization(st.s)), 5, 0, 7); c.fill();
    $('pnote').textContent = 'Sweeps the field up and back down at the current temperature. Below 2.27 the magnetisation lags and the loop opens: a magnet remembers.';
  }
}

// ---- trace: a slow automatic experiment ----
function startTrace() {
  st.trace = null;
  if (st.tab === 'T') {
    st.h = 0; $('H').value = 0;
    st.s = E.preset('hot', st.L, rng); st.pts.T = [];
    st.trace = { kind: 'T', i: 0, n: 36, burn: 150, samples: 80, k: 0, am: 0 };
  } else {
    st.pts.H = [];
    st.trace = { kind: 'H', i: 0, n: 160, k: 0 };
  }
  st.run = true; $('run').textContent = 'Pause'; $('run').classList.add('on');
}
const traceT = (t) => 4 - (4 - 0.6) * t.i / (t.n - 1);
function stepTrace() {
  const t = st.trace, L = st.L;
  if (!t) return false;
  if (t.kind === 'T') {
    st.T = traceT(t); st.h = 0; $('T').value = st.T;
    for (let j = 0; j < Math.max(4, st.spd) && st.trace; j++) {
      E.sweep(st.s, L, st.T, 0, rng);
      if (t.k >= t.burn) t.am += Math.abs(E.magnetization(st.s));
      t.k++;
      if (t.k >= t.burn + t.samples) {
        st.pts.T.push({ x: st.T, y: t.am / t.samples });
        t.i++; t.k = 0; t.am = 0;
        if (t.i >= t.n) st.trace = null; else st.T = traceT(t);
      }
    }
  } else {
    const ph = t.i / t.n; // 0..1: field goes 0 -> +1.5 -> -1.5 -> 0
    const f = ph < 0.25 ? ph * 4 : ph < 0.75 ? 1 - (ph - 0.25) * 4 : -1 + (ph - 0.75) * 4;
    st.h = 1.5 * f; $('H').value = st.h;
    for (let j = 0; j < 3; j++) E.sweep(st.s, L, st.T, st.h, rng);
    st.pts.H.push({ x: st.h, y: E.magnetization(st.s) });
    t.i++;
    if (t.i > t.n) { st.trace = null; st.h = 0; $('H').value = 0; }
  }
  return true;
}

// ---- loop ----
function frame() {
  if (st.run) {
    if (!stepTrace()) for (let i = 0; i < st.spd; i++) { E.sweep(st.s, st.L, st.T, st.h, rng); st.sweeps++; }
  }
  draw(); readouts(); drawPlot();
  requestAnimationFrame(frame);
}

// ---- inputs ----
function paintAt(ev) {
  const r = dish.getBoundingClientRect();
  const x = Math.floor((ev.clientX - r.left) / r.width * st.L), y = Math.floor((ev.clientY - r.top) / r.height * st.L);
  E.paint(st.s, st.L, x, y, Math.max(1, Math.round(st.L / 32)), st.brush, rng);
}
let down = false;
dish.addEventListener('pointerdown', (e) => { down = true; dish.setPointerCapture(e.pointerId); paintAt(e); });
dish.addEventListener('pointermove', (e) => { if (down) paintAt(e); });
dish.addEventListener('pointerup', () => { down = false; });
$('T').addEventListener('input', (e) => { st.T = +e.target.value; st.trace = null; });
$('H').addEventListener('input', (e) => { st.h = +e.target.value; st.trace = null; });
$('spd').addEventListener('input', (e) => { st.spd = +e.target.value; });
$('run').addEventListener('click', () => { st.run = !st.run; $('run').textContent = st.run ? 'Pause' : 'Play'; $('run').classList.toggle('on', st.run); });
for (const b of document.querySelectorAll('[data-p]')) b.addEventListener('click', () => { st.s = E.preset(b.dataset.p, st.L, rng); st.trace = null; });
for (const k of ['up', 'down', 'heat']) $('b-' + k).addEventListener('click', () => { st.brush = k; for (const j of ['up', 'down', 'heat']) $('b-' + j).classList.toggle('on', j === k); });
$('size').addEventListener('change', (e) => { setSize(+e.target.value); st.pts = { T: [], H: [] }; });
$('t-T').addEventListener('click', () => { st.tab = 'T'; $('t-T').classList.add('on'); $('t-H').classList.remove('on'); });
$('t-H').addEventListener('click', () => { st.tab = 'H'; $('t-H').classList.add('on'); $('t-T').classList.remove('on'); });
$('trace').addEventListener('click', startTrace);
$('clear').addEventListener('click', () => { st.pts[st.tab] = []; st.trace = null; });

setSize(64); $('T').value = st.T;
window.__dish = st; window.__E = E; // test hook
frame();
