// Liars' Lodge engine: knight-and-knave puzzles, an exact solver, a seeded generator, hints.
// Plain script: works in the browser (window.Lodge) and in Node (module.exports).
(function (root) {
  'use strict';
  // A seating k is an array of booleans: k[i] === true means person i is a knight (always tells the truth).
  // Every person makes exactly one statement. Knights' statements are true, knaves' are false.
  var NAMES = ['Ada', 'Bo', 'Cy', 'Di', 'Eli', 'Fay', 'Gus', 'Hal'];
  var KIND = { true: 'knight', false: 'knave' };

  // Statements (a literal is { a: person, v: boolean } meaning "person a is a knight (v) / knave (!v)"):
  //   { t:'lit', a, v }            "Bo is a knave."
  //   { t:'same', a, b }           "Bo and Cy are the same kind."      { t:'diff', a, b } different kinds
  //   { t:'and'|'or'|'imp', p, q } two literals joined
  //   { t:'count', n }             "Exactly n of us are knaves."
  function lit(k, l) { return k[l.a] === l.v; }
  function evalStmt(s, k) {
    switch (s.t) {
      case 'lit': return k[s.a] === s.v;
      case 'same': return k[s.a] === k[s.b];
      case 'diff': return k[s.a] !== k[s.b];
      case 'and': return lit(k, s.p) && lit(k, s.q);
      case 'or': return lit(k, s.p) || lit(k, s.q);
      case 'imp': return !lit(k, s.p) || lit(k, s.q);
      case 'count': return k.filter(function (x) { return !x; }).length === s.n;
    }
    throw new Error('unknown statement ' + s.t);
  }
  function litText(l, names) { return names[l.a] + ' is a ' + KIND[l.v]; }
  function text(s, names) {
    names = names || NAMES;
    switch (s.t) {
      case 'lit': return litText(s, names) + '.';
      case 'same': return names[s.a] + ' and ' + names[s.b] + ' are the same kind.';
      case 'diff': return names[s.a] + ' and ' + names[s.b] + ' are different kinds.';
      case 'and': return litText(s.p, names) + ' and ' + litText(s.q, names) + '.';
      case 'or': return 'Either ' + litText(s.p, names) + ' or ' + litText(s.q, names) + ' (or both).';
      case 'imp': return 'If ' + litText(s.p, names) + ', then ' + litText(s.q, names) + '.';
      case 'count': return s.n === 1 ? 'Exactly 1 of us is a knave.' : 'Exactly ' + s.n + ' of us are knaves.';
    }
    throw new Error('unknown statement ' + s.t);
  }

  // Seeded random numbers (mulberry32).
  function rng(seed) {
    var a = (seed * 2654435761 + 12345) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function seatings(n) {            // every assignment of kinds, as arrays
    var out = [];
    for (var m = 0; m < (1 << n); m++) { var k = []; for (var i = 0; i < n; i++) k.push(((m >> i) & 1) === 1); out.push(k); }
    return out;
  }
  // A seating works when each person's kind equals the truth of their own statement.
  function works(puzzle, k) {
    for (var i = 0; i < puzzle.n; i++) if (evalStmt(puzzle.statements[i], k) !== k[i]) return false;
    return true;
  }
  function solutions(puzzle) { return seatings(puzzle.n).filter(function (k) { return works(puzzle, k); }); }
  // marks: array of true / false / null (null = undecided).
  function matches(marks, k) { for (var i = 0; i < k.length; i++) if (marks[i] !== null && marks[i] !== undefined && marks[i] !== k[i]) return false; return true; }
  function consistent(puzzle, marks) { return solutions(puzzle).filter(function (k) { return matches(marks, k); }); }

  function randomLit(r, n, notA) {
    var a; do { a = (r() * n) | 0; } while (a === notA);
    return { a: a, v: r() < 0.5 };
  }
  function randomStatement(r, n, me) {
    var x = r(), a, b;
    if (x < 0.20) { var l = randomLit(r, n, me); return { t: 'lit', a: l.a, v: l.v }; }
    if (x < 0.34) { a = randomLit(r, n, me).a; do { b = (r() * n) | 0; } while (b === a || b === me); return { t: r() < 0.5 ? 'same' : 'diff', a: a, b: b }; }
    if (x < 0.78) {
      var p = randomLit(r, n, me), q; do { q = randomLit(r, n, me); } while (q.a === p.a);
      return { t: x < 0.50 ? 'and' : x < 0.64 ? 'or' : 'imp', p: p, q: q };
    }
    return { t: 'count', n: (r() * (n + 1)) | 0 };
  }

  var LEVELS = [{ name: 'Easy', n: 4 }, { name: 'Medium', n: 5 }, { name: 'Hard', n: 6 }, { name: 'Fiendish', n: 7 }];

  // Build a puzzle with exactly one working seating. Start from a random hidden seating, give each
  // person a statement whose truth matches their kind, then re-roll statements that thin out the rivals.
  function generate(seed, level) {
    level = level == null ? 1 : level;
    var n = LEVELS[level].n, r = rng(seed * 8 + level), hidden = [], i;
    for (i = 0; i < n; i++) hidden.push(r() < 0.5);
    function fit(me) {              // a random statement that is correct for the hidden seating
      for (var tries = 0; tries < 200; tries++) {
        var s = randomStatement(r, n, me);
        if (evalStmt(s, hidden) === hidden[me]) return s;
      }
      return { t: 'count', n: hidden.filter(function (x) { return !x; }).length };  // always fits for a knight
    }
    for (var attempt = 0; attempt < 400; attempt++) {
      var st = []; for (i = 0; i < n; i++) st.push(fit(i));
      var puzzle = { seed: seed, level: level, n: n, statements: st };
      var sols = solutions(puzzle).length, rounds = 0;
      while (sols > 1 && rounds < 60) {
        var who = (r() * n) | 0, old = st[who], best = old, bestN = sols;
        for (var c = 0; c < 12; c++) {
          st[who] = fit(who); var cnt = solutions(puzzle).length;
          if (cnt < bestN) { best = st[who]; bestN = cnt; if (cnt === 1) break; }
        }
        st[who] = best; sols = bestN; rounds++;
      }
      if (sols === 1) return puzzle;
    }
    throw new Error('no puzzle for seed ' + seed);
  }

  // What the marks alone settle. For person i and a value v, "v is impossible" when, whatever the
  // undecided people are, i's own statement would not agree with v. Returns a reason or null.
  function localCheck(puzzle, marks, i, v) {
    var free = [], j, k = [];
    for (j = 0; j < puzzle.n; j++) { k.push(j === i ? v : marks[j]); if (j !== i && (marks[j] === null || marks[j] === undefined)) free.push(j); }
    var sawTrue = false, sawFalse = false;
    for (var m = 0; m < (1 << free.length); m++) {
      for (j = 0; j < free.length; j++) k[free[j]] = ((m >> j) & 1) === 1;
      if (evalStmt(puzzle.statements[i], k)) sawTrue = true; else sawFalse = true;
      if (sawTrue && sawFalse) return null;
    }
    // v would need statement truth === v; it is constantly the other value
    if (sawTrue && v === false) return { person: i, value: v, statementIs: true };
    if (sawFalse && v === true) return { person: i, value: v, statementIs: false };
    return null;
  }
  // People whose marks already break their own statement, however the rest turn out.
  function violations(puzzle, marks) {
    var out = [];
    for (var i = 0; i < puzzle.n; i++) if (marks[i] !== null && marks[i] !== undefined && localCheck(puzzle, marks, i, marks[i])) out.push(i);
    return out;
  }
  function isSolved(puzzle, marks) {
    for (var i = 0; i < puzzle.n; i++) if (marks[i] === null || marks[i] === undefined) return false;
    return works(puzzle, marks);
  }
  // A hint: first any person the statements force by themselves (with a reason), then anyone left
  // (settled only by trying a guess through to its contradiction), else a mistake report.
  function hint(puzzle, marks) {
    var sols = consistent(puzzle, marks), i;
    if (!sols.length) return { kind: 'wrong', people: violations(puzzle, marks) };
    for (i = 0; i < puzzle.n; i++) {
      if (marks[i] !== null && marks[i] !== undefined) continue;
      var noKnight = localCheck(puzzle, marks, i, true), noKnave = localCheck(puzzle, marks, i, false);
      if (noKnight && !noKnave) return { kind: 'local', person: i, value: false, because: noKnight };
      if (noKnave && !noKnight) return { kind: 'local', person: i, value: true, because: noKnave };
    }
    for (i = 0; i < puzzle.n; i++) {
      if (marks[i] !== null && marks[i] !== undefined) continue;
      // The puzzle has one working seating, so any seating that fits the marks is that one.
      return { kind: 'forced', person: i, value: sols[0][i] };
    }
    return { kind: 'done' };
  }
  // True when the statements alone, applied one person at a time, settle everyone (no case-splitting).
  function straightDeduction(puzzle) {
    var marks = [], i, progress = true; for (i = 0; i < puzzle.n; i++) marks.push(null);
    while (progress) {
      progress = false;
      for (i = 0; i < puzzle.n; i++) {
        if (marks[i] !== null) continue;
        var a = localCheck(puzzle, marks, i, true), b = localCheck(puzzle, marks, i, false);
        if (a && !b) { marks[i] = false; progress = true; } else if (b && !a) { marks[i] = true; progress = true; }
      }
    }
    return marks.every(function (x) { return x !== null; });
  }
  function dailySeed(d) { return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }

  var api = { NAMES: NAMES, LEVELS: LEVELS, evalStmt: evalStmt, text: text, rng: rng, solutions: solutions, consistent: consistent,
    generate: generate, violations: violations, isSolved: isSolved, hint: hint, straightDeduction: straightDeduction, dailySeed: dailySeed, works: works };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Lodge = api;
})(typeof window !== 'undefined' ? window : globalThis);
