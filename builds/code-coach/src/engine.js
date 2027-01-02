// Code Coach engine: Mastermind-style codes (repeats allowed), feedback, candidate filtering,
// guess analysis and the coach's choice of guess. No DOM, no randomness except what the caller passes in.

export const LIMITS = { minPegs: 3, maxPegs: 4, minColours: 4, maxColours: 8 };

export function makeSpace(pegs, colours) {
  if (!Number.isInteger(pegs) || pegs < LIMITS.minPegs || pegs > LIMITS.maxPegs) throw new Error('pegs must be 3 or 4');
  if (!Number.isInteger(colours) || colours < LIMITS.minColours || colours > LIMITS.maxColours) throw new Error('colours must be 4 to 8');
  const n = colours ** pegs;
  const digits = new Uint8Array(n * pegs);
  for (let i = 0; i < n; i++) { let v = i; for (let p = pegs - 1; p >= 0; p--) { digits[i * pegs + p] = v % colours; v = (v - (v % colours)) / colours; } }
  return { pegs, colours, n, digits, firstGuess: null };
}

export const toIndex = (sp, arr) => arr.reduce((v, d) => v * sp.colours + d, 0);
export const toArray = (sp, i) => Array.from(sp.digits.subarray(i * sp.pegs, (i + 1) * sp.pegs));

// Feedback code = black * (pegs + 1) + white.
export function feedback(sp, g, s) {
  const P = sp.pegs, d = sp.digits, gb = g * P, sb = s * P;
  let black = 0; const cg = [0, 0, 0, 0, 0, 0, 0, 0], cs = [0, 0, 0, 0, 0, 0, 0, 0];
  for (let p = 0; p < P; p++) {
    const a = d[gb + p], b = d[sb + p];
    if (a === b) black++; else { cg[a]++; cs[b]++; }
  }
  let white = 0; for (let c = 0; c < sp.colours; c++) white += Math.min(cg[c], cs[c]);
  return black * (P + 1) + white;
}
export const splitFb = (sp, f) => ({ black: Math.floor(f / (sp.pegs + 1)), white: f % (sp.pegs + 1) });
export const joinFb = (sp, black, white) => black * (sp.pegs + 1) + white;
// A reply that no code can give (more pegs than the code has, or all but one exact).
export function possibleFb(sp, black, white) {
  if (!Number.isInteger(black) || !Number.isInteger(white) || black < 0 || white < 0) return false;
  if (black + white > sp.pegs) return false;
  return !(black === sp.pegs - 1 && white === 1);
}

export function allCodes(sp) { const a = new Array(sp.n); for (let i = 0; i < sp.n; i++) a[i] = i; return a; }

// history: [{guess: index, fb: code}]
export function candidates(sp, history, from = null) {
  let out = from || allCodes(sp);
  for (const h of history) out = out.filter((s) => feedback(sp, h.guess, s) === h.fb);
  return out;
}

// How a guess splits a set of candidates.
export function analyse(sp, guess, cands) {
  const counts = new Map();
  for (const s of cands) { const f = feedback(sp, guess, s); counts.set(f, (counts.get(f) || 0) + 1); }
  const total = cands.length; let worst = 0, sq = 0, ent = 0;
  for (const c of counts.values()) { if (c > worst) worst = c; sq += c * c; const p = c / total; ent -= p * Math.log2(p); }
  return { guess, worst, expected: total ? sq / total : 0, entropy: total ? ent + 0 : 0, classes: counts.size, isCandidate: cands.includes(guess), counts };
}

// The coach's pick: smallest worst case, then a code that could be the answer, then the smallest
// expected size, then the lowest code number.
export function coachPick(sp, cands) {
  if (!cands.length) return null;
  if (cands.length <= 2) return cands[0];
  if (cands.length === sp.n && sp.firstGuess !== null) return sp.firstGuess;
  const inSet = new Set(cands);
  let best = null, bk = null;
  for (let g = 0; g < sp.n; g++) {
    const counts = new Map(); let worst = 0;
    for (const s of cands) { const f = feedback(sp, g, s); const c = (counts.get(f) || 0) + 1; counts.set(f, c); if (c > worst) worst = c; }
    if (bk && worst > bk[0]) continue;
    let sq = 0; for (const c of counts.values()) sq += c * c;
    const k = [worst, inSet.has(g) ? 0 : 1, sq, g];
    if (!bk || cmp(k, bk) < 0) { bk = k; best = g; }
  }
  if (cands.length === sp.n) sp.firstGuess = best;
  return best;
}
const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

// The coach plays a whole game against a known secret. Returns the guesses in order.
export function coachGame(sp, secret, limit = 20) {
  const history = [], guesses = []; let cands = allCodes(sp);
  for (let t = 0; t < limit; t++) {
    const g = coachPick(sp, cands); guesses.push(g);
    const f = feedback(sp, g, secret); history.push({ guess: g, fb: f });
    if (g === secret) return { guesses, solved: true };
    cands = cands.filter((s) => feedback(sp, g, s) === f);
  }
  return { guesses, solved: false };
}

// If no code fits the history, which single rows could be wrong? (Removing that row leaves some code.)
export function blame(sp, history) {
  if (candidates(sp, history).length) return [];
  const out = [];
  for (let i = 0; i < history.length; i++) {
    const rest = history.filter((_, j) => j !== i);
    if (candidates(sp, rest).length) out.push(i);
  }
  return out;
}

// Seeded secret for the daily code (32-bit hash of the text, then mulberry32).
export function seededSecret(sp, text) {
  let h = 1779033703 ^ text.length;
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (Math.imul(h ^ (h >>> 16), 2246822507) ^ Math.imul(h ^ (h >>> 13), 3266489909)) >>> 0;
  a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * sp.n);
}
