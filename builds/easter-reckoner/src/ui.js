(function () {
  'use strict';
  var E = EasterEngine, $ = function (id) { return document.getElementById(id); };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function num(id) { var v = $(id).value.trim(); return v === '' ? NaN : Number(v); }
  function wd(o) { return DAYS[E.weekday(E.gregToJdn(o.y, o.m, o.d))]; }
  function full(o) { return wd(o) + ' ' + E.fmt(o); }
  function pct(n, t) { return (100 * n / t).toFixed(n / t < 0.01 ? 2 : 1) + '%'; }
  function weeks(g) { var w = Math.abs(g) / 7; return w + (w === 1 ? ' week' : ' weeks'); }

  function showYear(y) {
    $('yerr').textContent = '';
    try { E.checkYear(y); } catch (e) { $('yerr').textContent = e.message; $('result').innerHTML = ''; $('strip').innerHTML = ''; $('feasts').innerHTML = ''; return; }
    $('year').value = y; history.replaceState(null, '', '#y=' + y);
    var e = E.easter(y), gap = e.gap;
    var gaptxt = e.sameDay ? '<b>Both churches keep Easter on the same day this year.</b>' : (gap > 0 ? 'The Orthodox Easter is <b>' + weeks(gap) + ' later</b>.' : 'The Orthodox Easter is <b>' + weeks(gap) + ' earlier</b>. (This only happens in the early centuries.)');
    var h = '<div class="two"><div><span class="tag tw">Western (Gregorian rules)</span><p class="big">' + esc(full(e.western.date)) + '</p><p class="small mute">Paschal full moon: ' + esc(full(e.western.fullMoon)) + '</p></div>' +
      '<div><span class="tag to">Orthodox (Julian rules)</span><p class="big">' + esc(full(e.orthodox.date)) + '</p><p class="small mute">Julian calendar date: ' + esc(E.fmt(e.orthodox.julianDate)) + ' &middot; paschal full moon ' + esc(E.fmt(e.orthodox.fullMoon)) + ' (Julian), ' + esc(E.fmt(e.orthodox.fullMoonGregorian)) + ' (Gregorian)</p></div></div>' +
      '<p>' + gaptxt + ' Golden number ' + e.goldenNumber + ' (the year\u2019s place in the 19-year moon cycle).</p>';
    if (e.proleptic) h += '<p class="warn">Before 1583 the Gregorian rules did not exist. The Western date shown is what they would give, not what anyone kept.</p>';
    $('result').innerHTML = h;
    strip(e); feastTable(y);
  }

  function strip(e) {
    var start = Math.min(e.western.fullMoon.m === 3 ? E.gregToJdn(e.western.fullMoon.y, 3, 20) : E.gregToJdn(e.year, 3, 20), E.gregToJdn(e.year, 3, 20));
    var end = E.gregToJdn(e.year, 3, 20) + 50, n = end - start + 1;
    var wm = E.gregToJdn(e.western.fullMoon.y, e.western.fullMoon.m, e.western.fullMoon.d), om = E.gregToJdn(e.orthodox.fullMoonGregorian.y, e.orthodox.fullMoonGregorian.m, e.orthodox.fullMoonGregorian.d);
    var h = '<div class="strip" style="--n:' + 17 + '" role="list">';
    for (var j = start; j <= end; j++) {
      var g = E.jdnToGreg(j), cls = 'cell' + (E.weekday(j) === 0 ? ' sun' : '') + (j === e.western.jdn ? ' w' : '') + (j === e.orthodox.jdn ? ' o' : '') + (g.m === 3 && g.d === 21 ? ' eq' : '');
      var lab = (j === e.western.jdn ? 'Western Easter ' : '') + (j === e.orthodox.jdn ? 'Orthodox Easter ' : '') + (j === wm ? 'Western full moon ' : '') + (j === om ? 'Orthodox full moon ' : '') + (g.m === 3 && g.d === 21 ? 'equinox date ' : '');
      h += '<div class="' + cls + '" role="listitem" aria-label="' + esc(DAYS[E.weekday(j)] + ' ' + g.d + ' ' + E.MONTHS[g.m - 1] + ' ' + lab) + '"><b>' + g.d + '</b>' + (g.d === 1 || j === start ? E.MONTHS[g.m - 1].slice(0, 3) : DAYS[E.weekday(j)]) +
        '<span class="m">' + (j === wm || j === om ? '\u263E' : '&nbsp;') + '</span><span class="t">' + (j === e.western.jdn ? 'W' : '') + (j === e.orthodox.jdn ? 'O' : '') + (g.m === 3 && g.d === 21 ? '=' : '') + '</span></div>';
    }
    $('strip').innerHTML = h + '</div><p class="small mute">The = marks 21 March, the church\u2019s fixed date for the spring equinox.</p>';
  }

  function feastTable(y) {
    var a = E.feasts(y, 'western'), b = E.feasts(y, 'orthodox'), h = '<table><thead><tr><th>Feast</th><th>Western</th><th>Orthodox</th></tr></thead><tbody>';
    for (var i = 0; i < a.length; i++) h += '<tr><td>' + esc(a[i].name) + ' <span class="small mute">(' + (a[i].offset > 0 ? '+' : '') + a[i].offset + ' d)</span></td><td>' + esc(full(a[i].date)) + '</td><td>' + esc(full(b[i].date)) + '</td></tr>';
    $('feasts').innerHTML = h + '</tbody></table><p class="small mute">The Orthodox churches count their Lent from Clean Monday, so their Ash Wednesday row is only the same distance, not a feast they keep.</p>';
  }

  function histogram(r, title) {
    var max = Math.max.apply(null, r.counts), W = 700, H = 190, bw = W / E.SLOTS, h = '<svg viewBox="0 0 ' + W + ' ' + (H + 34) + '" width="100%" role="img" aria-label="' + esc(title) + '">';
    r.counts.forEach(function (c, i) {
      var bh = max ? Math.round(c / max * H) : 0, x = i * bw;
      h += '<rect class="bar ' + (r.church === 'orthodox' ? 'o' : '') + '" x="' + (x + 1).toFixed(1) + '" y="' + (H - bh) + '" width="' + (bw - 2).toFixed(1) + '" height="' + bh + '"><title>' + E.slotName(i) + ': ' + c.toLocaleString('en-GB') + ' (' + pct(c, r.years) + ')</title></rect>';
      if (i % 4 === 0 || i === 34) h += '<text x="' + (i === 0 ? x : i === 34 ? x + bw : x + bw / 2).toFixed(1) + '" y="' + (H + 14) + '" text-anchor="' + (i === 0 ? 'start' : i === 34 ? 'end' : 'middle') + '">' + E.slotName(i).replace(' March', ' Mar').replace(' April', ' Apr') + '</text>';
    });
    return h + '</svg>';
  }
  function distView(r) {
    var top = 0, low = 0; r.counts.forEach(function (c, i) { if (c > r.counts[top]) top = i; if (c < r.counts[low] || (r.counts[low] === 0 && c > 0 && false)) low = i; });
    var cal = r.church === 'orthodox' ? ' (Julian dates)' : '';
    var never = r.counts.map(function (c, i) { return c === 0 ? E.slotName(i) : null; }).filter(Boolean);
    var s = histogram(r, 'Number of years Easter falls on each date') + '<p><b>' + r.years.toLocaleString('en-GB') + ' years.</b> Most common: <b>' + E.slotName(top) + cal + '</b>, ' + r.counts[top].toLocaleString('en-GB') + ' times (' + pct(r.counts[top], r.years) + '). ' +
      (never.length ? 'Never in this range: ' + never.length + ' of 35 dates' + (never.length <= 8 ? ' (' + never.join(', ') + ')' : '') + '.' : 'Every one of the 35 dates comes up at least once.') + '</p>';
    s += '<details><summary>Table of counts</summary><table><thead><tr><th>Date</th><th>Years</th><th>Share</th></tr></thead><tbody>' + r.counts.map(function (c, i) { return '<tr><td>' + E.slotName(i) + '</td><td>' + c.toLocaleString('en-GB') + '</td><td>' + pct(c, r.years) + '</td></tr>'; }).join('') + '</tbody></table></details>';
    $('dist').innerHTML = s;
  }
  function runDist() {
    $('derr').textContent = '';
    try { distView(E.distribution(num('df'), num('dt'), $('dc').value)); } catch (e) { $('derr').textContent = e.message; $('dist').innerHTML = ''; }
  }
  function runCoin() {
    $('cerr').textContent = '';
    try {
      var f = num('cf'), t = num('ct'), c = E.coincidence(f, t), g = Object.keys(c.gaps).map(Number).sort(function (a, b) { return a - b; });
      $('coin').innerHTML = '<p>Same day in <b>' + c.same.length + ' of ' + c.years.toLocaleString('en-GB') + ' years</b> (' + pct(c.same.length, c.years) + ').</p>' +
        '<table><thead><tr><th>Orthodox is</th><th>Years</th></tr></thead><tbody>' + g.map(function (k) { return '<tr><td>' + (k === 0 ? 'on the same day' : weeks(k) + (k > 0 ? ' later' : ' earlier')) + '</td><td>' + c.gaps[k] + '</td></tr>'; }).join('') + '</tbody></table>' +
        (c.same.length ? '<details><summary>The years they agree</summary><p>' + c.same.join(', ') + '</p></details>' : '');
    } catch (e) { $('cerr').textContent = e.message; $('coin').innerHTML = ''; }
  }
  function runFind() {
    $('ferr').textContent = '';
    try {
      var ys = E.findDate(Number($('fm').value), num('fd'), num('ff'), num('ft'), $('fc').value), d = num('fd') + ' ' + E.MONTHS[Number($('fm').value) - 1];
      $('found').innerHTML = ys.length ? '<p>Easter is on <b>' + esc(d) + '</b> in <b>' + ys.length + '</b> year' + (ys.length === 1 ? '' : 's') + ': ' + ys.slice(0, 60).map(function (y) { return '<a href="#y=' + y + '" data-y="' + y + '">' + y + '</a>'; }).join(', ') + (ys.length > 60 ? ' and ' + (ys.length - 60) + ' more' : '') + '.</p>' : '<p>No year in that range has Easter on ' + esc(d) + ($('fc').value === 'orthodox' ? ' (Gregorian date).' : '.') + '</p>';
    } catch (e) { $('ferr').textContent = e.message; $('found').innerHTML = ''; }
  }

  E.MONTHS.forEach(function (m, i) { var o = document.createElement('option'); o.value = i + 1; o.textContent = m; $('fm').appendChild(o); }); $('fm').value = '3';
  $('year').addEventListener('input', function () { showYear(num('year')); });
  $('prev').onclick = function () { var y = num('year'); showYear(isFinite(y) ? y - 1 : 2026); };
  $('next').onclick = function () { var y = num('year'); showYear(isFinite(y) ? y + 1 : 2026); };
  document.addEventListener('click', function (ev) { var t = ev.target.closest && ev.target.closest('[data-y]'); if (t) { ev.preventDefault(); showYear(Number(t.dataset.y)); window.scrollTo(0, 0); } });
  $('dgo').onclick = runDist; $('cgo').onclick = runCoin; $('fgo').onclick = runFind;
  $('dc').onchange = function () { if ($('dc').value === 'orthodox') { $('df').value = 1; $('dt').value = 532; } else { $('df').value = 1583; $('dt').value = 2582; } runDist(); };
  $('dcyc').onclick = function () {
    $('derr').textContent = ''; var c = $('dc').value;
    $('dist').innerHTML = '<p class="mute">Counting ' + (c === 'western' ? '5,700,000' : '532') + ' years\u2026</p>';
    setTimeout(function () { distView(E.cycleCounts(c)); $('df').value = 1; $('dt').value = c === 'western' ? E.GREG_CYCLE : E.JUL_CYCLE; }, 20);
  };
  var m = /y=(\d+)/.exec(location.hash); showYear(m ? Number(m[1]) : 2026); runDist(); runCoin(); runFind();
})();
