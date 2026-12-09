// Ghost Glyphs engine: finds characters that are invisible, misleading or sneaky in a piece of text.
// Works in a browser (sets globalThis.GhostGlyphs) and in Node (module.exports).
(function (root) {
  'use strict';

  var NAMES = {
    0xAD: 'SOFT HYPHEN', 0x34F: 'COMBINING GRAPHEME JOINER', 0x61C: 'ARABIC LETTER MARK',
    0x115F: 'HANGUL CHOSEONG FILLER', 0x1160: 'HANGUL JUNGSEONG FILLER',
    0x17B4: 'KHMER VOWEL INHERENT AQ', 0x17B5: 'KHMER VOWEL INHERENT AA',
    0x180B: 'MONGOLIAN FREE VARIATION SELECTOR ONE', 0x180C: 'MONGOLIAN FREE VARIATION SELECTOR TWO',
    0x180D: 'MONGOLIAN FREE VARIATION SELECTOR THREE', 0x180F: 'MONGOLIAN FREE VARIATION SELECTOR FOUR', 0x180E: 'MONGOLIAN VOWEL SEPARATOR',
    0x200B: 'ZERO WIDTH SPACE', 0x200C: 'ZERO WIDTH NON-JOINER', 0x200D: 'ZERO WIDTH JOINER',
    0x200E: 'LEFT-TO-RIGHT MARK', 0x200F: 'RIGHT-TO-LEFT MARK',
    0x202A: 'LEFT-TO-RIGHT EMBEDDING', 0x202B: 'RIGHT-TO-LEFT EMBEDDING', 0x202C: 'POP DIRECTIONAL FORMATTING',
    0x202D: 'LEFT-TO-RIGHT OVERRIDE', 0x202E: 'RIGHT-TO-LEFT OVERRIDE',
    0x2060: 'WORD JOINER', 0x2061: 'FUNCTION APPLICATION', 0x2062: 'INVISIBLE TIMES',
    0x2063: 'INVISIBLE SEPARATOR', 0x2064: 'INVISIBLE PLUS',
    0x2066: 'LEFT-TO-RIGHT ISOLATE', 0x2067: 'RIGHT-TO-LEFT ISOLATE', 0x2068: 'FIRST STRONG ISOLATE',
    0x2069: 'POP DIRECTIONAL ISOLATE',
    0x206A: 'INHIBIT SYMMETRIC SWAPPING', 0x206B: 'ACTIVATE SYMMETRIC SWAPPING',
    0x206C: 'INHIBIT ARABIC FORM SHAPING', 0x206D: 'ACTIVATE ARABIC FORM SHAPING',
    0x206E: 'NATIONAL DIGIT SHAPES', 0x206F: 'NOMINAL DIGIT SHAPES',
    0x3164: 'HANGUL FILLER', 0xFEFF: 'ZERO WIDTH NO-BREAK SPACE', 0xFFA0: 'HALFWIDTH HANGUL FILLER',
    0xFFF9: 'INTERLINEAR ANNOTATION ANCHOR', 0xFFFA: 'INTERLINEAR ANNOTATION SEPARATOR',
    0xFFFB: 'INTERLINEAR ANNOTATION TERMINATOR',
    0xA0: 'NO-BREAK SPACE', 0x1680: 'OGHAM SPACE MARK', 0x2000: 'EN QUAD', 0x2001: 'EM QUAD',
    0x2002: 'EN SPACE', 0x2003: 'EM SPACE', 0x2004: 'THREE-PER-EM SPACE', 0x2005: 'FOUR-PER-EM SPACE',
    0x2006: 'SIX-PER-EM SPACE', 0x2007: 'FIGURE SPACE', 0x2008: 'PUNCTUATION SPACE', 0x2009: 'THIN SPACE',
    0x200A: 'HAIR SPACE', 0x2028: 'LINE SEPARATOR', 0x2029: 'PARAGRAPH SEPARATOR',
    0x202F: 'NARROW NO-BREAK SPACE', 0x205F: 'MEDIUM MATHEMATICAL SPACE', 0x3000: 'IDEOGRAPHIC SPACE',
    0x2010: 'HYPHEN', 0x2011: 'NON-BREAKING HYPHEN', 0x2012: 'FIGURE DASH', 0x2013: 'EN DASH',
    0x2014: 'EM DASH', 0x2015: 'HORIZONTAL BAR', 0x2212: 'MINUS SIGN',
    0x2018: 'LEFT SINGLE QUOTATION MARK', 0x2019: 'RIGHT SINGLE QUOTATION MARK',
    0x201A: 'SINGLE LOW-9 QUOTATION MARK', 0x201B: 'SINGLE HIGH-REVERSED-9 QUOTATION MARK',
    0x201C: 'LEFT DOUBLE QUOTATION MARK', 0x201D: 'RIGHT DOUBLE QUOTATION MARK',
    0x201E: 'DOUBLE LOW-9 QUOTATION MARK', 0x201F: 'DOUBLE HIGH-REVERSED-9 QUOTATION MARK',
    0x2026: 'HORIZONTAL ELLIPSIS'
  };
  for (var v = 0xFE00; v <= 0xFE0F; v++) NAMES[v] = 'VARIATION SELECTOR-' + (v - 0xFE00 + 1);
  for (var w = 0xE0100; w <= 0xE01EF; w++) NAMES[w] = 'VARIATION SELECTOR-' + (w - 0xE0100 + 17);

  var CONTROL_NAMES = { 0: 'NULL', 7: 'BELL', 8: 'BACKSPACE', 11: 'LINE TABULATION', 12: 'FORM FEED', 27: 'ESCAPE', 127: 'DELETE', 0x85: 'NEXT LINE' };

  // Cyrillic and Greek letters that look like a Latin letter in most fonts.
  var LOOKALIKES = {
    0x430: 'a', 0x441: 'c', 0x435: 'e', 0x43E: 'o', 0x440: 'p', 0x445: 'x', 0x443: 'y', 0x456: 'i', 0x458: 'j',
    0x455: 's', 0x4CF: 'l', 0x4BB: 'h', 0x51B: 'q', 0x51D: 'w', 0x475: 'v',
    0x410: 'A', 0x412: 'B', 0x421: 'C', 0x415: 'E', 0x41D: 'H', 0x406: 'I', 0x408: 'J', 0x41A: 'K', 0x41C: 'M',
    0x41E: 'O', 0x420: 'P', 0x405: 'S', 0x422: 'T', 0x425: 'X', 0x423: 'Y',
    0x3BF: 'o', 0x3BD: 'v', 0x3B1: 'a', 0x3C1: 'p',
    0x391: 'A', 0x392: 'B', 0x395: 'E', 0x396: 'Z', 0x397: 'H', 0x399: 'I', 0x39A: 'K', 0x39C: 'M', 0x39D: 'N',
    0x39F: 'O', 0x3A1: 'P', 0x3A4: 'T', 0x3A5: 'Y', 0x3A7: 'X'
  };

  var BIDI = {};
  [0x200E, 0x200F, 0x061C, 0x202A, 0x202B, 0x202C, 0x202D, 0x202E, 0x2066, 0x2067, 0x2068, 0x2069].forEach(function (c) { BIDI[c] = 1; });
  var BLANK_LETTERS = {}; // invisible although they are letters or marks, not format characters
  [0x34F, 0x115F, 0x1160, 0x17B4, 0x17B5, 0x180B, 0x180C, 0x180D, 0x180F, 0x3164, 0xFFA0].forEach(function (c) { BLANK_LETTERS[c] = 1; });

  var TYPO = {
    0x2018: "'", 0x2019: "'", 0x201A: "'", 0x201B: "'", 0x201C: '"', 0x201D: '"', 0x201E: '"', 0x201F: '"',
    0x2010: '-', 0x2011: '-', 0x2012: '-', 0x2013: '-', 0x2014: '--', 0x2015: '-', 0x2212: '-', 0x2026: '...'
  };

  var KINDS = {
    bidi: { label: 'Direction control', sev: 3 },
    tag: { label: 'Hidden tag character', sev: 3 },
    invisible: { label: 'Invisible character', sev: 2 },
    lookalike: { label: 'Lookalike letter', sev: 2 },
    control: { label: 'Control character', sev: 2 },
    broken: { label: 'Broken or non-character', sev: 2 },
    space: { label: 'Unusual space', sev: 1 },
    typographic: { label: 'Typographic mark', sev: 0 },
    fancy: { label: 'Styled lookalike', sev: 0 },
    private: { label: 'Private-use character', sev: 1 }
  };
  var ORDER = ['bidi', 'tag', 'invisible', 'lookalike', 'control', 'broken', 'space', 'private', 'typographic', 'fancy'];

  var RE_CF = /^\p{Cf}$/u, RE_ZS = /^\p{Zs}$/u, RE_CC = /^\p{Cc}$/u, RE_CO = /^\p{Co}$/u;
  var RE_L = /^\p{L}$/u, RE_WORD = /^[\p{L}\p{N}\p{M}]$/u;
  var RE_LATIN = /^\p{Script=Latin}$/u, RE_CYR = /^\p{Script=Cyrillic}$/u, RE_GRK = /^\p{Script=Greek}$/u;

  function hex(c) { var s = c.toString(16).toUpperCase(); while (s.length < 4) s = '0' + s; return 'U+' + s; }
  function isNonChar(c) { return (c >= 0xFDD0 && c <= 0xFDEF) || (c & 0xFFFE) === 0xFFFE; }

  // Context-free kind of one code point (before the rules that look at neighbours). ch is its string.
  function baseKind(c, ch) {
    if (c >= 0xD800 && c <= 0xDFFF) return 'broken';
    if (isNonChar(c)) return 'broken';
    if (c >= 0xE0000 && c <= 0xE007F) return 'tag';
    if (BIDI[c]) return 'bidi';
    if (c >= 0xFE00 && c <= 0xFE0F) return 'variation';
    if (c >= 0xE0100 && c <= 0xE01EF) return 'invisible';
    if (BLANK_LETTERS[c] || RE_CF.test(ch)) return 'invisible';
    if (RE_CC.test(ch)) return (c === 9 || c === 10 || c === 13) ? null : 'control';
    if (c === 0x2028 || c === 0x2029) return 'space';
    if (RE_ZS.test(ch)) return c === 0x20 ? null : 'space';
    if (RE_CO.test(ch)) return 'private';
    if (TYPO[c] !== undefined) return 'typographic';
    return null;
  }

  function describe(c, kind) {
    if (NAMES[c]) return NAMES[c];
    if (kind === 'tag') return c === 0xE0001 ? 'LANGUAGE TAG' : c === 0xE007F ? 'CANCEL TAG' : 'TAG ' + (c >= 0xE0020 && c <= 0xE007E ? JSON.stringify(String.fromCharCode(c - 0xE0000)) : 'CHARACTER');
    if (kind === 'control') return CONTROL_NAMES[c] || 'CONTROL CHARACTER';
    if (kind === 'broken') return (c >= 0xD800 && c <= 0xDFFF) ? 'LONE SURROGATE' : 'NONCHARACTER';
    if (kind === 'private') return 'PRIVATE USE CHARACTER';
    if (kind === 'invisible') return 'FORMAT CHARACTER';
    if (kind === 'lookalike') return 'LOOKS LIKE LATIN ' + JSON.stringify(LOOKALIKES[c]);
    if (kind === 'fancy') return 'STYLED FORM OF ' + JSON.stringify(String.fromCodePoint(c).normalize('NFKC'));
    return null;
  }

  // analyze(text) -> { chars, findings, counts, visibleLength, length, hidden }
  function analyze(text) {
    var cps = [], i = 0, line = 1, col = 0, k, ch, c;
    var it = Array.from(String(text));
    for (k = 0; k < it.length; k++) {
      ch = it[k]; c = ch.codePointAt(0);
      col++;
      cps.push({ ch: ch, cp: c, index: k, offset: i, line: line, col: col, kind: null, rep: undefined });
      i += ch.length;
      if (c === 10) { line++; col = 0; }
    }
    // pass 1: context-free kinds
    for (k = 0; k < cps.length; k++) {
      var o = cps[k];
      var b = baseKind(o.cp, o.ch);
      if (b === 'variation') {
        // Variation selectors are normal after emoji and CJK; after plain ASCII they are a smuggling trick.
        var prev = k > 0 ? cps[k - 1].cp : -1;
        var next = k + 1 < cps.length ? cps[k + 1].cp : -1;
        var keycap = o.cp === 0xFE0F && next === 0x20E3;
        b = (prev >= 0 && prev < 0x80 && !keycap) ? 'invisible' : null;
      }
      o.kind = b;
    }
    // pass 2: joiners are normal between non-ASCII characters (emoji, Persian, Indic) and a flag between ASCII ones
    for (k = 0; k < cps.length; k++) {
      var j = cps[k];
      if (j.cp === 0x200D || j.cp === 0x200C) {
        var pv = k > 0 ? cps[k - 1].cp : -1, nx = k + 1 < cps.length ? cps[k + 1].cp : -1;
        var pa = pv < 0 || pv < 0x80, na = nx < 0 || nx < 0x80;
        if (!(pa && na)) j.kind = null;
      }
    }
    // pass 3: words that mix Latin with Cyrillic or Greek letters
    var s = 0;
    while (s < cps.length) {
      var wc = function (o) { return RE_WORD.test(o.ch) || o.kind === 'invisible'; };
      if (!wc(cps[s])) { s++; continue; }
      var e = s;
      while (e < cps.length && wc(cps[e])) e++;
      var hasLatin = false, hasOther = false, m;
      for (m = s; m < e; m++) {
        if (RE_LATIN.test(cps[m].ch) && RE_L.test(cps[m].ch)) hasLatin = true;
        else if (RE_CYR.test(cps[m].ch) || RE_GRK.test(cps[m].ch)) hasOther = true;
      }
      if (hasLatin && hasOther) {
        for (m = s; m < e; m++) {
          if (!cps[m].kind && LOOKALIKES[cps[m].cp] !== undefined) { cps[m].kind = 'lookalike'; cps[m].rep = LOOKALIKES[cps[m].cp]; }
        }
      }
      s = e;
    }
    // pass 4: fancy (compatibility) forms of ASCII letters and digits, e.g. fullwidth or mathematical bold
    for (k = 0; k < cps.length; k++) {
      var f = cps[k];
      if (f.kind || f.cp < 0x80) continue;
      var n = f.ch.normalize('NFKC');
      if (n !== f.ch && /^[\x21-\x7E]+$/.test(n)) { f.kind = 'fancy'; f.rep = n; }
    }
    // replacements and names
    var findings = [], counts = {}, visible = 0, hidden = '';
    for (k = 0; k < cps.length; k++) {
      var p = cps[k];
      if (p.kind === null) { visible++; continue; }
      if (p.kind === 'space') p.rep = (p.cp === 0x2028 || p.cp === 0x2029) ? '\n' : ' ';
      else if (p.kind === 'typographic') p.rep = TYPO[p.cp];
      else if (p.rep === undefined) p.rep = '';
      if (p.kind === 'lookalike' || p.kind === 'fancy' || p.kind === 'typographic' || p.kind === 'space') visible++;
      if (p.kind === 'tag' && p.cp >= 0xE0020 && p.cp <= 0xE007E) hidden += String.fromCharCode(p.cp - 0xE0000);
      p.name = describe(p.cp, p.kind);
      p.hex = hex(p.cp);
      counts[p.kind] = (counts[p.kind] || 0) + 1;
      findings.push(p);
    }
    return { chars: cps, findings: findings, counts: counts, length: cps.length, visibleLength: visible, hidden: hidden };
  }

  var DEFAULTS = { bidi: true, tag: true, invisible: true, lookalike: true, control: true, broken: true, space: true, private: false, typographic: false, fancy: false };

  function cleanOnce(text, opts) {
    var a = analyze(text), out = '';
    for (var k = 0; k < a.chars.length; k++) {
      var o = a.chars[k];
      out += (o.kind !== null && opts[o.kind]) ? o.rep : o.ch;
    }
    return out;
  }

  // clean(text, options) -> string. Repeats until nothing changes, because removing a character can change its neighbours' context.
  function clean(text, options) {
    var opts = {}, key;
    for (key in DEFAULTS) opts[key] = DEFAULTS[key];
    if (options) for (key in options) opts[key] = !!options[key];
    var cur = String(text);
    for (var n = 0; n < 8; n++) {
      var nxt = cleanOnce(cur, opts);
      if (nxt === cur) return cur;
      cur = nxt;
    }
    return cur;
  }

  // Hidden message carried in tag characters (U+E0020 to U+E007E mirror ASCII).
  function encodeTags(s) {
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0x20 && c <= 0x7E) out += String.fromCodePoint(0xE0000 + c);
    }
    return out;
  }
  function decodeTags(text) {
    var out = '';
    for (var ch of String(text)) {
      var c = ch.codePointAt(0);
      if (c >= 0xE0020 && c <= 0xE007E) out += String.fromCharCode(c - 0xE0000);
    }
    return out;
  }

  // A copy of the text with every flagged character written out as <U+XXXX>, so nothing is hidden any more.
  function escapeText(text) {
    var a = analyze(text), out = '';
    for (var k = 0; k < a.chars.length; k++) {
      var o = a.chars[k];
      out += o.kind !== null && o.kind !== 'typographic' && o.kind !== 'fancy' ? '<' + o.hex + '>' : o.ch;
    }
    return out;
  }

  var api = { analyze: analyze, clean: clean, decodeTags: decodeTags, encodeTags: encodeTags, escapeText: escapeText, KINDS: KINDS, ORDER: ORDER, DEFAULTS: DEFAULTS, NAMES: NAMES, LOOKALIKES: LOOKALIKES, TYPO: TYPO, hex: hex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GhostGlyphs = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
