(function () {
  'use strict';
  const T = window.Truss;
  const $ = (id) => document.getElementById(id);
  const cv = $('cv'), ctx = cv.getContext('2d');
  const G = T.GRID, COLS = 14, ROWS = 11;           // cells incl. margins
  const S = () => cv.width / COLS;
  const px = (x) => (x + 1) * S(), py = (y) => (G.y1 + 1 - y) * S();
  const SIZE_NAMES = T.SIZES.map((a) => a + ' cm²');
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  let design = T.empty(), history = [], mode = 'build', pending = -1, cursor = [6, 2], hover = null;
  let analysis = null, truckIdx = 0, truckX = null, playing = false, flash = 0;
  const sizeSel = $('size');
  SIZE_NAMES.forEach((n, i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; sizeSel.appendChild(o); });
  sizeSel.value = '2';

  const EX = {
    warren: { j: [[4, 0], [8, 0], [2, 3], [6, 3], [10, 3]], b: [[0, 2, 2], [2, 3, 2], [3, 1, 2], [0, 4, 2], [4, 2, 2], [2, 5, 2], [5, 3, 2], [3, 6, 2], [6, 1, 2], [4, 5, 2], [5, 6, 2]] },
    pratt: { j: [[3, 0], [6, 0], [9, 0], [3, 3], [6, 3], [9, 3]], b: [[0, 2, 2], [2, 3, 2], [3, 4, 2], [4, 1, 2], [5, 6, 2], [6, 7, 2], [0, 5, 2], [7, 1, 2], [2, 5, 2], [3, 6, 2], [4, 7, 2], [5, 3, 2], [7, 3, 2]] },
    box: { j: [[4, 0], [8, 0], [4, 3], [8, 3]], b: [[0, 2, 2], [2, 3, 2], [3, 1, 2], [0, 4, 2], [4, 5, 2], [5, 1, 2], [2, 4, 2], [3, 5, 2]] },
  };

  function say(msg) { $('status').textContent = msg; }
  function push() { history.push(T.toJSON(design)); if (history.length > 100) history.shift(); }
  function setDesign(d, keepHistory) {
    if (!keepHistory) push();
    design = d; pending = -1; refresh();
  }
  function refresh() {
    analysis = T.analyse(design, { truck: +$('truck').value, selfWeight: $('sw').checked });
    const interior = T.deckJoints(design).filter((j) => j > 1);
    const pos = $('pos');
    pos.max = Math.max(0, interior.length - 1);
    if (truckIdx > +pos.max) truckIdx = +pos.max;
    pos.value = truckIdx;
    if (truckX === null || !playing) truckX = interior.length ? design.joints[interior[truckIdx]][0] : 6;
    $('json').value = T.toJSON(design);
    report(); draw();
  }
  function currentCase() {
    if (!analysis || !analysis.cases.length) return null;
    const interior = T.deckJoints(design).filter((j) => j > 1);
    const j = interior[truckIdx];
    return analysis.cases.find((c) => c.joint === j) || analysis.cases[0];
  }
  function bestKey() { return 'truss-yard-best-' + $('truck').value; }
  function report() {
    const a = analysis, budget = +$('budget').value || 0, st = $('status');
    const cost = Math.round(a.cost);
    let cls = '', msg;
    if (a.pass) {
      const within = !budget || cost <= budget;
      cls = within ? 'pass' : 'warn';
      msg = within ? `Holds. The ${a.truck} kN truck crosses at every position. Cost ${cost}${budget ? ` of ${budget}` : ''}. The busiest bar is at ${(a.worstUtil * 100).toFixed(0)}% of what it can carry.`
        : `Holds, but it costs ${cost} and the budget is ${budget}. Try thinner bars (Auto-size) or fewer joints.`;
      try {
        if (within) {
          const k = bestKey(), prev = +localStorage.getItem(k) || Infinity;
          if (cost < prev) { localStorage.setItem(k, String(cost)); msg += ' New best in this browser.'; }
        }
      } catch (e) { /* storage unavailable */ }
    } else if (a.mechanism) { cls = 'fail'; msg = a.issues[0] + ' The movable joints are drawn with orange rings.'; }
    else if (a.issues.length) { cls = a.cases.length ? 'fail' : ''; msg = a.issues.join(' '); }
    else msg = 'Place joints and bars. The two grey joints are the abutments.';
    st.className = cls; st.textContent = msg;
    let best = ''; try { const b = localStorage.getItem(bestKey()); if (b) best = `<span>Best here <b>${b}</b></span>`; } catch (e) { /* none */ }
    $('stats').innerHTML = `<span>Cost <b>${cost}</b></span><span>Bars <b>${design.bars.length}</b></span><span>Joints <b>${design.joints.length - 2}</b></span>` +
      (a.envelope.length ? `<span>Worst bar <b>${(a.worstUtil * 100).toFixed(0)}%</b></span><span>Sag <b>${(a.maxDeflection * 1000).toFixed(1)} mm</b></span>` : '') + best;
    const rows = a.envelope.map((e, i) => [i, e]).sort((p, q) => q[1].util - p[1].util).slice(0, 5);
    $('tbl').innerHTML = rows.length ? '<tr><th>Bar</th><th>Size</th><th>Length</th><th>Worst pull</th><th>Worst push</th><th>Load</th></tr>' +
      rows.map(([i, e]) => { const b = design.bars[i]; return `<tr class="${e.util > 1 + 1e-9 ? 'over' : ''}"><td>${label(b[0])}–${label(b[1])}</td><td>${T.SIZES[b[2]]} cm²</td><td>${T.barLength(design, b).toFixed(2)} m</td><td>${e.tmax.toFixed(1)} / ${e.cap.T.toFixed(0)}</td><td>${e.cmax.toFixed(1)} / ${e.cap.C.toFixed(0)}</td><td>${(e.util * 100).toFixed(0)}%</td></tr>`; }).join('') : '';
  }
  const label = (j) => { const p = design.joints[j]; return `(${p[0]},${p[1]})`; };

  // ---------- drawing ----------
  function draw() {
    const s = S(), w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);
    const sky = ctx.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#1b2740'); sky.addColorStop(1, '#2a3550');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // gorge: land on both sides below deck level, river at the bottom
    ctx.fillStyle = '#3b3f4a';
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(px(0), py(0)); ctx.lineTo(px(-0.3), py(-1.2)); ctx.lineTo(px(0.6), py(-3.2)); ctx.lineTo(0, h); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w, py(0)); ctx.lineTo(px(12), py(0)); ctx.lineTo(px(12.3), py(-1.2)); ctx.lineTo(px(11.4), py(-3.2)); ctx.lineTo(w, h); ctx.fill();
    ctx.fillStyle = '#245a8a'; ctx.fillRect(px(0.6), py(-3.2), px(11.4) - px(0.6), h - py(-3.2));
    // grid
    ctx.fillStyle = '#ffffff22';
    for (let x = G.x0; x <= G.x1; x++) for (let y = G.y0; y <= G.y1; y++) { ctx.beginPath(); ctx.arc(px(x), py(y), 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#9fb0cc'; ctx.font = `${Math.round(s * 0.2)}px system-ui`; ctx.textAlign = 'center';
    for (let x = 0; x <= 12; x += 2) ctx.fillText(x + ' m', px(x), py(G.y0) + s * 0.55);

    const cs = currentCase();
    const scale = deflectionScale();
    const pos = (j) => { const p = design.joints[j]; let dx = 0, dy = 0; if (cs && cs.disp.has(j)) { const d = cs.disp.get(j); dx = d[0] * scale; dy = d[1] * scale; } return [p[0] + dx, p[1] + dy]; };
    // ghost of the deformed shape under the current truck position
    if (cs && scale > 0) {
      ctx.strokeStyle = '#ffffff40'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
      for (const b of design.bars) { const p = pos(b[0]), q = pos(b[1]); ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(q[0]), py(q[1])); ctx.stroke(); }
      ctx.setLineDash([]);
    }
    // bars
    design.bars.forEach((b, i) => {
      const p = design.joints[b[0]], q = design.joints[b[1]];
      const e = analysis.envelope[i];
      let col = '#8a94a8', F = 0;
      if (cs) { F = cs.forces[i]; const cap = T.capacity(b[2], T.barLength(design, b)); const u = F >= 0 ? F / cap.T : -F / cap.C; col = F >= 0 ? mix('#8a94a8', '#5aa9ff', Math.min(1, u * 1.6)) : mix('#8a94a8', '#ff7468', Math.min(1, u * 1.6)); }
      const over = e && e.util > 1 + 1e-9;
      ctx.lineCap = 'round';
      ctx.lineWidth = 2 + b[2] * 2.2; ctx.strokeStyle = over ? '#ff3b3b' : col;
      if (over) ctx.setLineDash([9, 6]);
      ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(q[0]), py(q[1])); ctx.stroke(); ctx.setLineDash([]);
      if (over && !REDUCED) { ctx.strokeStyle = `rgba(255,59,59,${0.25 + 0.25 * Math.sin(flash)})`; ctx.lineWidth += 8; ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(q[0]), py(q[1])); ctx.stroke(); }
    });
    // pending bar rubber band
    if (pending >= 0 && hover) { const p = design.joints[pending]; ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(hover[0]), py(hover[1])); ctx.stroke(); ctx.setLineDash([]); }
    // joints
    const mov = new Set(analysis.mechanism ? analysis.mechanism.movable : []);
    const used = new Set(design.bars.flatMap((b) => [b[0], b[1]]));
    design.joints.forEach((p, i) => {
      ctx.fillStyle = i < 2 ? '#c8d0de' : used.has(i) ? '#e7ecf5' : '#ffc857';
      if (i < 2) { ctx.beginPath(); ctx.moveTo(px(p[0]), py(p[1])); ctx.lineTo(px(p[0]) - s * 0.22, py(p[1]) + s * 0.36); ctx.lineTo(px(p[0]) + s * 0.22, py(p[1]) + s * 0.36); ctx.fill(); if (i === 1) { ctx.fillStyle = '#c8d0de'; ctx.fillRect(px(p[0]) - s * 0.25, py(p[1]) + s * 0.4, s * 0.5, s * 0.07); } }
      ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), s * 0.11, 0, 7); ctx.fillStyle = i < 2 ? '#c8d0de' : used.has(i) ? '#e7ecf5' : '#ffc857'; ctx.fill();
      if (i === pending) { ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), s * 0.2, 0, 7); ctx.stroke(); }
      if (mov.has(i)) { ctx.strokeStyle = '#ff9d2e'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(px(p[0]), py(p[1]), s * 0.27, 0, 7); ctx.stroke(); }
    });
    // truck
    const interior = T.deckJoints(design).filter((j) => j > 1);
    if (interior.length || playing) drawTruck(truckX === null ? 6 : truckX, cs && cs.joint >= 0 ? cs.disp.get(cs.joint) : null, scale);
    // keyboard cursor / hover
    if (document.activeElement === cv) { ctx.strokeStyle = '#8ab4ff'; ctx.lineWidth = 2; ctx.strokeRect(px(cursor[0]) - s * 0.3, py(cursor[1]) - s * 0.3, s * 0.6, s * 0.6); }
    else if (hover) { ctx.strokeStyle = '#ffffff55'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px(hover[0]), py(hover[1]), s * 0.16, 0, 7); ctx.stroke(); }
  }
  function drawTruck(x, d, scale) {
    const s = S(), dy = d ? d[1] * scale : 0;
    const X = px(x), Y = py(dy);
    ctx.fillStyle = '#ffc857'; ctx.fillRect(X - s * 0.55, Y - s * 0.62, s * 0.7, s * 0.4);
    ctx.fillStyle = '#e8a93a'; ctx.fillRect(X + s * 0.15, Y - s * 0.5, s * 0.32, s * 0.28);
    ctx.fillStyle = '#10151f'; for (const k of [-0.35, 0.3]) { ctx.beginPath(); ctx.arc(X + k * s, Y - s * 0.17, s * 0.12, 0, 7); ctx.fill(); }
  }
  function deflectionScale() {
    const cs = currentCase();
    if (!cs) return 0;
    let m = 0; for (const v of cs.disp.values()) m = Math.max(m, Math.abs(v[0]), Math.abs(v[1]));
    return m > 1e-9 ? Math.min(60, 0.35 / m) : 0;
  }
  function mix(a, b, t) {
    const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
    return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }

  // ---------- input ----------
  function gridAt(ev) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width;
    const x = Math.round(((ev.clientX - r.left) * k) / S() - 1), y = Math.round(G.y1 + 1 - ((ev.clientY - r.top) * k) / S());
    return T.inGrid(x, y) ? [x, y] : null;
  }
  function barAt(ev) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width;
    const X = (ev.clientX - r.left) * k, Y = (ev.clientY - r.top) * k;
    let best = -1, bd = S() * 0.28;
    design.bars.forEach((b, i) => {
      const p = design.joints[b[0]], q = design.joints[b[1]];
      const x1 = px(p[0]), y1 = py(p[1]), x2 = px(q[0]), y2 = py(q[1]);
      const t = Math.max(0, Math.min(1, ((X - x1) * (x2 - x1) + (Y - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)));
      const d = Math.hypot(X - (x1 + t * (x2 - x1)), Y - (y1 + t * (y2 - y1)));
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }
  function apply(r, okMsg) {
    if (r.error) { say(r.error); return false; }
    setDesign(r.design); if (okMsg) report(); return true;
  }
  // act on a grid point as if clicked
  function actAt(pt, ev) {
    const j = T.findJoint(design, pt[0], pt[1]);
    if (mode === 'erase') {
      if (j >= 0) { const r = T.removeJoint(design, j); if (r.error) say(r.error); else setDesign(r.design); return; }
      const bi = ev ? barAt(ev) : -1; if (bi >= 0) setDesign(T.removeBar(design, bi));
      return;
    }
    if (mode === 'size') {
      const bi = ev ? barAt(ev) : -1;
      if (bi >= 0) { const b = design.bars[bi]; setDesign(T.setSize(design, bi, (b[2] + 1) % T.SIZES.length)); }
      return;
    }
    if (pending >= 0) {
      if (j === pending) { pending = -1; draw(); return; }
      let target = j, d = design;
      if (j < 0) { const r = T.addJoint(d, pt[0], pt[1]); if (r.error) { say(r.error); return; } d = r.design; target = r.index; }
      const rb = T.addBar(d, pending, target, +sizeSel.value);
      if (rb.error) { say(rb.error); if (j < 0) { setDesign(d); } return; }
      const from = pending; setDesign(rb.design); pending = target; void from; draw(); return;
    }
    if (j >= 0) { pending = j; draw(); return; }
    const r = T.addJoint(design, pt[0], pt[1]); if (r.error) say(r.error); else { setDesign(r.design); pending = r.index; draw(); }
  }
  let down = null;
  cv.addEventListener('pointerdown', (ev) => { cv.focus(); const pt = gridAt(ev); down = pt ? { pt, ev } : null; });
  cv.addEventListener('pointermove', (ev) => { hover = gridAt(ev); if (!playing) draw(); });
  cv.addEventListener('pointerleave', () => { hover = null; draw(); });
  cv.addEventListener('pointerup', (ev) => {
    const pt = gridAt(ev); if (!down || !pt) { down = null; return; }
    const a = down.pt; down = null;
    if (a[0] === pt[0] && a[1] === pt[1]) { actAt(pt, ev); return; }
    if (mode !== 'build') return;
    const ja = T.findJoint(design, a[0], a[1]);
    if (ja < 0) { say('Start a bar drag on an existing joint.'); return; }
    pending = ja; actAt(pt, ev);
  });
  cv.addEventListener('keydown', (ev) => {
    const mv = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[ev.key];
    if (mv) { cursor = [Math.max(G.x0, Math.min(G.x1, cursor[0] + mv[0])), Math.max(G.y0, Math.min(G.y1, cursor[1] + mv[1]))]; hover = cursor.slice(); ev.preventDefault(); draw(); return; }
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); actAt(cursor, null); }
    else if (ev.key === 'Escape') { pending = -1; draw(); }
    else if (ev.key === 'Delete' || ev.key === 'Backspace') { const j = T.findJoint(design, cursor[0], cursor[1]); if (j >= 0) { const r = T.removeJoint(design, j); if (r.error) say(r.error); else setDesign(r.design); } ev.preventDefault(); }
    else if (ev.key === 'z' && (ev.ctrlKey || ev.metaKey)) { undo(); ev.preventDefault(); }
  });
  cv.addEventListener('blur', draw);

  function setMode(m) { mode = m; pending = -1; for (const [id, k] of [['mBuild', 'build'], ['mSize', 'size'], ['mErase', 'erase']]) $(id).setAttribute('aria-pressed', String(k === m)); draw(); }
  $('mBuild').onclick = () => setMode('build'); $('mSize').onclick = () => setMode('size'); $('mErase').onclick = () => setMode('erase');
  function undo() { if (!history.length) return; const r = T.fromJSON(history.pop()); if (r.design) { design = r.design; pending = -1; refresh(); } }
  $('undo').onclick = undo;
  $('auto').onclick = () => {
    if (!design.bars.length) { say('Build something first.'); return; }
    const r = T.autosize(design, { truck: +$('truck').value, selfWeight: $('sw').checked });
    if (!r.analysis.envelope.length) { say(r.analysis.issues.join(' ')); return; }
    setDesign(r.design);
    if (!r.feasible) say('Even the thickest bars cannot carry this design. Change its shape: shorter bars, more triangles, more height.');
  };
  $('clear').onclick = () => setDesign(T.empty());
  document.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => { const r = T.fromJSON(JSON.stringify(EX[b.dataset.ex])); setDesign(r.design); }; });
  const BUDGETS = { 60: 340, 100: 400, 150: 520 };
  $('truck').onchange = () => { $('budget').value = BUDGETS[$('truck').value]; refresh(); }; $('sw').onchange = refresh; $('budget').oninput = report;
  $('pos').oninput = () => { truckIdx = +$('pos').value; playing = false; refresh(); };
  $('play').onclick = () => {
    const interior = T.deckJoints(design).filter((j) => j > 1);
    if (!interior.length) { say('Put at least one joint on the road (y = 0) first.'); return; }
    if (REDUCED) { truckIdx = (truckIdx + 1) % interior.length; refresh(); return; }
    playing = true; const t0 = performance.now(), X0 = 0, X1 = 12;
    const step = (now) => {
      if (!playing) return;
      const f = Math.min(1, (now - t0) / 5000); truckX = X0 + (X1 - X0) * f;
      const inner = T.deckJoints(design).filter((j) => j > 1);
      let k = 0, bd = 99; inner.forEach((j, i) => { const d = Math.abs(design.joints[j][0] - truckX); if (d < bd) { bd = d; k = i; } });
      if (k !== truckIdx) { truckIdx = k; $('pos').value = k; }
      draw();
      if (f < 1) requestAnimationFrame(step); else { playing = false; refresh(); }
    };
    requestAnimationFrame(step);
  };
  $('share').onclick = () => {
    const url = location.href.split('#')[0] + '#' + encodeURIComponent(T.toJSON(design));
    history.length || push();
    try { navigator.clipboard.writeText(url).then(() => { $('shareMsg').textContent = 'Link copied.'; }, () => { $('shareMsg').textContent = url; }); } catch (e) { $('shareMsg').textContent = url; }
    location.hash = encodeURIComponent(T.toJSON(design));
  };
  $('load').onclick = () => { const r = T.fromJSON($('json').value); if (r.error) { $('loadMsg').textContent = r.error; return; } $('loadMsg').textContent = 'Loaded.'; setDesign(r.design); };
  function loadHash() { if (location.hash.length > 1) { try { const r = T.fromJSON(decodeURIComponent(location.hash.slice(1))); if (r.design) { design = r.design; return true; } } catch (e) { /* bad link */ } } return false; }
  window.addEventListener('hashchange', () => { if (loadHash()) refresh(); });
  window.__truck = { get design() { return design; }, get analysis() { return analysis; }, get mode() { return mode; } };

  if (!loadHash()) { const r = T.fromJSON(JSON.stringify(EX.warren)); design = r.design; }
  refresh();
  if (!REDUCED) setInterval(() => { flash += 0.35; if (!playing && analysis && analysis.envelope.some((e) => e.util > 1 + 1e-9)) draw(); }, 120);
})();
