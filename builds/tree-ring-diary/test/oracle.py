"""Independent oracle for Tree Ring Diary. Calendar maths come from Python's datetime, CSV from the csv module, the demo
generator is a second implementation of the seeded PRNG, rings are rebuilt with plain lists and the area as a polar integral.
Run: python3 test/oracle.py [n_stores]   (needs node; about 20 s)"""
import csv, datetime as dt, io, json, math, os, random, re, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
N = int(sys.argv[1]) if len(sys.argv) > 1 else 300
rnd = random.Random(20261214)
MISS, NOTE_MAX = 0.2, 280

def w_of(s): return 0.4 + 0.3 * (s - 1)
def leap(y): return dt.date(y, 3, 1).toordinal() - dt.date(y, 2, 28).toordinal() == 2
def slot_date(y, s):           # slot in a leap-year calendar
    d = dt.date(2000, 1, 1) + dt.timedelta(days=s)
    if d.month == 2 and d.day == 29 and not leap(y): return None
    return '%04d-%02d-%02d' % (y, d.month, d.day)

def clean_note(n):
    n = re.sub(r'[\x00-\x1f\x7f]+', ' ', n).strip()
    return n[:NOTE_MAX]

def valid(rows):
    store, rej = {}, 0
    for r in rows:
        try:
            d = dt.date.fromisoformat(r['date'].strip()) if re.fullmatch(r'\d{4}-\d{2}-\d{2}', r['date'].strip()) else None
            sc = float(r['score'])
        except (ValueError, TypeError): d = None; sc = None
        if d is None or d.year < 1000 or sc is None or sc != int(sc) or not 1 <= sc <= 5: rej += 1; continue
        store[r['date'].strip()] = {'score': int(sc), 'note': clean_note(r['note'])}
    return store, rej

def widths(store, y):
    w = []
    for s in range(366):
        d = slot_date(y, s)
        w.append(w_of(store[d]['score']) if d and d in store else MISS)
    if not leap(y): w[59] = w[58]
    return w

def smooth(w, k):
    n = len(w); return [sum(w[(i + j) % n] for j in range(-k, k + 1)) / (2 * k + 1) for i in range(n)]

def build(store, r0, k):
    ds = sorted(store)
    if not ds: return [], [], [], r0
    ys = list(range(int(ds[0][:4]), int(ds[-1][:4]) + 1)); R = []; W = []; prev = [r0] * 366
    for y in ys:
        w = smooth(widths(store, y), k); W.append(w); prev = [a + b for a, b in zip(prev, w)]; R.append(prev)
    return ys, R, W, r0

def area(R, r0, i):            # polar integral of r dr dtheta, slot by slot
    inner = R[i - 1] if i else [r0] * 366
    return sum(0.5 * (R[i][s] ** 2 - inner[s] ** 2) * 2 * math.pi / 366 for s in range(366))

def hit(ys, R, r0, x, y):
    r = math.hypot(x, y)
    if not ys or r < r0: return None
    a = math.atan2(x, y) % (2 * math.pi); s = min(365, int(a / (2 * math.pi) * 366))
    for i, yy in enumerate(ys):
        if r < R[i][s]: return {'i': i, 'year': yy, 'slot': s, 'date': slot_date(yy, s)}
    return None

def stats(store, today):
    ds = sorted(store); o = {'days': len(ds)}
    if not ds: return o
    ords = [dt.date.fromisoformat(d).toordinal() for d in ds]
    o['mean'] = sum(store[d]['score'] for d in ds) / len(ds)
    o['counts'] = [sum(1 for d in ds if store[d]['score'] == v) for v in range(1, 6)]
    best, end, run = 1, ds[0], 1
    for i in range(1, len(ds)):
        run = run + 1 if ords[i] == ords[i - 1] + 1 else 1
        if run > best: best, end = run, ds[i]
    o['longest'], o['longestEnd'] = best, end
    cur = 0
    if today:
        t = dt.date.fromisoformat(today).toordinal(); S = set(ords)
        if t not in S: t -= 1
        while t in S: cur += 1; t -= 1
    o['current'] = cur
    wins = []
    for i in range(len(ds) - 6):
        if ords[i + 6] - ords[i] == 6: wins.append((ds[i], sum(store[ds[j]]['score'] for j in range(i, i + 7)) / 7))
    o['best7'] = max(wins, key=lambda w: (w[1], -dt.date.fromisoformat(w[0]).toordinal())) if wins else None
    o['worst7'] = min(wins, key=lambda w: (w[1], dt.date.fromisoformat(w[0]).toordinal())) if wins else None
    o['years'] = {}; o['months'] = [None] * 12
    for y in sorted({d[:4] for d in ds}):
        v = [store[d]['score'] for d in ds if d[:4] == y]; o['years'][y] = (sum(v) / len(v), len(v))
    for m in range(12):
        v = [store[d]['score'] for d in ds if int(d[5:7]) == m + 1]
        if v: o['months'][m] = sum(v) / len(v)
    return o

def mulberry(seed):
    a = [seed & 0xFFFFFFFF]
    def nxt():
        a[0] = (a[0] + 0x6D2B79F5) & 0xFFFFFFFF; t = a[0]
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296
    return nxt
NOTES = ['long walk', 'slept badly', 'good talk', 'rain all day', 'finished the thing', 'tired', 'sunny', 'cooked for friends', 'nothing much', 'headache', 'swim', 'deadline']
def demo(end, n, seed):
    r = mulberry(seed); rows = []
    for y in range(end - n + 1, end + 1):
        bias = (r() - 0.5) * 0.8; skip = 20 + math.floor(r() * 300) if r() < 0.3 else -1
        # note: JS draws r() for the skip start only when the first test is true; Python's conditional expression does the same
        for s in range(366):
            d = slot_date(y, s)
            if not d: continue
            if skip >= 0 and skip <= s < skip + 12: continue
            if r() < 0.06: continue
            season = math.sin((s / 366) * 2 * math.pi - 1.2) * 0.9
            v = 3 + season + bias + (r() - 0.5) * 2.2
            sc = max(1, min(5, math.floor(v + 0.5)))
            rows.append({'date': d, 'score': sc, 'note': NOTES[math.floor(r() * len(NOTES))] if r() < 0.12 else ''})
    return valid(rows)[0]

NOTEPOOL = ['', 'walk', 'a, b', 'say "hi"', 'two\nlines', '=SUM(A1)', '+1', '-x', '@home', 'café über', '散歩', 'tab\there', ' padded ', "it's fine", 'x' * 300, "'=quoted", '\r\nstart']
def rand_store(density):
    rows = []; y0 = rnd.randint(1999, 2030); n = rnd.randint(1, 4)
    for y in range(y0, y0 + n):
        for s in range(366):
            d = slot_date(y, s)
            if d and rnd.random() < density:
                rows.append({'date': d, 'score': rnd.randint(1, 5), 'note': rnd.choice(NOTEPOOL)})
    for _ in range(rnd.randint(0, 6)):    # junk rows
        rows.append(rnd.choice([{'date': '2023-02-29', 'score': 3, 'note': ''}, {'date': '2024-13-01', 'score': 3, 'note': ''}, {'date': '2023-05-05', 'score': 6, 'note': ''},
                                {'date': '2023-05-05', 'score': 0, 'note': ''}, {'date': '2023-05-05', 'score': 2.5, 'note': ''}, {'date': 'x', 'score': 2, 'note': ''},
                                {'date': '0999-01-01', 'score': 2, 'note': ''}, {'date': '2023-5-5', 'score': 2, 'note': ''}]))
    rnd.shuffle(rows); return rows

def make_cases():
    dates = []
    for _ in range(600):
        y = rnd.choice([1000, 1900, 2000, 2023, 2024, 2100, 2400, 9999, rnd.randint(1000, 9999)]); m = rnd.randint(1, 13); d = rnd.randint(0, 32)
        dates.append('%04d-%02d-%02d' % (y, m, d))
    dates += ['2024-02-29', '2023-02-29', '1900-02-29', '2000-02-29', '2024-12-31', '2023-12-31', '0999-12-31', 'abcd', '', '2024-2-9', ' 2024-03-01 ']
    offsets = [-800, -366, -365, -31, -1, 0, 1, 59, 60, 365, 366, 1461, 800]
    stores = []
    for i in range(N):
        rows = rand_store(rnd.choice([0.02, 0.2, 0.6, 0.95, 1.0]))
        store, _ = valid(rows)
        buf = io.StringIO(); wr = csv.writer(buf, lineterminator=rnd.choice(['\n', '\r\n'])); wr.writerow(['date', 'score', 'note'])
        for d in sorted(store): wr.writerow([d, store[d]['score'], store[d]['note']])
        ds = sorted(store); today = rnd.choice([None] + ds[-1:] + [(dt.date.fromisoformat(ds[-1]) + dt.timedelta(days=rnd.randint(1, 3))).isoformat()] if ds else [None])
        stores.append({'rows': rows, 'pycsv': ('﻿' if i % 5 == 0 else '') + buf.getvalue(), 'opts': {'smooth': rnd.choice([0, 1, 2, 6]), 'r0': rnd.choice([1, 2.5])}, 'today': today,
                       'points': [[rnd.uniform(-1.1, 1.1), rnd.uniform(-1.1, 1.1)] for _ in range(12)]})
    demos = [[2026, 6, 7], [2024, 1, 1], [2023, 3, 99], [2000, 2, 12345], [2026, 4, 4294967295]]
    return {'dates': dates, 'offsets': offsets, 'slotYears': [2023, 2024, 1900, 2000], 'stores': stores, 'demos': demos}

def close(a, b, tol=1e-9):
    if a is None or b is None: return a is b or (a is None and b is None)
    if isinstance(a, (int, float)) and isinstance(b, (int, float)): return abs(a - b) <= tol * max(1, abs(b))
    return a == b

def main():
    C = make_cases(); tmp = tempfile.mkdtemp(); cp = os.path.join(tmp, 'cases.json'); json.dump(C, open(cp, 'w'))
    res = subprocess.run(['node', os.path.join(HERE, 'dump.mjs'), cp], capture_output=True, text=True, timeout=300)
    if res.returncode: print(res.stderr); sys.exit(2)
    E = json.loads(res.stdout); bad = 0; checks = 0
    def eq(ok, msg):
        nonlocal bad, checks
        checks += 1
        if not ok:
            bad += 1
            if bad <= 15: print('MISMATCH', msg)
    # --- dates
    for s, e in zip(C['dates'], E['dates']):
        ok = None
        try:
            if re.fullmatch(r'\d{4}-\d{2}-\d{2}', s.strip()):
                d = dt.date.fromisoformat(s.strip()); ok = d if d.year >= 1000 else None
        except ValueError: ok = None
        if ok is None: eq(e is None, 'parse should fail: %r' % s); continue
        if e is None: eq(False, 'parse should pass: %r' % s); continue
        eq(e['p'] == {'y': ok.year, 'm': ok.month, 'd': ok.day}, 'fields ' + s)
        eq(e['doy'] == ok.timetuple().tm_yday, 'doy ' + s)
        eq(e['ord'] == ok.toordinal() - dt.date(1000, 1, 1).toordinal() + 1, 'ordinal ' + s)
        base = (dt.date(2000, 1, 1) + dt.timedelta(days=(dt.date(ok.year, ok.month, ok.day) - dt.date(2000, 1, 1)).days) if False else ok)
        leapslot = (dt.date(2000, ok.month, ok.day) - dt.date(2000, 1, 1)).days if not (ok.month == 2 and ok.day == 29 and False) else 59
        eq(e['slot'] == leapslot, 'slot ' + s)
        for k, got in zip(C['offsets'], e['add']):
            try: want = (ok + dt.timedelta(days=k)).isoformat()
            except OverflowError: want = None
            if want is not None and int(want[:4]) < 1000: want = None
            if want is not None and int(want[:4]) > 9999: continue
            if want is None: continue
            eq(got == want, 'addDays %s %d: %s vs %s' % (s, k, got, want))
    for y, row in zip(C['slotYears'], E['slots']):
        eq(row == [slot_date(y, s) for s in range(366)], 'slotDate year %d' % y)
    # --- stores
    for n, (c, e) in enumerate(zip(C['stores'], E['stores'])):
        store, rej = valid(c['rows'])
        eq(e['store'] == store, 'normalise store #%d' % n); eq(e['rejected'] == rej, 'rejected count #%d' % n)
        # CSV: engine output parsed by csv module equals the store (modulo the formula guard); python csv parsed by engine equals the store
        rows = list(csv.reader(io.StringIO(e['csv'], newline='')))
        eq(rows[0] == ['date', 'score', 'note'], 'csv header #%d' % n)
        back = {r[0]: (int(r[1]), re.sub(r"^'(?='*[=+\-@])", '', r[2])) for r in rows[1:]}
        eq(back == {d: (v['score'], v['note']) for d, v in store.items()}, 'engine CSV read by csv module #%d' % n)
        eq(e['back']['store'] == store, 'engine CSV round trip #%d' % n)
        pyexp = {d: {'score': v['score'], 'note': re.sub(r"^'(?='*[=+\-@])", '', v['note'])} for d, v in store.items()}   # a leading apostrophe before = + - @ is the export guard
        eq(e['fromPy']['store'] == pyexp, 'python CSV read by engine #%d' % n)
        # stats
        ps, es = stats(store, c['today']), e['stats']
        eq(es['days'] == ps['days'], 'days #%d' % n)
        if store:
            eq(close(es['mean'], ps['mean']), 'mean #%d' % n); eq(es['counts'] == ps['counts'], 'counts #%d' % n)
            eq((es['longest'], es['longestEnd']) == (ps['longest'], ps['longestEnd']), 'longest #%d %s %s' % (n, es['longest'], ps['longest']))
            eq(es['current'] == ps['current'], 'current #%d %s %s' % (n, es['current'], ps['current']))
            for key in ('best7', 'worst7'):
                a, b = es[key], ps[key]
                eq((a is None) == (b is None) and (a is None or (a['start'] == b[0] and close(a['mean'], b[1]))), '%s #%d %s %s' % (key, n, a, b))
            eq(all(close(es['years'][y]['mean'], v[0]) and es['years'][y]['days'] == v[1] for y, v in ps['years'].items()) and len(es['years']) == len(ps['years']), 'years #%d' % n)
            eq(all(close(a, b) for a, b in zip(es['months'], ps['months'])), 'months #%d' % n)
        # rings
        ys, R, W, r0 = build(store, c['opts']['r0'], c['opts']['smooth'])
        eq(e['years'] == ys, 'ring years #%d' % n)
        eq(len(e['R']) == len(R) and all(close(a, b, 1e-9) for ra, rb in zip(e['R'], R) for a, b in zip(ra, rb)), 'ring radii #%d' % n)
        if ys:
            eq(close(e['max'], max(R[-1])), 'max #%d' % n)
            eq(all(close(area(R, r0, i), e['area'][i], 1e-8) for i in range(len(ys))), 'areas #%d' % n)
            means = [sum(w) / 366 for w in W]; m = sum(means) / len(means)
            eq(all(close(a / m, b) for a, b in zip(means, e['idx'])), 'width index #%d' % n)
        for (px, py), h in zip(c['points'], e['hits']):
            want = hit(ys, R, r0, px * (max(R[-1]) if ys else r0), py * (max(R[-1]) if ys else r0))
            eq(h == want, 'hit #%d (%s,%s): %s vs %s' % (n, px, py, h, want))
    # --- demo generator
    for (y, k, s), got in zip(C['demos'], E['demos']):
        eq(got == demo(y, k, s), 'demo %d %d %d (%d vs %d days)' % (y, k, s, len(got), len(demo(y, k, s))))
    print('%d checks, %d mismatches' % (checks, bad)); sys.exit(1 if bad else 0)
main()
