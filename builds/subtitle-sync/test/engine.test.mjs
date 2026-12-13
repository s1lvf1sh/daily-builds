import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../src/engine.js');
const C = (start, end, text = 'x') => ({ start, end, text });

test('parse SRT: BOM, CRLF, comma and dot, short fractions', () => {
  const p = S.parse('﻿1\r\n00:00:01,5 --> 00:00:02.25\r\nHi\r\n\r\n2\r\n1:02:03,004 --> 1:02:04,000\r\nA\r\nB\r\n');
  assert.equal(p.format, 'srt');
  assert.deepEqual(p.cues, [C(1500, 2250, 'Hi'), C(3723004, 3724000, 'A\nB')]);
});
test('parse VTT: header, ids, NOTE, settings, short timestamps', () => {
  const p = S.parse('WEBVTT\n\nNOTE a note\nmore\n\nid1\n01:02.500 --> 01:04.000 align:start line:5%\nHello\n\ncue2\n00:00:05.000 --> 00:00:06.000\nBye\n');
  assert.equal(p.format, 'vtt');
  assert.deepEqual(p.cues, [C(62500, 64000, 'Hello'), C(5000, 6000, 'Bye')]);
  assert.equal(p.skipped, 4); // two NOTE lines plus the ids id1 and cue2
});
test('parse: missing blank line between cues drops the next index from the text', () => {
  const p = S.parse('1\n00:00:01,000 --> 00:00:02,000\nOne\n2\n00:00:03,000 --> 00:00:04,000\nTwo\n');
  assert.deepEqual(p.cues.map((c) => c.text), ['One', 'Two']);
});
test('parse: a cue that is only digits keeps them; empty cue allowed; junk gives no cues', () => {
  assert.deepEqual(S.parse('1\n00:00:01,000 --> 00:00:02,000\n42\n').cues, [C(1000, 2000, '42')]);
  assert.deepEqual(S.parse('1\n00:00:01,000 --> 00:00:02,000\n\n2\n00:00:03,000 --> 00:00:04,000\nB\n').cues, [C(1000, 2000, ''), C(3000, 4000, 'B')]);
  assert.equal(S.parse('hello world').cues.length, 0);
  assert.equal(S.parse(null).cues.length, 0);
});
test('parse: huge hours are capped', () => {
  assert.equal(S.parse('1\n999:59:59,999 --> 999:59:59,999\nx\n').cues[0].start, S.MAX_MS);
});
test('format SRT and VTT', () => {
  const cs = [C(1500, 3723004, 'Hi\nthere'), C(0, 0, '')];
  assert.equal(S.format(cs, 'srt'), '1\n00:00:01,500 --> 01:02:03,004\nHi\nthere\n\n2\n00:00:00,000 --> 00:00:00,000\n');
  assert.equal(S.format(cs, 'vtt'), 'WEBVTT\n\n00:00:01.500 --> 01:02:03.004\nHi\nthere\n\n00:00:00.000 --> 00:00:00.000\n');
});
test('round trip', () => {
  const cs = [C(1, 2, 'a'), C(3600000, 3600001, 'b\nc'), C(5, 5, '')];
  for (const f of ['srt', 'vtt']) assert.deepEqual(S.parse(S.format(cs, f)).cues, cs);
});
test('parseTime', () => {
  assert.equal(S.parseTime('1:02:03,5'), 3723500);
  assert.equal(S.parseTime('02:03'), 123000);
  assert.equal(S.parseTime('62.5'), 62500);
  assert.equal(S.parseTime(' 7 '), 7000);
  assert.equal(S.parseTime('1:2:3.45'), 3723450);
  for (const bad of ['', 'abc', '1:2:3:4', '-5', '1.2.3']) assert.equal(S.parseTime(bad), null, bad);
});
test('shift clamps at zero', () => {
  assert.deepEqual(S.shift([C(500, 1500), C(5000, 6000)], -1000), [C(0, 500), C(4000, 5000)]);
});
test('resync maps both anchors exactly and is linear between', () => {
  const r = S.resync([C(1000, 2000), C(6000, 7000), C(3500, 4000)], 1000, 2000, 6000, 8000);
  assert.deepEqual(r.map((c) => c.start), [2000, 8000, 5000]);
  assert.equal(r[0].end, 3200); // 2000 -> 2000 + 1000*6/5
  assert.throws(() => S.resync([C(0, 1)], 5, 1, 5, 2));
});
test('resync rounds half up', () => {
  // slope 1/2: t=3 -> 1.5 -> 2; t=1 -> 0.5 -> 1 (anchors 0->0, 2->1)
  assert.deepEqual(S.resync([C(3, 1), C(1, 1)], 0, 0, 2, 1).map((c) => c.start), [2, 1]);
});
test('refps 23.976 to 25 shortens time by the ratio', () => {
  assert.equal(S.refps([C(1000000, 1000000)], 23.976, 25)[0].start, 959040); // 1000000 * 23976/25000
  assert.equal(S.refps([C(1000, 1000)], 25, 25)[0].start, 1000);
  assert.throws(() => S.refps([C(1, 1)], 0, 25));
});
test('cps ignores tags and newlines, counts code points', () => {
  assert.equal(S.cps(C(0, 1000, '<i>ab</i>\ncd {\\an8}')), 5); // "abcd " is five
  assert.equal(S.cps(C(0, 2000, '😀😀')), 1);
  assert.equal(S.cps(C(5, 5, 'a')), Infinity);
});
test('lint finds each problem and only that problem', () => {
  const k = (cs, o) => S.lint(cs, o).map((x) => x.i + ':' + x.kind).join(',');
  assert.equal(k([C(0, 2000, 'Hello there')]), '');
  assert.equal(k([C(1000, 1000)]), '0:badtime');
  assert.equal(k([C(0, 2000, '  ')]), '0:empty');
  assert.equal(k([C(0, 3000), C(2000, 4000)]), '0:overlap');
  assert.equal(k([C(5000, 6000), C(1000, 2000)]), '0:order');
  assert.equal(k([C(0, 800, 'a')]), '0:short');
  assert.equal(k([C(0, 832, 'a')]), '0:short'); assert.equal(k([C(0, 833, 'a')]), '');
  assert.equal(k([C(0, 7000, 'a')]), ''); assert.equal(k([C(0, 7001, 'a')]), '0:long');
  assert.equal(k([C(0, 1000, 'x'.repeat(17))]), ''); assert.equal(k([C(0, 1000, 'x'.repeat(18))]), '0:fast');
  assert.equal(k([C(0, 7000, 'x'.repeat(42))]), ''); assert.equal(k([C(0, 7000, 'x'.repeat(43))]), '0:wide');
  assert.equal(k([C(0, 6000, 'a\nb\nc')]), '0:tall'); assert.equal(k([C(0, 6000, 'a\nb')]), '');
  assert.equal(k([C(0, 1000, 'abcdefgh')], { maxCps: 7 }), '0:fast');
});
test('fix sorts, trims overlaps, lengthens short cues only where there is room', () => {
  const r = S.fix([C(5000, 5100, 'late'), C(0, 3000, 'a'), C(2000, 2200, 'b'), C(2400, 2500, 'c')]);
  assert.deepEqual(r, [C(0, 2000, 'a'), C(2000, 2400, 'b'), C(2400, 3233, 'c'), C(5000, 5833, 'late')]);
});
test('fix keeps zero-length cues zero, stops short cues at the next one, lengthens the last', () => {
  const r = S.fix([C(0, 100), C(300, 300), C(400, 1000)]);
  assert.deepEqual(r.map((c) => [c.start, c.end]), [[0, 300], [300, 300], [400, 1233]]);
});
test('a digit-only cue followed by another cue keeps its digits', () => {
  assert.deepEqual(S.parse('1\n00:00:01,000 --> 00:00:02,000\n42\n\n2\n00:00:03,000 --> 00:00:04,000\n7\n').cues.map((c) => c.text), ['42', '7']);
  assert.deepEqual(S.parse('00:00:01,000 --> 00:00:02,000\n42\n00:00:03,000 --> 00:00:04,000\nB\n').cues.map((c) => c.text), ['42', 'B']);
});
test('trailing spaces are trimmed from each text line but inner spaces stay', () => {
  assert.equal(S.parse('1\n00:00:01,000 --> 00:00:02,000\na  b   \nc\t \n').cues[0].text, 'a  b\nc');
});
test('stamp rounds fractional milliseconds and clamps', () => {
  assert.equal(S.stamp(1500.6, ','), '00:00:01,501');
  assert.equal(S.stamp(-5, ','), '00:00:00,000');
  assert.equal(S.stamp(1e12, '.'), '99:59:59.999');
});
