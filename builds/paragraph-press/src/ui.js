// Paragraph Press page: reads the controls, calls Breaker, draws both settings and the width sweep.
(function () {
  'use strict';
  var B = window.Breaker;
  var $ = function (id) { return document.getElementById(id); };
  var SAMPLE = 'A good line break is one you never notice. When the words are short and the column is wide, almost any method works, but narrow columns are where a method shows itself. A program that simply fills each line as far as it will go has no way to know that the next word is a long one, so it leaves a gap in one line and pays for it there.\n\nThe alternative is to look at the whole para|graph before deciding anything. It is slower, but the extra work is a few thousand sums, not a few hours. Try the slider: at some widths the two ways set the same lines, and at others they disagree about almost every break.';
  var MAX_ATOMS = 3000, SWEEP_ATOMS = 1200;
  var FONTS = { serif: 'Georgia, "Times New Roman", serif', sans: 'system-ui, -apple-system, "Segoe UI", sans-serif' };
  var RANGE = { serif: [200, 720, 420], sans: [200, 720, 420], mono: [20, 90, 44] };
  var saved = { serif: 420, sans: 420, mono: 44 };
  var ctx = document.createElement('canvas').getContext('2d');
  var cur = null;        // last result, for copy and download

  function setup() {
    $('text').value = SAMPLE;
    ['text', 'w', 'wn', 'fs', 'hy', 'rough'].forEach(function (id) { $(id).addEventListener('input', onInput); });
    $('mode').addEventListener('change', onMode);
    $('copy').addEventListener('click', copy);
    $('dl').addEventListener('click', download);
    onMode();
  }

  function onMode() {
    var m = $('mode').value, r = RANGE[m];
    $('w').min = r[0]; $('w').max = r[1]; $('wn').min = r[0]; $('wn').max = r[1];
    $('w').value = saved[m]; $('wn').value = saved[m];
    $('wu').textContent = m === 'mono' ? '(characters)' : '(pixels)';
    $('fsbox').style.display = m === 'mono' ? 'none' : '';
    render();
  }

  function onInput(e) {
    var m = $('mode').value, r = RANGE[m];
    if (e && e.target.id === 'w') $('wn').value = $('w').value;
    if (e && e.target.id === 'wn') {
      var v = Number($('wn').value);
      if (!(v >= r[0] && v <= r[1])) return;     // wait for a value in range
      $('w').value = v;
    }
    saved[m] = Number($('w').value);
    render();
  }

  function metrics(mode) {
    if (mode === 'mono') return { measure: function (t) { return t.length; }, sp: { space: 1, stretch: 1, shrink: 0, hyphenWidth: 1 } };
    var size = Math.min(32, Math.max(10, Number($('fs').value) || 16));
    ctx.font = size + 'px ' + FONTS[mode];
    var sw = ctx.measureText(' ').width;
    return {
      measure: function (t) { return ctx.measureText(t).width; },
      sp: { space: sw, stretch: sw * 0.5, shrink: sw / 3, hyphenWidth: ctx.measureText('-').width }, size: size
    };
  }

  function fmt(n) { return n >= 1e9 ? n.toExponential(2).replace('e+', ' \u00d7 10^') : Math.round(n).toLocaleString('en-GB'); }

  function parse(mode, m) {
    var text = $('text').value, err = '';
    var paras = B.paragraphs(text), out = [], total = 0;
    paras.forEach(function (w) {
      var at = B.atoms(w, { measure: m.measure, allowSoft: $('hy').checked, rough: $('rough').checked });
      if (at.length > MAX_ATOMS) err = 'A paragraph has more than ' + MAX_ATOMS + ' pieces; split it with a blank line.';
      total += at.length; out.push(at);
    });
    return { atoms: out, err: err, total: total };
  }

  function render() {
    var mode = $('mode').value, m = metrics(mode), L = Number($('w').value);
    var P = parse(mode, m);
    $('terr').textContent = P.err; $('note').innerHTML = '';
    clear($('A')); clear($('B')); clear($('sA')); clear($('sB'));
    cur = null;
    if (P.err || !P.atoms.length) {
      if (!P.err) $('terr').textContent = 'Type some text to begin.';
      $('sweep').textContent = ''; $('copy').disabled = $('dl').disabled = true; return;
    }
    var opts = { hyphens: $('hy').checked || $('rough').checked };
    var res = { A: [], B: [] };
    P.atoms.forEach(function (at) { res.A.push(B.firstFit(at, L, m.sp, opts)); res.B.push(B.bestFit(at, L, m.sp, opts)); });
    ['A', 'B'].forEach(function (k) { draw(k, P.atoms, res[k], L, m, mode); stats(k, res[k]); });
    var ta = sum(res.A), tb = sum(res.B);
    var msg = document.createElement('p'); msg.className = 'note'; msg.setAttribute('role', 'status');
    if (tb < ta - 1e-6) msg.textContent = 'Choosing every break at once cuts the total demerits from ' + fmt(ta) + ' to ' + fmt(tb) + ' at this width.';
    else msg.textContent = 'Both ways choose lines that cost the same at this width (' + fmt(ta) + ' demerits). Move the slider to find a width where they differ.';
    $('note').appendChild(msg);
    cur = { P: P, res: res.B, L: L, sp: m.sp, mode: mode };
    var plain = mode === 'mono';
    $('copy').disabled = $('dl').disabled = !plain;
    $('chint').textContent = plain ? 'The text has every line padded with spaces to exactly ' + L + ' characters (the last line of each paragraph is left as it is). Soft hyphens appear only where a line ends.' : 'Switch "Set in" to Plain text to copy justified text with spaces. Screen modes show the layout only.';
    sweepChart(P, m, L, mode, opts);
  }

  function sum(rs) { return rs.reduce(function (s, r) { return s + r.total; }, 0); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  function stats(k, rs) {
    var ul = $('s' + k), lines = 0, hy = 0, ov = 0, worst = 0;
    rs.forEach(function (r) { lines += r.lines.length; hy += r.hyphens; ov += r.overfull; r.lines.forEach(function (l, i) { if (l.over === 0 && i < r.lines.length - 1 && isFinite(l.ratio)) worst = Math.max(worst, Math.abs(l.ratio)); else if (l.over === 0 && i < r.lines.length - 1) worst = Math.max(worst, 99); }); });
    [['Lines', lines], ['Demerits', fmt(sum(rs))], ['Loosest gap', worst >= 99 ? 'a single word' : '\u00d7' + worst.toFixed(2)], ['Hyphens', hy], ['Overfull', ov]].forEach(function (p) {
      var li = document.createElement('li'); li.textContent = p[0] + ' '; var b = document.createElement('b'); b.textContent = p[1]; li.appendChild(b); ul.appendChild(li);
    });
  }

  function gutter(l, last) {
    var g = document.createElement('span'), t, c;
    if (l.over > 0) { t = 'overfull'; c = 'bad'; }
    else if (last) { t = 'last'; c = ''; }
    else if (!isFinite(l.ratio)) { t = 'one word'; c = 'bad'; }
    else {
      var a = Math.abs(l.ratio);
      t = (l.ratio < 0 ? 'shrink \u00d7' : a === 0 ? 'exact' : 'gap +') + (a === 0 ? '' : a.toFixed(2));
      c = a <= 0.5 ? 'ok' : a <= 1 ? 'mid' : 'bad';
    }
    g.className = 'gut ' + c; g.textContent = t; g.title = 'badness ' + Math.round(l.badness);
    return g;
  }

  function draw(k, atomsList, rs, L, m, mode) {
    var host = $(k);
    rs.forEach(function (r, pi) {
      var at = atomsList[pi], p = document.createElement('div'); p.className = 'para';
      var plain = mode === 'mono', rows = plain ? B.toText(at, r, L, m.sp) : null;
      r.lines.forEach(function (l, li) {
        var last = li === r.lines.length - 1, row = document.createElement('div'); row.className = 'ln';
        row.appendChild(gutter(l, last));
        if (plain) {
          var pre = document.createElement('span'); pre.className = 'pre'; pre.style.minWidth = L + 'ch'; pre.textContent = rows[li];
          pre.style.borderRight = '1px dashed ' + (l.over > 0 ? 'var(--bad)' : 'var(--line)'); row.appendChild(pre);
        } else {
          var t = document.createElement('div'); t.className = 'txt' + (last || l.spaces === 0 || l.over > 0 ? ' left' : '') + (l.over > 0 ? ' over' : '');
          t.style.width = L + 'px'; t.style.font = m.size + 'px ' + FONTS[mode];
          var gap = l.over > 0 ? Math.max(0, m.sp.space - m.sp.shrink) : m.sp.space;
          var words = [], cur = '';
          for (var i = l.from; i <= l.to; i++) {
            cur += at[i].text;
            if (at[i].after === 'space' && i < l.to) { words.push(cur); cur = ''; }
          }
          if (at[l.to].after === 'soft') cur += '-';
          words.push(cur);
          words.forEach(function (w, wi) {
            var s = document.createElement('span'); s.textContent = w;
            if ((t.className.indexOf('left') >= 0) && wi < words.length - 1) s.style.marginRight = gap + 'px';
            t.appendChild(s);
          });
          row.appendChild(t);
        }
        p.appendChild(row);
      });
      host.appendChild(p);
    });
  }

  function sweepChart(P, m, L0, mode, opts) {
    var host = $('sweep'); clear(host);
    if (P.total > SWEEP_ATOMS) { host.textContent = 'The text is too long to sweep every width here (' + P.total + ' pieces, limit ' + SWEEP_ATOMS + '). Shorten it to see the chart.'; return; }
    var r = RANGE[mode], step = mode === 'mono' ? 1 : 8, pts = [];
    for (var w = r[0]; w <= r[1]; w += step) {
      var a = 0, b = 0;
      P.atoms.forEach(function (at) { a += B.firstFit(at, w, m.sp, opts).total; b += B.bestFit(at, w, m.sp, opts).total; });
      pts.push({ w: w, a: a, b: b });
    }
    var W = 720, H = 190, pl = 44, pr = 10, pt = 10, pb = 26;
    var ys = pts.reduce(function (s, p) { return s.concat([Math.log10(Math.max(1, p.a)), Math.log10(Math.max(1, p.b))]); }, []);
    var lo = Math.floor(Math.min.apply(null, ys)), hi = Math.ceil(Math.max.apply(null, ys)); if (hi === lo) hi++;
    var X = function (w) { return pl + (w - r[0]) / (r[1] - r[0]) * (W - pl - pr); }, Y = function (v) { return pt + (1 - (Math.log10(Math.max(1, v)) - lo) / (hi - lo)) * (H - pt - pb); };
    var ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H); svg.setAttribute('width', '100%'); svg.setAttribute('role', 'img');
    var worse = pts.filter(function (p) { return p.a > p.b + 1e-6; }).length, better = pts.filter(function (p) { return p.a < p.b - 1e-6; }).length;
    svg.setAttribute('aria-label', 'Total demerits against column width. Filling in turn is worse at ' + worse + ' of ' + pts.length + ' widths.');
    function el(n, at, txt) { var e = document.createElementNS(ns, n); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); if (txt) e.textContent = txt; svg.appendChild(e); return e; }
    for (var d = lo; d <= hi; d++) { el('line', { x1: pl, x2: W - pr, y1: Y(Math.pow(10, d)), y2: Y(Math.pow(10, d)), stroke: 'currentColor', 'stroke-opacity': .15 }); el('text', { x: pl - 4, y: Y(Math.pow(10, d)) + 4, 'text-anchor': 'end' }, '10^' + d); }
    var ticks = 5; for (var i = 0; i <= ticks; i++) { var tw = Math.round(r[0] + (r[1] - r[0]) * i / ticks); el('text', { x: X(tw), y: H - 8, 'text-anchor': 'middle' }, tw); }
    function path(key, col, dash) { el('polyline', { points: pts.map(function (p) { return X(p.w).toFixed(1) + ',' + Y(p[key]).toFixed(1); }).join(' '), fill: 'none', stroke: col, 'stroke-width': 2, 'stroke-dasharray': dash || '' }); }
    path('a', '#b3261e', '5 3'); path('b', '#2f6b3d');
    el('line', { x1: X(L0), x2: X(L0), y1: pt, y2: H - pb, stroke: 'currentColor', 'stroke-width': 1.5 });
    host.appendChild(svg);
    var cap = document.createElement('p'); cap.className = 'small mute';
    var leg = document.createElement('span'); leg.className = 'legend';
    leg.innerHTML = '<i style="background:#b3261e"></i>fill in turn &nbsp; <i style="background:#2f6b3d"></i>choose all breaks &nbsp; black line = your width. ';
    cap.appendChild(leg);
    cap.appendChild(document.createTextNode('Total demerits on a log scale (lower is better). Filling in turn is worse at ' + worse + ' of ' + pts.length + ' widths and better at ' + better + '.'));
    host.appendChild(cap);
    var sv = svg; sv.style.cursor = 'pointer'; sv.addEventListener('click', function (ev) {
      var bb = sv.getBoundingClientRect(), x = (ev.clientX - bb.left) / bb.width * W, w = Math.round(r[0] + (x - pl) / (W - pl - pr) * (r[1] - r[0]));
      w = Math.max(r[0], Math.min(r[1], w)); $('w').value = w; $('wn').value = w; saved[$('mode').value] = w; render();
    });
  }

  function textOut() {
    if (!cur) return '';
    return cur.P.atoms.map(function (at, i) { return B.toText(at, cur.res[i], cur.L, cur.sp).join('\n'); }).join('\n\n') + '\n';
  }
  function copy() {
    var t = textOut(); if (!t) return;
    var done = function (ok) { $('cmsg').textContent = ok ? 'Copied ' + t.split('\n').length + ' lines.' : 'Copy was blocked by the browser; use Download instead.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { done(true); }, function () { done(false); }); else done(false);
  }
  function download() {
    var t = textOut(); if (!t) return;
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = 'paragraphs.txt'; document.body.appendChild(a); a.click(); a.remove();
    $('cmsg').textContent = 'Downloaded paragraphs.txt.';
  }

  window.__press = { textOut: function () { return textOut(); } };
  setup();
})();
