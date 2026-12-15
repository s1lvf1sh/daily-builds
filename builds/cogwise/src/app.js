(function () {
  'use strict';
  const C = window.Cogwise;
  const $ = (id) => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const els = { target: $('target'), teeth: $('teeth'), stages: $('stages'), coax: $('coax'), go: $('go'), msg: $('msg'), body: $('rows'), table: $('tbl'), view: $('view'), svg: $('svg'), play: $('play'), speed: $('speed'), detail: $('detail'), copy: $('copy'), share: $('share') };
  const PRESETS = {
    pi: ['3.14159265', '15-90', 2], year: ['1/365.2422', '8-30,32,36,40,45,48,50,60,64,72,75,80,90,96,100', 3], moon: ['29.530589', '12-100', 2], twelve: ['1/12', '10-60', 2],
    phi: ['1.61803399', '15-60', 2], lathe: ['2.54', '20,20,25,30,35,40,45,50,55,60,65,70,75,80,85,90,95,100,105,110,115,120,127', 2],
  };
  const DIR = [0, 62, -50];            // direction of each stage's line of centres (degrees)
  const COLORS = ['#c0713a', '#3f8f86', '#7a5fb5'];
  let state = { results: [], sel: 0, set: [], playing: false, t0: 0, phase: 0, gears: [] };

  function readState() {
    return { target: els.target.value, teeth: els.teeth.value, stages: +els.stages.value, coax: els.coax.checked };
  }
  function say(text, bad) { els.msg.textContent = text; els.msg.className = bad ? 'bad' : ''; }

  function run() {
    const s = readState();
    const t = C.parseTarget(s.target), set = C.parseTeeth(s.teeth);
    if (!t) { say('Target not understood. Type a number (3.14159), a fraction (22/7) or a ratio (1:12), between 0.0001 and 10000.', true); return false; }
    if (!set) { say('Teeth not understood. Use numbers and ranges such as 20-60, 72, 80-90, between ' + C.MIN_TEETH + ' and ' + C.MAX_TEETH + ' teeth, with 2 to ' + C.MAX_SET + ' different values.', true); return false; }
    if (s.coax && s.stages < 2) { say('Equal centre distance needs two stages.', true); return false; }
    const t0 = performance.now();
    const out = C.search(t, set, { maxStages: s.coax ? 2 : s.stages, keep: 12, coaxial: s.coax });
    const ms = Math.round(performance.now() - t0);
    state.results = out.results; state.set = set; state.sel = 0;
    let note = '';
    if (out.info.truncated) note = ' Three stages needs a smaller tooth set (more than ' + Math.floor(Math.sqrt(C.MAX_PAIRS)) + ' distinct stage ratios here), so only one and two stages were searched.';
    say(out.results.length + ' trains from ' + set.length + ' gear sizes (' + out.info.ratios + ' distinct stage ratios), searched in ' + ms + ' ms.' + note);
    render();
    return true;
  }

  const fmtVal = (c) => { const v = c.n / c.d; return v >= 100 ? v.toFixed(4) : v.toFixed(7); };
  function render() {
    els.body.textContent = '';
    state.results.forEach((c, i) => {
      const tr = document.createElement('tr'); tr.tabIndex = 0; tr.dataset.i = i;
      tr.setAttribute('aria-selected', i === state.sel ? 'true' : 'false');
      const cells = [i + 1, C.trainText(c.stages), c.stages.length, c.teeth, fmtVal(c), C.fmtErr(c.err)];
      cells.forEach((v, k) => { const td = document.createElement('td'); td.textContent = v; if (k === 1) td.className = 'train'; tr.appendChild(td); });
      tr.addEventListener('click', () => select(i)); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(i); } });
      els.body.appendChild(tr);
    });
    els.table.hidden = !state.results.length; els.view.hidden = !state.results.length;
    if (state.results.length) draw();
    writeHash();
  }
  function select(i) {
    state.sel = i;
    [...els.body.children].forEach((tr, k) => tr.setAttribute('aria-selected', k === i ? 'true' : 'false'));
    draw(); writeHash();
  }

  // ---- gear drawing
  function gearPath(z, rp) {
    const p = 2 * Math.PI / z, rr = rp - 1.25, ra = rp + 1; const pts = [];
    const pt = (r, a) => (r * Math.cos(a)).toFixed(2) + ',' + (r * Math.sin(a)).toFixed(2);
    for (let i = 0; i < z; i++) { const a = i * p; pts.push(pt(rr, a - 0.30 * p), pt(ra, a - 0.15 * p), pt(ra, a + 0.15 * p), pt(rr, a + 0.30 * p)); }
    return 'M' + pts.join('L') + 'Z';
  }
  function draw() {
    const c = state.results[state.sel]; if (!c) return;
    const svg = els.svg; svg.textContent = '';
    // positions: shaft 0 at origin; shaft k at shaft k-1 + centre distance along DIR[k-1]
    const shafts = [{ x: 0, y: 0 }];
    c.stages.forEach((s, k) => { const d = (s.a + s.b) / 2, an = DIR[k] * Math.PI / 180, p = shafts[k]; shafts.push({ x: p.x + d * Math.cos(an), y: p.y + d * Math.sin(an) }); });
    const gears = []; // {shaft, z, dir (contact direction in radians), kind}
    c.stages.forEach((s, k) => { const an = DIR[k] * Math.PI / 180; gears.push({ shaft: k, z: s.a, delta: an, k, role: 'driver' }); gears.push({ shaft: k + 1, z: s.b, delta: an + Math.PI, k, role: 'driven' }); });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    gears.forEach((g) => { const r = g.z / 2 + 1.5, p = shafts[g.shaft]; x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r); y0 = Math.min(y0, p.y - r); y1 = Math.max(y1, p.y + r); });
    const pad = 4; svg.setAttribute('viewBox', [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad].join(' '));
    svg.setAttribute('aria-label', 'Gear train ' + C.trainText(c.stages) + ': ' + c.stages.length + ' stage' + (c.stages.length > 1 ? 's' : ''));
    state.gears = [];
    // draw large gears first so small ones stay visible on top of them
    gears.map((g, n) => ({ g, n })).sort((p, q) => q.g.z - p.g.z).forEach(({ g }) => {
      const pos = shafts[g.shaft], grp = document.createElementNS(NS, 'g'); grp.setAttribute('transform', 'translate(' + pos.x + ' ' + pos.y + ')');
      const rot = document.createElementNS(NS, 'g');
      const path = document.createElementNS(NS, 'path'); path.setAttribute('d', gearPath(g.z, g.z / 2));
      path.setAttribute('fill', COLORS[g.k] + 'cc'); path.setAttribute('stroke', COLORS[g.k]); path.setAttribute('stroke-width', '0.35'); path.setAttribute('stroke-linejoin', 'round');
      const mark = document.createElementNS(NS, 'line'); mark.setAttribute('x1', g.z / 2 - 4); mark.setAttribute('x2', g.z / 2 - 1.2); mark.setAttribute('y1', 0); mark.setAttribute('y2', 0); mark.setAttribute('stroke', 'var(--ink)'); mark.setAttribute('stroke-width', '0.9');
      const bore = document.createElementNS(NS, 'circle'); bore.setAttribute('r', Math.max(1, Math.min(3, g.z / 10))); bore.setAttribute('fill', 'var(--bg)'); bore.setAttribute('stroke', 'var(--ink)'); bore.setAttribute('stroke-width', '0.3');
      rot.append(path, mark, bore); grp.appendChild(rot);
      const lab = document.createElementNS(NS, 'text'); lab.textContent = g.z; lab.setAttribute('text-anchor', 'middle');
      const away = g.delta + Math.PI, lr = Math.max(g.z / 2 * 0.55, 2.5), fs = Math.max(3, Math.min(6, g.z / 4));
      lab.setAttribute('x', (lr * Math.cos(away)).toFixed(2)); lab.setAttribute('y', (lr * Math.sin(away) + fs * 0.35).toFixed(2));
      lab.setAttribute('font-size', fs); lab.setAttribute('fill', 'var(--ink)'); lab.setAttribute('class', 'tlabel');
      grp.appendChild(lab); els.svg.appendChild(grp);
      state.gears.push({ rot, g });
    });
    const sp = C.shaftSpeeds(c.stages);
    state.speeds = sp; state.stagesNow = c.stages;
    const out = sp[sp.length - 1];
    els.detail.textContent = '';
    const addp = (t) => { const p = document.createElement('p'); p.textContent = t; els.detail.appendChild(p); };
    addp('Train ' + C.trainText(c.stages) + ' (driver teeth / driven teeth, stage by stage).');
    addp('One turn of the input shaft turns the output shaft ' + Math.abs(out).toPrecision(8).replace(/\.?0+$/, '') + ' times, ' + (out > 0 ? 'the same way round' : 'the opposite way round') + '. The target was ' + (state.targetText || '') + '; this train is off by ' + C.fmtErr(c.err) + '.');
    addp('Centre distances (module 1): ' + c.stages.map((s) => C.centre(s)).join(', ') + '. ' + c.teeth + ' teeth in all.');
    setAngle(state.phase);
  }
  // angle of the input shaft in radians; every other shaft follows from the mesh rule
  function setAngle(a) {
    state.phase = a;
    const stages = state.stagesNow; if (!stages) return;
    const psi = [a]; // shaft angles
    stages.forEach((s, k) => { const d = DIR[k] * Math.PI / 180; psi.push(d + Math.PI - Math.PI / s.b - (psi[k] - d) * s.a / s.b); });
    state.gears.forEach(({ rot, g }) => rot.setAttribute('transform', 'rotate(' + (psi[g.shaft] * 180 / Math.PI).toFixed(5) + ')'));
    state.psi = psi;
  }
  function frame(now) {
    if (!state.playing) return;
    const dt = (now - state.t0) / 1000; state.t0 = now;
    const sp = +els.speed.value; // input turns per minute
    setAngle(state.phase + dt * sp / 60 * 2 * Math.PI);
    requestAnimationFrame(frame);
  }
  function toggle(on) {
    state.playing = on == null ? !state.playing : on;
    els.play.textContent = state.playing ? 'Pause' : 'Turn the input'; els.play.setAttribute('aria-pressed', state.playing);
    if (state.playing) { state.t0 = performance.now(); requestAnimationFrame(frame); }
  }

  // ---- hash, presets, copy
  function writeHash() {
    const s = readState();
    const h = '#t=' + encodeURIComponent(s.target) + '&g=' + encodeURIComponent(s.teeth) + '&s=' + s.stages + '&c=' + (s.coax ? 1 : 0) + '&i=' + state.sel;
    try { history.replaceState(null, '', h); } catch (e) { /* file or sandboxed */ }
  }
  function readHash() {
    const q = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (q.has('t')) els.target.value = q.get('t'); if (q.has('g')) els.teeth.value = q.get('g');
    if (q.has('s') && /^[123]$/.test(q.get('s'))) els.stages.value = q.get('s'); els.coax.checked = q.get('c') === '1';
    const i = parseInt(q.get('i'), 10);
    return Number.isInteger(i) && i >= 0 ? i : 0;
  }
  function applyPreset(k) { const p = PRESETS[k]; els.target.value = p[0]; els.teeth.value = p[1]; els.stages.value = p[2]; els.coax.checked = false; state.targetText = p[0]; run(); }
  document.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
  els.go.addEventListener('click', () => { state.targetText = els.target.value.trim(); run(); });
  [els.target, els.teeth].forEach((e) => e.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') els.go.click(); }));
  els.play.addEventListener('click', () => toggle());
  els.copy.addEventListener('click', () => {
    const c = state.results[state.sel]; if (!c) return;
    const text = 'Gear train ' + C.trainText(c.stages) + ' (driver/driven teeth), ratio ' + c.n + '/' + c.d + ', error ' + C.fmtErr(c.err) + ' for target ' + els.target.value.trim();
    const done = () => { els.copy.textContent = 'Copied'; setTimeout(() => (els.copy.textContent = 'Copy this train'), 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => say(text)); else say(text);
  });
  els.share.addEventListener('click', () => { writeHash(); const u = location.href; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(u).then(() => say('Link to this exact search copied.'), () => say(u)); else say(u); });

  // start: from the link if there is one, else the pi example
  const hasHash = /[#&]t=/.test(location.hash);
  let sel = 0;
  if (hasHash) sel = readHash(); else applyPresetSilent();
  function applyPresetSilent() { const p = PRESETS.pi; els.target.value = p[0]; els.teeth.value = p[1]; els.stages.value = p[2]; }
  state.targetText = els.target.value.trim();
  if (run() && sel < state.results.length) select(sel);
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && !/[?&]still\b/.test(location.search)) toggle(true);
  window.__cw = { state, run, setAngle, select, toggle, ready: true };
})();
