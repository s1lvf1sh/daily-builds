(function () {
  'use strict';
  var L = window.Ledger, $ = function (id) { return document.getElementById(id); };
  function esc(s) { var d = document.createElement('div'); d.textContent = String(s); return d.innerHTML.replace(/"/g, '&quot;'); }
  var PRESETS = {
    'Lean loaf, 70%': { formula: { flours: [{ name: 'Bread flour', share: 100 }], water: 70, salt: 2, yeast: 0.5, extras: [], pf: null }, target: { mode: 'pieces', n: 2, each: 800, lossPct: 2 } },
    'Ciabatta with poolish': { formula: { flours: [{ name: 'Bread flour', share: 100 }], water: 80, salt: 2.2, yeast: 0.4, extras: [{ name: 'Olive oil', pct: 3 }], pf: { name: 'Poolish', flourPct: 30, hyd: 100, yeastShare: 40 } }, target: { mode: 'pieces', n: 4, each: 300, lossPct: 2 } },
    'Sourdough, 75%': { formula: { flours: [{ name: 'Bread flour', share: 85 }, { name: 'Whole wheat flour', share: 15 }], water: 75, salt: 2, yeast: 0, extras: [], pf: { name: 'Levain', flourPct: 20, hyd: 100, yeastShare: 0 } }, target: { mode: 'total', grams: 1800 } },
    'Soft rolls': { formula: { flours: [{ name: 'Bread flour', share: 100 }], water: 60, salt: 1.8, yeast: 1.2, extras: [{ name: 'Milk powder', pct: 4 }, { name: 'Sugar', pct: 8 }, { name: 'Butter', pct: 10 }], pf: null }, target: { mode: 'pieces', n: 12, each: 70, lossPct: 3 } }
  };
  var S = { formula: clone(PRESETS['Ciabatta with poolish'].formula), target: clone(PRESETS['Ciabatta with poolish'].target), step: 1 };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function num(v) { if (v === '' || v === null || v === undefined) return NaN; return Number(v); }
  function fmt(x, step) { var d = step < 1 ? 1 : 0; return x.toFixed(d); }
  function pct(x) { return String(Math.round(x * 100) / 100); }

  // ---- form ---------------------------------------------------------------------------------
  function drawForm() {
    var f = S.formula;
    $('flours').innerHTML = f.flours.map(function (x, i) {
      return '<div class="row"><div><label for="fn' + i + '">Flour</label><input class="nm" id="fn' + i + '" data-i="' + i + '" data-k="fname" value="' + esc(x.name) + '" maxlength="40"></div>' +
        '<div><label for="fs' + i + '">Share of flour %</label><input id="fs' + i + '" type="number" step="any" min="0" data-i="' + i + '" data-k="fshare" value="' + esc(Number.isFinite(x.share) ? pct(x.share) : '') + '"></div>' +
        (f.flours.length > 1 ? '<button class="rm" data-rm="flour" data-i="' + i + '" aria-label="Remove ' + esc(x.name) + '">×</button>' : '') + '</div>';
    }).join('');
    $('extras').innerHTML = f.extras.map(function (x, i) {
      return '<div class="row"><div><label for="en' + i + '">Ingredient</label><input class="nm" id="en' + i + '" data-i="' + i + '" data-k="ename" value="' + esc(x.name) + '" maxlength="40"></div>' +
        '<div><label for="ep' + i + '">% of flour</label><input id="ep' + i + '" type="number" step="any" min="0" data-i="' + i + '" data-k="epct" value="' + esc(Number.isFinite(x.pct) ? pct(x.pct) : '') + '"></div>' +
        '<button class="rm" data-rm="extra" data-i="' + i + '" aria-label="Remove ' + esc(x.name) + '">×</button></div>';
    }).join('');
    $('water').value = pct(f.water); $('salt').value = pct(f.salt); $('yeast').value = pct(f.yeast);
    $('pfon').checked = !!f.pf; $('pfbox').hidden = !f.pf;
    if (f.pf) { $('pfname').value = f.pf.name; $('pfflour').value = pct(f.pf.flourPct); $('pfhyd').value = pct(f.pf.hyd); $('pfyeast').value = pct(f.pf.yeastShare); }
    var t = S.target; $('mode').value = t.mode;
    $('tgt').innerHTML = t.mode === 'pieces'
      ? '<div class="row" style="margin:0"><div><label for="t-n">Pieces</label><input id="t-n" type="number" step="1" min="1" value="' + esc(t.n) + '"></div><div><label for="t-each">Each, g</label><input id="t-each" type="number" step="any" value="' + esc(t.each) + '"></div><div><label for="t-loss">Scaling loss %</label><input id="t-loss" type="number" step="any" value="' + esc(t.lossPct || 0) + '"></div></div>'
      : '<div><label for="t-g">' + (t.mode === 'flour' ? 'Flour, g' : 'Dough, g') + '</label><input id="t-g" type="number" step="any" value="' + esc(t.grams) + '"></div>';
    $('step').value = String(S.step);
  }
  document.addEventListener('input', function (e) {
    var el = e.target, k = el.getAttribute('data-k'), i = +el.getAttribute('data-i'), f = S.formula;
    if (k === 'fname') f.flours[i].name = el.value; else if (k === 'fshare') f.flours[i].share = num(el.value);
    else if (k === 'ename') f.extras[i].name = el.value; else if (k === 'epct') f.extras[i].pct = num(el.value);
    else if (el.id === 'water' || el.id === 'salt' || el.id === 'yeast') f[el.id] = num(el.value);
    else if (el.id === 'pfname') f.pf.name = el.value; else if (el.id === 'pfflour') f.pf.flourPct = num(el.value);
    else if (el.id === 'pfhyd') f.pf.hyd = num(el.value); else if (el.id === 'pfyeast') f.pf.yeastShare = num(el.value);
    else if (el.id === 't-n') S.target.n = num(el.value); else if (el.id === 't-each') S.target.each = num(el.value);
    else if (el.id === 't-loss') S.target.lossPct = num(el.value); else if (el.id === 't-g') S.target.grams = num(el.value);
    else if (el.id.indexOf('t-') !== 0) return;
    render();
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var rm = b.getAttribute('data-rm'), i = +b.getAttribute('data-i');
    if (rm === 'flour') { S.formula.flours.splice(i, 1); drawForm(); render(); }
    else if (rm === 'extra') { S.formula.extras.splice(i, 1); drawForm(); render(); }
  });
  $('addflour').onclick = function () { if (S.formula.flours.length < 6) { S.formula.flours.push({ name: 'Flour ' + (S.formula.flours.length + 1), share: 0 }); drawForm(); render(); } };
  $('addextra').onclick = function () { if (S.formula.extras.length < 12) { S.formula.extras.push({ name: 'Ingredient', pct: 0 }); drawForm(); render(); } };
  $('norm').onclick = function () {
    var f = S.formula, sum = f.flours.reduce(function (a, x) { return a + (Number.isFinite(x.share) ? x.share : 0); }, 0);
    if (sum <= 0) return; f.flours.forEach(function (x) { x.share = x.share / sum * 100; }); drawForm(); render();
  };
  $('pfon').onchange = function () { S.formula.pf = this.checked ? { name: 'Poolish', flourPct: 20, hyd: 100, yeastShare: 0 } : null; drawForm(); render(); };
  $('mode').onchange = function () {
    var m = this.value, t = S.target, total = lastTotal || 1000;
    S.target = m === 'pieces' ? { mode: 'pieces', n: 2, each: Math.round(total / 2), lossPct: 2 } : { mode: m, grams: Math.round(m === 'flour' ? (lastFlour || 600) : total) };
    drawForm(); render();
  };
  $('step').onchange = function () { S.step = +this.value; render(); };
  ['t-ddt', 't-room', 't-flour', 't-fric', 't-pf'].forEach(function (id) { $(id).addEventListener('input', renderTemp); });

  // presets
  $('presets').innerHTML = Object.keys(PRESETS).map(function (k) { return '<button data-preset="' + esc(k) + '">' + esc(k) + '</button>'; }).join('');
  $('presets').onclick = function (e) { var k = e.target.getAttribute('data-preset'); if (!k) return; S.formula = clone(PRESETS[k].formula); S.target = clone(PRESETS[k].target); $('readmsg').textContent = ''; $('readerrs').innerHTML = ''; drawForm(); render(); };

  // read recipe
  $('read').onclick = function () {
    var p = L.parseRecipe($('paste').value), box = $('readerrs'); box.innerHTML = '';
    var errs = p.errors.map(function (x) { return 'Line ' + x.line + ' (' + x.text + '): ' + x.msg; });
    if (!p.items.length && !errs.length) errs.push('Paste at least one ingredient line.');
    var r = p.items.length ? L.formulaFromRecipe(p.items) : null;
    if (r && !r.ok) errs = errs.concat(r.errors);
    var warns = r && r.warnings ? r.warnings : [];
    box.innerHTML = errs.map(function (m) { return '<div class="msg err" role="alert">' + esc(m) + '</div>'; }).join('') + warns.map(function (m) { return '<div class="msg warn">' + esc(m) + '</div>'; }).join('');
    if (errs.length || !r) { $('readmsg').textContent = errs.length ? 'Not read: fix the lines above and try again.' : ''; return; }
    S.formula = r.formula; S.target = { mode: 'total', grams: Math.round(r.totalGrams) };
    $('readmsg').textContent = 'Read ' + p.items.length + ' lines: ' + Math.round(r.totalGrams) + ' g of dough. Change the amount to scale it.';
    drawForm(); render();
  };

  // ---- results ------------------------------------------------------------------------------
  var lastTotal = 0, lastFlour = 0, lastText = '';
  function render() {
    var f = S.formula, shareSum = f.flours.reduce(function (a, x) { return a + (Number.isFinite(x.share) ? x.share : 0); }, 0);
    $('norm').hidden = !(Math.abs(shareSum - 100) > 1e-6 && shareSum > 0);
    var b = L.batch(f, S.target), out = $('sheet');
    if (!b.ok) { out.innerHTML = '<h2>COOK SHEET</h2>' + b.errors.map(function (m) { return '<div class="msg err" role="alert">' + esc(m) + '</div>'; }).join(''); lastText = ''; renderTemp(); return; }
    lastTotal = b.total; lastFlour = b.flour;
    var sh = L.cookSheet(b, S.step), step = S.step, h = [], txt = [];
    var title = S.target.mode === 'pieces' ? S.target.n + ' \u00d7 ' + S.target.each + ' g' : fmt(b.total, step) + ' g of dough';
    h.push('<h2>COOK SHEET</h2><div class="big">' + esc(title) + '</div>');
    h.push('<p><span class="pill">flour ' + esc(fmt(b.flour, step)) + ' g</span><span class="pill">water ' + esc(pct(f.water)) + '%</span>' +
      (b.pf ? '<span class="pill">final dough water ' + esc(b.finalHydration === null ? 'n/a' : pct(b.finalHydration) + '%') + '</span>' : '') +
      '<span class="pill">batch ' + esc(fmt(sh.total, step)) + ' g</span></p>');
    b.warnings.forEach(function (w) { h.push('<div class="msg warn">' + esc(w) + '</div>'); });
    function table(lines, total, head, extraRow) {
      var t = '<table><thead><tr><th>' + esc(head) + '</th><th class="n">grams</th><th class="n">% of flour</th></tr></thead><tbody>';
      lines.forEach(function (l) {
        var flag = l.errPct > 2 && l.g !== l.exact ? ' <span class="small" title="Rounded from ' + esc(l.exact.toFixed(2)) + ' g">(rounded from ' + esc(l.exact.toFixed(2)) + ' g, ' + esc(l.errPct.toFixed(1)) + '% off)</span>' : '';
        t += '<tr><td>' + esc(l.label) + flag + '</td><td class="n">' + esc(fmt(l.g, step)) + '</td><td class="n">' + esc(l.pctv === undefined ? '' : pct(l.pctv)) + '</td></tr>';
        txt.push(l.label + ': ' + fmt(l.g, step) + ' g');
      });
      if (extraRow) t += extraRow;
      return t + '<tr class="tot"><td>Total</td><td class="n">' + esc(fmt(total, step)) + '</td><td></td></tr></tbody></table>';
    }
    var F = b.flour;
    function withPct(lines) { return lines.map(function (l) { l.pctv = l.exact / F * 100; return l; }); }
    if (!b.pf) {
      txt.push(title); h.push(table(withPct(sh.mix), sh.total, 'Mix everything'));
    } else {
      txt.push(title, '', b.pf.name + ' (make first):');
      h.push('<h3 style="margin:.6em 0 .2em">1. ' + esc(b.pf.name) + '</h3>' + table(withPct(sh.pf), sh.pfTotal, 'Mix and let ripen'));
      txt.push('', 'Final dough:');
      var pfRow = '<tr><td>' + esc(b.pf.name) + ' (all of it)</td><td class="n">' + esc(fmt(sh.pfTotal, step)) + '</td><td></td></tr>';
      txt.push(b.pf.name + ': ' + fmt(sh.pfTotal, step) + ' g');
      h.push('<h3 style="margin:.8em 0 .2em">2. Final dough</h3>' + table(withPct(sh.final), sh.finalTotal + sh.pfTotal, 'Add to the ' + b.pf.name.toLowerCase(), pfRow));
    }
    var flagged = [].concat(sh.mix || [], sh.pf || [], sh.final || []).some(function (l) { return l.errPct > 2 && l.g !== l.exact; });
    if (flagged && step >= 1) h.push('<div class="msg warn noprint">Some small lines are rounded by more than 2%. Set <strong>Round to</strong> 0.1 g if your scale allows it.</div>');
    txt.push('', 'Total ' + fmt(sh.total, step) + ' g');
    out.innerHTML = h.join(''); lastText = txt.join('\n');
    renderTemp();
  }
  function renderTemp() {
    var pfv = $('t-pf').value, o = { ddt: num($('t-ddt').value), room: num($('t-room').value), flour: num($('t-flour').value), friction: $('t-fric').value === '' ? 0 : num($('t-fric').value), pf: pfv === '' ? undefined : num(pfv) };
    var w = L.waterTemp(o), el = $('tempout');
    el.innerHTML = !w.ok ? '<div class="msg err">' + esc(w.error) + '</div>' : '<div><span class="big">' + esc(pct(w.water)) + ' °C</span> water <span class="small">(' + w.factor + ' \u00d7 target minus the other temperatures)</span></div>' + (w.note ? '<div class="msg warn">' + esc(w.note) + '</div>' : '');
  }

  // share and print
  function say(m) { $('copymsg').textContent = m; }
  $('copylink').onclick = function () {
    var u = location.href.split('#')[0] + '#' + L.encodeState({ formula: S.formula, target: S.target }); history.replaceState(null, '', u);
    (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).then(function () { say('Link copied.'); }, function () { say('The address bar now holds the link.'); });
  };
  $('copytext').onclick = function () {
    if (!lastText) { say('Fix the formula first.'); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(lastText) : Promise.reject()).then(function () { say('Cook sheet copied as text.'); }, function () { say('Copy is blocked in this browser.'); });
  };
  $('print').onclick = function () { window.print(); };

  // start
  var h = location.hash.slice(1);
  if (h) { var d = L.decodeState(h); if (d) { S.formula = d.formula; S.target = d.target; } }
  drawForm(); render();
})();
