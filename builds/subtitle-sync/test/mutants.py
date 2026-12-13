"""Mutation check: break the engine one way at a time; the unit tests plus the oracle must notice each.
Run: python3 test/mutants.py   (one equivalent mutant was left out: in fix(), after sorting, 'max(start, next.start)' and 'next.start' are always equal)
Run: python3 test/mutants.py   (about a minute)"""
import os, subprocess, sys, shutil, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
SRC = open(os.path.join(ROOT, 'src', 'engine.js')).read()
M = [
 ("BOM not stripped", "if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);", ""),
 ("CR not normalised", "t = t.replace(/\\r\\n?/g, '\\n');", ""),
 ("fraction not padded", "Number((f + '00').slice(0, 3))", "Number(f)"),
 ("hours ignored", "Number(h || 0) * 3600", "0"),
 ("minutes as seconds", "+ Number(m) * 60 +", "+ Number(m) * 6 +"),
 ("hour cap gone", "Math.min(MAX_MS, (Number(h", "((Number(h"),
 ("digit index kept in text", "cur.lines.length > 1 && DIGITS.test(cur.lines[cur.lines.length - 1])", "false"),
 ("digit-only cue loses text", "cur.lines.length > 1 && DIGITS", "cur.lines.length > 0 && DIGITS"),
 ("blank line does not end cue", "open = false;\n      } else if (open)", "} else if (open)"),
 ("skipped counts digits", "!DIGITS.test(line) && !/^WEBVTT/", "!/^WEBVTT/"),
 ("skipped counts header", "!DIGITS.test(line) && !/^WEBVTT/.test(line)", "!DIGITS.test(line)"),
 ("trailing space kept", "x.replace(/\\s+$/, '')", "x"),
 ("vtt detect off", "/^WEBVTT/.test(t) ? 'vtt'", "/WEBVTT$/.test(t) ? 'vtt'"),
 ("stamp hours width", "pad(h, 2)", "pad(h, 1)"),
 ("stamp ms width", "pad(f, 3)", "pad(f, 2)"),
 ("stamp truncates", "Math.round(ms)", "Math.floor(ms)"),
 ("stamp minutes not mod", "Math.floor(ms / 60000) % 60", "Math.floor(ms / 60000) % 61"),
 ("srt index from 0", "(i + 1) + '\\n'", "i + '\\n'"),
 ("vtt header missing", "out.push('WEBVTT\\n')", "out.push('')"),
 ("empty cue body", "c.text === '' ? '' : '\\n' + c.text", "'\\n' + c.text"),
 ("vtt uses comma", "const vtt = fmt === 'vtt', sep = vtt ? '.' : ','", "const vtt = fmt === 'vtt', sep = ','"),
 ("parseTime seconds ms", "Number(m[1]) * 1000", "Number(m[1]) * 100"),
 ("round half down", "Math.floor(num / den + 0.5)", "Math.ceil(num / den - 0.5)"),
 ("round truncates", "Math.floor(num / den + 0.5)", "Math.floor(num / den)"),
 ("shift no clamp", "function shift(cues, ms) { return cues.map((c) => ({ start: clampT(c.start + ms), end: clampT(c.end + ms)", "function shift(cues, ms) { return cues.map((c) => ({ start: c.start + ms, end: c.end + ms"),
 ("clamp upper gone", "Math.max(0, Math.min(MAX_MS, t))", "Math.max(0, t)"),
 ("resync wrong slope", "rnd((t - a1) * k, den)", "rnd((t - a1) * k, den) + 0 * 1 + (k > 5000 ? 1 : 0)"),
 ("resync ends untouched", "end: f(c.end), text: c.text }));\n  }\n\n  // frame", "end: c.end, text: c.text }));\n  }\n\n  // frame"),
 ("resync allows equal anchors", "if (a1 === a2) throw", "if (false) throw"),
 ("refps inverted", "rnd(t * F, T)", "rnd(t * T, F)"),
 ("refps float rate", "Math.round(from * 1000), T = Math.round(to * 1000)", "Math.floor(from), T = Math.floor(to)"),
 ("cps counts newline", ".replace(/\\n/g, '')).length", ").length"),
 ("cps counts utf16", "Array.from(plain(c.text).replace(/\\n/g, '')).length", "plain(c.text).replace(/\\n/g, '').length"),
 ("cps keeps tags", "const n = Array.from(plain(", "const n = Array.from((("),
 ("plain keeps braces", ".replace(/\\{[^}]*\\}/g, '')", ""),
 ("short boundary", "dur < o.minMs", "dur <= o.minMs"),
 ("long boundary", "dur > o.maxMs", "dur >= o.maxMs"),
 ("fast boundary", "cps(c) > o.maxCps", "cps(c) >= o.maxCps"),
 ("wide boundary", "Array.from(l).length > o.maxLine", "Array.from(l).length >= o.maxLine"),
 ("tall boundary", "lines.length > o.maxLines", "lines.length >= o.maxLines"),
 ("overlap boundary", "else if (c.end > n.start)", "else if (c.end >= n.start)"),
 ("order boundary", "if (n.start < c.start)", "if (n.start <= c.start)"),
 ("badtime boundary", "if (dur <= 0)", "if (dur < 0)"),
 ("empty ignores tags", "if (p.trim() === '')", "if (c.text.trim() === '')"),
 ("options ignored", "o = Object.assign({}, OPTS, o || {});\n    const out = [];", "o = OPTS;\n    const out = [];"),
 ("fix no sort", "a.sort((x, y) => x.c.start - y.c.start || x.i - y.i);", ""),
 ("fix unstable sort", "x.c.start - y.c.start || x.i - y.i", "x.c.start - y.c.start || y.i - x.i"),
 ("fix keeps overlaps", "if (s[i].end > s[i + 1].start) s[i].end = Math.max(s[i].start, s[i + 1].start);", ""),
 ("fix no lengthening", "s[i].end = Math.min(s[i].start + o.minMs, Math.max(room, s[i].end));", ""),
 ("fix ignores room", "Math.min(s[i].start + o.minMs, Math.max(room, s[i].end))", "s[i].start + o.minMs"),
 ("fix lengthens zero", "if (d > 0 && d < o.minMs)", "if (d >= 0 && d < o.minMs)"),
]
def run(src):
    d = tempfile.mkdtemp(); shutil.copytree(ROOT, os.path.join(d, 'b'), ignore=shutil.ignore_patterns('shots', 'cases.json'))
    open(os.path.join(d, 'b', 'src', 'engine.js'), 'w').write(src)
    t = subprocess.run(['node', '--test', os.path.join(d, 'b', 'test', 'engine.test.mjs')], capture_output=True, text=True, timeout=120)
    if t.returncode: shutil.rmtree(d); return 'unit'
    o = subprocess.run([sys.executable, os.path.join(d, 'b', 'test', 'oracle.py'), '500'], capture_output=True, text=True, timeout=300)
    shutil.rmtree(d); return 'oracle' if o.returncode else None
only = os.environ.get('ONLY'); killed = 0; survived = []; n = 0
for name, a, b in M:
    if only and only not in name: continue
    n += 1
    if a not in SRC: print('BAD MUTANT (pattern not found):', name); survived.append(name + ' [pattern]'); continue
    r = run(SRC.replace(a, b, 1))
    print(('killed by %-6s ' % r if r else 'SURVIVED          ') + name)
    if r: killed += 1
    else: survived.append(name)
print('%d of %d mutants killed' % (killed, n)); print('survivors:', survived); sys.exit(1 if survived else 0)
