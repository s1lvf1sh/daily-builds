"""Independent oracle for Ghost Glyphs.

It re-implements the written spec in Python and takes its facts from Python's own Unicode data
(unicodedata categories, names and NFKC), not from the JavaScript engine's regexes and tables.
It generates seeded random texts, asks the engine (through dump.mjs) to classify and clean them,
and compares every code point. It also sweeps all 1,114,112 code points in two contexts.
Run:  python3 test/oracle.py
"""
import json, os, random, re, subprocess, sys, tempfile, unicodedata as ud

HERE = os.path.dirname(os.path.abspath(__file__))
BIDI_NAME = re.compile(r'LEFT-TO-RIGHT|RIGHT-TO-LEFT|ISOLATE|DIRECTIONAL|ARABIC LETTER MARK')
TYPO_NAMES = {
    'LEFT SINGLE QUOTATION MARK': "'", 'RIGHT SINGLE QUOTATION MARK': "'", 'SINGLE LOW-9 QUOTATION MARK': "'",
    'SINGLE HIGH-REVERSED-9 QUOTATION MARK': "'", 'LEFT DOUBLE QUOTATION MARK': '"', 'RIGHT DOUBLE QUOTATION MARK': '"',
    'DOUBLE LOW-9 QUOTATION MARK': '"', 'DOUBLE HIGH-REVERSED-9 QUOTATION MARK': '"', 'HYPHEN': '-',
    'NON-BREAKING HYPHEN': '-', 'FIGURE DASH': '-', 'EN DASH': '-', 'EM DASH': '--', 'HORIZONTAL BAR': '-',
    'MINUS SIGN': '-', 'HORIZONTAL ELLIPSIS': '...'}
TYPO = {ord(ud.lookup(n)): r for n, r in TYPO_NAMES.items()}
# Cyrillic/Greek letters judged to look like a Latin letter: named by the Latin letter they imitate.
LOOK_NAMES = {
    'CYRILLIC SMALL LETTER A': 'a', 'CYRILLIC SMALL LETTER ES': 'c', 'CYRILLIC SMALL LETTER IE': 'e',
    'CYRILLIC SMALL LETTER O': 'o', 'CYRILLIC SMALL LETTER ER': 'p', 'CYRILLIC SMALL LETTER HA': 'x',
    'CYRILLIC SMALL LETTER U': 'y', 'CYRILLIC SMALL LETTER BYELORUSSIAN-UKRAINIAN I': 'i',
    'CYRILLIC SMALL LETTER JE': 'j', 'CYRILLIC SMALL LETTER DZE': 's', 'CYRILLIC SMALL LETTER PALOCHKA': 'l', 'CYRILLIC SMALL LETTER SHHA': 'h', 'CYRILLIC SMALL LETTER QA': 'q',
    'CYRILLIC SMALL LETTER WE': 'w', 'CYRILLIC SMALL LETTER IZHITSA': 'v',
    'CYRILLIC CAPITAL LETTER A': 'A', 'CYRILLIC CAPITAL LETTER VE': 'B', 'CYRILLIC CAPITAL LETTER ES': 'C',
    'CYRILLIC CAPITAL LETTER IE': 'E', 'CYRILLIC CAPITAL LETTER EN': 'H',
    'CYRILLIC CAPITAL LETTER BYELORUSSIAN-UKRAINIAN I': 'I', 'CYRILLIC CAPITAL LETTER JE': 'J',
    'CYRILLIC CAPITAL LETTER KA': 'K', 'CYRILLIC CAPITAL LETTER EM': 'M', 'CYRILLIC CAPITAL LETTER O': 'O',
    'CYRILLIC CAPITAL LETTER ER': 'P', 'CYRILLIC CAPITAL LETTER DZE': 'S', 'CYRILLIC CAPITAL LETTER TE': 'T',
    'CYRILLIC CAPITAL LETTER HA': 'X', 'CYRILLIC CAPITAL LETTER U': 'Y',
    'GREEK SMALL LETTER OMICRON': 'o', 'GREEK SMALL LETTER NU': 'v', 'GREEK SMALL LETTER ALPHA': 'a',
    'GREEK SMALL LETTER RHO': 'p', 'GREEK CAPITAL LETTER ALPHA': 'A', 'GREEK CAPITAL LETTER BETA': 'B',
    'GREEK CAPITAL LETTER EPSILON': 'E', 'GREEK CAPITAL LETTER ZETA': 'Z', 'GREEK CAPITAL LETTER ETA': 'H',
    'GREEK CAPITAL LETTER IOTA': 'I', 'GREEK CAPITAL LETTER KAPPA': 'K', 'GREEK CAPITAL LETTER MU': 'M',
    'GREEK CAPITAL LETTER NU': 'N', 'GREEK CAPITAL LETTER OMICRON': 'O', 'GREEK CAPITAL LETTER RHO': 'P',
    'GREEK CAPITAL LETTER TAU': 'T', 'GREEK CAPITAL LETTER UPSILON': 'Y', 'GREEK CAPITAL LETTER CHI': 'X'}
LOOK = {ord(ud.lookup(n)): r for n, r in LOOK_NAMES.items()}

def name(c):
    try: return ud.name(chr(c))
    except ValueError: return ''

def script(c):
    ch = chr(c)
    if not ud.category(ch).startswith('L'): return None
    words = name(c).split()
    if 'LATIN' in words: return 'L'
    if words and words[0] == 'CYRILLIC': return 'C'
    if words and words[0] == 'GREEK': return 'G'
    return 'O'

def is_nonchar(c): return 0xFDD0 <= c <= 0xFDEF or (c & 0xFFFE) == 0xFFFE

def base_kind(c):
    ch, cat, nm = chr(c), ud.category(chr(c)), name(c)
    if 0xD800 <= c <= 0xDFFF or is_nonchar(c): return 'broken'
    if 0xE0000 <= c <= 0xE007F: return 'tag'
    if cat == 'Cf' and BIDI_NAME.search(nm): return 'bidi'
    if nm == 'ARABIC LETTER MARK': return 'bidi'
    if nm.startswith('VARIATION SELECTOR-'):
        return 'invisible' if int(nm.split('-')[1]) > 16 else 'variation'
    if cat == 'Cf': return 'invisible'
    if nm in ('COMBINING GRAPHEME JOINER',) or nm.startswith('KHMER VOWEL INHERENT') or nm.startswith('MONGOLIAN FREE VARIATION SELECTOR') \
            or (cat == 'Lo' and 'FILLER' in nm.split()):
        return 'invisible'
    if cat == 'Cc': return None if c in (9, 10, 13) else 'control'
    if cat in ('Zl', 'Zp'): return 'space'
    if cat == 'Zs': return None if c == 0x20 else 'space'
    if cat == 'Co': return 'private'
    if c in TYPO: return 'typographic'
    return None

def analyze(cps):
    n = len(cps)
    kinds = [base_kind(c) for c in cps]
    rep = [None] * n
    for k, c in enumerate(cps):
        if kinds[k] == 'variation':
            prev = cps[k - 1] if k else -1
            nxt = cps[k + 1] if k + 1 < n else -1
            keycap = c == 0xFE0F and nxt == 0x20E3
            kinds[k] = 'invisible' if 0 <= prev < 0x80 and not keycap else None
    for k, c in enumerate(cps):
        if c in (0x200C, 0x200D):
            prev = cps[k - 1] if k else -1
            nxt = cps[k + 1] if k + 1 < n else -1
            if not ((prev < 0 or prev < 0x80) and (nxt < 0 or nxt < 0x80)): kinds[k] = None
    def wc(k):
        cat = ud.category(chr(cps[k]))
        return cat[0] in 'LNM' or kinds[k] == 'invisible'
    s = 0
    while s < n:
        if not wc(s): s += 1; continue
        e = s
        while e < n and wc(e): e += 1
        sc = {script(cps[m]) for m in range(s, e)}
        if 'L' in sc and ('C' in sc or 'G' in sc):
            for m in range(s, e):
                if kinds[m] is None and cps[m] in LOOK: kinds[m] = 'lookalike'; rep[m] = LOOK[cps[m]]
        s = e
    for k, c in enumerate(cps):
        if kinds[k] is None and c >= 0x80:
            nf = ud.normalize('NFKC', chr(c))
            if nf != chr(c) and re.fullmatch(r'[\x21-\x7e]+', nf): kinds[k] = 'fancy'; rep[k] = nf
    for k, c in enumerate(cps):
        kd = kinds[k]
        if kd == 'space': rep[k] = '\n' if c in (0x2028, 0x2029) else ' '
        elif kd == 'typographic': rep[k] = TYPO[c]
        elif kd is not None and rep[k] is None: rep[k] = ''
    return kinds, rep

DEFAULTS = dict(bidi=1, tag=1, invisible=1, lookalike=1, control=1, broken=1, space=1, private=0, typographic=0, fancy=0)

def clean(cps, opts):
    cur = list(cps)
    for _ in range(8):
        kinds, rep = analyze(cur)
        out = []
        for k, c in enumerate(cur):
            if kinds[k] is not None and opts[kinds[k]]: out.extend(ord(x) for x in rep[k])
            else: out.append(c)
        if out == cur: return cur
        cur = out
    return cur

POOL = [97, 98, 90, 49, 32, 10, 9, 45, 46, 35, 0x430, 0x43E, 0x431, 0x44F, 0x420, 0x3B1, 0x3BF, 0x3B2, 0xE9, 0x251,
        0xFF21, 0x1D407, 0x200B, 0x200C, 0x200D, 0x2060, 0xFEFF, 0xAD, 0x202E, 0x2066, 0x2069, 0x200E, 0x61C,
        0xE0041, 0xE0061, 0xE007F, 0xA0, 0x2003, 0x3000, 0x2028, 0x1, 0x7F, 0x85, 0xFE0F, 0xFE00, 0xE0100, 0x1F600,
        0x20E3, 0xE000, 0xD800, 0xDC00, 0xFFFF, 0xFDD0, 0x201C, 0x201D, 0x2019, 0x2014, 0x2026, 0x3164, 0xFFA0, 0x301,
        0x628, 0x4E2D, 0x34F, 0x180B, 0x2161, 0xFB01]

def gen_cases(rng, n):
    cases = []
    for _ in range(n):
        cps = []
        for _ in range(rng.randint(0, 14)):
            c = rng.choice(POOL)
            if 0xD800 <= c <= 0xDFFF and cps and 0xD800 <= cps[-1] <= 0xDFFF: continue  # keep surrogates lone
            cps.append(c)
        opts = {k: rng.random() < 0.5 for k in DEFAULTS}
        cases.append({'cps': cps, 'opts': opts})
    return cases

def run_engine(job):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, 'job.json')
        with open(p, 'w') as f: json.dump(job, f)
        out = subprocess.run(['node', os.path.join(HERE, 'dump.mjs'), p], capture_output=True, text=True, check=True, cwd=HERE)
    return json.loads(out.stdout)

def main():
    seed = int(sys.argv[1]) if len(sys.argv) > 1 else 20261209
    rng = random.Random(seed)
    cases = gen_cases(rng, 4000)
    res = run_engine({'cases': cases, 'sweep': True})
    bad = 0
    for case, got in zip(cases, res['cases']):
        kinds, rep = analyze(case['cps'])
        opts = {k: bool(v) for k, v in case['opts'].items()}
        want_clean = clean(case['cps'], opts)
        hidden = ''.join(chr(c - 0xE0000) for c in case['cps'] if 0xE0020 <= c <= 0xE007E)
        if got['kinds'] != kinds or got['clean'] != want_clean or got['hidden'] != hidden:
            bad += 1
            if bad <= 5: print('MISMATCH', [hex(c) for c in case['cps']], opts, '\n engine', got, '\n oracle', kinds, [hex(c) for c in want_clean])
    print(f'fuzz: {len(cases)} cases, {bad} mismatches (seed {seed})')
    sweep_bad = 0
    total_flagged = {}
    for ctxname, ctx in (('ascii', (97, 98)), ('nonascii', (0xE9, 0xE9))):
        got = res['sweep'][ctxname]  # {cp: kind} for flagged middle chars
        want = {}
        for c in range(0x110000):
            if 0xD800 <= c <= 0xDFFF:
                cps = [ctx[0], c, ctx[1]]
            else:
                cps = [ctx[0], c, ctx[1]]
            kinds, _ = analyze(cps)
            if kinds[1] is not None: want[c] = kinds[1]
        gk = {int(k): v for k, v in got.items()}
        diff = sorted(set(gk) ^ set(want)) + sorted(c for c in set(gk) & set(want) if gk[c] != want[c])
        diff = sorted(set(diff))
        skew = [c for c in diff if ud.category(chr(c)) == 'Cn' and not is_nonchar(c)]  # assigned only in a newer Unicode than Python's
        diff = [c for c in diff if c not in set(skew)]
        print(f'  Unicode versions: node {res["unicode"]}, python {ud.unidata_version}; {len(skew)} code points skipped as unassigned in Python')
        if diff:
            sweep_bad += len(diff)
            for c in diff[:8]: print('SWEEP', ctxname, hex(c), 'engine', gk.get(c), 'oracle', want.get(c), name(c))
        counts = {}
        for v in want.values(): counts[v] = counts.get(v, 0) + 1
        total_flagged[ctxname] = counts
        print(f'sweep {ctxname}: {len(want)} flagged code points, {len(diff)} disagreements', counts)
    # names the engine shows must be the real Unicode names
    nm = res['names']
    name_bad = [(hex(int(k)), v, name(int(k))) for k, v in nm.items() if v != name(int(k))]
    for x in name_bad[:8]: print('NAME', x)
    print(f'names: {len(nm)} checked, {len(name_bad)} wrong')
    if bad or sweep_bad or name_bad: sys.exit(1)
    print('ORACLE OK')

if __name__ == '__main__':
    main()
