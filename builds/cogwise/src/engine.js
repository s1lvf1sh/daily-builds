// Cogwise engine: find gear trains (tooth counts) whose overall ratio is closest to a target.
// A stage is a driver with a teeth meshing a driven gear with b teeth: output speed = input speed * a / b.
// A train is 1 to 3 stages; the overall ratio is the product. Works in the browser (window.Cogwise) and Node (require).
(function (root) {
  'use strict';
  const MIN_TEETH = 6, MAX_TEETH = 400, MAX_SET = 120, MAX_PAIRS = 2200000;

  const gcd = (a, b) => { a = BigInt(a); b = BigInt(b); while (b) { [a, b] = [b, a % b]; } return a; };

  // ---- target: "3.14159", "22/7", "1:12", "0.0625" -> exact fraction {p, q} (BigInt, reduced)
  function parseTarget(text) {
    const s = String(text == null ? '' : text).trim().replace(/\s+/g, '');
    let m;
    let p, q;
    if ((m = /^(\d+(?:\.\d+)?)[\/:](\d+(?:\.\d+)?)$/.exec(s))) {
      const a = dec(m[1]), b = dec(m[2]);
      p = a.p * b.q; q = a.q * b.p;
    } else if ((m = /^(\d+(?:\.\d+)?)$/.exec(s))) {
      const a = dec(m[1]); p = a.p; q = a.q;
    } else return null;
    if (p === 0n || q === 0n) return null;
    const g = gcd(p, q); p /= g; q /= g;
    if (p > 10n ** 18n || q > 10n ** 18n) return null;
    const v = Number(p) / Number(q);
    if (!(v >= 1e-4 && v <= 1e4)) return null;
    return { p, q };
  }
  function dec(t) {
    const [i, f = ''] = t.split('.');
    if (f.length > 12) return { p: BigInt(i + f.slice(0, 12)), q: 10n ** 12n };
    return { p: BigInt(i + f), q: 10n ** BigInt(f.length) };
  }

  // ---- tooth set: "20-30, 40, 50-60" -> sorted unique integers; null on a bad token or a size out of limits
  function parseTeeth(text) {
    const out = new Set();
    const parts = String(text == null ? '' : text).split(/[,;\s]+/).filter(Boolean);
    if (!parts.length) return null;
    for (const t of parts) {
      let m;
      if ((m = /^(\d+)-(\d+)$/.exec(t))) {
        const lo = +m[1], hi = +m[2];
        if (lo > hi || hi - lo > MAX_TEETH) return null;
        for (let n = lo; n <= hi; n++) out.add(n);
      } else if (/^\d+$/.test(t)) out.add(+t);
      else return null;
      if (out.size > 5000) return null;
    }
    const a = [...out].sort((x, y) => x - y);
    if (a[0] < MIN_TEETH || a[a.length - 1] > MAX_TEETH || a.length < 2 || a.length > MAX_SET) return null;
    return a;
  }

  // ---- stage ratios: one entry per distinct reduced fraction a/b (a != b), represented by the pair with the fewest teeth
  function stageRatios(set) {
    const best = new Map();
    for (const a of set) for (const b of set) {
      if (a === b) continue;
      const g = Number(gcd(a, b)), n = a / g, d = b / g, key = n + '/' + d;
      const cur = best.get(key);
      if (!cur || a + b < cur.a + cur.b || (a + b === cur.a + cur.b && a < cur.a)) best.set(key, { n, d, a, b, v: a / b });
    }
    return [...best.values()].sort((x, y) => x.v - y.v);
  }

  // ---- exact error of the overall fraction N/D against the target p/q: |N q - D p| / (D p)
  function errOf(N, D, t) {
    const n = BigInt(N) * t.q, d = BigInt(D) * t.p;
    return { abs: n > d ? n - d : d - n, den: d };
  }
  const errCmp = (x, y) => { const l = x.abs * y.den, r = y.abs * x.den; return l < r ? -1 : l > r ? 1 : 0; };
  const errNum = (e) => Number(e.abs * 10n ** 15n / e.den) / 1e15; // relative error as a number

  // Order of two candidate trains for the same ratio, and of different ratios: error, then stages, then teeth, then text.
  function better(x, y) {
    const c = errCmp(x.err, y.err); if (c) return c;
    if (x.stages.length !== y.stages.length) return x.stages.length - y.stages.length;
    if (x.teeth !== y.teeth) return x.teeth - y.teeth;
    const sx = x.stages.map((s) => s.a + ':' + s.b).join(), sy = y.stages.map((s) => s.a + ':' + s.b).join();
    return sx < sy ? -1 : sx > sy ? 1 : 0;
  }

  function makeKeeper(K, t) {
    const map = new Map();
    let worst = null; // worst kept candidate, once K are held
    const refresh = () => { worst = null; if (map.size >= K) for (const c of map.values()) if (!worst || better(c, worst) > 0) worst = c; };
    return {
      // returns true if kept
      offer(stages, N, D) {
        const g = gcd(N, D); const n = Number(BigInt(N) / g), d = Number(BigInt(D) / g), key = n + '/' + d;
        const cand = { key, n, d, stages, teeth: stages.reduce((s, x) => s + x.a + x.b, 0), err: errOf(n, d, t) };
        const cur = map.get(key);
        if (cur) { if (better(cand, cur) < 0) { map.set(key, cand); refresh(); } return; }
        if (map.size >= K && better(cand, worst) >= 0) return;
        map.set(key, cand);
        if (map.size > K) { map.delete(worst.key); }
        refresh();
      },
      // relative error a scan may stop beyond (Infinity until K are held)
      limit() { return worst ? errNum(worst.err) : Infinity; },
      list() { return [...map.values()].sort(better); },
    };
  }

  const stg = (r) => ({ a: r.a, b: r.b });

  // Scan outwards in a sorted value array V from the position nearest to want, offering each hit, until errors exceed the limit.
  function lowerBound(V, x) { let lo = 0, hi = V.length; while (lo < hi) { const m = (lo + hi) >> 1; if (V[m] < x) lo = m + 1; else hi = m; } return lo; }
  function scan(V, want, keep, hit, maxErr) {
    const slack = 1e-9;
    const i0 = lowerBound(V, want);
    for (let i = i0; i < V.length; i++) {
      const e = Math.abs(V[i] - want) / want; // relative to the wanted partner, equals the overall relative error
      if (e > Math.min(keep.limit(), maxErr) * (1 + slack) + slack * 1e-3) break;
      hit(i);
    }
    for (let i = i0 - 1; i >= 0; i--) {
      const e = Math.abs(V[i] - want) / want;
      if (e > Math.min(keep.limit(), maxErr) * (1 + slack) + slack * 1e-3) break;
      hit(i);
    }
  }

  // search(target, set, opts): opts = { maxStages 1..3, keep K, maxErr (relative), coaxial (2 stages with equal centre distance) }
  function search(t, set, opts) {
    opts = Object.assign({ maxStages: 2, keep: 12, maxErr: Infinity, coaxial: false }, opts || {});
    const K = Math.max(1, Math.min(200, opts.keep | 0)), S = Math.max(1, Math.min(3, opts.maxStages | 0));
    const tv = Number(t.p) / Number(t.q);
    const keep = makeKeeper(K, t);
    const R = stageRatios(set), V = R.map((r) => r.v);
    const info = { ratios: R.length, pairs: 0, truncated: false };
    if (opts.coaxial) {
      // two stages on parallel shafts with the same centre distance: a1 + b1 = a2 + b2 (every gear pair counts, not only reduced ones)
      const bySum = new Map();
      for (const a of set) for (const b of set) if (a !== b) { const s = a + b; if (!bySum.has(s)) bySum.set(s, []); bySum.get(s).push({ a, b }); }
      for (const [, L] of bySum) for (const x of L) for (const y of L) {
        const N = x.a * y.a, D = x.b * y.b;
        if (Math.abs(N / D - tv) / tv > opts.maxErr) continue;
        keep.offer([{ a: x.a, b: x.b }, { a: y.a, b: y.b }], N, D);
      }
      // single stage is always allowed
      for (const r of R) if (Math.abs(r.v - tv) / tv <= opts.maxErr) keep.offer([stg(r)], r.n, r.d);
      return { results: keep.list(), info };
    }
    // one stage
    for (const r of R) if (Math.abs(r.v - tv) / tv <= opts.maxErr) keep.offer([stg(r)], r.n, r.d);
    if (S >= 2) {
      for (const r1 of R) {
        scan(V, tv / r1.v, keep, (i) => { const r2 = R[i]; keep.offer([stg(r1), stg(r2)], r1.n * r2.n, r1.d * r2.d); }, opts.maxErr);
      }
    }
    if (S >= 3) {
      const M = R.length;
      if (M * M > MAX_PAIRS) { info.truncated = true; return { results: keep.list(), info }; }
      const PV = new Float64Array(M * M), idx = new Uint32Array(M * M);
      for (let i = 0; i < M; i++) for (let j = 0; j < M; j++) { PV[i * M + j] = V[i] * V[j]; idx[i * M + j] = i * M + j; }
      idx.sort((x, y) => PV[x] - PV[y]);
      const SV = new Float64Array(M * M); for (let k = 0; k < idx.length; k++) SV[k] = PV[idx[k]];
      info.pairs = M * M;
      for (const r3 of R) {
        scan(SV, tv / r3.v, keep, (k) => {
          const id = idx[k], r1 = R[(id / M) | 0], r2 = R[id % M];
          keep.offer([stg(r1), stg(r2), stg(r3)], r1.n * r2.n * r3.n, r1.d * r2.d * r3.d);
        }, opts.maxErr);
      }
    }
    return { results: keep.list(), info };
  }

  // ---- presentation helpers
  const fmtErr = (e) => { const r = errNum(e); const ppm = r * 1e6; return r === 0 ? 'exact' : ppm < 1 ? ppm.toFixed(3) + ' ppm' : ppm < 10000 ? ppm.toFixed(ppm < 100 ? 1 : 0) + ' ppm' : (r * 100).toFixed(2) + ' %'; };
  const trainText = (stages) => stages.map((s) => s.a + '/' + s.b).join(' × ');
  // speeds of every gear shaft relative to the input shaft (1), sign gives direction (each mesh reverses)
  function shaftSpeeds(stages) {
    const out = [1]; let w = 1;
    for (const s of stages) { w = -w * s.a / s.b; out.push(w); }
    return out;
  }
  // centre distance of a stage in module units: (a + b) / 2
  const centre = (s) => (s.a + s.b) / 2;

  const api = { parseTarget, parseTeeth, stageRatios, search, errNum, errCmp, errOf, fmtErr, trainText, shaftSpeeds, centre, better, MIN_TEETH, MAX_TEETH, MAX_SET, MAX_PAIRS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Cogwise = api;
})(typeof window !== 'undefined' ? window : globalThis);
