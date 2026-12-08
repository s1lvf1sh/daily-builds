import { analyze } from './engine.js';
const $ = (id) => document.getElementById(id);
const EX = [
  ['Pendulum g', 'L = 0.500 ± 0.002   # length in m\nT = 1.42 ± 0.01     # period in s', 'g = 4*pi^2*L/T^2'],
  ['Resistance', 'V = 5.02 ± 0.05\nI = 0.251 ± 0.004', 'R = V/I'],
  ['Density of a ball', 'm = 12.5(3)    # g\nr = 1.20 ± 2%  # cm', 'rho = m/(4/3*pi*r^3)'],
  ['Thin lens', 'u = 30.0 ± 0.5\nv = 60.0 ± 1.0', 'f = 1/(1/u + 1/v)'],
  ['Repeat readings', 'T = [20.1, 20.3, 19.9, 20.2, 20.0]\nT0 = 15.0 ± 0.2', 'dT = T - T0'],
  ['Very nonlinear', 'x = 1.0 ± 0.4', 'y = 1/x'],
];
let timer = 0;
function setText(el, t) { el.textContent = t; }
function msg(kind, text) { const d = document.createElement('div'); d.className = 'msg ' + kind; d.textContent = text; return d; }
function sciPlain(x) { if (x === 0) return '0'; const a = Math.abs(x); return (a >= 1e5 || a < 1e-3) ? x.toExponential(3) : String(Number(x.toPrecision(4))); }
function render() {
  const r = analyze($('vars').value, $('expr').value, { sf: $('two').checked ? 2 : 0, seed: 1 });
  window.__result = r;
  const msgs = $('msgs'); msgs.textContent = '';
  const tbody = document.querySelector('#budget tbody'); tbody.textContent = '';
  if (r.error) {
    setText($('answer'), '—'); msgs.append(msg('bad', r.error));
    $('budgetCard').hidden = true; $('simCard').hidden = true; return;
  }
  $('budgetCard').hidden = false;
  const label = r.name ? r.name + ' = ' : '';
  setText($('answer'), label + r.fmt.text);
  if (!(r.sigma > 0)) msgs.append(msg('warn', 'None of the measurements used has an uncertainty, so there is nothing to propagate. Add ± to at least one.'));
  const top = r.terms[0];
  for (const t of r.terms) {
    const tr = document.createElement('tr');
    const cells = [t.name + (t.kind === 'readings' ? ` (${t.n} readings)` : ''), `${sciPlain(t.value)} ± ${sciPlain(t.unc)}`, `±${sciPlain(Math.abs(t.partial) * t.unc)}`];
    cells.forEach((c) => { const td = document.createElement('td'); td.textContent = c; tr.append(td); });
    const td = document.createElement('td'); const bar = document.createElement('div'); bar.className = 'bar'; const i = document.createElement('i'); i.style.width = (t.share * 100).toFixed(1) + '%'; bar.append(i);
    const pct = document.createElement('span'); pct.textContent = (t.share * 100).toFixed(t.share < 0.1 && t.share > 0 ? 1 : 0) + '%';
    td.append(bar, pct); tr.append(td); tbody.append(tr);
  }
  if (r.halving && r.sigma > 0) {
    setText($('halve'), `Halve the uncertainty of ${top.name} and the answer's ± falls by ${(r.halving.gain * 100).toFixed(0)}%. ${r.terms.length > 1 ? 'Halving any of the others would do less.' : ''}` + (r.terms.length > 1 && r.terms[0].share > 0.7 ? ` (${top.name} supplies ${(top.share * 100).toFixed(0)}% of the variance.)` : ''));
  } else setText($('halve'), '');
  const sc = $('simCard');
  if (r.sim) {
    sc.hidden = false; drawHist(r);
    const c = r.check;
    setText($('simnote'), `Simulation: mean ${sciPlain(r.sim.mean)}, spread ${sciPlain(r.sim.sd)}. Formula: ${sciPlain(r.value)} ± ${sciPlain(r.sigma)}. The spreads differ by ${Math.abs((c.ratio - 1) * 100).toFixed(1)}%.`);
    if (c.nonlinear) msgs.append(msg('warn', `The formula curves too much over these uncertainties for the simple rule to be trusted: the simulated answers have spread ${sciPlain(r.sim.sd)} and mean ${sciPlain(r.sim.mean)}, against ${sciPlain(r.sigma)} and ${sciPlain(r.value)} from the rule. Use the simulation, or measure more precisely.`));
    else msgs.append(msg('ok', 'The simulation agrees with the formula’s ± (within 8% on the spread), so the simple rule is safe here.'));
  } else sc.hidden = true;
}
function drawHist(r) {
  const cv = $('hist'), g = cv.getContext('2d'), W = cv.width, H = cv.height, css = getComputedStyle(document.documentElement);
  g.clearRect(0, 0, W, H);
  const s = r.sim.samples, lo = Math.min(r.value - 4 * r.sigma, Math.max(r.sim.mean - 4 * r.sim.sd, Math.min(...s))), hi = Math.max(r.value + 4 * r.sigma, Math.min(r.sim.mean + 4 * r.sim.sd, Math.max(...s)));
  const nb = 60, bins = new Array(nb).fill(0), w = (hi - lo) / nb;
  for (const x of s) { const b = Math.floor((x - lo) / w); if (b >= 0 && b < nb) bins[b]++; }
  const dens = (x) => Math.exp(-0.5 * ((x - r.value) / r.sigma) ** 2) / (r.sigma * Math.sqrt(2 * Math.PI));
  const ymax = Math.max(Math.max(...bins) / (s.length * w), dens(r.value)) * 1.1, X = (x) => (x - lo) / (hi - lo) * (W - 20) + 10, Y = (d) => H - 24 - d / ymax * (H - 36);
  g.fillStyle = css.getPropertyValue('--bar2').trim();
  bins.forEach((c, i) => { const d = c / (s.length * w); g.fillRect(X(lo + i * w) + 0.5, Y(d), (W - 20) / nb - 1, H - 24 - Y(d)); });
  g.strokeStyle = css.getPropertyValue('--acc').trim(); g.lineWidth = 2.5; g.beginPath();
  for (let i = 0; i <= 200; i++) { const x = lo + (hi - lo) * i / 200; i ? g.lineTo(X(x), Y(dens(x))) : g.moveTo(X(x), Y(dens(x))); }
  g.stroke();
  g.fillStyle = css.getPropertyValue('--mute').trim(); g.font = '15px system-ui,sans-serif'; g.textAlign = 'center';
  [lo, r.value, hi].forEach((x, i) => g.fillText(sciPlain(x), Math.min(W - 30, Math.max(30, X(x))), H - 6));
  g.textAlign = 'left'; g.fillText('bars: simulated answers   line: the ± from the formula', 12, 16);
}
function schedule() { clearTimeout(timer); timer = setTimeout(render, 120); }
function load(v, e) { $('vars').value = v; $('expr').value = e; render(); }
function fromHash() {
  try { const p = new URLSearchParams(location.hash.slice(1)); if (p.has('v') && p.has('f')) { load(p.get('v'), p.get('f')); return true; } } catch (e) { /* ignore */ }
  return false;
}
EX.forEach(([name, v, f]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = () => load(v, f); $('examples').append(b); });
$('vars').addEventListener('input', schedule); $('expr').addEventListener('input', schedule); $('two').addEventListener('change', render);
$('copy').onclick = async () => { const r = window.__result; if (r && !r.error) { try { await navigator.clipboard.writeText((r.name ? r.name + ' = ' : '') + r.fmt.text); setText($('copy'), 'Copied'); setTimeout(() => setText($('copy'), 'Copy result'), 1200); } catch (e) { setText($('copy'), 'Copy failed'); } } };
$('share').onclick = async () => { const p = new URLSearchParams({ v: $('vars').value, f: $('expr').value }); history.replaceState(null, '', '#' + p.toString()); try { await navigator.clipboard.writeText(location.href); setText($('share'), 'Link copied'); } catch (e) { setText($('share'), 'Link is in the address bar'); } setTimeout(() => setText($('share'), 'Copy link'), 1500); };
if (!fromHash()) load(EX[0][1], EX[0][2]);
