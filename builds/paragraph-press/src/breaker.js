// Paragraph Press engine: turns a paragraph into atoms and chooses line breaks two ways.
//   firstFit: fill each line with as many atoms as fit (what most editors and browsers do)
//   bestFit : choose every break at once to minimise total demerits (the idea behind TeX's line breaker)
// No DOM here. Widths come from a measuring function so tests can use plain integers.
(function (root) {
  'use strict';

  var BIG = 10000;            // cap for the badness of a loose line
  var OVER = 1000000;         // an overfull line (too wide even fully shrunk) costs OVER + overflow: worse than any number of loose lines
  var DEFAULTS = { linePenalty: 10, hyphenDemerit: 500, doubleHyphenDemerit: 3000 };

  // Split text into paragraphs (blank line = new paragraph). Returns arrays of word strings.
  function paragraphs(text) {
    return String(text).replace(/\r\n?/g, '\n').split(/\n[ \t]*\n+/).map(function (p) {
      return p.split(/\s+/).filter(Boolean);
    }).filter(function (w) { return w.length; });
  }

  // A rough rule for where an English word may be hyphenated: between two consonants that sit
  // between vowels (hap|pen, pic|ture), keeping at least 2 letters before and 3 after.
  // It is a heuristic, not a dictionary: some breaks it offers are not where a dictionary would put them.
  function roughBreaks(word) {
    if (!/^[A-Za-z]+$/.test(word) || word.length < 6) return word;
    var v = /[aeiouy]/i, out = word[0];
    for (var i = 1; i < word.length; i++) {
      if (i >= 2 && word.length - i >= 3 && v.test(word[i - 2]) && !v.test(word[i - 1]) && !v.test(word[i]) && i + 1 < word.length && v.test(word[i + 1])) out += '|';
      out += word[i];
    }
    return out;
  }

  // Build atoms. Each atom: { text, width, after } where after is
  //   'space' (a space follows: legal break, space dropped at a break)
  //   'soft'  (a hyphen is added if the line breaks here: the marked "|" or soft hyphen)
  //   'hard'  (the piece already ends in "-": legal break, nothing added)
  //   'end'   (paragraph end)
  // opts: allowSoft (use | and U+00AD marks), rough (also use roughBreaks), measure(text) -> width, hyphenWidth
  function atoms(words, opts) {
    var measure = opts.measure, out = [];
    words.forEach(function (w, wi) {
      var userMarks = opts.allowSoft !== false;
      if (!userMarks) w = w.replace(/[|\u00AD]/g, '');
      if (opts.rough) w = roughBreaks(w);   // a word that already has a mark holds a non-letter, so it is returned unchanged
      var marked = w.replace(/\u00AD/g, '|');
      var soft = userMarks || !!opts.rough;
      var pieces = (soft ? marked.split('|') : [marked.replace(/\|/g, '')]).filter(Boolean);
      pieces.forEach(function (piece, pi) {
        // split after literal hyphens that sit between letters or digits
        var parts = piece.split(/(?<=[A-Za-z0-9]-)(?=[A-Za-z0-9])/);
        parts.forEach(function (t, ti) {
          var last = pi === pieces.length - 1 && ti === parts.length - 1;
          var after = last ? 'space' : ti === parts.length - 1 ? 'soft' : 'hard';
          if (t === '') return;
          out.push({ text: t, width: measure(t), after: after, word: wi });
        });
      });
    });
    if (out.length && out[out.length - 1].after !== 'end') out[out.length - 1].after = 'end';
    return out;
  }

  // Natural width, number of spaces and whether it ends in an added hyphen, for atoms a..b inclusive.
  function lineGeometry(at, a, b, sp) {
    var w = 0, n = 0;
    for (var i = a; i <= b; i++) { w += at[i].width; if (i < b && at[i].after === 'space') n++; }
    var hy = at[b].after === 'soft';
    if (hy) w += sp.hyphenWidth;
    return { natural: w + n * sp.space, spaces: n, hyphen: hy };
  }

  // Badness of one line (0 = perfect). last: the final line of the paragraph, which is never stretched.
  // sp: { width L, space, stretch, shrink, hyphenWidth }
  function badness(natural, spaces, L, sp, last) {
    var diff = L - natural;
    if (diff >= 0) {
      if (last) return { b: 0, r: 0, over: 0 };
      if (spaces === 0 || sp.stretch <= 0) return { b: diff === 0 ? 0 : BIG, r: diff === 0 ? 0 : Infinity, over: 0 };
      var r = diff / (spaces * sp.stretch);
      return { b: Math.min(BIG, 100 * r * r * r), r: r, over: 0 };
    }
    var room = spaces * sp.shrink;
    if (-diff <= room && room > 0) { var rr = diff / room; return { b: 100 * -rr * -rr * -rr, r: rr, over: 0 }; }
    return { b: OVER + (-diff - room), r: -Infinity, over: -diff - room };
  }

  // Cost of a line from its geometry (so the programme can add atoms one at a time).
  function costOf(g, L, sp, last, prevHyphen, params) {
    var bd = badness(g.natural, g.spaces, L, sp, last);
    var d = (params.linePenalty + bd.b) * (params.linePenalty + bd.b);
    if (g.hyphen) { d += params.hyphenDemerit; if (prevHyphen) d += params.doubleHyphenDemerit; }
    return { demerits: d, badness: bd.b, ratio: bd.r, over: bd.over, spaces: g.spaces, natural: g.natural, hyphen: g.hyphen };
  }
  function lineCost(at, a, b, L, sp, last, prevHyphen, params) {
    return costOf(lineGeometry(at, a, b, sp), L, sp, last, prevHyphen, params);
  }
  // Running geometry for a line that starts at atom a and ends at atom e, built one atom at a time.
  function grow(at, e, run, sp) {
    if (e > run.a && at[e - 1].after === 'space') run.n++;
    run.w += at[e].width;
    var hy = at[e].after === 'soft';
    return { natural: run.w + run.n * sp.space + (hy ? sp.hyphenWidth : 0), spaces: run.n, hyphen: hy };
  }

  // Describe a chosen set of line ends (array of atom indexes, last = at.length-1).
  function describe(at, ends, L, sp, params) {
    var lines = [], start = 0, total = 0, prevH = false;
    ends.forEach(function (e, k) {
      var c = lineCost(at, start, e, L, sp, k === ends.length - 1, prevH, params);
      lines.push({ from: start, to: e, demerits: c.demerits, badness: c.badness, ratio: c.ratio, over: c.over, spaces: c.spaces, natural: c.natural, hyphen: c.hyphen });
      total += c.demerits; prevH = c.hyphen; start = e + 1;
    });
    return { lines: lines, total: total, hyphens: lines.filter(function (l) { return l.hyphen; }).length, overfull: lines.filter(function (l) { return l.over > 0; }).length };
  }

  function check(at, L, sp) {
    if (!(L > 0)) throw new RangeError('The column width must be positive.');
    if (sp.space < 0 || sp.stretch < 0 || sp.shrink < 0) throw new RangeError('Space, stretch and shrink must not be negative.');
    return at.length;
  }

  // First fit: each line takes as many atoms as fit at natural width; it breaks at the last legal point that fits.
  // If not even the first atom fits, that atom alone makes an overfull line.
  function firstFit(at, L, sp, opts) {
    opts = opts || {}; var params = Object.assign({}, DEFAULTS, opts.params || {});
    if (!check(at, L, sp)) return describe(at, [], L, sp, params);
    var allowH = opts.hyphens !== false, ends = [], start = 0, n = at.length;
    while (start < n) {
      var best = -1, first = -1, run = { a: start, n: 0, w: 0 };
      for (var e = start; e < n; e++) {
        var g = grow(at, e, run, sp);
        if (allowH || at[e].after !== 'soft') {
          if (first < 0) first = e;
          if (g.natural <= L) best = e;
        }
        // without an added hyphen the width only grows, so nothing later can fit once it is past L
        if (run.w + run.n * sp.space > L && first >= 0) break;
      }
      if (best < 0) best = first >= 0 ? first : n - 1;
      ends.push(best); start = best + 1;
    }
    return describe(at, ends, L, sp, params);
  }

  // Best fit: dynamic programme over (break position, whether the line before it ended in a hyphen).
  function bestFit(at, L, sp, opts) {
    opts = opts || {}; var params = Object.assign({}, DEFAULTS, opts.params || {});
    if (!check(at, L, sp)) return describe(at, [], L, sp, params);
    var allowH = opts.hyphens !== false, n = at.length;
    var cost = [new Array(n + 1).fill(Infinity), new Array(n + 1).fill(Infinity)];   // cost[h][i]: best cost with a line ending just before atom i, h = it ended in a hyphen
    var from = [new Array(n + 1).fill(null), new Array(n + 1).fill(null)];
    cost[0][0] = 0;
    for (var a = 0; a < n; a++) {
      for (var h = 0; h < 2; h++) {
        var base = cost[h][a]; if (base === Infinity) continue;
        var run = { a: a, n: 0, w: 0 };
        for (var e = a; e < n; e++) {
          var g = grow(at, e, run, sp);
          if (!allowH && at[e].after === 'soft') continue;
          var c = costOf(g, L, sp, e === n - 1, h === 1, params), nh = c.hyphen ? 1 : 0, t = base + c.demerits;
          if (t < cost[nh][e + 1]) { cost[nh][e + 1] = t; from[nh][e + 1] = [a, h]; }
        }
      }
    }
    var ends = [], pos = n, hh = 0;   // the last atom is never followed by a hyphen, so the final state is 0
    while (pos > 0) { ends.push(pos - 1); var f = from[hh][pos]; pos = f[0]; hh = f[1]; }
    ends.reverse();
    return describe(at, ends, L, sp, params);
  }

  // Plain-text rendering in characters: every non-last line is padded with extra spaces to exactly L characters.
  // Extra spaces go to the gaps from the left on even lines and from the right on odd lines, so no vertical river forms.
  function toText(at, result, L, sp) {
    var out = [];
    result.lines.forEach(function (ln, k) {
      var parts = [], gaps = [];
      for (var i = ln.from; i <= ln.to; i++) {
        parts.push(at[i].text);
        if (i < ln.to && at[i].after === 'space') gaps.push(parts.length - 1);
      }
      var last = k === result.lines.length - 1, s = '';
      var extra = last ? 0 : Math.max(0, L - ln.natural);
      var per = gaps.length ? Math.floor(extra / gaps.length) : 0, rem = gaps.length ? extra % gaps.length : 0;
      var gi = 0;
      parts.forEach(function (p, pi) {
        s += p;
        if (pi === parts.length - 1) return;
        if (gaps[gi] === pi) {
          var idx = k % 2 === 0 ? gi : gaps.length - 1 - gi;
          s += new Array(sp.space + per + (idx < rem ? 1 : 0) + 1).join(' ');
          gi++;
        }
      });
      if (at[ln.to].after === 'soft') s += '-';
      out.push(s);
    });
    return out;
  }

  var api = { DEFAULTS: DEFAULTS, BIG: BIG, OVER: OVER, paragraphs: paragraphs, roughBreaks: roughBreaks, atoms: atoms, lineGeometry: lineGeometry, badness: badness, lineCost: lineCost, firstFit: firstFit, bestFit: bestFit, describe: describe, toText: toText };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Breaker = api;
})(typeof self !== 'undefined' ? self : this);
