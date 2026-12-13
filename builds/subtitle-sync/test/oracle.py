"""Independent oracle for Subtitle Sync. Parses by locating every timeline in the whole text (not line by line),
does time maths with exact Fractions, and re-implements lint and fix from the README rules.
Run: python3 test/oracle.py   (about 20 s; needs node)"""
import json, math, os, random, re, subprocess, sys
from fractions import Fraction as Fr

HERE = os.path.dirname(os.path.abspath(__file__))
MAXMS = 359999999
T = r'(?:(\d{1,3}):)?(\d{1,2}):(\d{2})[,.](\d{1,3})'
TL = re.compile(r'^[ \t]*' + T + r'[ \t]*-->[ \t]*' + T + r'(?:[ \t].*)?$', re.M)
OPTS = dict(minMs=833, maxMs=7000, maxCps=17, maxLine=42, maxLines=2)

def ms(h, m, s, f):
    return min(MAXMS, (int(h or 0) * 3600 + int(m) * 60 + int(s)) * 1000 + int((f + '00')[:3]))

def parse(text):
    if text.startswith('﻿'): text = text[1:]
    text = text.replace('\r\n', '\n').replace('\r', '\n')
    fmt = 'vtt' if text.startswith('WEBVTT') else 'srt'
    ms_ = list(TL.finditer(text))
    cues = []; skipped = 0
    head = text[:ms_[0].start()] if ms_ else text
    def stray(seg):
        n = 0
        for ln in seg.split('\n'):
            if ln.strip() and not re.fullmatch(r'\s*\d+\s*', ln) and not ln.startswith('WEBVTT'): n += 1
        return n
    skipped += stray(head)
    for k, m in enumerate(ms_):
        end = ms_[k + 1].start() if k + 1 < len(ms_) else len(text)
        seg = text[m.end():end]
        rows = (seg[1:] if seg.startswith('\n') else seg).split('\n')   # drop the newline that ends the timeline row
        if rows and rows[-1] == '' and len(rows) > 1: rows.pop()           # the split artefact after the last newline
        lines = []; ended = False
        for j, ln in enumerate(rows):
            if ln.strip() == '': ended = True; rest = '\n'.join(rows[j + 1:]); break
            lines.append(ln)
        if not ended: rest = ''
        if not ended and len(lines) > 1 and k + 1 < len(ms_) and re.fullmatch(r'\s*\d+\s*', lines[-1]):
            lines.pop()                                          # next cue's index, no blank line between
        cues.append(dict(start=ms(*m.groups()[0:4]), end=ms(*m.groups()[4:8]), text='\n'.join(l.rstrip() for l in lines)))
        skipped += stray(rest)
    return fmt, cues, skipped

def stamp(t, sep):
    t = max(0, min(MAXMS, int(round(t))))
    return '%02d:%02d:%02d%s%03d' % (t // 3600000, t // 60000 % 60, t // 1000 % 60, sep, t % 1000)

def fmt_out(cues, f):
    sep = '.' if f == 'vtt' else ','
    blocks = ['WEBVTT\n'] if f == 'vtt' else []
    for i, c in enumerate(cues):
        head = '' if f == 'vtt' else '%d\n' % (i + 1)
        blocks.append(head + stamp(c['start'], sep) + ' --> ' + stamp(c['end'], sep) + ('\n' + c['text'] if c['text'] != '' else '') + '\n')
    return '\n'.join(blocks)

def rhu(x): return math.floor(Fr(x) + Fr(1, 2))
def clamp(t): return max(0, min(MAXMS, t))
def mk(c, f): return dict(start=clamp(f(c['start'])), end=clamp(f(c['end'])), text=c['text'])
def shift(cues, d): return [mk(c, lambda t: t + d) for c in cues]
def resync(cues, a1, b1, a2, b2): return [mk(c, lambda t: b1 + rhu(Fr((t - a1) * (b2 - b1), a2 - a1))) for c in cues]
def refps(cues, a, b): return [mk(c, lambda t: rhu(Fr(t) * Fr(round(a * 1000), round(b * 1000)))) for c in cues]

def plain(s): return re.sub(r'\{[^}]*\}', '', re.sub(r'<[^>]*>', '', s))
def cps(c):
    d = c['end'] - c['start']
    return math.inf if d <= 0 else len(plain(c['text']).replace('\n', '')) / (d / 1000)
def lint(cues, o=None):
    o = dict(OPTS, **(o or {})); out = []
    for i, c in enumerate(cues):
        d = c['end'] - c['start']; p = plain(c['text']); ls = p.split('\n')
        if d <= 0: out.append((i, 'badtime'))
        if p.strip() == '': out.append((i, 'empty'))
        if i + 1 < len(cues):
            n = cues[i + 1]
            if n['start'] < c['start']: out.append((i, 'order'))
            elif c['end'] > n['start']: out.append((i, 'overlap'))
        if 0 < d < o['minMs']: out.append((i, 'short'))
        if d > o['maxMs']: out.append((i, 'long'))
        if p.strip() != '' and d > 0 and cps(c) > o['maxCps']: out.append((i, 'fast'))
        if any(len(l) > o['maxLine'] for l in ls): out.append((i, 'wide'))
        if len(ls) > o['maxLines']: out.append((i, 'tall'))
    return out
def fix(cues, o=None):
    o = dict(OPTS, **(o or {}))
    s = [dict(c) for _, c in sorted(enumerate(cues), key=lambda p: (p[1]['start'], p[0]))]
    for i in range(len(s) - 1):
        if s[i]['end'] > s[i + 1]['start']: s[i]['end'] = max(s[i]['start'], s[i + 1]['start'])
    for i, c in enumerate(s):
        d = c['end'] - c['start']
        if 0 < d < o['minMs']:
            room = s[i + 1]['start'] if i + 1 < len(s) else MAXMS
            c['end'] = min(c['start'] + o['minMs'], max(room, c['end']))
    return s

# ---------- random cases ----------
WORDS = ['hello', 'world', 'I', 'know', 'what', 'you', 'did', 'last', 'summer', 'no', 'wait', '<i>really</i>', '{\\an8}up', 'Ünï', '日本語', 'a', '-', '...', '<b>Stop</b>']
def rtext(r):
    n = r.choice([0, 1, 1, 2, 2, 3, 3, 5, 9, 14, 22])
    if n == 0: return r.choice(['', '<i></i>', '  '.strip()])
    ws = [r.choice(WORDS) for _ in range(n)]
    lines = []; cur = []
    for w in ws:
        cur.append(w)
        if r.random() < 0.3: lines.append(' '.join(cur)); cur = []
    if cur: lines.append(' '.join(cur))
    if r.random() < 0.1: lines.append('x' * r.randint(40, 50))
    return '\n'.join(lines)
def tsw(t, r, vtt):
    h, m, s, f = t // 3600000, t // 60000 % 60, t // 1000 % 60, t % 1000
    sep = r.choice('.' if vtt else ',.' ) if r.random() < 0.3 else ('.' if vtt else ',')
    fs = '%03d' % f
    if r.random() < 0.2: fs = fs.rstrip('0') or '0'
    if vtt and h == 0 and r.random() < 0.5: return '%02d:%02d%s%s' % (m, s, sep, fs)
    return '%02d:%02d:%02d%s%s' % (h, m, s, sep, fs)
def rcase(seed):
    r = random.Random(seed)
    vtt = r.random() < 0.4
    n = r.choice([0, 1, 2, 3, 5, 8, 15, 30])
    t = r.randint(0, 5000); cues = []
    for i in range(n):
        d = r.choice([0, 300, 700, 900, 1500, 2500, 4000, 6500, 8000, 40000])
        c = dict(start=t, end=t + d - (r.choice([0, 0, 0, 600]) if d > 900 else 0), text=rtext(r))
        if r.random() < 0.12: c['start'] = max(0, t - r.randint(500, 5000))
        cues.append(c); t = t + max(0, d) + r.choice([0, 100, 500, 2000, 7000, 3600000 * r.choice([0, 0, 0, 1, 40])])
    eol = r.choice(['\n', '\r\n'])
    nl = r.random() < 0.15       # drop blank lines between cues, leaving the index to mark the boundary
    out = ('﻿' if r.random() < 0.2 else '') + ('WEBVTT\n\n' if vtt else '')
    if vtt and r.random() < 0.5: out += 'NOTE this is a note\nsecond line\n\n'
    for i, c in enumerate(cues):
        if vtt and r.random() < 0.3: out += 'cue%d\n' % i
        elif not vtt and r.random() < 0.9: out += '%d\n' % (i + 1)
        out += tsw(c['start'], r, vtt) + ' --> ' + tsw(c['end'], r, vtt) + (r.choice([' align:start', '\talign:end line:10%']) if vtt and r.random() < 0.3 else '') + '\n'
        out += c['text'] + '\n'
        out += '\n' if not (nl and not vtt and i + 1 < n and c['text'] != '') else ''
        if vtt and r.random() < 0.1: out += 'NOTE mid\n\n'
    out = out.replace('\n', eol)
    # the parse of a case is whatever the file says; the oracle works that out for itself
    cs = parse(out)[1]
    base = cs or [dict(start=0, end=1000, text='x')]
    a1 = r.choice(base)['start']; a2 = r.choice(base)['start']
    if a1 == a2: a2 = a1 + r.randint(1, 100000)
    return dict(text=out, d=r.randint(-90000, 90000), a1=a1, b1=max(0, a1 + r.randint(-9000, 9000)), a2=a2, b2=max(0, a2 + r.randint(-60000, 60000)),
                f=r.choice([23.976, 24, 25, 29.97, 30, 24.5]), t=r.choice([23.976, 24, 25, 29.97, 30, 60]),
                o=r.choice([None, dict(minMs=500, maxCps=12, maxLine=30, maxLines=3, maxMs=3000)]))

def main(n=800):
    cases = [rcase(s) for s in range(n)]
    p = os.path.join(HERE, 'cases.json'); json.dump(cases, open(p, 'w'))
    out = subprocess.run(['node', os.path.join(HERE, 'dump.mjs'), p], capture_output=True, text=True, timeout=300)
    if out.returncode: print(out.stderr); sys.exit(1)
    got = json.loads(out.stdout); bad = 0; checked = 0; cues_total = 0
    for k, (c, g) in enumerate(zip(cases, got)):
        fmt, cs, sk = parse(c['text'])
        exp = dict(format=fmt, cues=cs, skipped=sk, srt=fmt_out(cs, 'srt'), vtt=fmt_out(cs, 'vtt'), shift=shift(cs, c['d']),
                   refps=refps(cs, c['f'], c['t']), lint=[dict(i=i, kind=k_) for i, k_ in lint(cs, c['o'])], fix=fix(cs, c['o']))
        exp['resync'] = resync(cs, c['a1'], c['b1'], c['a2'], c['b2'])
        exp['fixlint'] = [dict(i=i, kind=k_) for i, k_ in lint(exp['fix'], c['o'])]
        exp['reparse'] = parse(exp['srt'])[1]
        cues_total += len(cs)
        for key in exp:
            checked += 1
            if exp[key] != g[key]:
                bad += 1
                if bad <= 5: print('MISMATCH case', k, key, '\n  oracle', str(exp[key])[:300], '\n  engine', str(g[key])[:300])
        for a, b in zip(cs, g['cps']):
            checked += 1
            ex = cps(a)
            if not (ex == math.inf and b is None) and not (b is not None and abs(ex - b) < 1e-9 * max(1, ex)):
                bad += 1
                if bad <= 5: print('CPS mismatch', k, ex, b)
    print('cases %d, cues %d, comparisons %d, mismatches %d' % (len(cases), cues_total, checked, bad))
    sys.exit(1 if bad else 0)
if __name__ == '__main__': main(int(sys.argv[1]) if len(sys.argv) > 1 else 800)
