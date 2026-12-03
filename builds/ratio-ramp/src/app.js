import * as E from './engine.js';

const DEFAULTS = [
  { name: 'brand', hue: 262, chroma: 0.16 },
  { name: 'accent', hue: 32, chroma: 0.15 },
  { name: 'neutral', hue: 90, chroma: 0.015 },
];
const $ = (id) => document.getElementById(id);
let ramps = E.decodeState(new URLSearchParams(location.hash.slice(1)).get('r')) || DEFAULTS.map((r) => ({ ...r }));
let ref = null; // {ramp, step}
let fmt = 'css';
let cache = [];

function say(t) { $('msg').textContent = t; }
function save() { try { history.replaceState(null, '', '#r=' + E.encodeState(ramps)); } catch { /* file: or sandbox */ } }
const inkFor = (rgb) => (E.contrast(rgb, [255, 255, 255]) >= E.contrast(rgb, [0, 0, 0]) ? '#fff' : '#000');

function renderRamps() {
  cache = ramps.map((r) => E.makeRamp(r));
  const box = $('ramps');
  box.textContent = '';
  ramps.forEach((r, ri) => {
    const wrap = document.createElement('div');
    wrap.className = 'card ramp';
    const head = document.createElement('div');
    head.className = 'ramphead';
    const name = Object.assign(document.createElement('input'), { type: 'text', value: r.name, maxLength: 16 });
    name.setAttribute('aria-label', `Ramp ${ri + 1} name`);
    name.addEventListener('change', () => { r.name = name.value.replace(/[^a-z0-9-]/gi, '') || 'ramp'; name.value = r.name; save(); renderOut(); });
    const slider = (label, key, min, max, step, fmtv) => {
      const l = document.createElement('label');
      const inp = Object.assign(document.createElement('input'), { type: 'range', min, max, step, value: r[key] });
      if (key === 'hue') inp.className = 'hue';
      inp.setAttribute('aria-label', `${r.name} ${label}`);
      const val = document.createElement('span');
      val.textContent = fmtv(r[key]);
      inp.addEventListener('input', () => { r[key] = Number(inp.value); val.textContent = fmtv(r[key]); update(); });
      l.append(label + ' ', inp, val);
      return l;
    };
    const rm = Object.assign(document.createElement('button'), { textContent: 'Remove' });
    rm.disabled = ramps.length < 2;
    rm.addEventListener('click', () => { ramps.splice(ri, 1); if (ref && ref.ramp >= ramps.length) ref = null; save(); renderAll(); });
    head.append(name, slider('hue', 'hue', 0, 360, 1, (v) => Math.round(v) + '°'), slider('chroma', 'chroma', 0, 0.35, 0.005, (v) => v.toFixed(3)), rm);
    wrap.append(head);
    const lad = document.createElement('div');
    lad.className = 'ladder';
    lad.dataset.ramp = ri;
    cache[ri].forEach((s) => {
      const b = document.createElement('button');
      b.className = 'sw';
      b.dataset.step = s.step;
      b.style.background = s.hex;
      b.style.color = inkFor(s.rgb);
      b.innerHTML = '<b></b><span class="badge"></span><span class="con"></span><span class="hex"></span>';
      b.querySelector('b').textContent = s.step;
      b.querySelector('.hex').textContent = s.hex;
      b.addEventListener('click', () => { ref = { ramp: ri, step: s.step }; paintRefs(); });
      lad.append(b);
    });
    wrap.append(lad);
    box.append(wrap);
  });
  paintRefs();
}

function paintRefs() {
  document.querySelectorAll('.ladder').forEach((lad) => {
    const ri = Number(lad.dataset.ramp);
    lad.querySelectorAll('.sw').forEach((b) => {
      const s = cache[ri][Number(b.dataset.step)];
      const isRef = ref && ref.ramp === ri && ref.step === s.step;
      b.classList.toggle('ref', !!isRef);
      b.setAttribute('aria-label', `${ramps[ri].name} step ${s.step}, ${s.hex}`);
      const badge = b.querySelector('.badge'), con = b.querySelector('.con');
      if (!ref) { badge.textContent = ''; con.textContent = ''; return; }
      const R = cache[ref.ramp][ref.step];
      if (isRef) { badge.textContent = 'ref'; con.textContent = ''; return; }
      const c = E.contrast(s.rgb, R.rgb), lv = E.levels(c);
      badge.textContent = lv.aaa ? 'AAA' : lv.aa ? 'AA' : lv.ui ? '3:1' : '·';
      con.textContent = c.toFixed(2);
      b.setAttribute('aria-label', `${ramps[ri].name} step ${s.step}, contrast ${c.toFixed(2)} to the reference, ${badge.textContent}`);
    });
  });
}

function renderRule() {
  const tb = $('rule').querySelector('tbody');
  tb.textContent = '';
  [[1, 'Faint dividers, not for meaning'], [2, 'Subtle fills and hover states'], [3, 'Below 3:1: decoration only'], [4, 'Icons, borders, large text (3:1)'], [5, 'Body text (AA, 4.5:1)'], [6, 'Small text with margin'], [7, 'Enhanced text (AAA, 7:1)'], [10, 'Black on white']].forEach(([d, use]) => {
    const tr = document.createElement('tr');
    [d, E.designContrast(d).toFixed(2) + ':1', use].forEach((t) => { const td = document.createElement('td'); td.textContent = t; tr.append(td); });
    tb.append(tr);
  });
}

function renderPreview() {
  const dark = $('dark').checked;
  const bi = 0, ni = ramps.length - 1;
  const at = (ri, k) => cache[ri][dark ? 10 - k : k];
  const N = (k) => at(ni, k), B = (k) => at(bi, k);
  const css = (s) => s.hex;
  const el = $('preview');
  el.style.background = css(N(0));
  el.style.color = css(N(9));
  el.textContent = '';
  const card = document.createElement('div');
  card.className = 'pc';
  card.style.background = css(N(1)); card.style.border = '1px solid ' + css(N(4));
  const h = document.createElement('div'); h.style.fontWeight = '700'; h.style.fontSize = '1.2rem'; h.textContent = 'Ramp Cafe: order ahead'; h.style.color = css(N(10));
  const p = document.createElement('div'); p.textContent = 'Muted text uses neutral step 5, five steps from the page.'; p.style.color = css(N(6));
  const btn = document.createElement('span'); btn.className = 'btn'; btn.textContent = 'Reserve a table'; btn.style.background = css(B(6)); btn.style.color = css(N(0));
  const link = document.createElement('div'); link.textContent = 'Link in brand step 7'; link.style.color = css(B(7)); link.style.textDecoration = 'underline';
  card.append(h, p, btn, link);
  el.append(card);
  const pairs = [
    ['Heading (neutral 10 on 1)', N(10), N(1)], ['Body (neutral 9 on 0)', N(9), N(0)], ['Muted (neutral 6 on 1)', N(6), N(1)],
    ['Button text (neutral 0 on brand 6)', N(0), B(6)], ['Link (brand 7 on 1)', B(7), N(1)], ['Card border (neutral 4 on 0)', N(4), N(0)],
  ];
  $('pairs').textContent = 'Measured from the hex values: ' + pairs.map(([n, a, b]) => `${n} ${E.contrast(a.rgb, b.rgb).toFixed(2)}`).join(' · ');
}

function renderOut() {
  const fmts = {
    css: () => ':root {\n' + ramps.map((r, i) => E.cssVars(r.name, cache[i])).join('\n') + '\n}',
    json: () => JSON.stringify(Object.fromEntries(ramps.map((r, i) => [r.name, cache[i].map((s) => s.hex)])), null, 2),
    hex: () => ramps.map((r, i) => r.name + ': ' + cache[i].map((s) => s.hex).join(' ')).join('\n'),
  };
  $('out').value = fmts[fmt]();
  document.querySelectorAll('[data-fmt]').forEach((b) => b.classList.toggle('primary', b.dataset.fmt === fmt));
}

function update() { // slider moved: rebuild swatches in place
  cache = ramps.map((r) => E.makeRamp(r));
  document.querySelectorAll('.ladder').forEach((lad) => {
    const ri = Number(lad.dataset.ramp);
    lad.querySelectorAll('.sw').forEach((b) => {
      const s = cache[ri][Number(b.dataset.step)];
      b.style.background = s.hex; b.style.color = inkFor(s.rgb); b.querySelector('.hex').textContent = s.hex;
    });
  });
  paintRefs(); renderPreview(); renderOut(); save();
}
function renderAll() { renderRamps(); renderPreview(); renderOut(); }

$('add').addEventListener('click', () => {
  if (ramps.length >= 6) { say('Six ramps is the limit.'); return; }
  ramps.splice(ramps.length - 1, 0, { name: 'ramp' + (ramps.length + 1), hue: (ramps.length * 67) % 360, chroma: 0.14 });
  save(); renderAll();
});
$('dark').addEventListener('change', renderPreview);
$('share').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(location.href); say('Link copied.'); } catch { say('Copy the address bar: it holds your ramps.'); }
});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('out').value); say('Copied.'); } catch { $('out').select(); say('Press copy on the selected text.'); }
});
document.querySelectorAll('[data-fmt]').forEach((b) => b.addEventListener('click', () => { fmt = b.dataset.fmt; renderOut(); }));
$('usebrand').addEventListener('click', () => {
  const rgb = E.parseHex($('brandhex').value);
  if (!rgb) { $('brandout').textContent = 'Enter a hex colour like #1d6fe0.'; return; }
  const lch = E.rgb8ToOklch(rgb);
  ramps[0] = { name: ramps[0].name, hue: Math.round(lch.h), chroma: Math.min(0.35, Math.round(lch.C * 200) / 200) };
  const st = E.stepOf(rgb), near = Math.round(st);
  const on = E.makeRamp(ramps[0])[near];
  $('brandout').textContent = `Your colour sits at step ${st.toFixed(1)} (hue ${Math.round(lch.h)}°). Nearest step ${near} is ${on.hex}, ${E.contrast(rgb, on.rgb).toFixed(2)}:1 from yours, so it will not match exactly; luminance is what the ladder fixes.`;
  save(); renderAll();
});

renderRule();
renderAll();
window.__ratioRamp = { get ramps() { return ramps; }, get cache() { return cache; }, E };
