import { PROJECTIONS, PRESETS, CRITERIA, rank, sampleRegion, byId, paramsFor, project, normRegion, destination, wrap, rad } from './proj.js';
import { LAND } from './land.js';

const $ = (id) => document.getElementById(id);
const state = { reg: { ...PRESETS[0] }, crit: 'balanced', sel: null, tissot: true, land: true };
const fields = ['w', 's', 'e', 'n'];
let lastRank = null;

// ---- link state:  #w,s,e,n,criterion,projection
function readHash() {
  const m = location.hash.slice(1).split(',');
  if (m.length >= 4) {
    const v = m.slice(0, 4).map(Number);
    if (v.every(Number.isFinite)) [state.reg.w, state.reg.s, state.reg.e, state.reg.n] = v;
  }
  if (m[4] && CRITERIA[m[4]]) state.crit = m[4];
  if (m[5] && byId(m[5])) state.sel = m[5];
}
function writeHash() {
  const r = state.reg;
  history.replaceState(null, '', '#' + [r.w, r.s, r.e, r.n, state.crit, state.sel || ''].join(','));
}

function pct(x) { return x < 0.0005 ? '0%' : (100 * (Math.exp(x) - 1)).toFixed(x < 0.01 ? 1 : 0) + '%'; }
function times(x) { return x < 1.005 ? '1.00×' : x < 10 ? x.toFixed(2) + '×' : x.toFixed(0) + '×'; }

function fillControls() {
  for (const f of fields) $(f).value = state.reg[f];
  const idx = PRESETS.findIndex((p) => p.w === state.reg.w && p.s === state.reg.s && p.e === state.reg.e && p.n === state.reg.n);
  $('preset').value = idx < 0 ? '' : String(idx);
  for (const c of document.querySelectorAll('#crit button')) c.setAttribute('aria-pressed', String(c.dataset.c === state.crit));
  $('tissot').checked = state.tissot; $('land').checked = state.land;
}

function update() {
  const reg = state.reg;
  const err = validate(reg);
  $('err').textContent = err;
  if (err) return;
  const samples = sampleRegion(reg);
  lastRank = rank(reg, state.crit, samples);
  if (!state.sel || !lastRank.ranked.some((o) => o.proj.id === state.sel)) state.sel = lastRank.ranked[0].proj.id;
  renderTable();
  renderMap();
  writeHash();
}

function validate(r) {
  for (const f of fields) if (!Number.isFinite(r[f])) return 'Every box needs a number.';
  if (r.s < -90 || r.n > 90) return 'Latitudes run from −90 to 90.';
  if (r.n - r.s < 0.5) return 'South and north need to be at least half a degree apart.';
  if (r.w < -540 || r.e > 540) return 'Longitudes run from −180 to 180.';
  return '';
}

function renderTable() {
  const { ranked, unavailable } = lastRank;
  const best = ranked[0].s[state.crit];
  const tb = $('rows'); tb.textContent = '';
  const maxBar = Math.max(...ranked.map((o) => o.s[state.crit]), 1e-9);
  ranked.forEach((o, i) => {
    const tr = document.createElement('tr');
    tr.tabIndex = 0; tr.dataset.id = o.proj.id;
    if (o.proj.id === state.sel) tr.className = 'sel';
    const s = o.s;
    const cells = [
      String(i + 1),
      o.proj.name + (o.proj.tags.length ? '' : ''),
      `${s.omegaMaxDeg < 0.05 ? '0' : s.omegaMaxDeg.toFixed(s.omegaMaxDeg < 10 ? 1 : 0)}°`,
      times(s.areaRatio),
      times(s.scaleRatio),
    ];
    cells.forEach((c, k) => { const td = document.createElement('td'); td.textContent = c; if (k > 1) td.className = 'num'; tr.appendChild(td); });
    const td = document.createElement('td'); td.className = 'barcell';
    const b = document.createElement('span'); b.className = 'bar'; b.style.width = Math.max(2, 100 * s[state.crit] / maxBar) + '%';
    td.appendChild(b); tr.appendChild(td);
    tr.title = o.proj.family + (o.proj.tags.length ? ', ' + o.proj.tags.join(', ') : '');
    const pick = () => { state.sel = o.proj.id; renderTable(); renderMap(); writeHash(); };
    tr.addEventListener('click', pick);
    tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
    tb.appendChild(tr);
  });
  $('na').textContent = unavailable.length ? 'Cannot show this region: ' + unavailable.map((o) => o.proj.name).join(', ') + '.' : '';
  const top = ranked[0], sel = ranked.find((o) => o.proj.id === state.sel) || top;
  $('verdict').textContent = verdict(top, sel);
  void best;
}

function verdict(top, sel) {
  const s = sel.s, name = sel.proj.name;
  const bits = [];
  bits.push(s.omegaMaxDeg < 0.05 ? 'shapes are preserved exactly' : `no angle is bent by more than ${s.omegaMaxDeg < 10 ? s.omegaMaxDeg.toFixed(1) : Math.round(s.omegaMaxDeg)}°`);
  bits.push(s.areaRatio < 1.005 ? 'areas are preserved exactly' : `the largest area is stretched ${times(s.areaRatio)} relative to the smallest`);
  bits.push(`lengths differ ${times(s.scaleRatio)} between the most and least stretched direction`);
  return `${name}${sel === top ? ' ranks first' : ''} for this region: ${bits.join('; ')}.`;
}

// ---- map drawing
const cv = $('map'), ctx = cv.getContext('2d');
function theme() {
  const cs = getComputedStyle(document.documentElement);
  const g = (n) => cs.getPropertyValue(n).trim();
  return { bg: g('--panel'), ink: g('--ink'), mute: g('--mute'), line: g('--line'), accent: g('--accent'), land: g('--land'), tis: g('--tis') };
}

function viewBounds(proj, params, reg) {
  const r = normRegion(reg);
  const big = r.span > 200 || (r.n - r.s) > 120;
  const pts = [];
  if (big) { for (let la = -85; la <= 85; la += 5) for (let lo = -180; lo <= 180; lo += 5) pts.push([params.lam0 / rad(1) + lo, la]); }
  else {
    const pad = 0.35, ls = r.s - (r.n - r.s) * pad, ln = r.n + (r.n - r.s) * pad, lw = r.w - r.span * pad, le = r.e + r.span * pad;
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) {
      const la = ls + (ln - ls) * i / 24;
      if (la < -88 || la > 88) continue;
      pts.push([lw + (le - lw) * j / 24, la]);
    }
  }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [lo, la] of pts) {
    const q = project(proj, lo, la, params);
    if (!q) continue;
    x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
  }
  return { x0, x1, y0, y1 };
}

function renderMap() {
  const sel = lastRank.ranked.find((o) => o.proj.id === state.sel); if (!sel) return;
  const proj = sel.proj, reg = state.reg, params = paramsFor(reg), T = theme();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth, H = Math.round(W * 0.72);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
  const b = viewBounds(proj, params, reg);
  const bw = b.x1 - b.x0, bh = b.y1 - b.y0, m = 14;
  const sc = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh);
  const ox = (W - sc * bw) / 2 - sc * b.x0, oy = (H + sc * bh) / 2 + sc * b.y0;
  const X = (q) => [ox + sc * q[0], oy - sc * q[1]];
  const wrapLon = (lo) => lo;
  ctx.save(); ctx.beginPath(); ctx.rect(m / 2, m / 2, W - m, H - m); ctx.clip();

  // polyline through lon/lat points, breaking where the map jumps
  const path = (pts, closeFill) => {
    let prevLo = null, pen = false, broke = false, started = false;
    for (const [lo, la] of pts) {
      const q = project(proj, wrapLon(lo), la, params);
      const l = wrap(rad(lo) - params.lam0);
      if (!q || (prevLo !== null && Math.abs(l - prevLo) > Math.PI)) {
        pen = false; broke = true; prevLo = q ? l : null; continue;
      }
      const [px, py] = X(q);
      if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
      started = true; prevLo = l;
    }
    return { broke, started };
  };

  // graticule
  const span = Math.max(normRegion(reg).span, normRegion(reg).n - normRegion(reg).s);
  const step = span > 150 ? 30 : span > 70 ? 15 : span > 30 ? 10 : span > 12 ? 5 : 2;
  ctx.strokeStyle = T.line; ctx.lineWidth = 1; ctx.beginPath();
  for (let la = -90 + step; la < 90; la += step) {
    const pts = []; for (let lo = -180; lo <= 180; lo += 2) pts.push([lo + params.lam0 / rad(1), la]);
    path(pts, 'line');
  }
  for (let lo = -180; lo < 180; lo += step) {
    const pts = []; for (let la = -88; la <= 88; la += 2) pts.push([lo, la]);
    path(pts, 'line');
  }
  ctx.stroke();

  // land
  if (state.land) {
    ctx.lineWidth = 1.2; ctx.strokeStyle = T.mute; ctx.fillStyle = T.land;
    for (const poly of LAND) {
      const dense = [];
      for (let i = 0; i < poly.length - 1; i++) { // densify edges so they curve
        const [a, c] = [poly[i], poly[i + 1]], k = Math.max(1, Math.ceil(Math.max(Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1])) / 3));
        for (let t = 0; t < k; t++) dense.push([a[0] + (c[0] - a[0]) * t / k, a[1] + (c[1] - a[1]) * t / k]);
      }
      dense.push(poly[poly.length - 1]);
      ctx.beginPath();
      const r = path(dense, 'fill');
      if (!r.broke) { ctx.closePath(); ctx.fill(); }
      ctx.stroke();
    }
  }

  // region box
  const r = normRegion(reg);
  ctx.strokeStyle = T.accent; ctx.lineWidth = 2.2; ctx.beginPath();
  const edge = [];
  for (let i = 0; i <= 40; i++) edge.push([r.w + r.span * i / 40, r.s]);
  for (let i = 0; i <= 40; i++) edge.push([r.e, r.s + (r.n - r.s) * i / 40]);
  for (let i = 0; i <= 40; i++) edge.push([r.e - r.span * i / 40, r.n]);
  for (let i = 0; i <= 40; i++) edge.push([r.w, r.n - (r.n - r.s) * i / 40]);
  path(edge, 'line'); ctx.stroke();

  // Tissot circles: true circles of equal angular radius on the globe, pushed through the projection
  if (state.tissot) {
    const ts = step <= 2 ? 2 : step;
    ctx.strokeStyle = T.tis; ctx.fillStyle = T.tis + '33'; ctx.lineWidth = 1.2;
    const lam0d = params.lam0 / rad(1);
    const radius = rad(ts * 0.22);
    const cLam = (lo) => wrap(rad(lo) - params.lam0);
    for (let la = Math.ceil(-80 / ts) * ts; la <= 80; la += ts) {
      for (let lo = Math.ceil((lam0d - 180) / ts) * ts; lo < lam0d + 180; lo += ts) {
        const c = project(proj, lo, la, params); if (!c) continue;
        const [cx, cy] = X(c); if (cx < 0 || cx > W || cy < 0 || cy > H) continue;
        ctx.beginPath(); let ok = true;
        for (let k = 0; k < 24; k++) {
          const [dl, dp] = destination(lo, la, k * Math.PI / 12, radius);
          const q = project(proj, dl, dp, params); if (!q || Math.abs(cLam(dl) - cLam(lo)) > Math.PI) { ok = false; break; }
          const [px, py] = X(q); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        if (ok) { ctx.closePath(); ctx.fill(); ctx.stroke(); }
      }
    }
  }
  ctx.restore();
  ctx.fillStyle = T.mute; ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`${proj.name}, centred on ${((params.lam0 / rad(1) + 540) % 360 - 180).toFixed(1)}°, ${(params.phi0 / rad(1)).toFixed(1)}°  ·  grid ${step}°`, 10, H - 6);
  cv.setAttribute('aria-label', `${proj.name} map of the chosen region with distortion circles. ${$('verdict').textContent}`);
}

// ---- wiring
function init() {
  const sel = $('preset');
  PRESETS.forEach((p, i) => { const o = document.createElement('option'); o.value = i; o.textContent = p.name; sel.appendChild(o); });
  const custom = document.createElement('option'); custom.value = ''; custom.textContent = 'Custom box'; custom.hidden = true; sel.appendChild(custom);
  readHash();
  fillControls();
  sel.addEventListener('change', () => { if (sel.value === '') return; Object.assign(state.reg, PRESETS[+sel.value]); state.sel = null; fillControls(); update(); });
  for (const f of fields) $(f).addEventListener('input', () => { state.reg[f] = $(f).value.trim() === '' ? NaN : Number($(f).value); $('preset').value = ''; state.sel = null; update(); });
  for (const c of document.querySelectorAll('#crit button')) c.addEventListener('click', () => { state.crit = c.dataset.c; state.sel = null; fillControls(); update(); });
  $('tissot').addEventListener('change', () => { state.tissot = $('tissot').checked; renderMap(); });
  $('land').addEventListener('change', () => { state.land = $('land').checked; renderMap(); });
  window.addEventListener('resize', () => lastRank && renderMap());
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => lastRank && renderMap());
  update();
  window.__ready = true;
}
init();
