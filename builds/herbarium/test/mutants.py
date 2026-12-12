"""Mutation check: break the engine one way at a time and make sure the tests notice.
Run: python3 test/mutants.py   (about a minute)"""
import os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = open(os.path.join(HERE, '..', 'src', 'engine.js')).read()
M = [
 ("angle 45 not 90 sign", "else if (c === '+') h -= rad;", "else if (c === '+') h += rad;"),
 ("minus sign", "else if (c === '-') h += rad;", "else if (c === '-') h -= rad;"),
 ("start heading right", "h = Math.PI / 2, depth", "h = 0, depth"),
 ("pop forgets heading", "x = t[0]; y = t[1]; h = t[2]; depth--;", "x = t[0]; y = t[1]; depth--;"),
 ("pop forgets position", "x = t[0]; y = t[1]; h = t[2]; depth--;", "h = t[2]; depth--;"),
 ("depth not counted on push", "stack.push([x, y, h]); depth++;", "stack.push([x, y, h]);"),
 ("depth not restored", "h = t[2]; depth--;", "h = t[2];"),
 ("maxDepth lost", "if (depth > maxDepth) maxDepth = depth;", ""),
 ("leaf not recorded", "leaves.push([x, y, depth]); touch(x, y);", "touch(x, y);"),
 ("bounds ignore y min", "if (py < miny) miny = py;", ""),
 ("bounds ignore x max", "if (px > maxx) maxx = px;", ""),
 ("rewrite one symbol only", "next += r !== undefined ? r : s[i];", "next += (r !== undefined && i === 0) ? r : s[i];"),
 ("cap off by one", "if (next.length > cap) break; }\n      if (next.length > cap) break;", "if (next.length > cap) break; }\n      if (next.length >= cap) break;"),
 ("cap ignored", "if (next.length > cap) break; }\n      if (next.length > cap) break;", "}"),
 ("extra generation", "while (n < g.iter) {", "while (n <= g.iter) {"),
 ("generations count wrong", "s = next; n++;", "s = next; n += 2;"),
 ("capped flag", "t.capped = e.n < g.iter;", "t.capped = false;"),
 ("cap default", "cap: 20000", "cap: 50000"),
 ("axiom length", "axiom: 12", "axiom: 30"),
 ("rule length", "rule: 40", "rule: 80"),
 ("angle upper clamp", "angleMax: 179", "angleMax: 360"),
 ("angle lower clamp", "angleMin: 1,", "angleMin: 0,"),
 ("iter upper clamp", "iterMax: 8", "iterMax: 12"),
 ("iter lower clamp", "iterMin: 1,", "iterMin: 0,"),
 ("angle half step", "Math.round(angle * 2) / 2", "Math.round(angle)"),
 ("NaN angle default", "if (!isFinite(angle)) angle = 25;", "if (!isFinite(angle)) angle = 0;"),
 ("no upper-casing", "String(s == null ? '' : s).toUpperCase()", "String(s == null ? '' : s)"),
 ("keeps unmatched close", "if (ch === ']' && depth === 0) continue;", ""),
 ("open brackets left open", "return out + ']'.repeat(depth);", "return out;"),
 ("overflow check off", "if (out.length + 1 + nd > max) break;", "if (out.length + 1 > max) break;"),
 ("empty axiom allowed", "if (!axiom.length) axiom = 'X';", ""),
 ("bad rule symbol kept", "for (const k of RULED) {\n      const r", "for (const k of ['F','X','Y','Z']) {\n      const r"),
 ("decode field count", "if (p.length !== 6) return null;", "if (p.length < 5) return null;"),
 ("decode length limit", "str.length > 400", "str.length > 4000"),
 ("encode drops Y", "g.rules.Y || ''", "''"),
 ("mutation may return parent", "if (encode(c) !== base && viable(c)) return c;", "if (viable(c)) return c;"),
 ("viability off", "if (encode(c) !== base && viable(c)) return c;", "if (encode(c) !== base) return c;"),
 ("viable lower bound", "t.segs.length >= 4", "t.segs.length >= 0"),
 ("viable needs a branch", "&& t.maxDepth >= 1;", ";"),
 ("viable upper bound", "t.segs.length <= 15000", "t.segs.length <= 150000"),
 ("mutation unseeded", "const c = { axiom: g.axiom, rules: Object.assign({}, g.rules)", "rng = Math.random; rng.int = (n) => Math.floor(Math.random() * n); rng.pick = (a) => a[rng.int(a.length)]; const c = { axiom: g.axiom, rules: Object.assign({}, g.rules)"),
 ("cross takes only a", "const src = rng.int(2) ? a : b;", "const src = a;"),
 ("cross angle only a", "angle: rng.int(2) ? a.angle : b.angle", "angle: a.angle"),
 ("cross skips viability", "return viable(c) ? (rng() < 0.5 ? mutate(c, rng) : c) : mutate(rng.int(2) ? a : b, rng);", "return c;"),
 ("svg skips leaves", "for (const l of t.leaves) out +=", "for (const l of []) out +="),
 ("svg y not flipped", "Y = (y) => (oy - y * sc)", "Y = (y) => (oy + y * sc)"),
 ("svg drops last segment", "for (const s of t.segs) {", "for (const s of t.segs.slice(0, -1)) {"),
 ("svg title unescaped", ".replace(/[<>&\"]/g, '')", ""),
 ("angle jitter bound", "(1 + rng.int(8))", "(1 + rng.int(80))"),
 ("pseudo-random seed", "let a = seed >>> 0;", "let a = 12345;"),
]
base = os.environ.copy()
def run(path):
    env = dict(base, ENGINE=path)
    r = subprocess.run(['node', '--test', os.path.join(HERE, 'engine.test.mjs')], capture_output=True, text=True, env=env)
    return r.returncode
killed = 0; survivors = []; skipped = []
tmp = tempfile.mkdtemp()
for i, (name, a, b) in enumerate(M):
    if a not in SRC:
        skipped.append(name); continue
    p = os.path.join(tmp, f'm{i}.js'); open(p, 'w').write(SRC.replace(a, b, 1))
    if run(p) != 0: killed += 1
    else: survivors.append(name)
tot = len(M) - len(skipped)
print(f'killed {killed} of {tot}; survivors: {survivors}; pattern not found: {skipped}')
sys.exit(0 if not survivors and not skipped else 1)
