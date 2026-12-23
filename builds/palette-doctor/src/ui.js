// Palette Doctor page script. All maths is in palette.js.
(function () {
  'use strict';
  var P = window.Palette, $ = function (id) { return document.getElementById(id); };
  var NAMES = { normal: 'Normal vision', protan: 'No red (protan)', deutan: 'No green (deutan)', tritan: 'No blue (tritan)' };
  var DEFAULT = '#e41a1c #4daf4a #377eb8 #984ea3 #ff7f00 #a65628';
  var colors = [], locked = [], history = [], busy = false;
  window.__pal = { get colors() { return colors.map(P.hex); }, get history() { return history.length; } };

  function css(rgb) { return 'rgb(' + rgb.map(function (v) { return Math.round(v); }).join(',') + ')'; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function threshold() { return +$('thr').value; }
  function setInput() { $('input').value = colors.map(P.hex).join(' '); }

  function readInput() {
    var r = P.parseList($('input').value); colors = r.colors.slice(0, 24);
    locked = locked.slice(0, colors.length); while (locked.length < colors.length) locked.push(false);
    $('err').textContent = r.errors.length ? 'Not a colour, ignored: ' + r.errors.slice(0, 4).join(', ') + (r.errors.length > 4 ? '…' : '') : (r.colors.length > 24 ? 'Only the first 24 colours are used.' : '');
    render();
  }

  function render() {
    var T = threshold(), a = P.analyse(colors, T), st = $('status');
    $('thrv').textContent = T;
    var d = st.dataset; d.count = colors.length; d.bad = a.bad; d.worst = isFinite(a.worst) ? a.worst.toFixed(2) : ''; d.ok = a.ok && colors.length > 1 ? '1' : '0';
    if (colors.length < 2) { st.className = ''; st.textContent = colors.length ? 'Add a second colour to compare.' : 'Paste some colours above.'; }
    else if (a.ok) { st.className = 'ok'; st.textContent = 'All ' + a.pairs.length + ' pairs stay at least ' + T + ' apart under all four kinds of vision. The closest pair is ' + a.worst.toFixed(1) + ' apart.'; }
    else { var w = a.pairs[0]; st.className = 'bad'; st.textContent = a.bad + ' of ' + a.pairs.length + ' pairs are too close (under ' + T + '). Worst: colours ' + (w.i + 1) + ' and ' + (w.j + 1) + ' are ' + w.min.toFixed(1) + ' apart for ' + NAMES[w.kind].toLowerCase() + '.'; }
    // swatch table
    var t = $('sw'); t.textContent = '';
    var head = el('tr'); head.appendChild(el('th')); colors.forEach(function (c, i) {
      var th = el('th', 'col'); th.appendChild(document.createTextNode((i + 1) + ' ' + P.hex(c)));
      var l = el('label', 'lock'); var cb = el('input'); cb.type = 'checkbox'; cb.checked = !!locked[i]; cb.setAttribute('aria-label', 'Keep colour ' + (i + 1));
      cb.addEventListener('change', function () { locked[i] = cb.checked; }); l.appendChild(cb); l.appendChild(document.createTextNode('keep')); th.appendChild(l); head.appendChild(th);
    }); t.appendChild(head);
    P.KINDS.forEach(function (k) {
      var tr = el('tr'); tr.appendChild(el('th', '', NAMES[k]));
      colors.forEach(function (c) {
        var s = P.simulate(c, k), td = el('td', 'cell'); td.style.background = css(s);
        var onW = P.contrast(s, [255, 255, 255]), onB = P.contrast(s, [0, 0, 0]), useW = onW >= onB;
        var sp = el('span', '', (useW ? onW : onB).toFixed(1)); sp.style.color = useW ? '#fff' : '#000'; td.appendChild(sp); td.dataset.kind = k; tr.appendChild(td);
      }); t.appendChild(tr);
    });
    // pairs
    var ul = $('pairs'); ul.textContent = '';
    a.pairs.slice(0, 12).forEach(function (p) {
      var li = el('li', p.bad ? 'bad' : ''); li.dataset.i = p.i; li.dataset.j = p.j; li.dataset.min = p.min.toFixed(2);
      [p.i, p.j].forEach(function (x) { var c = el('span', 'chip'); c.style.background = css(P.simulate(colors[x], p.kind)); c.title = 'As seen with ' + NAMES[p.kind].toLowerCase(); li.appendChild(c); });
      var tx = el('div', 'txt'); var b = el('b', '', p.min.toFixed(1)); tx.appendChild(document.createTextNode('Colours ' + (p.i + 1) + ' and ' + (p.j + 1) + ': gap ')); tx.appendChild(b);
      tx.appendChild(document.createTextNode(' for ' + NAMES[p.kind].toLowerCase() + (p.bad ? ' (too close)' : '') + '. Normal vision: ' + p.by[0].toFixed(1) + '.')); li.appendChild(tx); ul.appendChild(li);
    });
    if (a.pairs.length > 12) ul.appendChild(el('li', '', 'And ' + (a.pairs.length - 12) + ' more pairs, all further apart.'));
    $('undo').disabled = !history.length; $('repair').disabled = colors.length < 2 || busy;
    try { history.length || 0; var h = '#c=' + colors.map(function (c) { return P.hex(c).slice(1); }).join(',') + '&t=' + T; if (location.hash !== h) history_replace(h); } catch (e) { /* file: pages may refuse */ }
  }
  function history_replace(h) { window.history.replaceState(null, '', h); }

  function push() { history.push({ c: colors.map(function (c) { return c.slice(); }), l: locked.slice() }); }
  function say(msg) { $('status').className = ''; $('status').textContent = msg; }

  $('input').addEventListener('input', function () { locked = []; readInput(); }); // editing the text clears the keep ticks
  $('thr').addEventListener('input', render);
  $('repair').addEventListener('click', function () {
    if (colors.length < 2) return; busy = true; $('repair').disabled = true; delete $('status').dataset.repair; say('Searching for the smallest change…');
    setTimeout(function () {
      var r = P.repair(colors, threshold(), locked); busy = false;
      var changed = r.colors.filter(function (c, i) { return P.hex(c) !== P.hex(colors[i]); }).length;
      if (changed) { push(); colors = r.colors; setInput(); }
      render();
      var st = $('status'); st.dataset.repair = r.ok ? 'ok' : 'partial'; st.dataset.moved = changed;
      if (!changed && r.after.ok) st.textContent = 'Nothing to repair: every pair already passes.';
      else if (r.ok) st.textContent = 'Repaired: ' + changed + ' colour' + (changed === 1 ? '' : 's') + ' changed. ' + st.textContent;
      else st.textContent = 'Could not fully repair' + (locked.some(Boolean) ? ' (kept colours limit the room)' : ' (too many colours for this gap)') + '. ' + (changed ? 'Changed ' + changed + ' to get closer. ' : '') + st.textContent;
    }, 30);
  });
  $('undo').addEventListener('click', function () { var h = history.pop(); if (!h) return; colors = h.c; locked = h.l; setInput(); render(); });
  $('gen').addEventListener('click', function () {
    var n = Math.max(1, Math.min(12, parseInt($('gn').value, 10) || 5)), dark = $('gbg').value === 'dark';
    if (colors.length) push(); colors = P.generate(n, dark ? [20, 20, 30] : [255, 255, 255]); locked = colors.map(function () { return false; }); setInput(); render();
    var st = $('status'); st.textContent = 'Made ' + n + ' colours, each far from the others and from the ' + (dark ? 'dark' : 'white') + ' background under all four kinds of vision. ' + st.textContent;
  });
  $('copy').addEventListener('click', function () {
    var b = $('copy'); function done(ok) { b.textContent = ok ? 'Link copied' : 'Copy failed'; setTimeout(function () { b.textContent = 'Copy link'; }, 1500); }
    if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(function () { done(true); }, function () { done(false); }); else done(false);
  });

  // start: a link wins, then the default
  var m = /^#c=([0-9a-fA-F,]{0,400})(?:&t=(\d{1,2}))?$/.exec(location.hash);
  if (m && m[2] && +m[2] >= 3 && +m[2] <= 25) $('thr').value = m[2];
  $('input').value = m && m[1] ? m[1].split(',').filter(Boolean).map(function (s) { return '#' + s; }).join(' ') : DEFAULT;
  readInput();
})();
