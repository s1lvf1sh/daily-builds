"""Independent oracle for Recur. Writes test/cases.json.
Uses python-dateutil's rrule (a separate implementation, written by other people) to expand randomly generated
rules, and records the first dates. The JS engine must reproduce them exactly. Seeded, so reruns match."""
import json, os, random, datetime as dt
from dateutil.rrule import rrule, DAILY, WEEKLY, MONTHLY, YEARLY, MO, TU, WE, TH, FR, SA, SU
HERE = os.path.dirname(os.path.abspath(__file__))
rnd = random.Random(20261220)
FREQ = {'DAILY': DAILY, 'WEEKLY': WEEKLY, 'MONTHLY': MONTHLY, 'YEARLY': YEARLY}
WD = [MO, TU, WE, TH, FR, SA, SU]; WDN = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
LIMIT = dt.datetime(2200, 12, 31)

def make():
    freq = rnd.choice(list(FREQ))
    start = dt.date(rnd.choice([2024, 2025, 2026, 2027, 2028, 2096, 2099]), rnd.randint(1, 12), rnd.randint(1, 31 if rnd.random() < .4 else 28)) if False else None
    while start is None:
        try: start = dt.date(rnd.choice([2024, 2025, 2026, 2027, 2028, 2096, 2099]), rnd.randint(1, 12), rnd.randint(1, 31 if rnd.random() < .4 else 28))
        except ValueError: pass
    r = {'freq': freq, 'start': start.isoformat(), 'interval': rnd.choice([1, 1, 1, 2, 3, 5, 7, 12])}
    if rnd.random() < .5: r['wkst'] = rnd.randrange(7)
    ords = freq in ('MONTHLY', 'YEARLY')
    if rnd.random() < .5:
        r['byday'] = [[(rnd.choice([1, 2, 3, 4, -1, -2, 5]) if ords and rnd.random() < .5 else 0), rnd.randrange(7)] for _ in range(rnd.randint(1, 3))]
        seen = set(); r['byday'] = [b for b in r['byday'] if tuple(b) not in seen and not seen.add(tuple(b))]
        # dateutil INTERSECTS numbered and plain weekdays (5MO,MO); RFC 5545 unions them, and Recur follows the RFC.
        # So the random cases never mix the two; test_engine.mjs covers the union with hand-worked dates.
        if any(n for n, _ in r['byday']): r['byday'] = [b for b in r['byday'] if b[0]]
    if freq != 'WEEKLY' and rnd.random() < .3:
        r['bymonthday'] = rnd.sample([1, 2, 5, 10, 15, 28, 29, 30, 31, -1, -2, -5], rnd.randint(1, 3))
    if freq in ('MONTHLY', 'YEARLY', 'DAILY', 'WEEKLY') and rnd.random() < .3:
        r['bymonth'] = sorted(rnd.sample(range(1, 13), rnd.randint(1, 4)))
    if (r.get('byday') or r.get('bymonthday') or r.get('bymonth')) and rnd.random() < .25:
        r['bysetpos'] = rnd.sample([1, 2, -1, -2, 3], rnd.randint(1, 2))
    if r['freq'] == 'WEEKLY' and r.get('bysetpos'):
        # dateutil builds the first week only from DTSTART onward; start on the first day of the week so both agree
        wk = r.get('wkst', 0); sd = start - dt.timedelta(days=(start.weekday() - wk) % 7); r['start'] = sd.isoformat(); start = sd
    e = rnd.random()
    if e < .4: r['count'] = rnd.choice([1, 3, 10, 40])
    elif e < .7:
        r['until'] = (start + dt.timedelta(days=rnd.randint(0, 2500))).isoformat()
    return r

def expand(r, n=60):
    kw = dict(freq=FREQ[r['freq']], dtstart=dt.datetime.fromisoformat(r['start']), interval=r['interval'])
    if 'wkst' in r: kw['wkst'] = r['wkst']
    if r.get('byday'): kw['byweekday'] = [WD[d](n_) if n_ else WD[d] for n_, d in r['byday']]
    if r.get('bymonthday'): kw['bymonthday'] = r['bymonthday']
    if r.get('bymonth'): kw['bymonth'] = r['bymonth']
    if r.get('bysetpos'): kw['bysetpos'] = r['bysetpos']
    if 'count' in r: kw['count'] = r['count']
    until = dt.datetime.fromisoformat(r['until']) if 'until' in r else LIMIT
    kw['until'] = until
    out = []
    for d in rrule(**kw):
        out.append(d.date().isoformat())
        if len(out) >= n: break
    return out

def text(r):
    p = ['FREQ=' + r['freq']]
    if r['interval'] != 1: p.append('INTERVAL=%d' % r['interval'])
    if r.get('bymonth'): p.append('BYMONTH=' + ','.join(map(str, r['bymonth'])))
    if r.get('bymonthday'): p.append('BYMONTHDAY=' + ','.join(map(str, r['bymonthday'])))
    if r.get('byday'): p.append('BYDAY=' + ','.join((str(n) if n else '') + WDN[d] for n, d in r['byday']))
    if r.get('bysetpos'): p.append('BYSETPOS=' + ','.join(map(str, r['bysetpos'])))
    if r.get('wkst'): p.append('WKST=' + WDN[r['wkst']])
    if 'count' in r: p.append('COUNT=%d' % r['count'])
    if 'until' in r: p.append('UNTIL=' + r['until'].replace('-', ''))
    return ';'.join(p)

cases = []
while len(cases) < 1500:
    r = make()
    # skip rules dateutil itself rejects (it is the arbiter of what is legal here)
    try: dates = expand(r)
    except Exception as ex: continue
    cases.append({'text': text(r), 'start': r['start'], 'dates': dates})
# a few hand-picked classics
fixed = [
 ('FREQ=MONTHLY;BYMONTHDAY=31', '2027-01-31'), ('FREQ=YEARLY', '2024-02-29'), ('FREQ=MONTHLY;BYDAY=-1FR', '2027-01-01'),
 ('FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1', '2027-01-01'), ('FREQ=YEARLY;BYMONTH=11;BYDAY=4TH', '2026-11-26'),
 ('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=MO', '2026-12-20'), ('FREQ=WEEKLY;INTERVAL=2;BYDAY=SU,MO;WKST=SU', '2026-12-20'),
 ('FREQ=YEARLY;BYDAY=20MO', '2026-01-01'), ('FREQ=MONTHLY;BYDAY=5MO', '2027-01-01'), ('FREQ=MONTHLY;BYMONTHDAY=13;BYDAY=FR', '2026-01-01'),
]
for t, s in fixed:
    sd = dt.date.fromisoformat(s)
    parts = dict(p.split('=') for p in t.split(';'))
    kw = dict(freq=FREQ[parts['FREQ']], dtstart=dt.datetime.combine(sd, dt.time()), until=LIMIT, interval=int(parts.get('INTERVAL', 1)))
    if 'WKST' in parts: kw['wkst'] = WDN.index(parts['WKST'])
    if 'BYDAY' in parts:
        import re
        kw['byweekday'] = [WD[WDN.index(x[-2:])](int(x[:-2])) if x[:-2] else WD[WDN.index(x)] for x in parts['BYDAY'].split(',')]
    if 'BYMONTHDAY' in parts: kw['bymonthday'] = [int(x) for x in parts['BYMONTHDAY'].split(',')]
    if 'BYMONTH' in parts: kw['bymonth'] = [int(x) for x in parts['BYMONTH'].split(',')]
    if 'BYSETPOS' in parts: kw['bysetpos'] = [int(x) for x in parts['BYSETPOS'].split(',')]
    cases.append({'text': t, 'start': s, 'dates': [d.date().isoformat() for _, d in zip(range(60), rrule(**kw))]})
json.dump(cases, open(os.path.join(HERE, 'cases.json'), 'w'), separators=(',', ':'))
from collections import Counter
print(len(cases), 'cases;', sum(len(c['dates']) for c in cases), 'dates;', Counter(c['text'].split(';')[0] for c in cases))
print('empty:', sum(1 for c in cases if not c['dates']))
