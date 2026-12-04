// Rhythm Rings engine: Euclidean rhythms, scheduling, MIDI and WAV export, share codec.
// Pure functions, no DOM, no Web Audio. The page plays exactly the samples that toWav() renders.

export const VOICES = {
  kick:  { label: 'Kick',  note: 36, len: 0.30 },
  snare: { label: 'Snare', note: 38, len: 0.22 },
  hat:   { label: 'Hat',   note: 42, len: 0.07 },
  clap:  { label: 'Clap',  note: 39, len: 0.20 },
  clave: { label: 'Clave', note: 75, len: 0.10 },
  tom:   { label: 'Tom',   note: 45, len: 0.30 },
  bell:  { label: 'Bell',  note: 56, len: 0.35 },
};
export const VOICE_KEYS = Object.keys(VOICES);
export const MAX_STEPS = 32, MAX_RINGS = 6, PPQ = 960;

// Bjorklund's algorithm: k onsets spread as evenly as possible over n steps.
export function euclid(k, n) {
  if (!Number.isInteger(k) || !Number.isInteger(n) || n < 1 || n > MAX_STEPS || k < 0 || k > n) throw new RangeError('need 0 <= k <= n <= ' + MAX_STEPS);
  if (k === 0) return Array(n).fill(0);
  let a = Array.from({ length: k }, () => [1]);
  let b = Array.from({ length: n - k }, () => [0]);
  while (b.length > 1) {
    const m = Math.min(a.length, b.length);
    const head = [];
    for (let i = 0; i < m; i++) head.push(a[i].concat(b[i]));
    const rest = a.length > b.length ? a.slice(m) : b.slice(m);
    a = head; b = rest;
  }
  return a.concat(b).flat();
}

export function rotate(p, r) {
  const n = p.length; if (!n) return [];
  const s = ((r % n) + n) % n;
  return p.map((_, i) => p[(i - s + n) % n]); // positive r moves the pattern later
}

// ring = { n, k, rot, voice, mute, steps? }  steps (array of 0/1) overrides k, rot when the user edited cells.
export function ringPattern(r) {
  if (r.steps) return r.steps.slice();
  return rotate(euclid(r.k, r.n), r.rot || 0);
}

export function canonical(p) { // lexicographically greatest rotation: a necklace id
  let best = null;
  for (let i = 0; i < p.length; i++) { const s = rotate(p, i).join(''); if (best === null || s > best) best = s; }
  return best;
}
export function gaps(p) { // cyclic distances between consecutive onsets
  const on = p.map((v, i) => v ? i : -1).filter((i) => i >= 0);
  if (!on.length) return [];
  return on.map((x, i) => (on[(i + 1) % on.length] - x + p.length) % p.length || p.length);
}
export function isMaximallyEven(p) {
  const g = gaps(p); return g.length === 0 || Math.max(...g) - Math.min(...g) <= 1;
}

// Names from the ethnomusicology literature (Toussaint 2005), typed from memory and matched up to rotation.
const NAMES = [[3, 4, 'cumbia / calypso'], [3, 8, 'tresillo'], [5, 8, 'cinquillo'], [4, 9, 'Turkish aksak'], [5, 12, 'Venda'], [7, 12, 'West African bell'], [7, 16, 'samba']];
export function nameOf(p) {
  const k = p.reduce((s, v) => s + v, 0), n = p.length;
  if (!isMaximallyEven(p)) return null;
  const c = canonical(p);
  for (const [kk, nn, name] of NAMES) if (kk === k && nn === n && canonical(euclid(kk, nn)) === c) return name;
  return null;
}

// ---- time ----
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;

// mode 'bar'  : every ring spans the same bar (polyrhythm); step i of n lands at round(i * barTicks / n)
// mode 'pulse': every ring steps at the same speed (polymeter); loop is the lcm of the ring lengths
export function loopTicks(rings, mode, beatsPerBar = 4, stepTicks = PPQ / 4) {
  if (mode === 'bar') return beatsPerBar * PPQ;
  const L = rings.reduce((a, r) => lcm(a, r.steps ? r.steps.length : r.n), 1);
  return L * stepTicks;
}
export function events(rings, mode, beatsPerBar = 4, stepTicks = PPQ / 4) {
  const total = loopTicks(rings, mode, beatsPerBar, stepTicks), out = [];
  rings.forEach((r, ri) => {
    if (r.mute) return;
    const p = ringPattern(r), n = p.length;
    for (let rep = 0; rep < (mode === 'bar' ? 1 : total / (n * stepTicks)); rep++) {
      p.forEach((v, i) => {
        if (!v) return;
        const t = mode === 'bar' ? Math.round(i * total / n) : (rep * n + i) * stepTicks;
        out.push({ tick: t, ring: ri, voice: r.voice, step: i });
      });
    }
  });
  return out.sort((a, b) => a.tick - b.tick || a.ring - b.ring);
}
export const ticksToSec = (t, bpm) => t * 60 / (bpm * PPQ);

// ---- MIDI (SMF format 0, channel 10, percussion) ----
const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; };
export function toMidi(rings, mode, bpm, loops = 1, beatsPerBar = 4) {
  const total = loopTicks(rings, mode, beatsPerBar), ev = events(rings, mode, beatsPerBar), raw = [];
  for (let l = 0; l < loops; l++) for (const e of ev) {
    const t = l * total + e.tick, note = VOICES[e.voice].note;
    raw.push({ t, o: 1, note }, { t: t + 60, o: 0, note });
  }
  raw.sort((a, b) => a.t - b.t || a.o - b.o); // note-offs before note-ons at equal times
  const tr = [];
  const usec = Math.round(60000000 / bpm);
  tr.push(0, 0xff, 0x51, 3, (usec >> 16) & 255, (usec >> 8) & 255, usec & 255);
  tr.push(0, 0xff, 0x58, 4, beatsPerBar, 2, 24, 8);
  let last = 0;
  for (const e of raw) { tr.push(...vlq(e.t - last)); last = e.t; tr.push(e.o ? 0x99 : 0x89, e.note, e.o ? 100 : 0); }
  tr.push(...vlq(Math.max(0, loops * total - last)), 0xff, 0x2f, 0);
  const head = [0x4d, 0x54, 0x68, 0x64, 0, 0, 0, 6, 0, 0, 0, 1, PPQ >> 8, PPQ & 255];
  const len = tr.length;
  return Uint8Array.from([...head, 0x4d, 0x54, 0x72, 0x6b, (len >>> 24) & 255, (len >> 16) & 255, (len >> 8) & 255, len & 255, ...tr]);
}

// ---- synthesis (deterministic) ----
export const SR = 44100;
function noiseGen(seed) { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2147483648 - 1; }; }
export function renderVoice(name, sr = SR) {
  const v = VOICES[name], n = Math.floor(v.len * sr), out = new Float32Array(n), rnd = noiseGen(7 + n);
  let ph = 0, lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sr; let x = 0;
    if (name === 'kick') { const f = 45 + 110 * Math.exp(-t * 30); ph += 2 * Math.PI * f / sr; x = Math.sin(ph) * Math.exp(-t * 11); }
    else if (name === 'snare') x = (rnd() * 0.8 * Math.exp(-t * 20)) + Math.sin(2 * Math.PI * 190 * t) * 0.5 * Math.exp(-t * 25);
    else if (name === 'hat') { const w = rnd(); x = 0.5 * (w - lp) * Math.exp(-t * 70); lp = w; }
    else if (name === 'clap') { const burst = Math.exp(-((t * 1000) % 11) * 0.5); x = rnd() * burst * Math.exp(-t * 14); }
    else if (name === 'clave') x = Math.sin(2 * Math.PI * 2500 * t) * Math.exp(-t * 60);
    else if (name === 'tom') { const f = 90 + 70 * Math.exp(-t * 18); ph += 2 * Math.PI * f / sr; x = Math.sin(ph) * Math.exp(-t * 9); }
    else if (name === 'bell') x = (Math.sin(2 * Math.PI * 800 * t) + Math.sin(2 * Math.PI * 1210 * t) * 0.6) * 0.5 * Math.exp(-t * 9);
    out[i] = x * 0.8;
  }
  return out;
}
export function renderLoop(rings, mode, bpm, loops = 1, sr = SR, beatsPerBar = 4) {
  const total = loopTicks(rings, mode, beatsPerBar), secs = ticksToSec(total, bpm) * loops;
  const buf = new Float32Array(Math.ceil(secs * sr) + Math.ceil(0.4 * sr)), cache = {};
  for (let l = 0; l < loops; l++) for (const e of events(rings, mode, beatsPerBar)) {
    const s = cache[e.voice] || (cache[e.voice] = renderVoice(e.voice, sr));
    const o = Math.round(ticksToSec(l * total + e.tick, bpm) * sr);
    for (let i = 0; i < s.length; i++) buf[o + i] += s[i];
  }
  let peak = 0; for (const x of buf) peak = Math.max(peak, Math.abs(x));
  if (peak > 0.95) for (let i = 0; i < buf.length; i++) buf[i] *= 0.95 / peak;
  return buf;
}
export function toWav(samples, sr = SR) { // 16-bit mono PCM
  const n = samples.length, b = new Uint8Array(44 + n * 2), dv = new DataView(b.buffer);
  const str = (o, s) => [...s].forEach((c, i) => dv.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); dv.setUint32(16, 16, true);
  dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, sr, true); dv.setUint32(28, sr * 2, true);
  dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i])) * 32767, true);
  return b;
}

// ---- share codec: "n.k.rot.voice.mute[.hexsteps]" joined by "~", then "|mode|bpm" ----
const hex = (p) => { let s = ''; for (let i = 0; i < p.length; i += 4) s += (p[i] * 8 + (p[i + 1] || 0) * 4 + (p[i + 2] || 0) * 2 + (p[i + 3] || 0)).toString(16); return s; };
const unhex = (s, n) => { const p = []; for (const c of s) { const v = parseInt(c, 16); p.push(v >> 3 & 1, v >> 2 & 1, v >> 1 & 1, v & 1); } return p.slice(0, n); };
export function encode(state) {
  const rs = state.rings.map((r) => [r.n, r.k, r.rot || 0, r.voice, r.mute ? 1 : 0].concat(r.steps ? [hex(r.steps)] : []).join('.'));
  return rs.join('~') + '|' + state.mode + '|' + state.bpm;
}
export function decode(str) {
  try {
    const [rs, mode, bpm] = String(str).split('|');
    if (!rs || (mode !== 'bar' && mode !== 'pulse')) return null;
    const rings = rs.split('~').slice(0, MAX_RINGS).map((x) => {
      const [n, k, rot, voice, mute, h] = x.split('.');
      const r = { n: +n, k: +k, rot: +rot || 0, voice, mute: mute === '1' };
      if (!Number.isInteger(r.n) || r.n < 1 || r.n > MAX_STEPS || !Number.isInteger(r.k) || r.k < 0 || r.k > r.n || !VOICES[r.voice]) throw new Error('bad ring');
      if (h) { if (!/^[0-9a-f]+$/.test(h)) throw new Error('bad steps'); r.steps = unhex(h, r.n); if (r.steps.length !== r.n) throw new Error('short'); r.k = r.steps.reduce((s, v) => s + v, 0); }
      return r;
    });
    const b = Number(bpm);
    if (!rings.length || !(b >= 40 && b <= 240)) return null;
    return { rings, mode, bpm: Math.round(b) };
  } catch (e) { return null; }
}
