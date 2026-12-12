// Herbarium engine: L-system genomes, derivation, turtle geometry, mutation, crossing, codec.
// Plain script: works in the browser (window.Herb) and in Node (require).
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Herb = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const ALPHA = 'FXYL+-[]';          // F draws, X Y L do nothing (L marks a leaf), + - turn, [ ] branch
  const RULED = ['F', 'X', 'Y'];     // symbols that may have a rewrite rule
  const LIMITS = { axiom: 12, rule: 40, angleMin: 1, angleMax: 179, iterMin: 1, iterMax: 8, cap: 20000 };

  function mulberry32(seed) {
    let a = seed >>> 0;
    const r = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (n) => Math.floor(r() * n);
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    return r;
  }

  // Keep only legal symbols, drop a ']' with nothing open, stop before the closed-up result would pass `max`,
  // then close whatever is still open. The result is always balanced and at most `max` long.
  function cleanString(s, max) {
    s = String(s == null ? '' : s).toUpperCase();
    let out = '', depth = 0;
    for (const ch of s) {
      if (ALPHA.indexOf(ch) < 0) continue;
      if (ch === ']' && depth === 0) continue;
      const nd = depth + (ch === '[' ? 1 : ch === ']' ? -1 : 0);
      if (out.length + 1 + nd > max) break;
      out += ch; depth = nd;
    }
    return out + ']'.repeat(depth);
  }

  function sanitize(g) {
    g = g || {};
    const rules = {};
    for (const k of RULED) {
      const r = cleanString(g.rules && g.rules[k], LIMITS.rule);
      if (r.length) rules[k] = r;
    }
    let angle = Number(g.angle); if (!isFinite(angle)) angle = 25;
    angle = Math.min(LIMITS.angleMax, Math.max(LIMITS.angleMin, Math.round(angle * 2) / 2));
    let iter = Math.round(Number(g.iter)); if (!isFinite(iter)) iter = 4;
    iter = Math.min(LIMITS.iterMax, Math.max(LIMITS.iterMin, iter));
    let axiom = cleanString(g.axiom, LIMITS.axiom); if (!axiom.length) axiom = 'X';
    return { axiom, rules, angle, iter };
  }

  // Rewrite every symbol at once, `iter` times, stopping early if the next string would pass the cap.
  function expand(g, cap) {
    cap = cap || LIMITS.cap;
    let s = g.axiom, n = 0;
    while (n < g.iter) {
      let next = '';
      for (let i = 0; i < s.length; i++) { const r = g.rules[s[i]]; next += r !== undefined ? r : s[i]; if (next.length > cap) break; }
      if (next.length > cap) break;
      s = next; n++;
    }
    return { s, n };
  }

  // Turtle: starts at the origin heading up; '+' turns clockwise, '-' anticlockwise. y is up.
  function interpret(s, angleDeg) {
    const rad = angleDeg * Math.PI / 180;
    let x = 0, y = 0, h = Math.PI / 2, depth = 0;
    const stack = [], segs = [], leaves = [];
    let minx = 0, maxx = 0, miny = 0, maxy = 0;
    const touch = (px, py) => { if (px < minx) minx = px; if (px > maxx) maxx = px; if (py < miny) miny = py; if (py > maxy) maxy = py; };
    let maxDepth = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === 'F') {
        const nx = x + Math.cos(h), ny = y + Math.sin(h);
        segs.push([x, y, nx, ny, depth]); x = nx; y = ny; touch(x, y);
        if (depth > maxDepth) maxDepth = depth;
      } else if (c === '+') h -= rad;
      else if (c === '-') h += rad;
      else if (c === '[') { stack.push([x, y, h]); depth++; }
      else if (c === ']') { if (stack.length) { const t = stack.pop(); x = t[0]; y = t[1]; h = t[2]; depth--; } }
      else if (c === 'L') { leaves.push([x, y, depth]); touch(x, y); }
    }
    return { segs, leaves, bounds: { minx, maxx, miny, maxy }, maxDepth };
  }

  function grow(g, cap) {
    const e = expand(g, cap), t = interpret(e.s, g.angle);
    t.s = e.s; t.generations = e.n; t.capped = e.n < g.iter;
    return t;
  }

  // ---- codec: "axiom|F rule|X rule|Y rule|angle|iter", all characters URL-safe after encodeURIComponent
  function encode(g) {
    return [g.axiom, g.rules.F || '', g.rules.X || '', g.rules.Y || '', g.angle, g.iter].join('|');
  }
  function decode(str) {
    if (typeof str !== 'string' || str.length > 400) return null;
    const p = str.split('|');
    if (p.length !== 6) return null;
    return sanitize({ axiom: p[0], rules: { F: p[1], X: p[2], Y: p[3] }, angle: p[4], iter: p[5] });
  }

  // ---- mutation
  const WEIGHTED = 'FFFFFXXLY++--[[]]';  // when inventing a symbol; brackets are repaired afterwards
  function viable(g) {
    const t = grow(g);
    return t.segs.length >= 4 && t.segs.length <= 15000 && t.maxDepth >= 1; // a bare stick is not a plant
  }
  function mutateRule(rule, rng) {
    const ops = rng.int(5);
    const i = rng.int(rule.length + 1);
    if (ops === 0) return rule.slice(0, i) + rng.pick(WEIGHTED) + rule.slice(i);          // insert
    if (ops === 1 && rule.length > 3) return rule.slice(0, i) + rule.slice(i + 1);       // delete
    if (ops === 2 && rule.length) { const j = Math.min(i, rule.length - 1); return rule.slice(0, j) + rng.pick(WEIGHTED) + rule.slice(j + 1); } // replace
    if (ops === 3 && rule.length) return rule.replace(/[+-]/, (m) => (rng.int(2) ? (m === '+' ? '-' : '+') : m)); // flip a turn
    // wrap a stretch in a side branch
    const a = rng.int(rule.length + 1), b = Math.min(rule.length, a + 1 + rng.int(4));
    return rule.slice(0, a) + '[' + rule.slice(a, b) + ']' + rule.slice(b);
  }
  function mutateOnce(g, rng) {
    const c = { axiom: g.axiom, rules: Object.assign({}, g.rules), angle: g.angle, iter: g.iter };
    const r = rng();
    if (r < 0.2) c.angle = g.angle + (rng.int(2) ? 1 : -1) * (1 + rng.int(8));
    else if (r < 0.27) c.iter = g.iter + (rng.int(2) ? 1 : -1);
    else {
      const have = Object.keys(c.rules);
      let k;
      if (!have.length || rng() < 0.15) k = rng.pick(RULED); else k = rng.pick(have);
      c.rules[k] = mutateRule(c.rules[k] || k, rng);
    }
    return sanitize(c);
  }
  function mutate(g, rng) {
    const base = encode(g);
    for (let tries = 0; tries < 40; tries++) {
      let c = g;
      const steps = 1 + rng.int(3);
      for (let i = 0; i < steps; i++) c = mutateOnce(c, rng);
      if (encode(c) !== base && viable(c)) return c;
    }
    // nothing worked: a plant that cannot draw anything is replaced by a fresh one; otherwise nudge its angle
    if (!viable(g)) return randomGenome(rng);
    return sanitize(Object.assign({}, g, { angle: g.angle + 3 }));
  }
  // Each rule and the angle come from one parent or the other; then one light mutation.
  function cross(a, b, rng) {
    const rules = {};
    for (const k of RULED) { const src = rng.int(2) ? a : b; if (src.rules[k]) rules[k] = src.rules[k]; }
    const c = sanitize({ axiom: rng.int(2) ? a.axiom : b.axiom, rules, angle: rng.int(2) ? a.angle : b.angle, iter: Math.min(a.iter, b.iter) });
    return viable(c) ? (rng() < 0.5 ? mutate(c, rng) : c) : mutate(rng.int(2) ? a : b, rng);
  }

  function ancestors() {
    return [
      'X|FF|F+[[X]-X]-F[-FX]+X||25|5',
      'F|F[+F]F[-F]F|||25|4',
      'F|FF-[-F+F+F]+[+F-F-F]|||22|4',
      'X|FF|F[+X]F[-X]+X||20|6',
      'X|FF|F[+X][-X]FX||25|6',
      'X|FX|F[+XL]F[-XL]+XL||28|5',
    ].map(decode);
  }

  function randomGenome(rng) {
    const base = rng.pick(ancestors());
    let g = base;
    const steps = 2 + rng.int(4);
    for (let i = 0; i < steps; i++) g = mutate(g, rng);
    return g;
  }

  function toSVG(g, size) {
    size = size || 600;
    const t = grow(g), b = t.bounds, pad = size * 0.06;
    const w = Math.max(b.maxx - b.minx, 1e-9), h = Math.max(b.maxy - b.miny, 1e-9);
    const sc = (size - 2 * pad) / Math.max(w, h);
    const ox = (size - w * sc) / 2 - b.minx * sc, oy = (size + h * sc) / 2 + b.miny * sc;
    const X = (x) => (ox + x * sc).toFixed(2), Y = (y) => (oy - y * sc).toFixed(2);
    const md = Math.max(1, t.maxDepth);
    let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '"><title>' + 'Herbarium plant ' + encode(g).replace(/[<>&"]/g, '') + '</title>';
    out += '<rect width="100%" height="100%" fill="#faf6ec"/><g stroke-linecap="round" fill="none">';
    for (const s of t.segs) {
      const f = s[4] / md;
      out += '<path d="M' + X(s[0]) + ' ' + Y(s[1]) + 'L' + X(s[2]) + ' ' + Y(s[3]) + '" stroke="' + color(f) + '" stroke-width="' + Math.max(0.6, (size / 200) * (1 - f) + 0.6).toFixed(2) + '"/>';
    }
    out += '</g>';
    for (const l of t.leaves) out += '<circle cx="' + X(l[0]) + '" cy="' + Y(l[1]) + '" r="' + (size / 150).toFixed(2) + '" fill="#d6477a"/>';
    return out + '</svg>';
  }
  function color(f) { // brown trunk to green tips
    const a = [107, 74, 43], z = [63, 143, 58];
    const m = (i) => Math.round(a[i] + (z[i] - a[i]) * Math.min(1, Math.max(0, f)));
    return 'rgb(' + m(0) + ',' + m(1) + ',' + m(2) + ')';
  }

  return { ALPHA, RULED, LIMITS, mulberry32, sanitize, cleanString, expand, interpret, grow, encode, decode, mutate, mutateOnce, cross, viable, randomGenome, ancestors, toSVG, color };
});
