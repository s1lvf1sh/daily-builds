// Flour Ledger engine: baker's percentages, scaling, preferment split, rounding, recipe reading,
// and mixing-water temperature. No dependencies. Works in a browser (window.Ledger) and in Node (require).
(function (root) {
  'use strict';
  var GRAM = { g: 1, gram: 1, grams: 1, kg: 1000, oz: 28.349523125, lb: 453.59237, lbs: 453.59237 };
  var LIQ = { ml: 1, l: 1000 }; // 1 ml of water is 1 g; accepted for water lines only

  function isNum(x) { return typeof x === 'number' && isFinite(x); }

  // ---- formula checks -------------------------------------------------------------------------
  // formula: { flours:[{name,share}], water, salt, yeast, extras:[{name,pct}], pf:null|{name,flourPct,hyd,yeastShare} }
  function validate(f) {
    var e = [];
    if (!f || !Array.isArray(f.flours) || !f.flours.length) return ['Add at least one flour.'];
    var sum = 0;
    f.flours.forEach(function (x) {
      if (!isNum(x.share) || x.share < 0) e.push('Flour share for "' + x.name + '" must be a number from 0 up.');
      else sum += x.share;
    });
    if (!e.length && Math.abs(sum - 100) > 1e-6) e.push('Flour shares add up to ' + round6(sum) + '%, not 100%.');
    ['water', 'salt', 'yeast'].forEach(function (k) {
      if (!isNum(f[k]) || f[k] < 0) e.push(k + ' must be a number from 0 up (percent of flour).');
    });
    if (isNum(f.water) && f.water <= 0) e.push('Water must be above 0%.');
    (f.extras || []).forEach(function (x) { if (!isNum(x.pct) || x.pct < 0) e.push('"' + x.name + '" must be a number from 0 up.'); });
    if (f.pf) {
      var p = f.pf;
      if (!isNum(p.flourPct) || p.flourPct <= 0 || p.flourPct > 100) e.push('Preferment flour must be above 0% and at most 100% of the flour.');
      if (!isNum(p.hyd) || p.hyd < 0) e.push('Preferment hydration must be a number from 0 up.');
      if (!isNum(p.yeastShare) || p.yeastShare < 0 || p.yeastShare > 100) e.push('Yeast share in the preferment must be from 0 to 100%.');
      if (!e.length && p.flourPct * p.hyd / 100 > f.water + 1e-9) e.push('The preferment holds more water (' + round6(p.flourPct * p.hyd / 100) + '% of the flour) than the whole dough (' + f.water + '%).');
    }
    return e;
  }
  function round6(x) { return Math.round(x * 1e6) / 1e6; }

  // target: {mode:'total',grams} | {mode:'flour',grams} | {mode:'pieces',n,each,lossPct}
  function targetTotal(t, f) {
    var s = f.water + f.salt + f.yeast + (f.extras || []).reduce(function (a, x) { return a + x.pct; }, 0);
    if (t.mode === 'flour') return { flour: t.grams, total: t.grams * (1 + s / 100) };
    var total = t.mode === 'pieces' ? t.n * t.each * (1 + (t.lossPct || 0) / 100) : t.grams;
    return { flour: total / (1 + s / 100), total: total };
  }
  function validateTarget(t) {
    if (!t) return ['Choose an amount to make.'];
    if (t.mode === 'pieces') {
      if (!isNum(t.n) || t.n < 1 || Math.floor(t.n) !== t.n) return ['Number of pieces must be a whole number, 1 or more.'];
      if (!isNum(t.each) || t.each <= 0) return ['Weight of each piece must be above 0 g.'];
      if (t.lossPct !== undefined && (!isNum(t.lossPct) || t.lossPct < 0 || t.lossPct > 50)) return ['Scaling loss must be from 0 to 50%.'];
      return [];
    }
    if (t.mode === 'total' || t.mode === 'flour') return isNum(t.grams) && t.grams > 0 ? [] : ['Amount must be above 0 g.'];
    return ['Unknown amount type.'];
  }

  // Exact (unrounded) quantities in grams. Each line: {key,label,kind,g}
  function batch(f, t) {
    var errors = validate(f).concat(validateTarget(t));
    if (errors.length) return { ok: false, errors: errors };
    var T = targetTotal(t, f), F = T.flour;
    var lines = [];
    f.flours.forEach(function (x, i) { lines.push({ key: 'flour' + i, label: x.name, kind: 'flour', g: F * x.share / 100 }); });
    lines.push({ key: 'water', label: 'Water', kind: 'water', g: F * f.water / 100 });
    lines.push({ key: 'salt', label: 'Salt', kind: 'salt', g: F * f.salt / 100 });
    lines.push({ key: 'yeast', label: 'Yeast', kind: 'yeast', g: F * f.yeast / 100 });
    (f.extras || []).forEach(function (x, i) { lines.push({ key: 'extra' + i, label: x.name, kind: 'extra', g: F * x.pct / 100 }); });
    var out = { ok: true, errors: [], warnings: [], flour: F, total: T.total, overall: lines, pf: null, final: null };
    out.hydration = f.water;
    if (f.pf) {
      var pfFlour = F * f.pf.flourPct / 100, pfWater = pfFlour * f.pf.hyd / 100, pfYeast = lines[f.flours.length + 2].g * f.pf.yeastShare / 100;
      var pl = [];
      f.flours.forEach(function (x, i) { pl.push({ key: 'flour' + i, label: x.name, kind: 'flour', g: pfFlour * x.share / 100 }); });
      pl.push({ key: 'water', label: 'Water', kind: 'water', g: pfWater });
      pl.push({ key: 'yeast', label: 'Yeast', kind: 'yeast', g: pfYeast });
      out.pf = { name: f.pf.name || 'Preferment', lines: pl, total: pfFlour + pfWater + pfYeast, flour: pfFlour, water: pfWater };
      var byKey = {}; pl.forEach(function (l) { byKey[l.key] = l.g; });
      out.final = lines.map(function (l) { return { key: l.key, label: l.label, kind: l.kind, g: l.g - (byKey[l.key] || 0) }; });
      var finalFlour = F - pfFlour;
      out.finalHydration = finalFlour > 1e-12 ? (lines[f.flours.length].g - pfWater) / finalFlour * 100 : null;
      if (finalFlour <= 1e-12) out.warnings.push('All the flour is in the preferment, so there is no flour left for the final dough.');
    }
    return out;
  }

  // ---- rounding ---------------------------------------------------------------------------------
  // Round values (grams) to a grid of `step` grams so the rounded values add up to exactly
  // sumUnits grid units (largest remainder). Returns integers in grid units.
  function roundToSum(values, step, sumUnits) {
    var u = values.map(function (v) { return v / step; });
    var fl = u.map(Math.floor), rem = u.map(function (x, i) { return x - fl[i]; });
    var diff = sumUnits - fl.reduce(function (a, b) { return a + b; }, 0);
    var order = u.map(function (_, i) { return i; }).sort(function (a, b) { return rem[b] - rem[a] || a - b; });
    var k = 0;
    while (diff > 0 && order.length) { fl[order[k % order.length]]++; diff--; k++; }
    k = order.length - 1;
    while (diff < 0 && order.length) { // too many already: take back from the smallest remainders
      var i = order[((k % order.length) + order.length) % order.length];
      if (fl[i] > 0) { fl[i]--; diff++; }
      k--;
    }
    return fl;
  }
  function roundHalfUp(x) { return Math.floor(x + 0.5 + 1e-9); }

  // A cook sheet: rounded grams so that every list adds up to the batch total.
  function cookSheet(b, step) {
    if (!b.ok) return null;
    step = step || 1;
    var totalUnits = roundHalfUp(b.total / step);
    var sheet = { step: step, totalUnits: totalUnits, total: totalUnits * step };
    function pack(lines, units) {
      var r = roundToSum(lines.map(function (l) { return l.g; }), step, units);
      return lines.map(function (l, i) {
        var g = r[i] * step, err = l.g > 0 ? Math.abs(g - l.g) / l.g * 100 : 0;
        return { key: l.key, label: l.label, kind: l.kind, exact: l.g, g: round6(g), errPct: err };
      });
    }
    if (!b.pf) { sheet.mix = pack(b.overall, totalUnits); return sheet; }
    var pfUnits = roundHalfUp(b.pf.total / step);
    sheet.pf = pack(b.pf.lines.filter(function (l) { return l.g > 1e-12; }), pfUnits);
    var rest = b.final.filter(function (l) { return l.g > 1e-12; });
    var restTotal = b.final.reduce(function (a, l) { return a + l.g; }, 0);
    sheet.pfTotal = pfUnits * step;
    // pf lines are dropped when exactly 0; final mix adds up to total - pf
    var finalUnits = totalUnits - pfUnits;
    var fl = pack(rest, finalUnits);
    sheet.final = fl;
    sheet.finalTotal = finalUnits * step;
    return sheet;
  }

  // ---- reading a recipe -------------------------------------------------------------------------
  function parseQty(s) {
    s = s.trim();
    var m = s.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (m) return +m[1] + m[2] / m[3];
    m = s.match(/^(\d+)\/(\d+)$/); if (m) return +m[1] / +m[2];
    if (/^\d+(\.\d+)?$/.test(s) || /^\.\d+$/.test(s)) return parseFloat(s);
    return null;
  }
  function classify(name) {
    var n = name.toLowerCase();
    if (/starter|levain|sourdough culture|mother dough/.test(n)) return 'starter';
    if (/^(\w+ )?water$/.test(n.trim())) return 'water';
    if (/salt/.test(n)) return 'salt';
    if (/yeast/.test(n)) return 'yeast';
    if (/flour|semolina|farina|\bmeal\b|atta|maida/.test(n)) return 'flour';
    return 'extra';
  }
  // Returns {items:[{name,kind,grams,hyd?}], errors:[{line,text,msg}]}
  function parseRecipe(text) {
    var items = [], errors = [];
    String(text).split(/\r?\n/).forEach(function (raw, idx) {
      var line = raw.replace(/^[\s\-*•]+/, '').trim();
      if (!line || line[0] === '#') return;
      var m = line.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)\s*([a-zA-Z]+)?\s+(.+)$/) || line.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)([a-zA-Z]+)\s*(.*)$/);
      if (!m) { errors.push({ line: idx + 1, text: raw.trim(), msg: /\d,\d/.test(line) ? 'Use a point for decimals, not a comma.' : 'Start each line with an amount and a unit, like "500 g bread flour".' }); return; }
      var q = parseQty(m[1]), unit = (m[2] || '').toLowerCase(), name = m[3].trim();
      if (q === null) { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Could not read the amount.' }); return; }
      if (!unit) { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Add a unit (g, kg, oz, lb, ml or l).' }); return; }
      if (!name) { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Name the ingredient.' }); return; }
      var kind = classify(name), g;
      if (GRAM[unit] !== undefined) g = q * GRAM[unit];
      else if (LIQ[unit] !== undefined) {
        if (kind !== 'water') { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Millilitres are only read for water (1 ml = 1 g). Weigh this in grams.' }); return; }
        g = q * LIQ[unit];
      } else { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Unit "' + unit + '" is not read: cups and spoons depend on the ingredient, so weigh in g, kg, oz or lb.' }); return; }
      if (g <= 0) { errors.push({ line: idx + 1, text: raw.trim(), msg: 'Amount must be above 0.' }); return; }
      var it = { name: name.replace(/\s*\([^)]*\)\s*$/, '').trim() || name, kind: kind, grams: g };
      if (kind === 'starter') { var h = name.match(/(\d+(?:\.\d+)?)\s*%/); it.hyd = h ? parseFloat(h[1]) : null; }
      items.push(it);
    });
    return { items: items, errors: errors };
  }
  // Turn parsed items into a formula (percent of total flour). A starter is split into its flour and
  // water by its hydration, spread over the flours by their grams, and becomes the preferment.
  function formulaFromRecipe(items, opts) {
    opts = opts || {};
    var errors = [], warnings = [];
    var flours = items.filter(function (i) { return i.kind === 'flour'; });
    var starters = items.filter(function (i) { return i.kind === 'starter'; });
    if (!flours.length) errors.push('No flour line found. A flour line has the word "flour" in it.');
    var water = items.filter(function (i) { return i.kind === 'water'; }).reduce(function (a, i) { return a + i.grams; }, 0);
    var sFlour = 0, sWater = 0, shyd = null;
    starters.forEach(function (s) {
      var h = s.hyd !== null && s.hyd !== undefined ? s.hyd : (opts.starterHyd !== undefined ? opts.starterHyd : 100);
      if (s.hyd === null || s.hyd === undefined) warnings.push('Starter "' + s.name + '" assumed ' + h + '% hydration (equal flour and water). Write "(75% hydration)" on the line to change it.');
      var f = s.grams / (1 + h / 100); sFlour += f; sWater += s.grams - f; shyd = h;
    });
    if (starters.length > 1) warnings.push('Several starters were added together as one preferment.');
    if (errors.length) return { ok: false, errors: errors, warnings: warnings };
    var dry = flours.reduce(function (a, i) { return a + i.grams; }, 0);
    var F = dry + sFlour;
    if (water + sWater <= 0) return { ok: false, errors: ['No water found. A water line is just "water" (for example "350 g water").'], warnings: warnings };
    var f = {
      flours: flours.map(function (i) { return { name: i.name, share: (i.grams + sFlour * i.grams / dry) / F * 100 }; }),
      water: (water + sWater) / F * 100,
      salt: sum('salt') / F * 100, yeast: sum('yeast') / F * 100,
      extras: items.filter(function (i) { return i.kind === 'extra'; }).map(function (i) { return { name: i.name, pct: i.grams / F * 100 }; }),
      pf: null
    };
    if (starters.length) {
      f.pf = { name: 'Starter', flourPct: sFlour / F * 100, hyd: shyd, yeastShare: 0 };
      if (sFlour > 0) warnings.push('The starter\u2019s flour is taken to be your flour blend, in the same proportions.');
    }
    var merged = {}; // merge flour lines of the same name
    f.flours = f.flours.filter(function (x) { if (merged[x.name]) { merged[x.name].share += x.share; return false; } merged[x.name] = x; return true; });
    return { ok: true, formula: f, warnings: warnings, totalFlourGrams: F, totalGrams: items.reduce(function (a, i) { return a + i.grams; }, 0) };
    function sum(k) { return items.filter(function (i) { return i.kind === k; }).reduce(function (a, i) { return a + i.grams; }, 0); }
  }

  // ---- dough temperature ------------------------------------------------------------------------
  // Desired dough temperature method: water = k x DDT - room - flour - friction (- preferment), k = 3, or 4 with a preferment.
  function waterTemp(o) {
    var bad = ['ddt', 'room', 'flour'].filter(function (k) { return !isNum(o[k]); });
    if (bad.length) return { ok: false, error: 'Enter numbers for the target dough, room and flour temperatures.' };
    var friction = isNum(o.friction) ? o.friction : 0, withPf = o.pf !== undefined && o.pf !== null && o.pf !== '';
    if (withPf && !isNum(o.pf)) return { ok: false, error: 'Preferment temperature must be a number.' };
    var k = withPf ? 4 : 3;
    var w = k * o.ddt - o.room - o.flour - friction - (withPf ? o.pf : 0), note = null;
    if (w < 1) note = 'The water would have to be below 1 \u00b0C: use ice, or cool the flour or room.';
    else if (w > 43) note = 'Water above about 43 \u00b0C can harm the yeast: use cooler flour or a warmer room, or add water in two steps.';
    return { ok: true, water: round6(w), factor: k, note: note };
  }

  // ---- links ------------------------------------------------------------------------------------
  function encodeState(s) { return encodeURIComponent(JSON.stringify(s)); }
  function decodeState(str) {
    var s; try { s = JSON.parse(decodeURIComponent(str)); } catch (e) { return null; }
    if (!s || typeof s !== 'object' || !s.formula) return null; // a missing target fails validateTarget below
    var f = s.formula;
    if (!Array.isArray(f.flours) || f.flours.length > 6 || (f.extras && f.extras.length > 12)) return null;
    f.extras = f.extras || [];
    function cleanName(n) { return String(n === undefined ? '' : n).replace(/[\u0000-\u001f<>]/g, '').slice(0, 40); }
    f.flours.forEach(function (x) { x.name = cleanName(x.name); });
    f.extras.forEach(function (x) { x.name = cleanName(x.name); });
    if (f.pf) f.pf.name = cleanName(f.pf.name);
    if (validate(f).length || validateTarget(s.target).length) return null;
    return { formula: f, target: s.target };
  }

  var api = { validate: validate, validateTarget: validateTarget, batch: batch, roundToSum: roundToSum, cookSheet: cookSheet,
    parseRecipe: parseRecipe, formulaFromRecipe: formulaFromRecipe, waterTemp: waterTemp, encodeState: encodeState, decodeState: decodeState, classify: classify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Ledger = api;
})(typeof window !== 'undefined' ? window : globalThis);
