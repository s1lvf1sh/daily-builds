(function () {
  'use strict';
  const R = window.Rings, $ = (id) => document.getElementById(id);
  const KEY = 'tree-ring-diary.v1';
  const LABELS = ['hard', 'poor', 'ok', 'good', 'great'];
  const COLORS = ['#5b3a22', '#8a5a33', '#b98a52', '#d9b777', '#efd89c'];
  const cv = $('cv'), ctx = cv.getContext('2d');
  let store = {}, geo = R.build(store), sel = null, hoverSel = null;

  const q = new URLSearchParams(location.search);
  const todayStr = () => { if (q.get('today') && R.parseDate(q.get('today'))) return q.get('today'); const d = new Date(); return R.fmtDate(d.getFullYear(), d.getMonth() + 1, d.getDate()); };

  function load() { try { const t = localStorage.getItem(KEY); if (t) store = R.fromCSV(t).store; } catch (e) { /* storage may be blocked */ } }
  function persist() { try { localStorage.setItem(KEY, R.toCSV(store)); } catch (e) { /* ignore */ } }
  function say(t, err) { $('msg').textContent = t; $('msg').className = err ? 'err' : ''; }

  // ---- drawing -------------------------------------------------------------
  const cx = cv.width / 2, cy = cv.height / 2, outer = cv.width / 2 - 26;
  const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16); const c = (v) => Math.max(0, Math.min(255, Math.round(v * f))); return 'rgb(' + c(n >> 16) + ',' + c((n >> 8) & 255) + ',' + c(n & 255) + ')'; };
  const ang = (s) => (s / R.SLOTS) * 2 * Math.PI - Math.PI / 2;
  function draw() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = getComputedStyle(document.body).backgroundColor; ctx.fillRect(0, 0, cv.width, cv.height);
    const g = geo; if (!g.years.length) { drawPith(); return; }
    const k = outer / g.max;
    for (let i = 0; i < g.years.length; i++) {
      const y = g.years[i];
      for (let s = 0; s < R.SLOTS; s++) {
        const s0 = (s + R.SLOTS - 1) % R.SLOTS, s1 = (s + 1) % R.SLOTS;
        const ro0 = (g.R[i][s0] + g.R[i][s]) / 2 * k, ro1 = (g.R[i][s] + g.R[i][s1]) / 2 * k;
        const pr = i ? g.R[i - 1] : null;
        const ri0 = (pr ? (pr[s0] + pr[s]) / 2 : g.r0) * k, ri1 = (pr ? (pr[s] + pr[s1]) / 2 : g.r0) * k;
        const date = R.slotDate(y, s), e = date ? store[date] : null;
        const base = e ? COLORS[e.score - 1] : '#cdbfa6';
        const a0 = ang(s), a1 = ang(s + 1) + 0.002;
        const late = 0.7;                                     // inner 70% earlywood, outer 30% latewood
        const rm0 = ri0 + (ro0 - ri0) * late, rm1 = ri1 + (ro1 - ri1) * late;
        quad(a0, a1, ri0, ri1, rm0, rm1, shade(base, 1));
        quad(a0, a1, rm0, rm1, ro0, ro1, shade(base, 0.78));
      }
    }
    // ring lines and year labels along the top
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(40,25,10,.35)';
    for (let i = 0; i < g.years.length; i++) {
      ctx.beginPath();
      for (let s = 0; s <= R.SLOTS; s++) { const a = ang(s % R.SLOTS), r = g.R[i][s % R.SLOTS] * k; const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a); s ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
      ctx.stroke();
    }
    ctx.font = '600 20px system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const step = Math.max(1, Math.ceil(g.years.length / 10));
    for (let i = 0; i < g.years.length; i += step) {
      const r = ((i ? g.R[i - 1][0] : g.r0) + g.R[i][0]) / 2 * k;
      ctx.save(); ctx.translate(cx + 3, cy - r); ctx.fillStyle = 'rgba(255,250,235,.95)'; ctx.strokeStyle = 'rgba(30,18,6,.8)'; ctx.lineWidth = 4; ctx.lineJoin = 'round';
      ctx.strokeText(String(g.years[i]), 0, 0); ctx.fillText(String(g.years[i]), 0, 0); ctx.restore();
    }
    // month ticks on the rim
    ctx.fillStyle = getComputedStyle(document.body).color; ctx.font = '16px system-ui,sans-serif'; ctx.textAlign = 'center';
    const names = 'JFMAMJJASOND'; let slot = 0;
    for (let m = 0; m < 12; m++) { const a = ang(slot + 15), r = outer + 15; ctx.fillText(names[m], cx + r * Math.cos(a), cy + r * Math.sin(a)); slot += [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m]; }
    drawPith();
    const mark = sel || null;
    if (mark) {
      const p = R.parseDate(mark); const slot = R.slotOf(mark); const i = g.years.indexOf(p.y);
      const a = ang(slot + 0.5); ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.shadowColor = '#000'; ctx.shadowBlur = 4;
      const r0 = g.r0 * k, r1 = (i >= 0 ? g.R[i][slot] : g.max) * k;
      ctx.beginPath(); ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a)); ctx.lineTo(cx + (outer + 4) * Math.cos(a), cy + (outer + 4) * Math.sin(a)); ctx.stroke();
      if (i >= 0) { ctx.beginPath(); ctx.arc(cx + r1 * Math.cos(a), cy + r1 * Math.sin(a), 7, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); }
      ctx.shadowBlur = 0;
    }
  }
  function quad(a0, a1, r0a, r0b, r1a, r1b, fill) {
    ctx.beginPath();
    ctx.moveTo(cx + r0a * Math.cos(a0), cy + r0a * Math.sin(a0)); ctx.lineTo(cx + r1a * Math.cos(a0), cy + r1a * Math.sin(a0));
    ctx.lineTo(cx + r1b * Math.cos(a1), cy + r1b * Math.sin(a1)); ctx.lineTo(cx + r0b * Math.cos(a1), cy + r0b * Math.sin(a1));
    ctx.closePath(); ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineWidth = 0.6; ctx.fill(); ctx.stroke();
  }
  function drawPith() {
    const r = (geo.years.length ? geo.r0 * outer / geo.max : 22) + 1;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#3d2614'; ctx.fill();
  }

  // ---- panels ----------------------------------------------------------------
  function bars(el, lab, vals, labels, max) {
    el.innerHTML = lab.innerHTML = '';
    vals.forEach((v, i) => { const b = document.createElement('i'); b.style.height = (v == null ? 2 : Math.max(4, v / max * 100)) + '%'; if (v == null) b.style.opacity = .25; b.title = labels[i] + (v == null ? ': no data' : ': ' + v.toFixed(2)); el.appendChild(b); const s = document.createElement('span'); s.textContent = labels[i]; lab.appendChild(s); });
  }
  function panels() {
    const st = R.stats(store, todayStr()), idx = R.widthIndex(geo);
    $('empty').style.display = st.days ? 'none' : 'flex';
    const dl = $('stats'); dl.innerHTML = '';
    const add = (k, v) => { const a = document.createElement('dt'), b = document.createElement('dd'); a.textContent = k; b.textContent = v; dl.append(a, b); };
    add('Days written', st.days ? String(st.days) : 'none yet');
    if (st.days) {
      add('Average score', st.mean.toFixed(2));
      add('Streak now', st.current + (st.current === 1 ? ' day' : ' days'));
      add('Longest streak', st.longest + ' days, to ' + st.longestEnd);
      if (st.best7) { add('Best week', st.best7.mean.toFixed(2) + ' from ' + st.best7.start); add('Hardest week', st.worst7.mean.toFixed(2) + ' from ' + st.worst7.start); }
      add('Scores 1 to 5', st.counts.join(' / '));
    }
    const ylab = geo.years.map(String);
    bars($('ybars'), $('ylab'), idx, ylab.map((y, i) => "'" + y.slice(2) + ' ' + idx[i].toFixed(2)), Math.max(1.0001, Math.max.apply(null, idx.concat([1]))));
    bars($('mbars'), $('mlab'), st.months, 'JFMAMJJASOND'.split(''), 5);
    $('srsummary').textContent = st.days ? st.days + ' days written over ' + geo.years.length + ' rings, average ' + st.mean.toFixed(2) + '.' : 'No days written yet.';
  }
  function rebuild() { geo = R.build(store); draw(); panels(); }

  // ---- selection and form ----------------------------------------------------------
  function select(date) {
    if (!R.parseDate(date)) return; sel = date; $('date').value = date;
    const e = store[date]; $('note').value = e ? e.note : '';
    [...$('scores').children].forEach((b, i) => b.setAttribute('aria-pressed', String(!!e && e.score === i + 1)));
    $('del').disabled = !e; say(e ? date + ': ' + LABELS[e.score - 1] + (e.note ? ', "' + e.note + '"' : '') : date + ': nothing written yet'); draw();
  }
  function setScore(score) {
    if (!sel) select(todayStr());
    store[sel] = { score, note: R.normalise([{ date: sel, score, note: $('note').value }]).store[sel].note };
    persist(); rebuild(); select(sel); say(sel + ' saved as ' + LABELS[score - 1]);
  }
  const sc = $('scores');
  LABELS.forEach((l, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.s = i + 1; b.setAttribute('aria-pressed', 'false'); b.innerHTML = '<span class="sw" style="background:' + COLORS[i] + '"></span><b>' + (i + 1) + '</b><small>' + l + '</small>'; b.onclick = () => setScore(i + 1); sc.appendChild(b); });
  $('save').onclick = () => { const e = store[sel || '']; if (!sel) select(todayStr()); const cur = store[sel]; if (!cur) { say('Pick a score first (1 to 5).', true); return; } setScore(cur.score); };
  $('del').onclick = () => { if (sel && store[sel]) { delete store[sel]; persist(); rebuild(); select(sel); } };
  $('today').onclick = () => select(todayStr());
  $('prev').onclick = () => select(R.addDays(sel || todayStr(), -1));
  $('next').onclick = () => select(R.addDays(sel || todayStr(), 1));
  $('date').onchange = () => { if (R.parseDate($('date').value)) select($('date').value); };

  function pick(ev) {
    const r = cv.getBoundingClientRect(), k = cv.width / r.width;
    const x = ((ev.clientX - r.left) * k - cx) / (outer / geo.max), y = -((ev.clientY - r.top) * k - cy) / (outer / geo.max);
    return R.hit(geo, x, y);
  }
  cv.addEventListener('click', (ev) => { const h = pick(ev); if (h && h.date) select(h.date); cv.focus(); });
  cv.addEventListener('mousemove', (ev) => { const h = pick(ev); cv.style.cursor = h ? 'pointer' : 'default'; cv.title = h && h.date ? h.date + (store[h.date] ? ': ' + store[h.date].score + (store[h.date].note ? ', ' + store[h.date].note : '') : ': nothing written') : ''; });
  cv.addEventListener('keydown', (ev) => {
    const cur = sel || todayStr();
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (moves[ev.key]) { ev.preventDefault(); select(R.addDays(cur, moves[ev.key])); }
    else if (/^[1-5]$/.test(ev.key)) { ev.preventDefault(); if (!sel) select(cur); setScore(+ev.key); }
  });

  // ---- keep / export -------------------------------------------------------------
  function download(name, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
  $('csv').onclick = () => download('tree-ring-diary.csv', new Blob([R.toCSV(store)], { type: 'text/csv' }));
  $('png').onclick = () => cv.toBlob((b) => download('tree-rings.png', b), 'image/png');
  $('file').onchange = async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    if (f.size > 5e6) { say('That file is over 5 MB; not a diary.', true); return; }
    const res = R.fromCSV(await f.text()), n = Object.keys(res.store).length;
    if (!n) { say('No valid rows found. Expected: date,score,note with dates like 2026-03-14 and scores 1 to 5.', true); return; }
    Object.assign(store, res.store); persist(); rebuild(); say('Imported ' + n + (n === 1 ? ' day' : ' days') + (res.rejected ? ', skipped ' + res.rejected + (res.rejected === 1 ? ' bad row' : ' bad rows') : '') + '.'); ev.target.value = '';
  };
  $('demo').onclick = () => { const t = R.parseDate(todayStr()); store = R.demo(t.y, 6, 7); persist(); rebuild(); select(todayStr()); say('Six demo years grown. Click the trunk.'); };
  $('clear').onclick = () => { if (!Object.keys(store).length || confirm('Remove every day from this browser?')) { store = {}; persist(); sel = null; rebuild(); say('Cleared.'); } };

  load(); rebuild(); select(todayStr());
  window.__rd = { get store() { return store; }, get geo() { return geo; }, get sel() { return sel; }, canvas: cv, geom: () => ({ cx, cy, outer, k: outer / geo.max, w: cv.width }) };
  window.__rdReady = true;
})();
