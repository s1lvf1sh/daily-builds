(function () {
  'use strict';
  const M = window.MouldRoads;
  const W = 24, H = 15, SEED = 11, MAXTOWNS = 12;
  const g = M.buildGraph(W, H, SEED);
  const sim = M.createSim(g, { gamma: 1.5, dt: 0.15 });
  const $ = (id) => document.getElementById(id);
  const cv = $('map'), ctx = cv.getContext('2d');
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  let tool = 'town', playing = true, dirty = true, stats = null, frame = 0, painting = null, still = 0;
  // The mould serves one pair of towns per step, so widths wobble within a round of all pairs. We show (and measure)
  // the widths as they stood at the end of the last full round.
  let snap = Float64Array.from(sim.D);
  const view = () => ({ g: g, D: snap, blocked: sim.blocked, foods: sim.foods });
  const roundLen = () => Math.max(1, sim.foods.length * (sim.foods.length - 1) / 2);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // map lattice units to pixels
  const pad = 28, X0 = -0.3, Y0 = -0.3, spanX = W - 0.5 + 0.6, spanY = (H - 1) * Math.sqrt(3) / 2 + 0.6;
  const sc = Math.min((cv.width - 2 * pad) / spanX, (cv.height - 2 * pad) / spanY);
  const px = (x) => pad + (x - X0) * sc, py = (y) => pad + (y - Y0) * sc;

  const P = {
    'Seven towns': { towns: [[2, 2], [20, 1], [11, 7], [3, 12], [21, 12], [12, 1], [8, 13]], lakes: [] },
    'Two cities and a lake': { towns: [[2, 7], [21, 7], [11, 1], [12, 13]], lakes: [[11, 7, 3.2]] },
    'Ring of six': { towns: [[12, 2], [19, 5], [19, 10], [12, 13], [5, 10], [5, 5]], lakes: [] },
    'Hub and four': { towns: [[12, 7], [2, 2], [21, 2], [2, 12], [21, 12]], lakes: [] },
    'Mountain pass': { towns: [[2, 3], [2, 11], [21, 3], [21, 11]], lakes: [[11, 1, 2.2], [11, 13, 2.2], [11, 7, 2.2]] },
  };
  const sel = $('preset');
  Object.keys(P).forEach((k) => { const o = document.createElement('option'); o.textContent = k; sel.appendChild(o); });

  const idx = (c, r) => r * W + c;
  function lakeDisk(c, r, rad, on) {
    for (let i = 0; i < g.n; i++) if (Math.hypot(g.x[i] - g.x[idx(c, r)], g.y[i] - g.y[idx(c, r)]) <= rad && !sim.foods.includes(i)) sim.blocked[i] = on ? 1 : 0;
  }
  function load(name) {
    const p = P[name];
    sim.foods = []; sim.blocked.fill(0);
    p.lakes.forEach(([c, r, rad]) => lakeDisk(c, r, rad, true));
    p.towns.forEach(([c, r]) => { sim.blocked[idx(c, r)] = 0; sim.foods.push(idx(c, r)); });
    regrow('Loaded “' + name + '”.');
  }
  function regrow(text) { M.resetD(sim); snap = Float64Array.from(sim.D); still = 0; dirty = true; refresh(); say(text || ''); }
  function say(t, bad) { const m = $('msg'); m.textContent = t; m.className = bad ? 'bad' : ''; }

  function refresh() {
    stats = M.metrics(view());
    $('sTowns').textContent = sim.foods.length;
    $('sRoads').textContent = stats.roads;
    $('sLen').textContent = stats.length.toFixed(1);
    $('sRatio').textContent = stats.ratio == null ? '–' : '×' + stats.ratio.toFixed(2);
    $('sDet').textContent = stats.meanDetour == null ? '–' : '×' + stats.meanDetour.toFixed(2);
    $('sLink').textContent = stats.pairs ? stats.linked + ' of ' + stats.pairs : '–';
  }

  function draw() {
    const map = css('--map'), road = css('--road'), dot = css('--dot'), lake = css('--lake'), town = css('--town');
    ctx.fillStyle = map; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = dot;
    for (let i = 0; i < g.n; i++) if (!sim.blocked[i]) { ctx.beginPath(); ctx.arc(px(g.x[i]), py(g.y[i]), 1.6, 0, 6.2832); ctx.fill(); }
    ctx.fillStyle = lake;
    for (let i = 0; i < g.n; i++) if (sim.blocked[i]) { ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(px(g.x[i]), py(g.y[i]), sc * 0.42, 0, 6.2832); ctx.fill(); }
    ctx.globalAlpha = 1;
    const v = view(), mx = M.maxD(v);
    ctx.strokeStyle = road; ctx.lineCap = 'round';
    if (mx > 0) for (let e = 0; e < g.edges.length; e++) {
      if (!M.usable(v, e)) continue;
      const r = snap[e] / mx; if (r < 0.03) continue;
      ctx.globalAlpha = Math.min(1, 0.25 + r); ctx.lineWidth = 1 + 9 * Math.sqrt(r);
      ctx.beginPath(); ctx.moveTo(px(g.x[g.edges[e][0]]), py(g.y[g.edges[e][0]])); ctx.lineTo(px(g.x[g.edges[e][1]]), py(g.y[g.edges[e][1]])); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    sim.foods.forEach((i) => {
      ctx.fillStyle = town; ctx.beginPath(); ctx.arc(px(g.x[i]), py(g.y[i]), 9, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = map; ctx.lineWidth = 3; ctx.stroke();
    });
    dirty = false;
  }

  function tick() {
    frame++;
    if (playing && sim.foods.length >= 2) {
      const n = reduced ? 1 : +$('speed').value;
      for (let i = 0; i < n; i++) {
        M.advance(sim);
        if (sim.k % roundLen() === 0) {
          const before = snap, mx = Math.max(M.maxD(view()), 1e-12); let d = 0;
          snap = Float64Array.from(sim.D);
          for (let e = 0; e < snap.length; e++) d = Math.max(d, Math.abs(snap[e] - before[e]) / mx);
          still = d < 1e-4 ? still + 1 : 0;
          if (still === 3) { refresh(); say('Settled: a full round of towns no longer changes the roads. Add, move or flood something to disturb it.'); }
        }
      }
      dirty = true;
      if (frame % 6 === 0) refresh();
    }
    if (dirty) draw();
    requestAnimationFrame(tick);
  }

  function pos(ev) {
    const r = cv.getBoundingClientRect();
    const x = (ev.clientX - r.left) / r.width * cv.width, y = (ev.clientY - r.top) / r.height * cv.height;
    return M.nearest(g, (x - pad) / sc + X0, (y - pad) / sc + Y0, 0.75);
  }
  function applyAt(i, begin) {
    if (i < 0) return;
    if (tool === 'town') {
      if (!begin) return;
      const at = sim.foods.indexOf(i);
      if (at >= 0) sim.foods.splice(at, 1);
      else if (sim.foods.length >= MAXTOWNS) { say('That is the most towns (' + MAXTOWNS + '). Tap a town to remove it.', true); return; }
      else { sim.blocked[i] = 0; sim.foods.push(i); }
      regrow(sim.foods.length < 2 ? 'Add at least two towns.' : '');
    } else {
      if (sim.foods.includes(i)) return;
      if (painting === null) painting = sim.blocked[i] ? 0 : 1;
      if (sim.blocked[i] === painting) return;
      sim.blocked[i] = painting; regrow('');
    }
  }
  cv.addEventListener('pointerdown', (ev) => { cv.setPointerCapture(ev.pointerId); painting = null; applyAt(pos(ev), true); });
  cv.addEventListener('pointermove', (ev) => { if (ev.buttons && tool === 'lake') applyAt(pos(ev), false); });
  cv.addEventListener('pointerup', () => { painting = null; });
  cv.addEventListener('pointercancel', () => { painting = null; });

  function setTool(t) { tool = t; $('toolTown').setAttribute('aria-pressed', t === 'town'); $('toolLake').setAttribute('aria-pressed', t === 'lake'); }
  $('toolTown').onclick = () => setTool('town');
  $('toolLake').onclick = () => setTool('lake');
  $('play').onclick = () => { playing = !playing; $('play').textContent = playing ? 'Pause' : 'Grow'; $('play').setAttribute('aria-pressed', !playing); };
  $('restart').onclick = () => regrow('Regrown from an even web.');
  $('clear').onclick = () => { sim.foods = []; sim.blocked.fill(0); regrow('Cleared. Tap to add towns.'); };
  sel.onchange = () => load(sel.value);
  $('gamma').oninput = () => { sim.gamma = +$('gamma').value; $('gv').textContent = sim.gamma.toFixed(2).replace(/0$/, ''); still = 0; say(''); };
  $('png').onclick = () => cv.toBlob((b) => { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mould-roads.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { dirty = true; });

  window.__mr = { sim, g, load, regrow, refresh, P, view, step: () => { M.advance(sim); dirty = true; } };
  load('Seven towns');
  requestAnimationFrame(tick);
})();
