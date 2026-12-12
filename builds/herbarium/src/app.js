(function () {
  'use strict';
  const H = window.Herb, $ = (id) => document.getElementById(id);
  const KEY = 'herbarium.v1', MAX_SHELF = 48, N = 12;
  let tiles = [];            // genomes shown in the grid; tiles[0] is the parent after a breed
  let current = null;        // the genome in the big view / editor
  let seed = 0, anim = null, shelf = [];
  const memory = {};
  const store = {
    get() { try { return localStorage.getItem(KEY); } catch (e) { return memory[KEY] || null; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch (e) { memory[KEY] = v; } },
  };

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }

  // Draw a grown plant on a canvas. `upto` limits how many segments are drawn (for the growing animation).
  function draw(cv, g, upto, t) {
    t = t || H.grow(g);
    const ctx = cv.getContext('2d'), S = cv.width, b = t.bounds, pad = S * 0.07;
    ctx.clearRect(0, 0, S, S);
    const w = Math.max(b.maxx - b.minx, 1e-9), h = Math.max(b.maxy - b.miny, 1e-9), sc = (S - 2 * pad) / Math.max(w, h);
    const ox = (S - w * sc) / 2 - b.minx * sc, oy = (S + h * sc) / 2 + b.miny * sc;
    const md = Math.max(1, t.maxDepth), n = upto == null ? t.segs.length : Math.min(upto, t.segs.length);
    ctx.lineCap = 'round';
    const base = S / 220;
    for (let i = 0; i < n; i++) {
      const s = t.segs[i], f = s[4] / md;
      ctx.strokeStyle = H.color(f); ctx.lineWidth = Math.max(0.5, base * (1.8 * (1 - f) + 0.5));
      ctx.beginPath(); ctx.moveTo(ox + s[0] * sc, oy - s[1] * sc); ctx.lineTo(ox + s[2] * sc, oy - s[3] * sc); ctx.stroke();
    }
    if (n === t.segs.length) {
      ctx.fillStyle = '#d6477a';
      for (const l of t.leaves) { ctx.beginPath(); ctx.arc(ox + l[0] * sc, oy - l[1] * sc, Math.max(1.2, S / 120), 0, 6.2832); ctx.fill(); }
    }
    return t;
  }

  // ---- grid
  function makeTile(i) {
    const el = document.createElement('div');
    el.className = 'tile'; el.tabIndex = 0; el.setAttribute('role', 'listitem');
    el.innerHTML = '<canvas width="360" height="360"></canvas><span class="tag"></span><button class="press" type="button" aria-label="Press this plant into the herbarium" aria-pressed="false" title="Press into herbarium">&#9733;</button>';
    el.addEventListener('click', (e) => { if (e.target.closest('.press')) return; breedFrom(i); });
    el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === el) { e.preventDefault(); breedFrom(i); } });
    el.querySelector('.press').addEventListener('click', () => { press(tiles[i]); });
    $('grid').appendChild(el); return el;
  }
  function renderGrid() {
    const g = $('grid');
    while (g.children.length < N) makeTile(g.children.length);
    for (let i = 0; i < N; i++) {
      const el = g.children[i], gen = tiles[i];
      draw(el.querySelector('canvas'), gen);
      el.classList.toggle('parent', i === 0 && tiles.parentFirst === true);
      el.querySelector('.tag').textContent = (i === 0 && tiles.parentFirst) ? 'parent' : '';
      el.querySelector('.press').setAttribute('aria-pressed', String(isPressed(gen)));
      el.setAttribute('aria-label', 'Plant ' + (i + 1) + (i === 0 && tiles.parentFirst ? ', the parent' : '') + '. Click to breed from it.');
    }
  }
  function newSeeds() {
    seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    const r = H.mulberry32(seed); tiles = [];
    while (tiles.length < N) tiles.push(H.randomGenome(r));
    tiles.parentFirst = false; setCurrent(tiles[0], false); renderGrid();
    $('gen').textContent = 'A fresh set of seeds.';
  }
  function childrenOf(parent, mixWith) {
    const r = H.mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0), out = [parent], seen = new Set([H.encode(parent)]);
    let guard = 0;
    while (out.length < N && guard++ < 200) {
      const c = mixWith ? H.cross(parent, mixWith, r) : H.mutate(parent, r), k = H.encode(c);
      if (!seen.has(k)) { seen.add(k); out.push(c); }
    }
    while (out.length < N) out.push(H.mutate(parent, r));
    out.parentFirst = true; return out;
  }
  function breedFrom(i, mixWith) {
    const parent = mixWith ? current : tiles[i];
    tiles = childrenOf(parent, mixWith); setCurrent(parent, false); renderGrid();
    count++; $('gen').textContent = (mixWith ? 'Crossed with a pressed plant. ' : 'Generation ' + count + ': ') + 'the parent is first, its children follow.';
  }
  let count = 0;

  // ---- detail and editor
  function setCurrent(g, fromEditor) {
    stopAnim(); current = g;
    if (!fromEditor) {
      $('axiom').value = g.axiom; $('rF').value = g.rules.F || ''; $('rX').value = g.rules.X || ''; $('rY').value = g.rules.Y || '';
      $('angle').value = g.angle; $('iter').value = g.iter;
    }
    const t = draw($('big'), g);
    $('stats').textContent = t.segs.length + ' stems, ' + t.leaves.length + ' flowers, ' + t.generations + ' generation' + (t.generations === 1 ? '' : 's') + ' grown, ' + t.s.length + ' symbols.';
    $('warn').textContent = t.capped ? 'Stopped at ' + t.generations + ' of ' + g.iter + ' generations: the next would pass ' + H.LIMITS.cap.toLocaleString('en') + ' symbols.' : (t.segs.length === 0 ? 'Nothing to draw yet: put an F somewhere.' : '');
    $('press').textContent = isPressed(g) ? '★ Already pressed' : '★ Press into herbarium';
    try { history.replaceState(null, '', '#' + encodeURIComponent(H.encode(g))); } catch (e) { /* file:// or sandbox */ }
  }
  function fromEditor() {
    const g = H.sanitize({ axiom: $('axiom').value, rules: { F: $('rF').value, X: $('rX').value, Y: $('rY').value }, angle: $('angle').value, iter: $('iter').value });
    setCurrent(g, true);
    if (tiles.length) { tiles[0] = g; renderGrid(); }
  }
  ['axiom', 'rF', 'rX', 'rY', 'angle', 'iter'].forEach((id) => $(id).addEventListener('input', fromEditor));

  function stopAnim() { if (anim) { cancelAnimationFrame(anim); anim = null; } }
  function watchGrow() {
    stopAnim();
    const t = H.grow(current), total = t.segs.length, start = performance.now(), dur = Math.min(4000, 1200 + total * 1.2);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { draw($('big'), current, null, t); return; }
    (function step(now) {
      const k = Math.min(1, (now - start) / dur);
      draw($('big'), current, Math.floor(total * k * k * (3 - 2 * k)), t);
      if (k < 1) anim = requestAnimationFrame(step); else { anim = null; draw($('big'), current, null, t); }
    })(start);
  }

  // ---- herbarium shelf
  function loadShelf() {
    try { const a = JSON.parse(store.get() || '[]'); shelf = Array.isArray(a) ? a.filter((s) => typeof s === 'string' && H.decode(s)).slice(0, MAX_SHELF) : []; } catch (e) { shelf = []; }
  }
  function saveShelf() { store.set(JSON.stringify(shelf)); }
  function isPressed(g) { return shelf.indexOf(H.encode(g)) >= 0; }
  function press(g) {
    const k = H.encode(g);
    if (shelf.indexOf(k) < 0) { shelf.unshift(k); shelf = shelf.slice(0, MAX_SHELF); saveShelf(); $('msg').textContent = 'Pressed. ' + shelf.length + ' in the herbarium.'; }
    else { shelf = shelf.filter((s) => s !== k); saveShelf(); $('msg').textContent = 'Removed from the herbarium.'; }
    renderShelf(); renderGrid(); setCurrentLabelOnly();
  }
  function setCurrentLabelOnly() { $('press').textContent = isPressed(current) ? '★ Already pressed (click to remove)' : '★ Press into herbarium'; }
  function renderShelf() {
    const el = $('shelf'); el.textContent = '';
    $('shelfnote').textContent = shelf.length ? '(' + shelf.length + ' pressed)' : '';
    if (!shelf.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'Nothing pressed yet. Press a plant with its star.'; el.appendChild(p); return; }
    shelf.forEach((enc, i) => {
      const g = H.decode(enc), d = document.createElement('div'); d.className = 'card';
      d.innerHTML = '<canvas width="240" height="240" tabindex="0" role="button"></canvas><button class="cr" type="button" title="Cross the plant in the big view with this one">&times;&#8203;</button><button class="x" type="button" aria-label="Remove from herbarium" title="Remove">&#10005;</button>';
      const cv = d.querySelector('canvas'); draw(cv, g);
      cv.setAttribute('aria-label', 'Pressed plant ' + (i + 1) + ', open it');
      const open = () => { tiles = childrenOf(g); setCurrent(g, false); renderGrid(); $('gen').textContent = 'Loaded from the herbarium; its children follow.'; };
      cv.addEventListener('click', open); cv.addEventListener('keydown', (e) => { if (e.key === 'Enter') open(); });
      const cr = d.querySelector('.cr'); cr.textContent = 'cross'; cr.style.fontSize = '.7rem';
      cr.addEventListener('click', () => { if (H.encode(current) === enc) { $('msg').textContent = 'Pick a different plant to cross with.'; return; } breedFrom(0, g); });
      d.querySelector('.x').addEventListener('click', () => { shelf = shelf.filter((s) => s !== enc); saveShelf(); renderShelf(); renderGrid(); setCurrentLabelOnly(); });
      el.appendChild(d);
    });
  }

  // ---- buttons
  $('shuffle').addEventListener('click', newSeeds);
  $('regrow').addEventListener('click', () => breedFrom(0));
  $('grow').addEventListener('click', watchGrow);
  $('press').addEventListener('click', () => press(current));
  $('svg').addEventListener('click', () => {
    const blob = new Blob([H.toSVG(current, 800)], { type: 'image/svg+xml' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'herbarium-plant.svg'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000); $('msg').textContent = 'SVG saved.';
  });
  $('link').addEventListener('click', () => {
    const url = location.href.split('#')[0] + '#' + encodeURIComponent(H.encode(current));
    const ok = () => { $('msg').textContent = 'Link copied.'; }, no = () => { $('msg').textContent = 'Copy this address: ' + url; };
    try { navigator.clipboard.writeText(url).then(ok, no); } catch (e) { no(); }
  });
  $('clear').addEventListener('click', () => { if (!shelf.length) return; if (confirm('Remove all ' + shelf.length + ' pressed plants?')) { shelf = []; saveShelf(); renderShelf(); renderGrid(); setCurrentLabelOnly(); } });

  // ---- start
  loadShelf(); renderShelf();
  let start = null;
  try { start = H.decode(decodeURIComponent(location.hash.slice(1))); } catch (e) { start = null; }
  if (start) { tiles = childrenOf(start); setCurrent(start, false); renderGrid(); $('gen').textContent = 'Opened a shared plant; its children follow.'; }
  else newSeeds();
  window.__herb = { get: () => ({ current, tiles, shelf }), tiles: () => tiles, shelf: () => shelf.slice() };
  window.__herbReady = true;
})();
