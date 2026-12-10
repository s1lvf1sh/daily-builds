(function () {
  'use strict';
  const P = window.Pend;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), sctx = stage.getContext('2d');
  const chart = $('chart'), cctx = chart.getContext('2d');
  const map = $('map'), mctx = map.getContext('2d');
  const MAP_N = 90, MAP_T = 10, MAP_DT = 0.01;
  $('tmax').textContent = MAP_T;

  const S = { t1: 2.4, t2: 2.0, n: 60, gapExp: -6, speed: 1, paused: false, t: 0, fan: null, times: [], seps: [], trail: null, mapDone: 0, flips: new Float64Array(MAP_N * MAP_N) };

  const PRESETS = [
    ['Near the top', 3.0, 3.0],
    ['Gentle swing', 0.8, 0.5],
    ['Edge of chaos', 2.2, 1.0],
    ['Wild', 2.6, -1.9]
  ];

  function reset() {
    S.n = +$('count').value; S.gapExp = +$('gap').value; S.speed = +$('speed').value;
    const gap = Math.pow(10, S.gapExp);
    S.fan = P.makeFan(S.n, S.t1, S.t2, gap);
    S.t = 0; S.times = []; S.seps = [];
    if (!S.trail) { S.trail = document.createElement('canvas'); S.trail.width = stage.width; S.trail.height = stage.height; }
    S.trail.getContext('2d').clearRect(0, 0, S.trail.width, S.trail.height);
    S.last = null;
    $('gapv').textContent = '10^' + S.gapExp + ' rad'; $('countv').textContent = S.n; $('speedv').textContent = S.speed + 'x';
    drawMapMarker(); draw();
  }

  // ---- stepping ----
  function advance(dtReal) {
    const T = dtReal * S.speed;
    const n = Math.max(1, Math.ceil(T / 0.002)), h = T / n;
    for (let i = 0; i < n; i++) P.stepFan(S.fan, h);
    S.t += T;
    const a = S.fan.subarray(0, 4), b = S.fan.subarray(4 * (S.n - 1), 4 * S.n);
    S.times.push(S.t); S.seps.push(P.separation(a, b));
    if (S.times.length > 6000) { S.times.shift(); S.seps.shift(); }
  }

  // ---- drawing ----
  function hue(i) { return 'hsl(' + Math.round(300 * i / Math.max(1, S.n - 1)) + ' 90% 62%)'; }
  function draw() {
    const W = stage.width, H = stage.height, cx = W / 2, cy = H * 0.42, sc = Math.min(W, H) * 0.215;
    sctx.fillStyle = '#0c0b10'; sctx.fillRect(0, 0, W, H);
    // trails of the lower bobs
    const tc = S.trail.getContext('2d');
    tc.globalCompositeOperation = 'destination-out'; tc.fillStyle = 'rgba(0,0,0,0.035)'; tc.fillRect(0, 0, W, H);
    tc.globalCompositeOperation = 'source-over';
    const pts = [];
    for (let i = 0; i < S.n; i++) {
      const s = S.fan.subarray(4 * i, 4 * i + 4), b = P.bobs(s);
      pts.push(b);
      const x = cx + b[2] * sc, y = cy - b[3] * sc;
      if (S.last && S.last[i]) { tc.strokeStyle = hue(i); tc.globalAlpha = 0.9; tc.lineWidth = 1.8; tc.beginPath(); tc.moveTo(S.last[i][0], S.last[i][1]); tc.lineTo(x, y); tc.stroke(); tc.globalAlpha = 1; }
    }
    S.last = pts.map(b => [cx + b[2] * sc, cy - b[3] * sc]);
    sctx.drawImage(S.trail, 0, 0);
    const alpha = Math.max(0.25, Math.min(0.9, 6 / S.n + 0.15));
    sctx.lineWidth = 1.6; sctx.lineCap = 'round';
    for (let i = 0; i < S.n; i++) {
      const b = pts[i];
      sctx.strokeStyle = hue(i); sctx.globalAlpha = alpha;
      sctx.beginPath(); sctx.moveTo(cx, cy); sctx.lineTo(cx + b[0] * sc, cy - b[1] * sc); sctx.lineTo(cx + b[2] * sc, cy - b[3] * sc); sctx.stroke();
    }
    sctx.globalAlpha = 1; sctx.fillStyle = '#ddd'; sctx.beginPath(); sctx.arc(cx, cy, 4, 0, 7); sctx.fill();
    // readout
    const lam = lyap();
    const sep = S.seps.length ? S.seps[S.seps.length - 1] : 0;
    $('readout').innerHTML = 't = <b>' + S.t.toFixed(1) + ' s</b> &nbsp; first-to-last gap = <b>' + sep.toExponential(1) + '</b>' +
      (lam ? ' &nbsp; growth <b>' + lam.toFixed(2) + ' per s</b> (doubles every ' + (Math.LN2 / lam).toFixed(2) + ' s)' : ' &nbsp; (measuring growth...)');
    drawChart();
  }
  function lyap() {
    const gap = Math.pow(10, S.gapExp) * (S.n - 1);
    const l = P.growthRate(S.times, S.seps, gap * 1.5, 0.05);
    return l && l > 0.05 ? l : null;
  }
  function drawChart() {
    const W = chart.width, H = chart.height, L = 44, B = 22, T = 8, R = 8;
    cctx.fillStyle = '#0c0b10'; cctx.fillRect(0, 0, W, H);
    const lo = -10, hi = 1; // log10 range
    cctx.strokeStyle = '#2a2833'; cctx.fillStyle = '#9a96a6'; cctx.font = '11px system-ui'; cctx.lineWidth = 1;
    for (let e = lo; e <= hi; e += 2) {
      const y = T + (hi - e) / (hi - lo) * (H - T - B);
      cctx.beginPath(); cctx.moveTo(L, y); cctx.lineTo(W - R, y); cctx.stroke();
      cctx.fillText('1e' + e, 4, y + 4);
    }
    const tmax = Math.max(10, S.t);
    cctx.fillText('0', L, H - 6); cctx.fillText(tmax.toFixed(0) + ' s', W - 40, H - 6);
    if (S.times.length < 2) return;
    cctx.strokeStyle = '#fb923c'; cctx.lineWidth = 2; cctx.beginPath();
    S.times.forEach((t, i) => {
      const e = Math.max(lo, Math.min(hi, Math.log10(Math.max(S.seps[i], 1e-300))));
      const x = L + t / tmax * (W - L - R), y = T + (hi - e) / (hi - lo) * (H - T - B);
      i ? cctx.lineTo(x, y) : cctx.moveTo(x, y);
    });
    cctx.stroke();
  }

  // ---- flip map ----
  const mimg = mctx.createImageData(MAP_N, MAP_N);
  const mbuf = document.createElement('canvas'); mbuf.width = MAP_N; mbuf.height = MAP_N;
  function mapRow(j) { // j = 0 is the bottom (t2 = -pi)
    const t2 = -Math.PI + (j + .5) * 2 * Math.PI / MAP_N;
    for (let i = 0; i < MAP_N; i++) {
      const t1 = -Math.PI + (i + .5) * 2 * Math.PI / MAP_N;
      const f = P.flipTime(t1, t2, MAP_T, MAP_DT);
      S.flips[j * MAP_N + i] = f;
      const c = P.flipColor(f, MAP_T), py = MAP_N - 1 - j, o = 4 * (py * MAP_N + i);
      mimg.data[o] = c[0]; mimg.data[o + 1] = c[1]; mimg.data[o + 2] = c[2]; mimg.data[o + 3] = 255;
    }
  }
  function drawMap() {
    mbuf.getContext('2d').putImageData(mimg, 0, 0);
    mctx.imageSmoothingEnabled = false; mctx.drawImage(mbuf, 0, 0, map.width, map.height);
    const x = (S.t1 + Math.PI) / (2 * Math.PI) * map.width, y = map.height - (S.t2 + Math.PI) / (2 * Math.PI) * map.height;
    mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(x, y, 7, 0, 7); mctx.stroke();
    mctx.strokeStyle = '#000'; mctx.lineWidth = 1; mctx.beginPath(); mctx.arc(x, y, 9, 0, 7); mctx.stroke();
  }
  function drawMapMarker() { if (S.mapDone >= MAP_N) drawMap(); else if (S.mapDone > 0) drawMap(); }
  function computeMap() {
    const t0 = performance.now();
    (function chunk() {
      const end = performance.now() + 12;
      while (S.mapDone < MAP_N && performance.now() < end) mapRow(S.mapDone++);
      drawMap();
      if (S.mapDone < MAP_N) { $('mapstat').textContent = 'Computing ' + Math.round(100 * S.mapDone / MAP_N) + '%'; setTimeout(chunk, 0); }
      else {
        let nf = 0; for (const f of S.flips) if (isFinite(f)) nf++;
        $('mapstat').textContent = MAP_N + ' x ' + MAP_N + ' starts in ' + Math.round(performance.now() - t0) + ' ms; ' + Math.round(100 * nf / S.flips.length) + '% flip within ' + MAP_T + ' s.';
      }
    })();
  }
  function pick(ev) {
    const r = map.getBoundingClientRect();
    const u = (ev.clientX - r.left) / r.width, v = 1 - (ev.clientY - r.top) / r.height;
    S.t1 = -Math.PI + Math.max(0, Math.min(1, u)) * 2 * Math.PI;
    S.t2 = -Math.PI + Math.max(0, Math.min(1, v)) * 2 * Math.PI;
    reset();
  }
  let dragging = false;
  map.addEventListener('pointerdown', e => { dragging = true; map.setPointerCapture(e.pointerId); pick(e); });
  map.addEventListener('pointermove', e => { if (dragging) pick(e); });
  map.addEventListener('pointerup', () => { dragging = false; });

  // ---- wiring ----
  ['gap', 'count'].forEach(id => $(id).addEventListener('input', reset));
  $('speed').addEventListener('input', () => { S.speed = +$('speed').value; $('speedv').textContent = S.speed + 'x'; });
  $('restart').onclick = reset;
  $('pause').onclick = () => { S.paused = !S.paused; $('pause').textContent = S.paused ? 'Play' : 'Pause'; };
  $('random').onclick = () => { S.t1 = (Math.random() * 2 - 1) * Math.PI; S.t2 = (Math.random() * 2 - 1) * Math.PI; reset(); };
  PRESETS.forEach(p => { const b = document.createElement('button'); b.textContent = p[0]; b.onclick = () => { S.t1 = p[1]; S.t2 = p[2]; reset(); }; $('presets').appendChild(b); });

  let prev = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (!S.paused && !window.__freeze) { advance(dt); draw(); }
    requestAnimationFrame(frame);
  }
  window.__app = { S, reset, advance, draw, lyap, MAP_N, MAP_T };
  reset(); computeMap(); requestAnimationFrame(frame);
})();
