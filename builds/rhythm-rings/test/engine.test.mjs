import test from 'node:test';
import assert from 'node:assert/strict';
import * as e from '../src/engine.js';

const str = (p) => p.map((v) => (v ? 'x' : '.')).join('');

test('known Euclidean rhythms match their published patterns up to rotation', () => {
  assert.equal(e.canonical(e.euclid(3, 8)), e.canonical([1, 0, 0, 1, 0, 0, 1, 0])); // tresillo
  assert.equal(str(e.euclid(3, 8)), 'x..x..x.');
  assert.equal(str(e.euclid(5, 8)), 'x.xx.xx.');
  assert.equal(str(e.euclid(7, 12)), 'x.xx.x.xx.x.');
  assert.equal(str(e.euclid(4, 4)), 'xxxx');
  assert.equal(str(e.euclid(0, 5)), '.....');
  assert.equal(str(e.euclid(1, 5)), 'x....');
});
test('every euclid(k, n) is maximally even and has k hits', () => {
  for (let n = 1; n <= 32; n++) for (let k = 0; k <= n; k++) {
    const p = e.euclid(k, n);
    assert.equal(p.length, n); assert.equal(p.reduce((a, b) => a + b, 0), k);
    assert.ok(e.isMaximallyEven(p), `${k},${n}`);
  }
});
test('bad arguments throw', () => {
  assert.throws(() => e.euclid(5, 4)); assert.throws(() => e.euclid(-1, 4)); assert.throws(() => e.euclid(1, 33)); assert.throws(() => e.euclid(1.5, 4));
});
test('rotate moves later, wraps, and is invertible', () => {
  assert.equal(str(e.rotate([1, 0, 0, 1], 1)), 'xx..');
  assert.equal(str(e.rotate([1, 0, 0, 1], -1)), '..xx');
  for (const r of [-9, -1, 0, 3, 11]) assert.deepEqual(e.rotate(e.rotate([1, 0, 1, 1, 0], r), -r), [1, 0, 1, 1, 0]);
});
test('ringPattern honours rotation and edited steps', () => {
  assert.equal(str(e.ringPattern({ n: 8, k: 3, rot: 1 })), '.x..x..x');
  assert.equal(str(e.ringPattern({ n: 4, k: 1, rot: 0, steps: [0, 1, 1, 0] })), '.xx.');
});
test('names match up to rotation and only for maximally even patterns', () => {
  assert.equal(e.nameOf(e.rotate(e.euclid(3, 8), 5)), 'tresillo');
  assert.equal(e.nameOf(e.euclid(7, 12)), 'West African bell');
  assert.equal(e.nameOf([1, 1, 1, 0, 0, 0, 0, 0]), null);
  assert.equal(e.nameOf(e.euclid(2, 7)), null);
});
test('loop length: bar mode is fixed, pulse mode is the lcm of the ring lengths', () => {
  const rs = [{ n: 3 }, { n: 5 }, { n: 8 }];
  assert.equal(e.loopTicks(rs, 'bar'), 3840);
  assert.equal(e.loopTicks(rs, 'pulse'), 120 * 240);
  assert.equal(e.loopTicks([{ n: 16 }, { n: 4 }], 'pulse'), 16 * 240);
});
test('events: bar mode puts step i of n at round(i*bar/n); pulse mode repeats short rings', () => {
  const bar = e.events([{ n: 3, k: 3, rot: 0, voice: 'kick' }], 'bar').map((x) => x.tick);
  assert.deepEqual(bar, [0, 1280, 2560]);
  const b7 = e.events([{ n: 7, k: 7, rot: 0, voice: 'kick' }], 'bar').map((x) => x.tick);
  assert.deepEqual(b7, [0, 549, 1097, 1646, 2194, 2743, 3291]);
  const pulse = e.events([{ n: 2, k: 1, rot: 0, voice: 'kick' }, { n: 3, k: 1, rot: 0, voice: 'hat' }], 'pulse');
  assert.deepEqual(pulse.filter((x) => x.ring === 0).map((x) => x.tick), [0, 480, 960]); // lcm 6 steps, kick every 2
  assert.deepEqual(pulse.filter((x) => x.ring === 1).map((x) => x.tick), [0, 720]);
});
test('muted rings produce no events', () => {
  assert.equal(e.events([{ n: 4, k: 4, rot: 0, voice: 'kick', mute: true }], 'bar').length, 0);
});
test('MIDI header, tempo and note count', () => {
  const m = e.toMidi([{ n: 4, k: 4, rot: 0, voice: 'snare' }], 'bar', 120, 2);
  assert.equal(String.fromCharCode(...m.slice(0, 4)), 'MThd');
  assert.equal(String.fromCharCode(...m.slice(14, 18)), 'MTrk');
  let on = 0; for (let i = 22; i < m.length - 2; i++) if (m[i] === 0x99 && m[i + 1] === 38 && m[i + 2] === 100) on++;
  assert.equal(on, 8);
  assert.deepEqual([...m.slice(-3)], [0xff, 0x2f, 0]);
});
test('voices render finite, non-silent, bounded audio, and are deterministic', () => {
  for (const v of e.VOICE_KEYS) {
    const a = e.renderVoice(v), b = e.renderVoice(v);
    assert.deepEqual(a, b);
    let peak = 0; for (const x of a) { assert.ok(Number.isFinite(x)); peak = Math.max(peak, Math.abs(x)); }
    assert.ok(peak > 0.1 && peak <= 1, `${v} peak ${peak}`);
  }
});
test('WAV has a valid header and the declared length', () => {
  const w = e.toWav(e.renderLoop([{ n: 4, k: 2, rot: 0, voice: 'kick' }], 'bar', 120, 1, 8000), 8000);
  assert.equal(String.fromCharCode(...w.slice(0, 4)), 'RIFF');
  const dv = new DataView(w.buffer); assert.equal(dv.getUint32(40, true), w.length - 44); assert.equal(dv.getUint32(24, true), 8000);
});
test('share codec round-trips random states, including edited steps', () => {
  let s = 99; const rnd = (m) => (s = (Math.imul(s, 1103515245) + 12345) >>> 0, (s >>> 8) % m);
  for (let t = 0; t < 300; t++) {
    const rings = Array.from({ length: 1 + rnd(6) }, () => {
      const n = 1 + rnd(32), k = rnd(n + 1), r = { n, k, rot: rnd(64) - 32, voice: e.VOICE_KEYS[rnd(7)], mute: !!rnd(2) };
      if (rnd(2)) { r.steps = Array.from({ length: n }, () => rnd(2)); r.k = r.steps.reduce((a, b) => a + b, 0); }
      return r;
    });
    const st = { rings, mode: rnd(2) ? 'bar' : 'pulse', bpm: 40 + rnd(200) };
    const back = e.decode(e.encode(st));
    assert.deepEqual(back, st);
  }
});
test('decode rejects hostile or broken input without throwing', () => {
  for (const bad of ['', 'x', '8.3.0.kick.0|bar|0', '8.9.0.kick.0|bar|100', '0.0.0.kick.0|bar|100', '8.3.0.nope.0|bar|100', '8.3.0.kick.0|sideways|100', '8.3.0.kick.0.zz|bar|100', '8.3.0.kick.0.9|bar|100', '<script>|bar|100', '8.3.0.kick.0|bar|NaN', '33.3.0.kick.0|bar|100'])
    assert.equal(e.decode(bad), null, bad);
  assert.equal(e.decode(null), null);
});
test('decode caps the ring count', () => {
  const many = Array(20).fill('8.3.0.kick.0').join('~') + '|bar|100';
  assert.equal(e.decode(many).rings.length, e.MAX_RINGS);
});
test('gaps and evenness edge cases', () => {
  assert.deepEqual(e.gaps([1, 0, 0, 0]), [4]);
  assert.deepEqual(e.gaps([0, 0, 0, 0]), []);
  assert.equal(e.isMaximallyEven([1, 0, 1, 0, 0, 0]), false); // gaps 2 and 4
  assert.equal(e.isMaximallyEven([1, 0, 1, 0, 0]), true);     // gaps 2 and 3
});
