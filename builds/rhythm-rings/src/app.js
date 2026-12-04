import * as E from './engine.js';

const $ = (s) => document.querySelector(s);
const NS = 'http://www.w3.org/2000/svg';
const PRESETS = {
  'Tresillo over a bell': { rings: [{ n: 8, k: 3, rot: 0, voice: 'kick' }, { n: 12, k: 7, rot: 0, voice: 'bell' }, { n: 16, k: 9, rot: 0, voice: 'hat' }], mode: 'bar', bpm: 100 },
  'Three against four against five': { rings: [{ n: 3, k: 3, rot: 0, voice: 'kick' }, { n: 4, k: 4, rot: 0, voice: 'clave' }, { n: 5, k: 5, rot: 0, voice: 'snare' }], mode: 'bar', bpm: 80 },
  'Drifting 3 · 5 · 8': { rings: [{ n: 3, k: 2, rot: 0, voice: 'kick' }, { n: 5, k: 3, rot: 0, voice: 'clave' }, { n: 8, k: 5, rot: 0, voice: 'hat' }], mode: 'pulse', bpm: 118 },
  'Cinquillo and clap': { rings: [{ n: 8, k: 5, rot: 0, voice: 'tom' }, { n: 8, k: 2, rot: 4, voice: 'clap' }, { n: 16, k: 11, rot: 0, voice: 'hat' }], mode: 'bar', bpm: 108 },
  'Four on the floor': { rings: [{ n: 16, k: 4, rot: 0, voice: 'kick' }, { n: 16, k: 4, rot: 2, voice: 'hat' }, { n: 16, k: 2, rot: 4, voice: 'snare' }], mode: 'bar', bpm: 124 },
};
const DEFAULT = PRESETS['Tresillo over a bell'];
const clone = (x) => JSON.parse(JSON.stringify(x));

let state = E.decode(decodeURIComponent(location.hash.slice(1))) || clone(DEFAULT);
let playing = false, ctx = null, buffers = {}, t0 = 0, nextLoop = 0, timer = 0, raf = 0, queue = [];

const msg = (t) => { $('#msg').textContent = t; };
const save = () => { try { history.replaceState(null, '', '#' + encodeURIComponent(E.encode(state))); } catch (e) {} };
const colour = (i) => `var(--c${i % 6})`;

function loopSec() { return E.ticksToSec(E.loopTicks(state.rings, state.mode), state.bpm); }

// ---------- drawing ----------
function draw() {
  const svg = $('#svg'); svg.textContent = '';
  const el = (n, a, p = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
  const R0 = 184, dR = Math.min(30, 150 / Math.max(1, state.rings.length));
  state.rings.forEach((r, ri) => {
    const p = E.ringPattern(r), n = p.length, rad = R0 - ri * dR;
    el('circle', { cx: 200, cy: 200, r: rad, fill: 'none', stroke: 'var(--line)', 'stroke-width': 1 });
    const dot = Math.max(3, Math.min(11, Math.PI * rad / n * 0.62));
    p.forEach((v, i) => {
      const a = -Math.PI / 2 + 2 * Math.PI * i / n, x = 200 + rad * Math.cos(a), y = 200 + rad * Math.sin(a);
      const c = el('circle', { cx: x.toFixed(2), cy: y.toFixed(2), r: dot, class: 'dot', 'data-ring': ri, 'data-step': i,
        fill: v ? colour(ri) : 'var(--bg)', stroke: colour(ri), 'stroke-width': v ? 1 : 1.5, opacity: r.mute ? 0.35 : 1, tabindex: 0, role: 'button',
        'aria-label': `Ring ${ri + 1} step ${i + 1} of ${n}: ${v ? 'hit' : 'rest'}`, style: 'cursor:pointer' });
      const toggle = () => toggleStep(ri, i);
      c.addEventListener('click', toggle);
      c.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); toggle(); } });
    });
  });
  el('line', { id: 'hand', x1: 200, y1: 200, x2: 200, y2: 8, stroke: 'var(--accent)', 'stroke-width': 2, opacity: 0, 'stroke-linecap': 'round' });
  el('circle', { cx: 200, cy: 200, r: 4, fill: 'var(--accent)' });
  state.rings.forEach((r, ri) => { // halo for the current step of each ring
    el('circle', { class: 'halo', 'data-ring': ri, r: 14, fill: 'none', stroke: colour(ri), 'stroke-width': 3, opacity: 0, 'pointer-events': 'none' });
  });
}

function toggleStep(ri, i) {
  const r = state.rings[ri], p = E.ringPattern(r);
  p[i] = p[i] ? 0 : 1; r.steps = p; r.k = p.reduce((a, b) => a + b, 0);
  changed(true);
}

// ---------- ring controls ----------
function controls() {
  const box = $('#rings'); box.textContent = '';
  state.rings.forEach((r, ri) => {
    const p = E.ringPattern(r), g = E.gaps(p), name = E.nameOf(p), edited = !!r.steps;
    const d = document.createElement('div'); d.className = 'ring'; d.style.setProperty('--rc', colour(ri));
    const opts = E.VOICE_KEYS.map((v) => `<option value="${v}"${v === r.voice ? ' selected' : ''}>${E.VOICES[v].label}</option>`).join('');
    d.innerHTML = `<div class="row">
      <select data-f="voice" aria-label="Ring ${ri + 1} sound">${opts}</select>
      <label>steps <input data-f="n" type="number" min="1" max="${E.MAX_STEPS}" value="${r.n}"></label>
      <label>hits <input data-f="k" type="number" min="0" max="${r.n}" value="${r.k}"></label>
      <label>shift <button data-f="rm" aria-label="Rotate ring ${ri + 1} earlier">−</button><button data-f="rp" aria-label="Rotate ring ${ri + 1} later">+</button></label>
      <button data-f="mute" aria-pressed="${!!r.mute}">${r.mute ? 'Muted' : 'Mute'}</button>
      <button data-f="del" aria-label="Remove ring ${ri + 1}"${state.rings.length < 2 ? ' disabled' : ''}>✕</button></div>
      <div class="pat" aria-hidden="true"></div>
      <div class="meta"></div>`;
    d.querySelector('.pat').textContent = p.map((v) => (v ? 'x' : '·')).join('');
    const meta = d.querySelector('.meta');
    const tag = (t, cls = '') => { const s = document.createElement('span'); s.className = 'tag ' + cls; s.textContent = t; meta.append(s, ' '); };
    if (edited) tag('edited');
    else tag(`E(${r.k},${r.n})`);
    if (name) tag(name, 'name');
    if (g.length) tag('gaps ' + g.join('-'));
    if (!E.isMaximallyEven(p) && g.length) tag('not even');
    if (edited) { const b = document.createElement('button'); b.textContent = 'Re-even'; b.dataset.f = 'even'; b.style.padding = '0 8px'; meta.append(b); }
    d.addEventListener('input', (ev) => field(ri, ev.target));
    d.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) field(ri, b); });
    box.appendChild(d);
  });
  $('#add').disabled = state.rings.length >= E.MAX_RINGS;
}
function field(ri, t) {
  const r = state.rings[ri], f = t.dataset.f; if (!f) return;
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || lo));
  if (f === 'voice') { r.voice = t.value; preview(r.voice); save(); if (playing) restartSchedule(); return; }
  if (f === 'n') { if (t.value === '') return; delete r.steps; r.n = num(t.value, 1, E.MAX_STEPS); r.k = Math.min(r.k, r.n); }
  else if (f === 'k') { if (t.value === '') return; delete r.steps; r.k = num(t.value, 0, r.n); }
  else if (f === 'rm' || f === 'rp') { const s = f === 'rp' ? 1 : -1; if (r.steps) r.steps = E.rotate(r.steps, s); else r.rot = ((r.rot || 0) + s + r.n) % r.n; }
  else if (f === 'mute') r.mute = !r.mute;
  else if (f === 'del') state.rings.splice(ri, 1);
  else if (f === 'even') { delete r.steps; r.rot = 0; }
  else return;
  changed(f !== 'n' && f !== 'k');
}

function changed(keepFocus) {
  draw(); if (!(document.activeElement && document.activeElement.matches && document.activeElement.matches('#rings input'))) controls(); else patch();
  info(); save(); if (playing) restartSchedule();
}
function patch() { // keep the focused number box while typing; refresh the patterns only
  const rows = document.querySelectorAll('#rings .ring');
  state.rings.forEach((r, i) => { if (rows[i]) rows[i].querySelector('.pat').textContent = E.ringPattern(r).map((v) => (v ? 'x' : '·')).join(''); });
  if (rows.length !== state.rings.length) controls();
}

function info() {
  const mode = state.mode, bars = mode === 'bar' ? 1 : E.loopTicks(state.rings, mode) / (4 * E.PPQ);
  const secs = loopSec();
  const lens = [...new Set(state.rings.map((r) => E.ringPattern(r).length))];
  $('#info').textContent = mode === 'bar'
    ? `One bar lasts ${secs.toFixed(2)} s. Each ring divides it into ${lens.join(', ')} equal steps.`
    : `Rings of ${lens.join(', ')} steps run at one speed, so the whole pattern repeats every ${E.loopTicks(state.rings, mode) / (E.PPQ / 4)} steps (${secs.toFixed(1)} s, ${bars % 1 ? bars.toFixed(2) : bars} bars).`;
  $('#m-bar').setAttribute('aria-pressed', mode === 'bar'); $('#m-pulse').setAttribute('aria-pressed', mode === 'pulse');
  $('#bpm').value = state.bpm;
}

// ---------- audio ----------
function audio() {
  if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) { msg('This browser has no Web Audio.'); return null; } ctx = new A(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function buf(v) {
  if (!buffers[v]) { const d = E.renderVoice(v, ctx.sampleRate), b = ctx.createBuffer(1, d.length, ctx.sampleRate); b.copyToChannel(d, 0); buffers[v] = b; }
  return buffers[v];
}
function preview(v) { if (!audio()) return; const s = ctx.createBufferSource(); s.buffer = buf(v); s.connect(ctx.destination); s.start(); }
function scheduleLoop(start) {
  const total = E.loopTicks(state.rings, state.mode);
  for (const e of E.events(state.rings, state.mode)) {
    const when = start + E.ticksToSec(e.tick, state.bpm);
    const s = ctx.createBufferSource(); s.buffer = buf(e.voice); s.connect(ctx.destination); s.start(when);
    queue.push({ when, ring: e.ring, step: e.step });
  }
  return start + E.ticksToSec(total, state.bpm);
}
function pump() { // keep about two loops scheduled ahead
  while (nextLoop < ctx.currentTime + Math.max(1.5, 0.2)) nextLoop = scheduleLoop(nextLoop);
}
function start() {
  if (!audio()) return;
  playing = true; t0 = ctx.currentTime + 0.08; nextLoop = t0; queue = [];
  pump(); timer = setInterval(pump, 100);
  $('#play').textContent = '■ Stop'; $('#play').setAttribute('aria-pressed', 'true');
  raf = requestAnimationFrame(frame);
}
function stop() {
  playing = false; clearInterval(timer); cancelAnimationFrame(raf);
  $('#play').textContent = '▶ Play'; $('#play').setAttribute('aria-pressed', 'false');
  const h = $('#hand'); if (h) h.setAttribute('opacity', 0);
  document.querySelectorAll('.halo').forEach((x) => x.setAttribute('opacity', 0));
  if (ctx) { ctx.close(); ctx = null; buffers = {}; } // closing the context cancels everything already queued
}
function restartSchedule() { stop(); start(); }
function frame() {
  if (!playing) return;
  const now = ctx.currentTime, total = loopSec(), ph = (((now - t0) % total) + total) % total / total;
  const hand = $('#hand');
  if (hand) {
    if (state.mode === 'bar' && now >= t0) {
      const a = ph * 360; hand.setAttribute('transform', `rotate(${a} 200 200)`); hand.setAttribute('opacity', 0.8);
    } else hand.setAttribute('opacity', 0);
  }
  const R0 = 184, dR = Math.min(30, 150 / Math.max(1, state.rings.length));
  document.querySelectorAll('.halo').forEach((h) => {
    const ri = +h.dataset.ring, r = state.rings[ri]; if (!r) return;
    const n = E.ringPattern(r).length, rad = R0 - ri * dR;
    const stepSec = state.mode === 'bar' ? total / n : E.ticksToSec(E.PPQ / 4, state.bpm);
    const idx = Math.floor((((now - t0) % (stepSec * n)) + stepSec * n) % (stepSec * n) / stepSec) % n;
    const a = -Math.PI / 2 + 2 * Math.PI * idx / n;
    h.setAttribute('cx', (200 + rad * Math.cos(a)).toFixed(2)); h.setAttribute('cy', (200 + rad * Math.sin(a)).toFixed(2));
    const age = (now - t0) % stepSec / stepSec;
    h.setAttribute('opacity', now < t0 || r.mute ? 0 : (0.9 - 0.8 * age).toFixed(2));
  });
  queue = queue.filter((q) => q.when > now - 1);
  raf = requestAnimationFrame(frame);
}

// ---------- wiring ----------
$('#play').addEventListener('click', () => (playing ? stop() : start()));
document.addEventListener('keydown', (e) => { if (e.code === 'Space' && !/INPUT|SELECT|BUTTON|TEXTAREA/.test(document.activeElement.tagName) && !(document.activeElement.getAttribute && document.activeElement.getAttribute('role') === 'button')) { e.preventDefault(); playing ? stop() : start(); } });
$('#bpm').addEventListener('change', (e) => { state.bpm = Math.max(40, Math.min(240, Math.round(Number(e.target.value)) || 100)); info(); save(); if (playing) restartSchedule(); });
$('#m-bar').addEventListener('click', () => { state.mode = 'bar'; changed(); });
$('#m-pulse').addEventListener('click', () => { state.mode = 'pulse'; changed(); });
$('#add').addEventListener('click', () => {
  if (state.rings.length >= E.MAX_RINGS) return;
  const used = new Set(state.rings.map((r) => r.voice)); const voice = E.VOICE_KEYS.find((v) => !used.has(v)) || 'clave';
  state.rings.push({ n: 5 + state.rings.length, k: 3, rot: 0, voice }); changed();
});
const sel = $('#preset'); Object.keys(PRESETS).forEach((k) => { const o = document.createElement('option'); o.textContent = k; sel.appendChild(o); });
sel.addEventListener('change', () => { if (PRESETS[sel.value]) { state = clone(PRESETS[sel.value]); changed(); } sel.value = ''; });
$('#rand').addEventListener('click', () => {
  const pick = (a) => a[Math.floor(Math.random() * a.length)], N = [5, 7, 8, 9, 11, 12, 13, 16], V = E.VOICE_KEYS.slice();
  state.rings = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => { const n = pick(N); return { n, k: 2 + Math.floor(Math.random() * (n - 3)), rot: Math.floor(Math.random() * n), voice: V.splice(Math.floor(Math.random() * V.length), 1)[0] }; });
  state.mode = Math.random() < 0.5 ? 'bar' : 'pulse'; state.bpm = 90 + Math.floor(Math.random() * 50); changed();
});
function download(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type })), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
$('#midi').addEventListener('click', () => { download(E.toMidi(state.rings, state.mode, state.bpm, 4), 'rhythm-rings.mid', 'audio/midi'); msg('MIDI saved: 4 loops, drum channel 10, ' + state.bpm + ' bpm.'); });
$('#wav').addEventListener('click', () => { download(E.toWav(E.renderLoop(state.rings, state.mode, state.bpm, 2)), 'rhythm-rings.wav', 'audio/wav'); msg('WAV saved: 2 loops, mono, 44.1 kHz.'); });
$('#copy').addEventListener('click', async () => {
  save(); try { await navigator.clipboard.writeText(location.href); msg('Link copied. It holds your whole rhythm.'); } catch (e) { msg('Copy the address bar: it already holds your rhythm.'); }
});
window.addEventListener('hashchange', () => { const s = E.decode(decodeURIComponent(location.hash.slice(1))); if (s) { state = s; changed(); } });
window.__rr = { get state() { return state; }, E }; // for the browser test only

draw(); controls(); info();
