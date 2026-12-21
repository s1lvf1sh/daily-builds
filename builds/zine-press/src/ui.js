(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var SAMPLE = ['Zine Press\nA small booklet about folding paper.', 'Page 2\nThe inside of the front cover. Edit this text, or paste your own.', 'Page 3\nPut a line with three dashes between pages.', 'Page 4\nThe order on the sheets is worked out for you.', 'Page 5\nTry changing the pages to 12, or to 9.', 'Page 6\nBlank pages are added when the count is not a multiple of four.', 'Page 7\nTick "keep the last page as the back cover" to push the blanks inwards.', 'Back cover'];
  $('text').value = SAMPLE.join('\n---\n');
  var plan = null, pages = [];

  function panelEl(label, content, opts, tagText) {
    var d = document.createElement('div'); d.className = 'panel' + (content === null ? ' blank' : '');
    d.setAttribute('data-label', label); d.setAttribute('data-page', content === null ? '' : String(content));
    d.style.fontSize = opts.fs + 'pt';
    if (content !== null) {
      var t = document.createElement('div'); t.className = 'body'; t.textContent = opts.texts ? opts.texts[content - 1] : ''; d.appendChild(t);
      if (opts.nums) { var n = document.createElement('div'); n.className = 'num'; n.textContent = content; d.appendChild(n); }
    }
    return d;
  }
  function sheetSide(side, sheetNo, opts, withTag) {
    var s = document.createElement('div'); s.className = 'sheet'; s.setAttribute('data-paper', opts.paper);
    s.setAttribute('data-side', side.name); s.setAttribute('data-sheet', sheetNo);
    side.pages.forEach(function (p, i) { s.appendChild(panelEl(side.labels[i], p, opts)); });
    if (withTag) { var g = document.createElement('span'); g.className = 'tag'; g.textContent = 'Sheet ' + sheetNo + ' ' + side.name; s.appendChild(g); }
    return s;
  }
  function scaleTo(el, wrap) {
    var w = wrap.clientWidth, full = el.offsetWidth; if (!full) return;
    var k = Math.min(1, w / full); el.style.transform = 'scale(' + k + ')'; wrap.style.height = (el.offsetHeight * k) + 'px';
  }
  function render() {
    var mode = $('mode').value; $('countbox').hidden = mode !== 'count';
    var texts = mode === 'text' ? Press.parsePages($('text').value) : null;
    var n = mode === 'text' ? texts.length : +$('count').value;
    var opts = { binding: $('binding').value, perSig: +$('persig').value, keepBack: $('keepback').checked };
    plan = Press.impose(n, opts);
    var opt = { paper: $('paper').value, fs: +$('fs').value, nums: $('nums').checked, texts: texts };
    $('pagesize').textContent = '@page{size:' + (opt.paper === 'letter' ? 'letter' : 'A4') + ' landscape;margin:0}';
    var err = $('error'), sheets = $('sheets'), pa = $('printarea');
    sheets.textContent = ''; pa.textContent = ''; $('warnings').textContent = ''; $('howto').textContent = '';
    if (plan.error) { err.hidden = false; err.textContent = plan.error; $('summary').textContent = ''; $('print').disabled = true; $('copy').disabled = true; $('sheettitle').textContent = 'Sheets'; return; }
    err.hidden = true; $('print').disabled = false; $('copy').disabled = false;
    var sigs = plan.signatures.length;
    $('summary').textContent = plan.n + ' page' + (plan.n === 1 ? '' : 's') + ' make ' + plan.sheets.length + ' sheet' + (plan.sheets.length === 1 ? '' : 's') + ' (' + plan.sides + ' sides)' + (plan.blanks ? ' with ' + plan.blanks + ' blank page' + (plan.blanks === 1 ? '' : 's') : '') + (sigs > 1 ? ' in ' + sigs + ' signatures' : '') + '.';
    $('howto').textContent = sigs > 1 ? 'Fold and staple each signature on its own (sheets ' + plan.signatures.map(function (s, i) { return 'signature ' + (i + 1) + ': ' + s.sheets; }).join(', ') + '), then stack them in order.' : 'Stack the sheets in order, fold in half and staple the fold.';
    $('sheettitle').textContent = 'Sheets, in print order (' + plan.sheets.length * 2 + ' sides)';
    if (plan.blanks) addWarn(plan.blanks + ' blank page' + (plan.blanks === 1 ? ' is' : 's are') + ' added so the count is a multiple of four' + (opts.keepBack ? ', placed before the back cover.' : ', at the end.'));
    if (mode === 'text' && n >= 1 && texts.some(function (t) { return t.trim() === ''; })) addWarn('Page ' + (texts.map(function (t) { return t.trim() === ''; }).indexOf(true) + 1) + ' is empty and will print blank.');
    Press.sideOrder(plan).forEach(function (side, i) {
      var sheetNo = Math.floor(i / 2) + 1;
      var cap = document.createElement('p'); cap.className = 'cap';
      cap.textContent = 'Side ' + (i + 1) + ': sheet ' + sheetNo + ' ' + side.name + (plan.signatures.length > 1 ? ' (signature ' + plan.sheets[sheetNo - 1].sig + ')' : '') + ' - pages ' + side.pages.map(function (p) { return p === null ? 'blank' : p; }).join(' and ');
      var w = document.createElement('div'); w.className = 'sheetwrap'; w.appendChild(cap);
      var holder = document.createElement('div'); holder.className = 'sheetwrap'; holder.appendChild(sheetSide(side, sheetNo, opt, true));
      w.appendChild(holder); sheets.appendChild(w);
      pa.appendChild(sheetSide(side, sheetNo, opt, false));
    });
    // after layout: scale previews and find overflowing pages
    var over = {};
    sheets.querySelectorAll('.panel').forEach(function (p) {
      var b = p.querySelector('.body'), num = p.querySelector('.num');
      if (b && p.scrollHeight > p.clientHeight + 1) { p.classList.add('over'); over[p.getAttribute('data-page')] = 1; }
    });
    var ov = Object.keys(over).map(Number).sort(function (a, b) { return a - b; });
    if (ov.length) addWarn('Page' + (ov.length > 1 ? 's ' : ' ') + ov.join(', ') + ' ' + (ov.length > 1 ? 'have' : 'has') + ' more text than fits and will be cut off. Shorten it or choose a smaller text size.');
    sheets.querySelectorAll('.sheetwrap .sheetwrap').forEach(function (h) { scaleTo(h.firstChild, h); });
    $('sheets').setAttribute('data-over', ov.join(','));
  }
  function addWarn(t) { var d = document.createElement('div'); d.className = 'warn'; d.textContent = t; $('warnings').appendChild(d); }
  ['text', 'mode', 'count', 'binding', 'persig', 'paper', 'fs', 'keepback', 'nums'].forEach(function (id) { $(id).addEventListener('input', render); $(id).addEventListener('change', render); });
  $('print').addEventListener('click', function () { window.print(); });
  $('copy').addEventListener('click', function () {
    if (!plan || plan.error) return;
    var txt = Press.describe(plan), done = function (ok) { $('copied').textContent = ok ? 'Copied.' : 'Could not copy; select the text from the sheets instead.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { done(true); }, function () { done(false); }); else done(false);
  });
  window.addEventListener('resize', function () { if (plan && !plan.error) render(); });
  render();
})();
