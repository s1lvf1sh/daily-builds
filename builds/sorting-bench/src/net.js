// Sorting Bench engine: pure functions, no DOM. Wires are numbered 0..n-1 from the top.
// A comparator [i, j] with i < j puts the smaller value on wire i and the larger on wire j.
// A network sorts when every input leaves with values rising from wire 0 to wire n-1.
// Checking all 2^n inputs of 0s and 1s is enough (the 0-1 principle, Knuth 5.3.4 Theorem Z).

export const MIN_N = 2;
export const MAX_N = 8;

// Smallest known size and depth for n inputs (optimal for n <= 8; Knuth vol. 3, section 5.3.4).
export const BEST = {
  2: { size: 1, depth: 1 }, 3: { size: 3, depth: 3 }, 4: { size: 5, depth: 3 }, 5: { size: 9, depth: 5 },
  6: { size: 12, depth: 5 }, 7: { size: 16, depth: 6 }, 8: { size: 19, depth: 6 },
};

export function makeComparator(a, b, n) {
  if (!Number.isInteger(a) || !Number.isInteger(b)) throw new Error('wires must be whole numbers');
  if (a < 0 || b < 0 || a >= n || b >= n) throw new Error('wire out of range');
  if (a === b) throw new Error('a comparator needs two different wires');
  return a < b ? [a, b] : [b, a];
}

// Run values through the network. Returns {out, swaps} where swaps[k] says if comparator k swapped.
export function run(net, values) {
  const v = values.slice();
  const swaps = [];
  for (const [i, j] of net) {
    const s = v[i] > v[j];
    if (s) { const t = v[i]; v[i] = v[j]; v[j] = t; }
    swaps.push(s);
  }
  return { out: v, swaps };
}

// Trace: the wire values before any comparator and after each one.
export function trace(net, values) {
  const v = values.slice();
  const steps = [v.slice()];
  for (const [i, j] of net) {
    if (v[i] > v[j]) { const t = v[i]; v[i] = v[j]; v[j] = t; }
    steps.push(v.slice());
  }
  return steps;
}

// Bit w of a mask is the value on wire w. A 0/1 vector is sorted when no 1 sits above a 0,
// so the ones occupy the top wires: mask === ((1 << ones) - 1) << (n - ones).
export function runMask(net, mask) {
  let m = mask;
  for (const [i, j] of net) {
    // swap when wire i holds 1 and wire j holds 0
    if (((m >> i) & 1) === 1 && ((m >> j) & 1) === 0) m ^= (1 << i) | (1 << j);
  }
  return m;
}
export function isSortedMask(m, n) {
  let ones = 0;
  for (let w = 0; w < n; w++) ones += (m >> w) & 1;
  return m === (((1 << ones) - 1) << (n - ones));
}

// Which 0/1 inputs still come out unsorted. Returns {total, bad:[masks...], count}.
export function analyze(n, net) {
  const total = 1 << n;
  const bad = [];
  for (let m = 0; m < total; m++) if (!isSortedMask(runMask(net, m), n)) bad.push(m);
  return { total, count: bad.length, bad, sorts: bad.length === 0 };
}

// Comparators that never swap on any 0/1 input. By the 0-1 principle these also never swap on
// any list of numbers, so they can be deleted without changing what the network does.
export function redundant(n, net) {
  const used = new Array(net.length).fill(false);
  for (let m = 0; m < (1 << n); m++) {
    let x = m;
    for (let k = 0; k < net.length; k++) {
      const [i, j] = net[k];
      if (((x >> i) & 1) === 1 && ((x >> j) & 1) === 0) { x ^= (1 << i) | (1 << j); used[k] = true; }
    }
  }
  return used.map((u) => !u);
}

// Layer each comparator as early as the wires allow. Returns {layers:[idx...], depth}.
export function layout(n, net) {
  const free = new Array(n).fill(0);
  const layer = [];
  let depth = 0;
  for (const [i, j] of net) {
    const l = Math.max(free[i], free[j]);
    layer.push(l);
    free[i] = free[j] = l + 1;
    if (l + 1 > depth) depth = l + 1;
  }
  return { layer, depth };
}

// The comparator to add at the end that leaves the fewest unsorted inputs (ties: lowest wires).
export function bestNext(n, net) {
  const base = analyze(n, net).count;
  if (base === 0) return null;
  let best = null;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    const c = analyze(n, [...net, [a, b]]).count;
    if (!best || c < best.count) best = { comparator: [a, b], count: c };
  }
  return best.count < base ? { ...best, before: base } : { comparator: null, count: base, before: base };
}

export function maskToBits(mask, n) { let s = ''; for (let w = 0; w < n; w++) s += (mask >> w) & 1; return s; }

// Text form: "5:0-1 2-3 0-2" (the number of wires, a colon, then the comparators in order).
export function serialize(n, net) { return n + ':' + net.map(([a, b]) => a + '-' + b).join(' '); }
export function parse(text) {
  const t = String(text).trim();
  const m = /^(\d+):\s*(.*)$/.exec(t);
  if (!m) throw new Error('expected "wires:" then pairs like 0-1');
  const n = Number(m[1]);
  if (n < MIN_N || n > MAX_N) throw new Error(`wires must be ${MIN_N} to ${MAX_N}`);
  const net = [];
  const body = m[2].trim();
  if (body) for (const tok of body.split(/[\s,]+/)) {
    const p = /^(\d+)-(\d+)$/.exec(tok);
    if (!p) throw new Error(`cannot read "${tok}"`);
    net.push(makeComparator(Number(p[1]), Number(p[2]), n));
  }
  if (net.length > 60) throw new Error('at most 60 comparators');
  return { n, net };
}

// Ready-made networks (each is checked by the tests).
export function bubble(n) { const net = []; for (let p = n - 1; p > 0; p--) for (let i = 0; i < p; i++) net.push([i, i + 1]); return net; }
export function oddEven(n) { const net = []; for (let r = 0; r < n; r++) for (let i = r % 2; i + 1 < n; i += 2) net.push([i, i + 1]); return net; }
export const OPTIMAL = {
  2: [[0, 1]],
  3: [[0, 1], [1, 2], [0, 1]],
  4: [[0, 1], [2, 3], [0, 2], [1, 3], [1, 2]],
  5: [[0, 1], [3, 4], [2, 4], [2, 3], [1, 4], [0, 3], [0, 2], [1, 3], [1, 2]],
  6: [[0, 5], [1, 3], [2, 4], [1, 2], [3, 4], [0, 3], [2, 5], [0, 1], [2, 3], [4, 5], [1, 2], [3, 4]],
  7: [[0, 6], [2, 3], [4, 5], [0, 2], [1, 4], [3, 6], [0, 1], [2, 5], [3, 4], [1, 2], [4, 6], [2, 3], [4, 5], [1, 2], [3, 4], [5, 6]],
  8: [[0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7], [0, 1], [2, 3], [4, 5], [6, 7], [2, 4], [3, 5], [1, 4], [3, 6], [1, 2], [3, 4], [5, 6]],
};
