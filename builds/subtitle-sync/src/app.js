// Subtitle Sync page: wires the engine to the DOM. All user text goes in with textContent.
(function () {
  'use strict';
  const S = window.Subs;
  const $ = (id) => document.getElementById(id);
  const FPS = [23.976, 24, 25, 29.97, 30, 50, 59.94, 60];
  const MAXROWS = 3000;
  let cues = [], fmt = 'srt', name = 'subtitles', history = [], sel = -1, issues = [];

  const SAMPLE = [
    ['Previously, on the night shift...', 4], ['Is anyone there?', 2.2], ['Only the wind, I think.', 2.8],
    ['Check the east door. Check the west door. Check every window on the second floor before the storm arrives!', 3], ['<i>It is already open.</i>', 2.5],
    ['Then somebody got here first.', 2.4], ['Wait.', .5], ['Do you hear that?\nA low humming, like a fridge.\nNo, like a choir.', 4.2],
    ['Switch the lights off.', 2], ['That was the last bulb.', 2.5], ['Then we walk by memory.', 3], ['Left at the stairs.', 2], ['Count them as we go.', 2.4], ['One... two...', 2.5],
    ['Three.', 2], ['Who is counting with us?', 3.5]
  ];
  function sampleText() {
    // timed for a video that actually runs a little slower, plus a 2.5 s late start: use Stretch to fix it
    let t = 3.2, out = [];
    SAMPLE.forEach((s, i) => {
      const a = t * 1.043 + 2.5, b = (t + s[1]) * 1.043 + 2.5;
      out.push((i + 1) + '\n' + S.stamp(a * 1000, ',') + ' --> ' + S.stamp(b * 1000, ',') + '\n' + s[0] + '\n');
      t += s[1] + (i === 5 ? -0.5 : 0.7);
    });
    return out.join('\n');
  }

  function msg(t, err) { const m = $('msg'); m.textContent = t || ''; m.className = 'msg' + (err ? ' err' : ''); }
  function push() { history.push(cues); if (history.length > 50) history.shift(); }
  function setCues(c, note) { push(); cues = c; sel = Math.min(sel, cues.length - 1); render(); if (note) msg(note); }

  function load(text, nm) {
    const p = S.parse(text);
    if (!p.cues.length) { $('loadmsg').textContent = 'No subtitle cues found. A cue looks like: 00:00:01,000 --> 00:00:03,000 followed by its text.'; $('loadmsg').className = 'msg err'; return; }
    $('loadmsg').textContent = 'Read ' + p.cues.length + ' cues' + (p.skipped ? ' (' + p.skipped + ' other lines skipped)' : '') + '.'; $('loadmsg').className = 'msg';
    cues = p.cues; fmt = p.format; name = nm || 'subtitles'; history = []; sel = -1;
    $('work').classList.remove('hidden');
    const last = cues.length;
    $('a1n').value = 1; $('a2n').value = last; $('a1n').max = $('a2n').max = last;
    $('a1t').value = S.stamp(cues[0].start, '.'); $('a2t').value = S.stamp(cues[last - 1].start, '.');
    msg(''); render();
  }

  function fmtLen(ms) { return (ms / 1000).toFixed(2) + 's'; }
  function render() {
    issues = S.lint(cues);
    const byKind = {}, byCue = {};
    issues.forEach((x) => { byKind[x.kind] = (byKind[x.kind] || 0) + 1; (byCue[x.i] = byCue[x.i] || []).push(x.kind); });
    const end = cues.reduce((m, c) => Math.max(m, c.end), 0);
    $('summary').textContent = cues.length + ' cues, ' + fmt.toUpperCase() + ' file, ends at ' + S.stamp(end, '.') + '.';
    const LABEL = { badtime: 'zero or negative length', empty: 'empty', overlap: 'overlaps next', order: 'out of order', short: 'too short', long: 'too long', fast: 'too fast to read', wide: 'line too wide', tall: 'too many lines' };
    const chips = $('chips'); chips.textContent = '';
    const kinds = Object.keys(byKind);
    if (!kinds.length) { const c = document.createElement('span'); c.className = 'chip ok'; c.textContent = 'No problems found'; chips.appendChild(c); }
    kinds.forEach((k) => { const c = document.createElement('span'); c.className = 'chip bad'; c.textContent = byKind[k] + ' ' + LABEL[k]; chips.appendChild(c); });
    const tb = $('rows'); tb.textContent = '';
    const lim = Math.min(cues.length, MAXROWS);
    for (let i = 0; i < lim; i++) {
      const c = cues[i], tr = document.createElement('tr'); if (i === sel) tr.className = 'sel'; tr.dataset.i = i;
      const cp = S.cps(c), cell = (cls, t) => { const td = document.createElement('td'); if (cls) td.className = cls; td.textContent = t; tr.appendChild(td); return td; };
      cell('num', i + 1); cell('num', S.stamp(c.start, '.')); cell('num', S.stamp(c.end, '.')); cell('num', fmtLen(c.end - c.start));
      cell('num' + (cp > S.OPTS.maxCps ? ' fast' : ''), Number.isFinite(cp) ? cp.toFixed(1) : '-');
      const td = cell('txt', c.text);
      (byCue[i] || []).forEach((k) => { const b = document.createElement('span'); b.className = 'badge'; b.textContent = LABEL[k]; td.appendChild(document.createElement('br')); td.appendChild(b); });
      tb.appendChild(tr);
    }
    if (cues.length > lim) { const tr = document.createElement('tr'); const td = document.createElement('td'); td.colSpan = 6; td.textContent = 'Showing the first ' + lim + ' of ' + cues.length + ' cues. All of them are still edited and saved.'; tr.appendChild(td); tb.appendChild(tr); }
    $('undo').disabled = history.length === 0; $('useA1').disabled = $('useA2').disabled = sel < 0;
    drawTimeline(byCue); syncInfo();
  }

  // timeline
  let bars = [];
  function drawTimeline(byCue) {
    const cv = $('tl'), dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const css = getComputedStyle(document.documentElement), col = (v) => css.getPropertyValue(v).trim();
    const end = Math.max(1, cues.reduce((m, c) => Math.max(m, c.end), 0)), padL = 6, padR = 6, W = w - padL - padR;
    const X = (t) => padL + (t / end) * W;
    g.font = '11px system-ui'; g.fillStyle = col('--mute'); g.strokeStyle = col('--line');
    const step = [1, 5, 10, 30, 60, 120, 300, 600, 1800, 3600].find((s) => (end / 1000 / s) <= 8) || 3600;
    for (let s = 0; s * 1000 <= end; s += step) { const x = X(s * 1000); g.beginPath(); g.moveTo(x, 16); g.lineTo(x, h); g.stroke(); g.fillText(S.stamp(s * 1000, '.').slice(0, 8), Math.min(x + 2, w - 52), 11); }
    bars = [];
    cues.forEach((c, i) => {
      const cp = S.cps(c), x = X(c.start), bw = Math.max(2, X(c.end) - x);
      g.fillStyle = cp > S.OPTS.maxCps ? col('--bad') : cp > S.OPTS.maxCps * 0.75 ? col('--warn') : col('--ok');
      const y = 34 + (i % 3) * 20; g.fillRect(x, y, bw, 16);
      if (i === sel) { g.strokeStyle = col('--ink'); g.lineWidth = 2; g.strokeRect(x - 1, y - 1, bw + 2, 18); g.lineWidth = 1; g.strokeStyle = col('--line'); }
      if (byCue[i]) { g.fillStyle = col('--bad'); g.fillRect(x, 22, Math.max(2, bw), 3); }
      bars.push([x, y, bw, i]);
    });
  }
  function pickBar(ev) {
    const r = $('tl').getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
    let best = -1, bd = 1e9;
    bars.forEach(([bx, by, bw, i]) => { if (y >= by - 4 && y <= by + 20) { const d = x < bx ? bx - x : x > bx + bw ? x - bx - bw : 0; if (d < bd && d < 8) { bd = d; best = i; } } });
    if (best >= 0) select(best, true);
  }
  function select(i, scroll) {
    sel = i; render();
    const tr = $('rows').children[i]; if (tr && scroll) tr.scrollIntoView({ block: 'nearest' });
  }

  // tools
  function readAnchors() {
    const n1 = parseInt($('a1n').value, 10), n2 = parseInt($('a2n').value, 10), t1 = S.parseTime($('a1t').value), t2 = S.parseTime($('a2t').value);
    if (!(n1 >= 1 && n1 <= cues.length && n2 >= 1 && n2 <= cues.length)) return { err: 'Cue numbers must be between 1 and ' + cues.length + '.' };
    if (t1 === null || t2 === null) return { err: 'Type the two times like 0:01:02.500 or 62.5.' };
    const a1 = cues[n1 - 1].start, a2 = cues[n2 - 1].start;
    if (a1 === a2) return { err: 'Pick two cues that start at different times.' };
    return { a1, b1: t1, a2, b2: t2 };
  }
  function syncInfo() {
    if (!cues.length) return;
    const a = readAnchors(), el = $('syncinfo');
    if (a.err) { el.textContent = ''; return; }
    const k = (a.b2 - a.b1) / (a.a2 - a.a1);
    el.textContent = 'Stretch ' + k.toFixed(5) + 'x, first anchor moves ' + ((a.b1 - a.a1) / 1000).toFixed(2) + 's.';
  }

  $('load').onclick = () => load($('paste').value, 'pasted');
  $('sample').onclick = () => { $('paste').value = sampleText(); load($('paste').value, 'sample'); };
  $('file').onchange = (e) => { const f = e.target.files[0]; if (f) readFile(f); };
  function readFile(f) {
    if (f.size > 8e6) { $('loadmsg').textContent = 'That file is over 8 MB, which is far too big for subtitles.'; $('loadmsg').className = 'msg err'; return; }
    const r = new FileReader(); r.onload = () => { $('paste').value = r.result; load(r.result, f.name.replace(/\.[^.]+$/, '')); }; r.readAsText(f);
  }
  const drop = $('drop');
  ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readFile(f); });

  $('rows').onclick = (e) => { const tr = e.target.closest('tr'); if (tr && tr.dataset.i !== undefined) select(Number(tr.dataset.i), false); };
  $('tl').onclick = pickBar;
  $('tl').onkeydown = (e) => { if (e.key === 'ArrowRight' && sel < cues.length - 1) { e.preventDefault(); select(sel + 1, true); } if (e.key === 'ArrowLeft' && sel > 0) { e.preventDefault(); select(sel - 1, true); } };
  const shiftBy = (d) => { const v = parseInt($('shiftms').value, 10); if (!Number.isFinite(v)) return msg('Type a number of milliseconds.', true); setCues(S.shift(cues, d * v), 'Shifted ' + (d < 0 ? 'earlier' : 'later') + ' by ' + v + ' ms.'); };
  $('earlier').onclick = () => shiftBy(-1); $('later').onclick = () => shiftBy(1);
  $('resync').onclick = () => { const a = readAnchors(); if (a.err) return msg(a.err, true); setCues(S.resync(cues, a.a1, a.b1, a.a2, a.b2), 'Stretched so the two anchors land on your times.'); };
  ['a1n', 'a2n', 'a1t', 'a2t'].forEach((id) => $(id).addEventListener('input', syncInfo));
  FPS.forEach((f) => { for (const id of ['fps1', 'fps2']) { const o = document.createElement('option'); o.value = f; o.textContent = f + ' fps'; $(id).appendChild(o); } });
  $('fps1').value = 23.976; $('fps2').value = 25;
  $('refps').onclick = () => { const a = Number($('fps1').value), b = Number($('fps2').value); if (a === b) return msg('Pick two different rates.', true); setCues(S.refps(cues, a, b), 'Converted from ' + a + ' to ' + b + ' fps.'); };
  $('fix').onclick = () => { const n = issues.length; setCues(S.fix(cues), 'Tidied. Problems before: ' + n + ', after: ' + S.lint(S.fix(cues)).length + '.'); };
  $('undo').onclick = () => { if (history.length) { cues = history.pop(); sel = Math.min(sel, cues.length - 1); render(); msg('Undone.'); } };
  $('useA1').onclick = () => { $('a1n').value = sel + 1; $('a1t').value = S.stamp(cues[sel].start, '.'); syncInfo(); };
  $('useA2').onclick = () => { $('a2n').value = sel + 1; $('a2t').value = S.stamp(cues[sel].start, '.'); syncInfo(); };
  function download(text, ext, mime) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name + '.' + ext;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  $('dlsrt').onclick = () => download(S.format(cues, 'srt'), 'srt', 'application/x-subrip');
  $('dlvtt').onclick = () => download(S.format(cues, 'vtt'), 'vtt', 'text/vtt');
  $('copy').onclick = () => { const t = S.format(cues, 'srt'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => msg('Copied.'), () => { $('paste').value = t; $('paste').select(); msg('Copying was blocked; the text is in the box above, ready to copy.', true); }); };
  window.addEventListener('resize', () => { if (cues.length) render(); });

  window.__subs = { cues: () => cues.map((c) => Object.assign({}, c)), issues: () => issues.slice(), selected: () => sel, format: () => fmt };
  window.__subsReady = true;
})();
