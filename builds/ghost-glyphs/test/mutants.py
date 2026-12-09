"""Mutation check: break the engine in small ways and make sure the tests notice.
Run: python3 test/mutants.py   (about 3 minutes; the slow oracle only runs for mutants the unit tests miss)
"""
import os, subprocess, sys, tempfile
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = open(os.path.join(HERE, '..', 'src', 'engine.js'), encoding='utf8').read()
M = [
 ("RLO dropped from direction controls", "0x202A, 0x202B, 0x202C, 0x202D, 0x202E,", "0x202A, 0x202B, 0x202C, 0x202D,"),
 ("Hangul filler not blank", "0x180F, 0x3164, 0xFFA0]", "0x180F, 0xFFA0]"),
 ("no-break space ignored", "return c === 0x20 ? null : 'space';", "return null;"),
 ("joiner rule: and -> or", "if (!(pa && na)) j.kind = null;", "if (!(pa || na)) j.kind = null;"),
 ("joiner at the edge counts as non-ASCII", "var pa = pv < 0 || pv < 0x80, na = nx < 0 || nx < 0x80;", "var pa = pv >= 0 && pv < 0x80, na = nx >= 0 && nx < 0x80;"),
 ("variation selector after any control", "(prev >= 0 && prev < 0x80 && !keycap)", "(prev >= 0 && prev < 0x20 && !keycap)"),
 ("keycap not recognised", "(prev >= 0 && prev < 0x80 && !keycap)", "(prev >= 0 && prev < 0x80)"),
 ("Cyrillic a maps to b", "0x430: 'a'", "0x430: 'b'"),
 ("Roman numeral counts as Latin", " && RE_L.test(cps[m].ch)) hasLatin", ") hasLatin"),
 ("lookalike with no Latin word", "if (hasLatin && hasOther)", "if (hasLatin || hasOther)"),
 ("invisible breaks a word", "|| o.kind === 'invisible'; };", "; };"),
 ("tag range one short", "c >= 0xE0000 && c <= 0xE007F) return 'tag'", "c >= 0xE0000 && c <= 0xE007E) return 'tag'"),
 ("noncharacter test too narrow", "(c & 0xFFFE) === 0xFFFE", "c === 0xFFFE"),
 ("carriage return flagged", "(c === 9 || c === 10 || c === 13) ? null", "(c === 9 || c === 10) ? null"),
 ("line separator becomes a space", "? '\\n' : ' '", "? ' ' : ' '"),
 ("em dash becomes one hyphen", "0x2014: '--'", "0x2014: '-'"),
 ("fancy pattern too narrow", "/^[\\x21-\\x7E]+$/.test(n)", "/^[\\x30-\\x7E]+$/.test(n)"),
 ("clean runs a single pass", "n < 8; n++", "n < 1; n++"),
 ("lookalikes not counted as visible", "if (p.kind === 'lookalike' || p.kind === 'fancy'", "if (p.kind === 'fancy'"),
 ("decodeTags range one short", "c >= 0xE0020 && c <= 0xE007E) out += String.fromCharCode", "c >= 0xE0020 && c <= 0xE007D) out += String.fromCharCode"),
 ("escapeText escapes typographic marks", "o.kind !== 'typographic' && o.kind !== 'fancy' ?", "o.kind !== 'fancy' ?"),
 ("column does not reset", "line++; col = 0;", "line++;"),
 ("ZWNJ no longer context-checked", "if (j.cp === 0x200D || j.cp === 0x200C)", "if (j.cp === 0x200D)"),
 ("private use cleaned by default", "private: false, typographic", "private: true, typographic"),
 ("offset counts code points", "i += ch.length;", "i += 1;"),
 ("format characters not recognised", "RE_CF = /^\\p{Cf}$/u", "RE_CF = /^\\u200B$/u"),
 ("space replacement is empty", "p.rep = (p.cp === 0x2028 || p.cp === 0x2029) ? '\\n' : ' ';", "p.rep = '';"),
 ("hidden message ignores tag space", "p.cp >= 0xE0020 && p.cp <= 0xE007E) hidden", "p.cp >= 0xE0021 && p.cp <= 0xE007E) hidden"),
 ("ZWJ treated as always fine", "if (!(pa && na)) j.kind = null;", "j.kind = null;"),
 ("control characters ignored", "return (c === 9 || c === 10 || c === 13) ? null : 'control';", "return null;"),
 ("private use ignored", "if (RE_CO.test(ch)) return 'private';", ""),
]
survived, killed = [], 0
for name, a, b in M:
    if SRC.count(a) != 1:
        print('NOT APPLIED (pattern found %d times):' % SRC.count(a), name); sys.exit(2)
    with tempfile.TemporaryDirectory() as d:
        open(os.path.join(d, 'engine.js'), 'w', encoding='utf8').write(SRC.replace(a, b))
        env = dict(os.environ, ENGINE=os.path.join(d, 'engine.js'), GG_NO_ORACLE='1')
        r = subprocess.run(['node', '--test', os.path.join(HERE, 'engine.test.mjs')], capture_output=True, text=True, env=env)
        how = 'unit tests'
        if r.returncode == 0:
            env.pop('GG_NO_ORACLE')
            r = subprocess.run(['node', '--test', os.path.join(HERE, 'engine.test.mjs')], capture_output=True, text=True, env=env)
            how = 'oracle'
        if r.returncode != 0: killed += 1; print('killed by %-10s %s' % (how, name))
        else: survived.append(name); print('SURVIVED', name)
print('%d of %d mutants killed' % (killed, len(M)))
if survived: print('survivors:', survived); sys.exit(1)
