"""Mutation check: break the engine one way at a time; unit tests plus a short oracle run must notice each.
Equivalent mutants dropped: (1) the lower-bound comparison `<` against `<=` (the scan visits both sides of the split point anyway); (2) swapping the two indices of a pair of stage ratios (both orders are in the pair table, and the product commutes); (3) the tie-break on the smaller driver when two pairs have the same fraction and the same tooth sum (the pairs are then identical, so it cannot matter).
A mutant that makes the engine hang counts as killed (the unit-test run is cut off after 60 s).
Run: python3 test/mutants.py   (ONLY=text runs the mutants whose name contains text)"""
import os, subprocess, sys, shutil, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = open(os.path.join(ROOT, 'src', 'engine.js')).read()
M = [
 ("target decimal digits", "10n ** BigInt(f.length)", "10n ** BigInt(f.length + 1)"),
 ("target colon", "[\\/:]", "[\\/]"),
 ("target not reduced", "const g = gcd(p, q); p /= g; q /= g;", ""),
 ("target low bound", "v >= 1e-4", "v >= 1e-3"),
 ("target high bound", "v <= 1e4", "v <= 1e3"),
 ("teeth min", "a[0] < MIN_TEETH", "a[0] < MIN_TEETH - 3"),
 ("teeth max", "a[a.length - 1] > MAX_TEETH", "a[a.length - 1] > MAX_TEETH + 50"),
 ("teeth needs two", "a.length < 2 ||", "a.length < 1 ||"),
 ("teeth set cap", "a.length > MAX_SET", "a.length > MAX_SET + 1"),
 ("range reversed allowed", "if (lo > hi || hi - lo > MAX_TEETH) return null;", "if (hi - lo > MAX_TEETH) return null;"),
 ("range end exclusive", "for (let n = lo; n <= hi; n++) out.add(n);", "for (let n = lo; n < hi; n++) out.add(n);"),
 ("equal gears allowed", "if (a === b) continue;\n      const g = Number(gcd(a, b))", "const g = Number(gcd(a, b))"),
 ("rep prefers bigger", "a + b < cur.a + cur.b ||", "a + b > cur.a + cur.b ||"),
 ("ratios unsorted", ".sort((x, y) => x.v - y.v);\n  }\n\n  // ---- exact", ";\n  }\n\n  // ---- exact"),
 ("error not exact", "const n = BigInt(N) * t.q, d = BigInt(D) * t.p;", "const n = BigInt(N) * t.q, d = BigInt(D) * t.p + 1n;"),
 ("error not absolute", "abs: n > d ? n - d : d - n", "abs: n > d ? n - d : 0n"),
 ("ties ignore stages", "if (x.stages.length !== y.stages.length) return x.stages.length - y.stages.length;", ""),
 ("ties ignore teeth", "if (x.teeth !== y.teeth) return x.teeth - y.teeth;", ""),
 ("ties ignore text", "return sx < sy ? -1 : sx > sy ? 1 : 0;", "return 0;"),
 ("keeper keeps worst", "if (map.size >= K && better(cand, worst) >= 0) return;", "if (map.size >= K && better(cand, worst) <= 0) return;"),
 ("keeper size", "if (map.size > K) { map.delete(worst.key); }", "if (map.size > K + 1) { map.delete(worst.key); }"),
 ("keeper better rep ignored", "if (cur) { if (better(cand, cur) < 0) { map.set(key, cand); refresh(); } return; }", "if (cur) return;"),
 ("keeper limit", "return worst ? errNum(worst.err) : Infinity;", "return worst ? errNum(worst.err) / 2 : Infinity;"),
 ("scan stops early", "if (e > Math.min(keep.limit(), maxErr) * (1 + slack) + slack * 1e-3) break;\n      hit(i);\n    }\n    for", "if (e >= Math.min(keep.limit(), maxErr)) break;\n      hit(i);\n    }\n    for"),
 ("scan no downward", "for (let i = i0 - 1; i >= 0; i--) {", "for (let i = i0 - 1; i >= i0; i--) {"),
 ("scan no upward", "for (let i = i0; i < V.length; i++) {\n      const e", "for (let i = i0; i < i0; i++) {\n      const e"),
 ("one stage skipped", "    // one stage\n    for (const r of R) if", "    // one stage\n    if (false) for (const r of R) if"),
 ("two stages skipped", "if (S >= 2) {", "if (S >= 3) {"),
 ("three stages skipped", "if (S >= 3) {\n      const M", "if (S >= 4) {\n      const M"),
 ("pair table too big allowed", "if (M * M > MAX_PAIRS)", "if (M * M > MAX_PAIRS * 1000)"),
 ("three-stage sort missing", "idx.sort((x, y) => PV[x] - PV[y]);", ""),
 ("stage count clamp", "Math.min(3, opts.maxStages | 0)", "Math.min(2, opts.maxStages | 0)"),
 ("coaxial sums unequal", "if (!bySum.has(s)) bySum.set(s, []);", "if (!bySum.has(s)) bySum.set(s, []); if (s % 2) continue;"),
 ("coaxial single stage dropped", "// single stage is always allowed\n      for (const r of R)", "// single stage is always allowed\n      if (false) for (const r of R)"),
 ("coaxial uses reduced pairs only", "for (const a of set) for (const b of set) if (a !== b) { const s = a + b;", "for (const a of set) for (const b of set) if (a !== b && gcd(a, b) === 1n) { const s = a + b;"),
 ("teeth total", "teeth: stages.reduce((s, x) => s + x.a + x.b, 0)", "teeth: stages.reduce((s, x) => s + x.a, 0)"),
 ("speed direction", "w = -w * s.a / s.b;", "w = w * s.a / s.b;"),
 ("speed ratio", "w = -w * s.a / s.b;", "w = -w * s.b / s.a;"),
 ("centre distance", "(s.a + s.b) / 2", "(s.a + s.b)"),
 ("ppm unit", "const ppm = r * 1e6;", "const ppm = r * 1e5;"),
 ("exact label", "r === 0 ? 'exact'", "r < 1e-12 ? 'exact'"),
 ("percent switch", "ppm < 10000 ?", "ppm < 1000 ?"),
 ("train text separator", "join(' × ')", "join(' x ')"),
]
only = os.environ.get('ONLY', '')
survived = []; ran = 0
for name, a, b in M:
    if only not in name: continue
    if SRC.count(a) != 1: print('BAD MUTANT (pattern count %d): %s' % (SRC.count(a), name)); survived.append(name + ' (bad pattern)'); continue
    d = tempfile.mkdtemp(); shutil.copytree(os.path.join(ROOT, 'src'), os.path.join(d, 'src')); shutil.copytree(HERE, os.path.join(d, 'test'), ignore=shutil.ignore_patterns('shots'))
    open(os.path.join(d, 'src', 'engine.js'), 'w').write(SRC.replace(a, b)); ran += 1
    try: killed = subprocess.run(['node', '--test', os.path.join(d, 'test', 'engine.test.mjs')], capture_output=True, text=True, timeout=60).returncode != 0
    except subprocess.TimeoutExpired: killed = True; subprocess.run(['pkill', '-f', d])
    if not killed:
        try: o = subprocess.run([sys.executable, os.path.join(d, 'test', 'oracle.py'), '60'], capture_output=True, text=True, timeout=300); killed = o.returncode != 0
        except subprocess.TimeoutExpired: killed = True
    print(('killed   ' if killed else 'SURVIVED ') + name, flush=True)
    if not killed: survived.append(name)
    shutil.rmtree(d, ignore_errors=True)
print('mutants run', ran, 'survived', len(survived), survived)
sys.exit(1 if survived else 0)
