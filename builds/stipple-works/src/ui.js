import * as S from './stipple.js';

const $ = (id) => document.getElementById(id);
const MAXSIDE = 220, SHOW = 3; // the drawing is shown at 3x the working size
const st = { w: 0, h: 0, luma: null, wt: null, pts: [], energy: null, steps: 0, running: false, raf: 0, name: '' };

function setPicture(luma, w, h, name) {
  st.luma = luma; st.w = w; st.h = h; st.name = name;
  scatter();
}
function weights() { st.wt = S.weightsFromLuma(st.luma, { gamma: +$('gamma').value, invert: $('invert').checked }); }
function scatter() {
  stop();
  weights();
  st.pts = S.initialPoints(st.wt, st.w, st.h, +$('n').value, +$('seed').value);
  st.energy = null; st.steps = 0;
  draw();
}
function stepOnce() {
  const r = S.lloydStep(st.pts, st.wt, st.w, st.h);
  st.pts = r.points; st.energy = r.energy; st.steps++; st.moved = r.moved;
  draw();
}
function stop() { st.running = false; cancelAnimationFrame(st.raf); $('run').textContent = 'Relax'; }
function loop() {
  if (!st.running) return;
  stepOnce();
  if (st.moved < 0.02 || st.steps >= 300) { stop(); return; }
  st.raf = requestAnimationFrame(loop);
}
function style() { return { paper: $('paper').value, ink: $('ink').value }; }
function radii() { return S.radii(st.pts, st.wt, st.w, st.h, { size: +$('size').value, mode: $('tone').checked ? 'tone' : 'fixed' }); }

function render(cv, scale) {
  const { paper, ink } = style();
  cv.width = st.w * scale; cv.height = st.h * scale;
  const c = cv.getContext('2d');
  c.fillStyle = paper; c.fillRect(0, 0, cv.width, cv.height);
  c.fillStyle = ink;
  const rs = radii();
  for (let i = 0; i < st.pts.length; i++) {
    c.beginPath(); c.arc(st.pts[i][0] * scale, st.pts[i][1] * scale, rs[i] * scale, 0, 6.2832); c.fill();
  }
}
function draw() {
  render($('cv'), SHOW);
  $('oN').textContent = $('n').value; $('oG').textContent = $('gamma').value; $('oS').textContent = $('size').value; $('oSeed').textContent = $('seed').value;
  $('stats').textContent = `${st.pts.length} dots on a ${st.w}×${st.h} picture · step ${st.steps}` +
    (st.energy == null ? ' · not relaxed yet' : ` · energy ${st.energy.toFixed(0)} · last move ${st.moved.toFixed(3)} px`);
}

async function loadFile(file) {
  $('msg').textContent = '';
  if (!file || !file.type.startsWith('image/')) { $('msg').textContent = 'That is not an image file.'; return; }
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAXSIDE / Math.max(bmp.width, bmp.height));
    const w = Math.max(2, Math.round(bmp.width * k)), h = Math.max(2, Math.round(bmp.height * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, w, h);
    setPicture(S.lumaFromRGBA(g.getImageData(0, 0, w, h).data, w, h), w, h, file.name);
  } catch (e) { $('msg').textContent = 'Could not read that image.'; }
}

function download(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

$('file').addEventListener('change', (e) => loadFile(e.target.files[0]));
const stage = $('stage');
stage.addEventListener('dragover', (e) => { e.preventDefault(); stage.classList.add('drag'); });
stage.addEventListener('dragleave', () => stage.classList.remove('drag'));
stage.addEventListener('drop', (e) => { e.preventDefault(); stage.classList.remove('drag'); loadFile(e.dataTransfer.files[0]); });
document.querySelectorAll('[data-sample]').forEach((b) => b.addEventListener('click', () => setPicture(S.samplePicture(b.dataset.sample, 200, 150), 200, 150, b.dataset.sample)));
['n', 'gamma', 'invert', 'seed'].forEach((id) => $(id).addEventListener('input', scatter));
['size', 'tone', 'paper', 'ink'].forEach((id) => $(id).addEventListener('input', draw));
$('run').addEventListener('click', () => { if (st.running) { stop(); return; } st.running = true; $('run').textContent = 'Pause'; st.raf = requestAnimationFrame(loop); });
$('step').addEventListener('click', () => { stop(); stepOnce(); });
$('reset').addEventListener('click', scatter);
$('svg').addEventListener('click', () => {
  const svg = S.toSVG(st.pts, radii(), st.w, st.h, { ...style(), scale: SHOW });
  download('stipple.svg', new Blob([svg], { type: 'image/svg+xml' }));
});
$('png').addEventListener('click', () => {
  const c = document.createElement('canvas'); render(c, 6);
  c.toBlob((b) => download('stipple.png', b), 'image/png');
});

// Hooks for the browser test: the state the page draws from.
window.__stipple = { state: st, svg: () => S.toSVG(st.pts, radii(), st.w, st.h, { ...style(), scale: SHOW }) };
setPicture(S.samplePicture('moon', 200, 150), 200, 150, 'moon');
