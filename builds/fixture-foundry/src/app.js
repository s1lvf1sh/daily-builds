import * as E from './engine.js';

const $ = (id) => document.getElementById(id);
const DEFAULT = ['Reds', 'Blues', 'Greens', 'Golds', 'Violets', 'Oranges'];
let state = { mode: 'rr', double: false, seed: 1, names: DEFAULT.slice() };

const h = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function readNames() {
  const names = E.cleanNames($('names').value);
  return names;
}
function limits() { return state.mode === 'rr' ? [2, E.MAX_TEAMS] : [2, 64]; }

function render() {
  const [lo, hi] = limits();
  const names = state.names;
  $('m-rr').setAttribute('aria-pressed', state.mode === 'rr');
  $('m-ko').setAttribute('aria-pressed', state.mode === 'ko');
  $('dbl-row').hidden = state.mode !== 'rr';
  $('dbl').checked = state.double;
  $('shuffle').textContent = state.mode === 'ko' ? 'Shuffle seeds' : 'Shuffle order';
  const out = $('out'), msg = $('msg');
  if (names.length < lo || names.length > hi) {
    out.innerHTML = `<p>Need between ${lo} and ${hi} teams (you have ${names.length}).</p>`; msg.textContent = ''; return;
  }
  msg.textContent = '';
  if (state.mode === 'rr') {
    const s = state.double ? E.doubleRoundRobin(names.length) : E.roundRobin(names.length);
    const v = E.venueStrings(s), br = E.totalBreaks(s), n = names.length;
    const games = s.rounds.reduce((a, r) => a + r.length, 0);
    const best = n % 2 === 0 && !state.double ? ` (the fewest possible for ${n} teams is ${E.minBreaksEven(n)})` : '';
    let html = `<div class="stat"><span><b>${s.rounds.length}</b> rounds</span><span><b>${games}</b> games</span><span><b>${br}</b> home/away breaks${best}</span></div>`;
    html += '<div class="rounds">' + s.rounds.map((g, r) => `<div class="round"><h3>Round ${r + 1}</h3>` +
      g.map(([a, b]) => `<div class="g"><span class="h">${h(names[a])}</span><span>v ${h(names[b])}</span></div>`).join('') +
      (s.byes[r] >= 0 ? `<div class="g bye"><span>${h(names[s.byes[r]])}</span><span>rests</span></div>` : '') + '</div>').join('') + '</div>';
    html += '<h2 style="font-size:1rem;margin:16px 0 4px">Each team’s season</h2><table class="teams"><thead><tr><th>Team</th><th>Home / Away by round</th><th>Breaks</th></tr></thead><tbody>' +
      v.map((row, t) => {
        const cells = [...row].map((c, i) => `<span class="${c === '-' ? 'x' : c}${i && c !== '-' && c === row[i - 1] ? ' b' : ''}">${c}</span>`).join('');
        return `<tr><td>${h(names[t])}</td><td class="venue">${cells}</td><td>${E.breaksOf(row)}</td></tr>`;
      }).join('') + '</tbody></table>';
    html += `<p class="note">H = home, A = away, - = rest. A break is two home games or two away games in a row (underlined).${state.double ? ' In a home-and-away list the second half repeats the first with venues swapped, so a break can fall where the halves meet.' : ''}</p>`;
    out.innerHTML = html;
  } else {
    const b = E.bracket(names.length);
    const nm = (s) => (s === null ? '<div class="bye">bye</div>' : `<div>${s} ${h(names[s - 1])}</div>`);
    const col = (title, inner) => `<div class="col"><h3>${title}</h3><div class="ms">${inner}</div></div>`;
    let cols = col('Round 1', b.matches.map((m) => `<div class="m">${nm(m[0])}${nm(m[1])}</div>`).join(''));
    for (let r = 2; r <= b.rounds; r++) {
      const teams = b.size / 2 ** (r - 1);
      const name = teams === 2 ? 'Final' : teams === 4 ? 'Semi-finals' : teams === 8 ? 'Quarter-finals' : `Round ${r}`;
      cols += col(name, Array.from({ length: teams / 2 }, () => '<div class="m"><div>&nbsp;</div><div>&nbsp;</div></div>').join(''));
    }
    out.innerHTML = `<div class="stat"><span><b>${b.size}</b>-slot bracket</span><span><b>${b.played}</b> first-round games</span><span><b>${b.byes.length}</b> byes (to seeds ${b.byes.length ? '1' + (b.byes.length > 1 ? '–' + b.byes.length : '') : '—'})</span></div><div class="bracket">${cols}</div>` +
      '<p class="note">Seed 1 meets seed 2 only in the final; every first-round pair adds up to ' + (b.size + 1) + '. Byes go to the top seeds.</p>';
  }
}

function syncText() { $('names').value = state.names.join('\n'); }
function setNames(names) { state.names = names; syncText(); render(); }

$('names').addEventListener('input', () => { state.names = readNames(); render(); });
$('m-rr').onclick = () => { state.mode = 'rr'; render(); };
$('m-ko').onclick = () => { state.mode = 'ko'; render(); };
$('dbl').onchange = (e) => { state.double = e.target.checked; render(); };
$('shuffle').onclick = () => { state.seed = (state.seed * 1103515245 + 12345) >>> 0; setNames(E.shuffled(state.names, state.seed)); };
$('more').onclick = () => { const [, hi] = limits(); if (state.names.length < hi) setNames([...state.names, `Team ${state.names.length + 1}`]); };
$('fewer').onclick = () => { if (state.names.length > 2) setNames(state.names.slice(0, -1)); };
$('print').onclick = () => window.print();
$('link').onclick = async () => {
  const url = location.href.split('#')[0] + '#' + E.encode(state);
  history.replaceState(null, '', '#' + E.encode(state));
  try { await navigator.clipboard.writeText(url); $('msg').textContent = 'Link copied. It holds your teams and options.'; }
  catch (e) { $('msg').textContent = 'Copy the address bar: the link is already in it.'; }
};
$('csv').onclick = () => {
  const names = state.names;
  let text;
  if (state.mode === 'rr') { if (names.length < 2 || names.length > E.MAX_TEAMS) return; text = E.toCsv(state.double ? E.doubleRoundRobin(names.length) : E.roundRobin(names.length), names); }
  else { if (names.length < 2 || names.length > 64) return; const b = E.bracket(names.length); const rows = ['Match,Seed A,Team A,Seed B,Team B']; b.matches.forEach((m, i) => rows.push([i + 1, m[0] ?? '', m[0] ? names[m[0] - 1] : 'bye', m[1] ?? '', m[1] ? names[m[1] - 1] : 'bye'].map(E.csvCell).join(','))); text = rows.join('\r\n') + '\r\n'; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = state.mode === 'rr' ? 'fixtures.csv' : 'bracket.csv'; document.body.appendChild(a); a.click(); a.remove();
};

const d = E.decode(location.hash);
if (d) state = d;
syncText(); render();
