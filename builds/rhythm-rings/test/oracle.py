"""Independent oracle for Rhythm Rings. Python standard library only.
Checks (1) every Euclidean rhythm for n<=16 against a brute-force 'maximally even' search (maximise the sum of pairwise chord lengths, Block and Douthett),
(2) the MIDI files by parsing the bytes and recomputing event times with exact fractions,
(3) the WAV files by decoding PCM and detecting onsets."""
import sys, json, base64, itertools, struct, math
from fractions import Fraction

data = json.load(open(sys.argv[1]))
fails = 0
def fail(m):
    global fails; fails += 1; print('FAIL', m)

def gaps(p):
    on = [i for i, v in enumerate(p) if v]
    if not on: return []
    return [((on[(j + 1) % len(on)] - x) % len(p)) or len(p) for j, x in enumerate(on)]
def necklace(p):
    return min(tuple(p[i:] + p[:i]) for i in range(len(p)))

# (1) brute force: among all patterns with k onsets, those minimising the sum of squared cyclic gaps
checked = 0
for key, pat in data['euclid'].items():
    k, n = map(int, key.split(','))
    if len(pat) != n or sum(pat) != k: fail(f'euclid {key} wrong length/weight'); continue
    best = None; best_set = set()
    for comb in itertools.combinations(range(n), k):
        p = [0] * n
        for c in comb: p[c] = 1
        score = round(sum(math.sin(math.pi * (b - a) / n) for a, b in itertools.combinations(comb, 2)), 9)
        if best is None or score > best: best, best_set = score, {necklace(p)}
        elif score == best: best_set.add(necklace(p))
    if len(best_set) != 1: fail(f'euclid {key}: maximally even set is not a single necklace ({len(best_set)})')
    if necklace(pat) not in best_set: fail(f'euclid {key}: engine pattern {pat} is not maximally even')
    on = [i for i, v in enumerate(pat) if v]
    if k > 1 and round(sum(math.sin(math.pi * (b - a) / n) for a, b in itertools.combinations(on, 2)), 9) != best: fail(f'euclid {key}: chord score differs')
    checked += 1
print('euclid patterns checked against brute force:', checked)

# (2) MIDI
def parse_midi(b):
    assert b[:4] == b'MThd' and struct.unpack('>IHHH', b[4:14]) == (6, 0, 1, 960)
    assert b[14:18] == b'MTrk'
    ln = struct.unpack('>I', b[18:22])[0]; tr = b[22:22 + ln]
    assert len(b) == 22 + ln, 'trailing bytes or wrong length'
    i = 0; t = 0; ons = []; offs = []; tempo = None; end = False
    while i < len(tr):
        d = 0
        while True:
            c = tr[i]; i += 1; d = (d << 7) | (c & 127)
            if not c & 128: break
        t += d
        st = tr[i]
        if st == 0xff:
            typ = tr[i + 1]; l = tr[i + 2]; body = tr[i + 3:i + 3 + l]; i += 3 + l
            if typ == 0x51: tempo = int.from_bytes(body, 'big')
            if typ == 0x2f: end = True; endt = t
        elif st in (0x99, 0x89):
            note, vel = tr[i + 1], tr[i + 2]; i += 3
            (ons if st == 0x99 else offs).append((t, note))
        else: raise AssertionError(f'unexpected status {st:x}')
    assert end and i == len(tr)
    return ons, offs, tempo, endt

NOTE = {'kick': 36, 'snare': 38, 'hat': 42, 'clap': 39, 'clave': 75, 'tom': 45, 'bell': 56}
def lcm(a, b): return a * b // math.gcd(a, b)
mchecked = 0
for case in data['configs']:
    c = case['config']; rings = c['rings']
    ons, offs, tempo, endt = parse_midi(base64.b64decode(case['midi']))
    if tempo != round(60000000 / c['bpm']): fail(f'tempo {tempo} vs bpm {c["bpm"]}')
    if c['mode'] == 'bar': total = 4 * 960
    else: total = 240 * math.lcm(*[len(p) for p in case['patterns']]) if hasattr(math, 'lcm') else 240
    expect = []
    for loop in range(2):
        for r, p in zip(rings, case['patterns']):
            if r.get('mute'): continue
            n = len(p)
            for i, v in enumerate(p):
                if not v: continue
                if c['mode'] == 'bar':
                    t = (Fraction(i * total, n) + Fraction(1, 2)).__floor__()
                    expect.append((loop * total + t, NOTE[r['voice']]))
                else:
                    for rep in range(total // (n * 240)):
                        expect.append((loop * total + (rep * n + i) * 240, NOTE[r['voice']]))
    if sorted(expect) != sorted(ons): fail(f'midi note-ons differ for {c} ({len(expect)} vs {len(ons)})')
    if len(offs) != len(ons): fail('note-off count')
    if endt != 2 * total or (offs and max(t for t, _ in offs) > endt): fail(f'end of track {endt} vs {2*total}')
    # ring patterns must also have the right weight
    for r, p in zip(rings, case['patterns']):
        if 'steps' not in r and (sum(p) != r['k'] or len(p) != r['n']): fail('ring weight')
    mchecked += 1
print('midi files checked:', mchecked)

# (3) WAV onset detection
def decode_wav(b):
    assert b[:4] == b'RIFF' and b[8:16] == b'WAVEfmt '
    ch, sr = struct.unpack('<HI', b[22:28]); bits = struct.unpack('<H', b[34:36])[0]
    assert (ch, bits) == (1, 16) and b[36:40] == b'data'
    n = struct.unpack('<I', b[40:44])[0]; assert len(b) == 44 + n
    return sr, struct.unpack('<%dh' % (n // 2), b[44:])
wchecked = 0
for case in data['wavs']:
    c = case['config']
    sr, pcm = decode_wav(base64.b64decode(case['wav']))
    total = 4 * 960 if c['mode'] == 'bar' else 240 * math.lcm(*[len(p) for p in case['patterns']])
    spt = Fraction(60, c['bpm'] * 960)
    exp = set()
    for p in case['patterns']:
        n = len(p)
        for i, v in enumerate(p):
            if not v: continue
            if c['mode'] == 'bar': exp.add(float(((Fraction(i * total, n) + Fraction(1, 2)).__floor__()) * spt))
            else:
                for rep in range(total // (n * 240)): exp.add(float((rep * n + i) * 240 * spt))
    exp = sorted(exp)
    win = int(sr * 0.001); thr = 2500
    env = [max(abs(x) for x in pcm[i:i + win]) for i in range(0, len(pcm) - win, win)]
    onsets = []; quiet = 99
    for j, v in enumerate(env):
        if v > thr:
            if quiet >= 30: onsets.append(j * win / sr)
            quiet = 0
        else: quiet += 1
    if len(onsets) != len(exp): fail(f'wav onsets {len(onsets)} vs expected {len(exp)}')
    else:
        err = max(abs(a - b) for a, b in zip(onsets, exp))
        print(f'  wav case: {len(exp)} onsets, max timing error {err*1000:.2f} ms')
        if err > 0.003: fail(f'wav timing error {err}')
    if abs(len(pcm) / sr - (float(total * spt) + 0.4)) > 0.01: fail('wav length')
    wchecked += 1
print('wav files checked:', wchecked)
print('FAILED' if fails else 'ALL OK', fails)
sys.exit(1 if fails else 0)
