// Subtitle Sync engine: parse and write SRT / WebVTT, shift, stretch (two-anchor resync), frame-rate change, lint, fix.
// Plain script: browser (window.Subs) and Node (require). All times are integer milliseconds.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Subs = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const MAX_MS = 359999999; // 99:59:59.999, a hard ceiling so hostile files cannot make huge numbers
  const TS = '(?:(\\d{1,3}):)?(\\d{1,2}):(\\d{2})[,.](\\d{1,3})';
  const TIMELINE = new RegExp('^\\s*' + TS + '\\s*-->\\s*' + TS + '(?:\\s.*)?$');
  const DIGITS = /^\s*\d+\s*$/;

  function toMs(h, m, s, f) {
    const frac = Number((f + '00').slice(0, 3));
    return Math.min(MAX_MS, (Number(h || 0) * 3600 + Number(m) * 60 + Number(s)) * 1000 + frac);
  }

  // parse(text) -> { format: 'srt'|'vtt', cues: [{start, end, text}], skipped: number }
  // Rules: a cue starts at a "start --> end" line (VTT settings after the end time are ignored) and its text runs to the
  // next blank line. Lines outside a cue (SRT numbers, VTT ids, NOTE and STYLE blocks) are skipped. If a cue is followed
  // directly by the next timeline with no blank line, a last text line made only of digits is taken to be the next index.
  function parse(text) {
    let t = String(text == null ? '' : text);
    if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
    t = t.replace(/\r\n?/g, '\n');
    const format = /^WEBVTT/.test(t) ? 'vtt' : 'srt';
    const cues = [], rows = [];
    let cur = null, open = false, skipped = 0;
    for (const line of t.split('\n')) {
      const m = TIMELINE.exec(line);
      if (m) {
        if (cur && open && cur.lines.length > 1 && DIGITS.test(cur.lines[cur.lines.length - 1])) cur.lines.pop();
        cur = { start: toMs(m[1], m[2], m[3], m[4]), end: toMs(m[5], m[6], m[7], m[8]), lines: [] };
        cues.push(cur); open = true;
      } else if (line.trim() === '') {
        open = false;
      } else if (open) {
        cur.lines.push(line);
      } else if (!DIGITS.test(line) && !/^WEBVTT/.test(line)) {
        skipped++;
      }
    }
    return { format, cues: cues.map((c) => ({ start: c.start, end: c.end, text: c.lines.map((x) => x.replace(/\s+$/, '')).join('\n') })), skipped };
  }

  function pad(n, w) { let s = String(n); while (s.length < w) s = '0' + s; return s; }
  function stamp(ms, sep) {
    ms = Math.max(0, Math.min(MAX_MS, Math.round(ms)));
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60, f = ms % 1000;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + sep + pad(f, 3);
  }
  function format(cues, fmt) {
    const vtt = fmt === 'vtt', sep = vtt ? '.' : ',';
    const out = [];
    if (vtt) out.push('WEBVTT\n');
    cues.forEach((c, i) => {
      const body = c.text === '' ? '' : '\n' + c.text;
      out.push((vtt ? '' : (i + 1) + '\n') + stamp(c.start, sep) + ' --> ' + stamp(c.end, sep) + body + '\n');
    });
    return out.join('\n');
  }

  // parseTime('1:02:03,5') -> ms; also '62.5' (seconds); null if not a time
  function parseTime(s) {
    s = String(s).trim();
    let m = /^(?:(\d{1,3}):)?(\d{1,2}):(\d{1,2})(?:[,.](\d{1,3}))?$/.exec(s);
    if (m) return toMs(m[1], m[2], m[3], m[4] || '0');
    m = /^(\d+)(?:[.,](\d{1,3}))?$/.exec(s);
    if (m) return Math.min(MAX_MS, Number(m[1]) * 1000 + Number((((m[2]) || '0') + '00').slice(0, 3)));
    return null;
  }

  const rnd = (num, den) => Math.floor(num / den + 0.5); // den > 0, half rounds up
  const clampT = (t) => Math.max(0, Math.min(MAX_MS, t));

  function shift(cues, ms) { return cues.map((c) => ({ start: clampT(c.start + ms), end: clampT(c.end + ms), text: c.text })); }

  // resync: map time a1 -> b1 and a2 -> b2 linearly (a2 != a1). Exact integer rational arithmetic, then round half up.
  function resync(cues, a1, b1, a2, b2) {
    if (a1 === a2) throw new Error('the two anchors must be at different times');
    const den = a2 - a1, k = b2 - b1;
    const f = (t) => clampT(b1 + rnd((t - a1) * k, den));
    return cues.map((c) => ({ start: f(c.start), end: f(c.end), text: c.text }));
  }

  // frame-rate change: subtitles timed for `from` fps playing on `to` fps video: t * from / to
  function refps(cues, from, to) {
    if (!(from > 0) || !(to > 0)) throw new Error('frame rates must be positive');
    // use integer thousandths so 23.976 is exact
    const F = Math.round(from * 1000), T = Math.round(to * 1000);
    const f = (t) => clampT(rnd(t * F, T));
    return cues.map((c) => ({ start: f(c.start), end: f(c.end), text: c.text }));
  }

  const OPTS = { minMs: 833, maxMs: 7000, maxCps: 17, maxLine: 42, maxLines: 2 };
  function plain(text) { return text.replace(/<[^>]*>/g, '').replace(/\{[^}]*\}/g, ''); }
  function cps(c) {
    const d = c.end - c.start; if (d <= 0) return Infinity;
    const n = Array.from(plain(c.text).replace(/\n/g, '')).length;
    return n / (d / 1000);
  }
  // lint -> [{ i, kind }] with kinds: badtime empty overlap order short long fast wide tall
  function lint(cues, o) {
    o = Object.assign({}, OPTS, o || {});
    const out = [];
    cues.forEach((c, i) => {
      const dur = c.end - c.start, p = plain(c.text), lines = p.split('\n');
      if (dur <= 0) out.push({ i, kind: 'badtime' });
      if (p.trim() === '') out.push({ i, kind: 'empty' });
      if (i + 1 < cues.length) {
        const n = cues[i + 1];
        if (n.start < c.start) out.push({ i, kind: 'order' });
        else if (c.end > n.start) out.push({ i, kind: 'overlap' });
      }
      if (dur > 0 && dur < o.minMs) out.push({ i, kind: 'short' });
      if (dur > o.maxMs) out.push({ i, kind: 'long' });
      if (p.trim() !== '' && dur > 0 && cps(c) > o.maxCps) out.push({ i, kind: 'fast' });
      if (lines.some((l) => Array.from(l).length > o.maxLine)) out.push({ i, kind: 'wide' });
      if (lines.length > o.maxLines) out.push({ i, kind: 'tall' });
    });
    return out;
  }

  // fix: stable sort by start, trim overlaps to the next start, then lengthen short cues where there is room
  function fix(cues, o) {
    o = Object.assign({}, OPTS, o || {});
    const a = cues.map((c, i) => ({ c: { start: c.start, end: c.end, text: c.text }, i }));
    a.sort((x, y) => x.c.start - y.c.start || x.i - y.i);
    const s = a.map((x) => x.c);
    for (let i = 0; i + 1 < s.length; i++) if (s[i].end > s[i + 1].start) s[i].end = Math.max(s[i].start, s[i + 1].start);
    for (let i = 0; i < s.length; i++) {
      const d = s[i].end - s[i].start;
      if (d > 0 && d < o.minMs) {
        const room = i + 1 < s.length ? s[i + 1].start : MAX_MS;
        s[i].end = Math.min(s[i].start + o.minMs, Math.max(room, s[i].end));
      }
    }
    return s;
  }

  return { parse, format, stamp, parseTime, shift, resync, refps, lint, fix, cps, plain, OPTS, MAX_MS };
});
