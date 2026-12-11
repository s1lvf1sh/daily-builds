"""Mutation check: break the engine in small ways and make sure the tests notice. Run: python3 test/mutants.py"""
import os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = open(os.path.join(HERE, '..', 'src', 'engine.js'), encoding='utf8').read()
M = [
 ("sinking shed ignored", "r.push(d.sinking ? !up : up);", "r.push(up);"),
 ("unthreaded end counts as shaft 0", "var up = sh >= 0 && raised[sh];", "var up = raised[Math.max(sh, 0)];"),
 ("only first treadle counts", "for (var k = 0; k < tr.length; k++) {", "for (var k = 0; k < Math.min(1, tr.length); k++) {"),
 ("treadles AND instead of OR", "if (row[s]) raised[s] = true;", "if (row[s]) raised[s] = !raised[s];"),
 ("warp float counts picks one short", "run = dd[j][i] ? run + 1 : 0; if (run > warp[i])", "run = dd[j][i] ? run + 1 : 0; if (run - 1 > warp[i])"),
 ("weft float counts warp", "r2 = dd[j2][i2] ? 0 : r2 + 1;", "r2 = dd[j2][i2] ? r2 + 1 : 0;"),
 ("float run not reset", "run = dd[j][i] ? run + 1 : 0;", "run = dd[j][i] ? run + 1 : run;"),
 ("period starts at 2", "for (var p = 1; p < n; p++) {", "for (var p = 2; p < n; p++) {"),
 ("period compares one fewer", "for (var i = 0; i + p < n && ok; i++)", "for (var i = 0; i + p < n - 1 && ok; i++)"),
 ("repeat swaps axes", "return { ends: period(cols), picks: period(rowKeys) };", "return { ends: period(rowKeys), picks: period(cols) };"),
 ("interlacement ignores vertical", "if (j + 1 < P && dd[j][i] !== dd[j + 1][i]) n++;", ""),
 ("interlacement ignores horizontal", "if (i + 1 < E && dd[j][i] !== dd[j][i + 1]) n++;", ""),
 ("shafts used counts unthreaded", "if (s >= 0) u[s] = 1;", "u[s] = 1;"),
 ("twill steps by two", "d.tieup[k][k] = 1; d.tieup[k][(k + 1) % 4] = 1; } d.treadling = straight(4, picks).map(function (t) { return [t]; }); break;\n      case 'herringbone'", "d.tieup[k][k] = 1; d.tieup[k][(k + 2) % 4] = 1; } d.treadling = straight(4, picks).map(function (t) { return [t]; }); break;\n      case 'herringbone'"),
 ("pointed draft repeats the turning shaft", "var m = 2 * n - 2", "var m = 2 * n - 1"),
 ("satin step 2 becomes 1", "return [(j * 2) % 5]", "return [(j * 1) % 5]"),
 ("mirror starts one late", "var n = d.threading.length, h = Math.ceil(n / 2)", "var n = d.threading.length, h = Math.ceil(n / 2) + 1"),
 ("WIF shaft numbering zero-based", "L.push((i + 1) + '=' + (s + 1)); }); L.push('');\n    L.push('[TIEUP]')", "L.push((i + 1) + '=' + s); }); L.push('');\n    L.push('[TIEUP]')"),
 ("WIF reads rising shed backwards", "d.sinking = /^false$/i.test(W['rising shed'] || 'true');", "d.sinking = /^true$/i.test(W['rising shed'] || 'true');"),
 ("WIF treadling reads one-based as zero", "return parseInt(x, 10) - 1; }).filter(function (t) { return t >= 0 && t < treadles; });", "return parseInt(x, 10); }).filter(function (t) { return t >= 0 && t < treadles; });"),
 ("WIF title newline kept", "String(title || 'Untitled').replace(/[\\r\\n]/g, ' ')", "String(title || 'Untitled')"),
 ("WIF size limit removed", "ends <= 400 && picks >= 1 && picks <= 400", "ends <= 4e9 && picks >= 1 && picks <= 4e9"),
 ("sanitize keeps out-of-range shaft", "d.threading[i] = s >= 0 && s < shafts ? s : -1;", "d.threading[i] = s;"),
 ("sanitize keeps out-of-range treadle", "filter(function (v) { return v >= 0 && v < treadles; });", "filter(function (v) { return v >= 0; });"),
 ("sanitize keeps huge palette index", "d.warpColors[i] = c >= 0 && c < PAL.length ? c : 0;", "d.warpColors[i] = c;"),
 ("sanitize drops sinking flag", "d.sinking = !!x.sinking; return d;", "return d;"),
 ("resize loses warp colours", "o.warpColors = Array.from({ length: ends }, function (_, i) { return i < n ? d.warpColors[i] : 0; });", "o.warpColors = Array.from({ length: ends }, function () { return 0; });"),
 ("resize drops treadling", "return j < m ? d.treadling[j].slice() : [];", "return [];"),
 ("encode loses url safety", ".replace(/\\+/g, '-').replace(/\\//g, '_')", ""),
 ("shaft limit lifted", "shafts = clamp(x.shafts, 1, 16)", "shafts = clamp(x.shafts, 1, 1e6)"),
 ("end limit lifted", "E = Math.min(Array.isArray(x.threading) ? x.threading.length : 0, 200)", "E = Array.isArray(x.threading) ? x.threading.length : 0"),
]
survived, killed = [], 0
for name, a, b in M:
    if SRC.count(a) != 1:
        print('BAD MUTANT (pattern count %d): %s' % (SRC.count(a), name)); sys.exit(2)
    with tempfile.NamedTemporaryFile('w', suffix='.js', delete=False, dir=tempfile.gettempdir()) as f:
        f.write(SRC.replace(a, b)); path = f.name
    r = subprocess.run(['node', '--test', os.path.join(HERE, 'engine.test.mjs')], capture_output=True, text=True, env=dict(os.environ, ENGINE=path), timeout=300)
    os.unlink(path)
    if r.returncode != 0: killed += 1; print('killed  ', name)
    else: survived.append(name); print('SURVIVED', name)
print('%d of %d mutants killed' % (killed, len(M)))
if survived: print('survivors:', survived)
