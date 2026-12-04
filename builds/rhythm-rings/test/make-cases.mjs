// Dumps engine outputs for the independent Python oracle (test/oracle.py).
import * as e from '../src/engine.js';
import { writeFileSync } from 'node:fs';
const euclid = {};
for (let n = 1; n <= 16; n++) for (let k = 0; k <= n; k++) euclid[`${k},${n}`] = e.euclid(k, n);
const configs = [
  { rings: [{ n: 8, k: 3, rot: 0, voice: 'kick' }, { n: 12, k: 7, rot: 2, voice: 'bell' }], mode: 'bar', bpm: 100 },
  { rings: [{ n: 3, k: 2, rot: 0, voice: 'kick' }, { n: 5, k: 3, rot: 1, voice: 'snare' }, { n: 8, k: 5, rot: 0, voice: 'hat' }], mode: 'pulse', bpm: 120 },
  { rings: [{ n: 7, k: 4, rot: 3, voice: 'clave' }, { n: 11, k: 5, rot: 0, voice: 'clap' }, { n: 13, k: 6, rot: 5, voice: 'tom' }], mode: 'bar', bpm: 77 },
  { rings: [{ n: 16, k: 5, rot: 0, voice: 'kick' }, { n: 9, k: 4, rot: -2, voice: 'hat', mute: true }, { n: 6, k: 6, rot: 0, voice: 'clave' }], mode: 'pulse', bpm: 140 },
  { rings: [{ n: 8, k: 3, rot: 0, voice: 'kick', steps: [1, 0, 0, 1, 0, 1, 1, 0] }], mode: 'bar', bpm: 90 },
];
// random configs
let s = 12345; const rnd = (m) => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
const V = e.VOICE_KEYS;
for (let i = 0; i < 40; i++) {
  const rings = Array.from({ length: 1 + rnd(4) }, () => { const n = 1 + rnd(24), k = rnd(n + 1); return { n, k, rot: rnd(40) - 20, voice: V[rnd(V.length)], mute: rnd(8) === 0 }; });
  configs.push({ rings, mode: rnd(2) ? 'bar' : 'pulse', bpm: 50 + rnd(180) });
}
const out = configs.filter((c) => e.loopTicks(c.rings, c.mode) <= 40000).map((c) => ({
  config: c,
  patterns: c.rings.map((r) => e.ringPattern(r)),
  midi: Buffer.from(e.toMidi(c.rings, c.mode, c.bpm, 2)).toString('base64'),
  loopTicks: e.loopTicks(c.rings, c.mode),
}));
// a WAV case per config using only clave so hits are sharp
const wavs = [
  { rings: [{ n: 8, k: 3, rot: 0, voice: 'clave' }, { n: 5, k: 2, rot: 1, voice: 'clave' }], mode: 'bar', bpm: 100 },
  { rings: [{ n: 7, k: 3, rot: 0, voice: 'clave' }, { n: 4, k: 3, rot: 0, voice: 'clave' }], mode: 'pulse', bpm: 150 },
  { rings: [{ n: 13, k: 5, rot: 4, voice: 'clave' }], mode: 'bar', bpm: 80 },
].map((c) => ({ config: c, patterns: c.rings.map((r) => e.ringPattern(r)), wav: Buffer.from(e.toWav(e.renderLoop(c.rings, c.mode, c.bpm, 1, 16000), 16000)).toString('base64') }));
writeFileSync(new URL('./cases.json', import.meta.url), JSON.stringify({ euclid, configs: out, wavs }));
console.log('cases written', Object.keys(euclid).length, out.length, wavs.length);
