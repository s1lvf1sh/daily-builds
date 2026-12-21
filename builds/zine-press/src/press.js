// Zine Press engine: where each page goes when sheets are folded into a booklet.
// Pure functions, no DOM. Pages are numbered 1..N in reading order; null means a blank panel.
(function (root) {
  'use strict';
  var MAX_PAGES = 400;

  // Split typed text into pages. A line holding only "---" starts a new page.
  function parsePages(text) {
    var lines = String(text).replace(/\r\n?/g, '\n').split('\n'), pages = [], cur = [];
    lines.forEach(function (ln) {
      if (/^\s*---\s*$/.test(ln)) { pages.push(cur.join('\n')); cur = []; } else cur.push(ln);
    });
    pages.push(cur.join('\n'));
    while (pages.length && pages[pages.length - 1].trim() === '') pages.pop();
    return pages;
  }

  // Cut a count of sheets into signatures of at most `per` sheets (0 or less = one nest).
  function splitSheets(sheets, per) {
    var sizes = [], left = sheets, size = per > 0 ? per : sheets;
    while (left > 0) { var s = Math.min(size, left); sizes.push(s); left -= s; }
    return sizes;
  }

  // Layout of one signature of s sheets holding labels first..first+4s-1.
  // Labels are positions in the printed book (1..N); panel contents are mapped later.
  function signature(first, s, rtl) {
    var sheets = [];
    for (var i = 0; i < s; i++) {
      var hi = first + 4 * s - 1 - 2 * i, lo = first + 2 * i;
      var front = [hi, lo], back = [lo + 1, hi - 1];
      if (rtl) { front = [front[1], front[0]]; back = [back[1], back[0]]; }
      sheets.push({ front: front, back: back });
    }
    return sheets;
  }

  // opts: binding 'left' | 'right', perSig (sheets per signature, 0 = single nest), keepBack (blanks go before the last page)
  function impose(n, opts) {
    opts = opts || {};
    n = Math.floor(+n);
    if (!(n >= 1)) return { error: 'There are no pages yet.' };
    if (n > MAX_PAGES) return { error: 'More than ' + MAX_PAGES + ' pages is too many for this page.' };
    var rtl = opts.binding === 'right', per = Math.floor(+opts.perSig) || 0;
    if (per < 0 || per > 50) return { error: 'Sheets per signature must be between 0 and 50.' };
    var nSheets = Math.ceil(n / 4), total = nSheets * 4, blanks = total - n;
    var sizes = splitSheets(nSheets, per), first = 1, sigs = [];
    sizes.forEach(function (s) { sigs.push({ sheets: signature(first, s, rtl), first: first, last: first + 4 * s - 1 }); first += 4 * s; });
    // Map a printed position to a content page (or null for a blank).
    function content(label) {
      if (label <= n && !(opts.keepBack && blanks > 0 && label === n)) return label;
      if (opts.keepBack && blanks > 0) { if (label === total) return n; return label < n ? label : null; }
      return null;
    }
    var out = [], sideNo = 0;
    sigs.forEach(function (sg, si) {
      sg.sheets = sg.sheets.map(function (sh, k) {
        function side(arr, name) { sideNo++; return { name: name, labels: arr, pages: arr.map(content), no: sideNo }; }
        return { sig: si + 1, index: k + 1, front: side(sh.front, 'front'), back: side(sh.back, 'back') };
      });
      sg.sheets.forEach(function (sh) { out.push(sh); });
    });
    return { n: n, total: total, blanks: blanks, sheets: out, signatures: sigs.map(function (s) { return { first: s.first, last: s.last, sheets: s.sheets.length }; }), binding: rtl ? 'right' : 'left', sides: out.length * 2 };
  }

  // The order in which a duplex printer prints the sides (front, back, front, back ...).
  function sideOrder(plan) {
    var o = [];
    plan.sheets.forEach(function (sh) { o.push(sh.front, sh.back); });
    return o;
  }

  // Overflow-free plain-text version of the plan, for copying.
  function describe(plan) {
    var lines = [];
    plan.sheets.forEach(function (sh, i) {
      function f(side) { return side.pages.map(function (p) { return p === null ? 'blank' : p; }).join(' | '); }
      lines.push('Sheet ' + (i + 1) + (plan.signatures.length > 1 ? ' (signature ' + sh.sig + ')' : '') + ': front ' + f(sh.front) + ';  back ' + f(sh.back));
    });
    return lines.join('\n');
  }

  var api = { parsePages: parsePages, impose: impose, sideOrder: sideOrder, describe: describe, splitSheets: splitSheets, MAX_PAGES: MAX_PAGES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Press = api;
})(typeof self !== 'undefined' ? self : this);
