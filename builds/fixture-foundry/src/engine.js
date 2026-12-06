// Fixture Foundry engine: round-robin schedules (circle method with alternating home/away),
// break counting, seeded knockout brackets, seeded shuffle, CSV export, share codec.
// Pure functions, no DOM.

export const MAX_TEAMS = 32;

// Round-robin for n teams (0..n-1). Returns { rounds, byes, m }.
// rounds[r] = list of [home, away]; byes[r] = team resting that round (or -1).
// Even m: circle method with team m-1 fixed. Odd n: a dummy team n is added and its games become byes.
export function roundRobin(n) {
  if (!Number.isInteger(n) || n < 2 || n > MAX_TEAMS) throw new Error('teams must be 2..' + MAX_TEAMS);
  const m = n % 2 ? n + 1 : n, q = m - 1;
  const rounds = [], byes = [];
  for (let r = 0; r < q; r++) {
    const g = [];
    // fixed team m-1 meets team r; venue alternates with the round
    g.push(r % 2 === 0 ? [m - 1, r] : [r, m - 1]);
    for (let i = 1; i < m / 2; i++) {
      const a = (r + i) % q, b = (r - i + q) % q;
      // position i in the circle: the clockwise team is home for even i. Found by search, then proved by test to give n - 2 breaks.
      g.push(i % 2 === 0 ? [a, b] : [b, a]);
    }
    let bye = -1;
    const real = [];
    for (const [h, a] of g) {
      if (h >= n) bye = a; else if (a >= n) bye = h; else real.push([h, a]);
    }
    rounds.push(real); byes.push(bye);
  }
  return { rounds, byes, m, n };
}

// Double round-robin: second half repeats the first with venues swapped.
export function doubleRoundRobin(n) {
  const s = roundRobin(n);
  return { rounds: [...s.rounds, ...s.rounds.map((r) => r.map(([h, a]) => [a, h]))], byes: [...s.byes, ...s.byes], m: s.m, n };
}

// Each team's venue string over the rounds: 'H', 'A' or '-' (bye).
export function venueStrings(sched) {
  const out = Array.from({ length: sched.n }, () => []);
  sched.rounds.forEach((games, r) => {
    for (let t = 0; t < sched.n; t++) out[t][r] = '-';
    for (const [h, a] of games) { out[h][r] = 'H'; out[a][r] = 'A'; }
  });
  return out.map((s) => s.join(''));
}

// A break is two consecutive rounds, both played, at the same venue. A bye resets the run.
export function breaksOf(str) {
  let b = 0;
  for (let i = 1; i < str.length; i++) if (str[i] !== '-' && str[i] === str[i - 1]) b++;
  return b;
}
export function totalBreaks(sched) { return venueStrings(sched).reduce((s, v) => s + breaksOf(v), 0); }

// Fewest breaks any single-round-robin of n teams can have, for even n (de Werra): n - 2.
export const minBreaksEven = (n) => n - 2;

// Deterministic shuffle of team order from a numeric seed (mulberry32 + Fisher-Yates).
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function shuffled(arr, seed) {
  const r = rng(seed), a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Knockout bracket for n teams seeded 1..n. Size = next power of two. Returns first-round slots.
// Standard seeding: slot order is built by repeatedly pairing each seed with (size + 1 - seed).
export function bracketOrder(size) {
  let order = [1];
  for (let s = 2; s <= size; s *= 2) {
    const next = [];
    for (const x of order) next.push(x, s + 1 - x);
    order = next;
  }
  return order;
}
export function bracket(n) {
  if (!Number.isInteger(n) || n < 2 || n > 64) throw new Error('teams must be 2..64');
  let size = 1; while (size < n) size *= 2;
  const order = bracketOrder(size);
  const slots = order.map((s) => (s <= n ? s : null)); // null = empty slot (a bye for the opponent)
  const matches = [];
  for (let i = 0; i < size; i += 2) matches.push([slots[i], slots[i + 1]]);
  const byes = matches.filter((m) => m[0] === null || m[1] === null).map((m) => m[0] ?? m[1]);
  return { size, rounds: Math.log2(size), matches, byes, played: matches.filter((m) => m[0] !== null && m[1] !== null).length };
}

// CSV with RFC 4180 quoting; names that start with = + - @ get a leading apostrophe so spreadsheets don't run them.
export function csvCell(v) {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function toCsv(sched, names) {
  const rows = [['Round', 'Home', 'Away']];
  sched.rounds.forEach((games, r) => {
    for (const [h, a] of games) rows.push([r + 1, names[h], names[a]]);
    if (sched.byes[r] >= 0) rows.push([r + 1, names[sched.byes[r]], '(bye)']);
  });
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// Team names: trim, drop empties, make duplicates distinct ("Reds", "Reds 2").
export function cleanNames(text) {
  const seen = new Map(), out = [];
  for (let s of String(text).split(/\r?\n/)) {
    s = s.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 40);
    if (!s) continue;
    const k = s.toLowerCase(), c = (seen.get(k) || 0) + 1;
    seen.set(k, c);
    out.push(c > 1 ? `${s} ${c}` : s);
    if (out.length >= 64) break;
  }
  return out;
}

// Share link: mode, double flag, seed, names.
export function encode({ names, double, seed, mode }) {
  return [mode === 'ko' ? 'k' : 'r', double ? 'd' : 's', seed >>> 0, ...names.map(encodeURIComponent)].join('~');
}
export function decode(str) {
  try {
    const p = String(str).replace(/^#/, '').split('~');
    if (p.length < 4 || !/^[rk]$/.test(p[0]) || !/^[ds]$/.test(p[1]) || !/^\d{1,10}$/.test(p[2])) return null;
    const names = cleanNames(p.slice(3).map(decodeURIComponent).join('\n'));
    if (names.length < 2) return null;
    return { mode: p[0] === 'k' ? 'ko' : 'rr', double: p[1] === 'd', seed: Number(p[2]) >>> 0, names };
  } catch (e) { return null; }
}
