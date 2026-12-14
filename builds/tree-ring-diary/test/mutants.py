"""Mutation check: break the engine one way at a time; the unit tests plus the oracle must notice each.
Equivalent mutants left out: quoting notes that contain a newline (notes never contain one, cleanNote removes them) and the CRLF skip in the CSV reader (a stray empty record is dropped anyway), keeping the BOM (JavaScript trim() removes it, so the header is still recognised) and the week-loop bound (the out-of-range window is skipped by the consecutive-days test anyway).
Run: python3 test/mutants.py   (a few minutes; ONLY=text runs the mutants whose name contains text)"""
import os, subprocess, sys, shutil, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = open(os.path.join(ROOT, 'src', 'engine.js')).read()
M = [
 ("leap rule drops 400", "|| y % 400 === 0;", ";"),
 ("leap rule drops 100", "(y % 4 === 0 && y % 100 !== 0)", "(y % 4 === 0)"),
 ("february in common year", "(m === 2 ? (isLeap(y) ? 29 : 28)", "(m === 2 ? (isLeap(y) ? 28 : 29)"),
 ("year floor", "y < 1000 ||", "y < 0 ||"),
 ("month upper", "mo > 12", "mo > 13"),
 ("day lower", "d < 1 ||", "d < 0 ||"),
 ("day upper", "d > mdays(y, mo)", "d >= mdays(y, mo)"),
 ("date not trimmed", "String(s).trim());\n    if (!m) return null;", "String(s));\n    if (!m) return null;"),
 ("doy off by one", "let n = p.d; for (let m = 1; m < p.m; m++) n += mdays(p.y, m);\n    return n;", "let n = p.d - 1; for (let m = 1; m < p.m; m++) n += mdays(p.y, m);\n    return n;"),
 ("slot uses real february", "n += MDAYS[m - 1];\n    return n;", "n += mdays(p.y, m);\n    return n;"),
 ("slotDate hole gone", "(m === 2 && d === 29 && !isLeap(y)) ? null", "false ? null"),
 ("ordinal origin", "for (let y = 1000; y < p.y; y++) n += daysIn(y);", "for (let y = 1000; y <= p.y; y++) n += daysIn(y);"),
 ("addDays backwards", "while (doy < 1) { y--; doy += daysIn(y); }", "while (doy < 1) { y--; doy += 365; }"),
 ("addDays forwards", "while (doy > daysIn(y)) { doy -= daysIn(y); y++; }", "while (doy > daysIn(y)) { doy -= 365; y++; }"),
 ("note controls kept", "[\\u0000-\\u001f\\u007f]+", "[\\u0000-\\u0008]+"),
 ("note not trimmed", ".trim().slice(0, NOTE_MAX)", ".slice(0, NOTE_MAX)"),
 ("note length", "slice(0, NOTE_MAX)", "slice(0, NOTE_MAX + 1)"),
 ("score zero allowed", "score < 1 ||", "score < 0 ||"),
 ("score six allowed", "score > 5)", "score > 6)"),
 ("score fraction allowed", "!Number.isInteger(score) ||", ""),
 ("first duplicate wins", "store[date] = { score, note: cleanNote(r.note) };", "if (!store[date]) store[date] = { score, note: cleanNote(r.note) };"),
 ("rejects not counted", "{ rejected++; continue; }", "{ continue; }"),
 ("csv no quoting of quotes", "s.replace(/\"/g, '\"\"')", "s"),
 ("csv no formula guard", "const guard = (s) => (/^'*[=+\\-@]/.test(s) ? \"'\" + s : s);", "const guard = (s) => s;"),
 ("csv guard ignores apostrophes", "/^'*[=+\\-@]/.test(s) ? \"'\"", "/^[=+\\-@]/.test(s) ? \"'\""),
 ("csv dates unsorted", "const dates = Object.keys(store).sort();\n    return 'date,score,note", "const dates = Object.keys(store);\n    return 'date,score,note"),
 ("csv escaped quote", "if (text[i + 1] === '\"') { cell += '\"'; i += 2; continue; }", "if (false) { cell += '\"'; i += 2; continue; }"),
 ("csv header kept", "if (recs.length && /^date$/i.test(recs[0][0].trim())) recs = recs.slice(1);", ""),
 ("csv note commas lost", "r.slice(2).join(',')", "r[2]"),
 ("csv unguard gone", ".replace(/^'(?='*[=+\\-@])/, '')", ""),
 ("width of score", "0.4 + 0.3 * (score - 1)", "0.4 + 0.3 * score"),
 ("missing width", "MISSING_W = 0.2", "MISSING_W = 0.25"),
 ("leap-day copy gone", "if (!isLeap(y)) w[59] = w[58];", ""),
 ("leap-day copy wrong", "w[59] = w[58]", "w[59] = w[60]"),
 ("smooth not circular", "w[((i + j) % n + n) % n]", "w[Math.max(0, Math.min(n - 1, i + j))]"),
 ("smooth window", "(2 * k + 1)", "(2 * k)"),
 ("default smoothing", "smooth: 6", "smooth: 5"),
 ("default pith", "r0: 1,", "r0: 1.5,"),
 ("rings skip gap years", "for (let y = y0; y <= y1; y++) {", "for (let y = y0; y < y1; y++) {"),
 ("rings not cumulative", "R.push(r); prev = r;", "R.push(r);"),
 ("max wrong", "max: Math.max.apply(null, prev)", "max: Math.max.apply(null, R[0])"),
 ("area slot angle", "(2 * Math.PI / SLOTS)", "(2 * Math.PI / 365)"),
 ("area first ring inner", "i === 0 ? new Array(SLOTS).fill(g.r0)", "i === 0 ? new Array(SLOTS).fill(0)"),
 ("hit angle direction", "Math.atan2(x, y)", "Math.atan2(-x, y)"),
 ("hit pith", "r < g.r0) return null", "r < 0) return null"),
 ("hit boundary", "if (r < g.R[i][s])", "if (r <= g.R[i][s])"),
 ("hit slot clamp", "Math.min(SLOTS - 1, Math.floor(", "Math.min(SLOTS, Math.floor("),
 ("mean wrong", "out.mean = sum / dates.length;", "out.mean = sum / (dates.length + 1);"),
 ("streak start", "let run = 1; out.longest = 1;", "let run = 0; out.longest = 1;"),
 ("streak gap", "ords[i] === ords[i - 1] + 1 ? run + 1 : 1", "ords[i] - ords[i - 1] <= 2 ? run + 1 : 1"),
 ("streak tie", "if (run > out.longest)", "if (run >= out.longest)"),
 ("current ignores yesterday", "if (!set.has(t)) t--;", ""),
 ("current counts forward", "while (set.has(t)) { c++; t--; }", "while (set.has(t)) { c++; t++; }"),
 ("week needs consecutive", "if (ords[i + 6] - ords[i] !== 6) continue;", ""),
 ("week best tie", "m > out.best7.mean", "m >= out.best7.mean"),
 ("week worst tie", "m < out.worst7.mean", "m <= out.worst7.mean"),
 ("month index", "+d.slice(5, 7) - 1", "+d.slice(5, 7)"),
 ("counts index", "out.counts[store[d].score - 1]++", "out.counts[store[d].score % 5]++"),
 ("index baseline", "w.map((v) => v / mean)", "w.map((v) => v / (mean + 0.01))"),
 ("demo seed default", "seed == null ? 7 : seed", "seed == null ? 8 : seed"),
 ("demo gap length", "s < skipFrom + 12", "s < skipFrom + 11"),
 ("demo forget rate", "r() < 0.06", "r() < 0.07"),
 ("demo season phase", "- 1.2) * 0.9", "- 1.1) * 0.9"),
 ("demo rounding", "Math.round(v)", "Math.floor(v)"),
 ("demo notes", "r() < 0.12", "r() < 0.13"),
]
def run(src, n_oracle):
    d = tempfile.mkdtemp(); shutil.copytree(ROOT, os.path.join(d, 'b'), ignore=shutil.ignore_patterns('shots', 'cases.json'))
    open(os.path.join(d, 'b', 'src', 'engine.js'), 'w').write(src)
    t = subprocess.run(['node', '--test', os.path.join(d, 'b', 'test', 'engine.test.mjs')], capture_output=True, text=True, timeout=120)
    if t.returncode: shutil.rmtree(d); return 'unit'
    try: o = subprocess.run([sys.executable, os.path.join(d, 'b', 'test', 'oracle.py'), str(n_oracle)], capture_output=True, text=True, timeout=300)
    except subprocess.TimeoutExpired: shutil.rmtree(d); return 'hang'
    shutil.rmtree(d); return 'oracle' if o.returncode else None
only = os.environ.get('ONLY'); killed = 0; survived = []; n = 0
for name, a, b in M:
    if only and only not in name: continue
    n += 1
    if a not in SRC: print('BAD MUTANT (pattern not found):', name); survived.append(name + ' [pattern]'); continue
    r = run(SRC.replace(a, b, 1), 150)
    print(('killed by %-6s ' % r if r else 'SURVIVED          ') + name, flush=True)
    if r: killed += 1
    else: survived.append(name)
print('%d of %d mutants killed' % (killed, n)); print('survivors:', survived); sys.exit(1 if survived else 0)
