"""Independent oracle for Meeting Window. Writes test/cases.json (seeded, reproducible).

It uses Python's zoneinfo and datetime (the operating system's tz database) where the engine uses the
browser's Intl, and defines "how awake" with explicit sets of minutes instead of modular distances.
The slot level is the worst of EVERY minute in the slot, where the engine looks at only the first and last.
"""
import json, random, datetime as dt
from zoneinfo import ZoneInfo

ZONES = ['UTC', 'Europe/London', 'Europe/Paris', 'Europe/Moscow', 'Europe/Istanbul', 'Africa/Cairo', 'Africa/Lagos',
         'Africa/Casablanca', 'Africa/Johannesburg', 'Asia/Dubai', 'Asia/Tehran', 'Asia/Karachi', 'Asia/Kolkata',
         'Asia/Kathmandu', 'Asia/Dhaka', 'Asia/Bangkok', 'Asia/Singapore', 'Asia/Shanghai', 'Asia/Tokyo', 'Asia/Seoul',
         'Australia/Perth', 'Australia/Adelaide', 'Australia/Sydney', 'Australia/Lord_Howe', 'Pacific/Auckland',
         'Pacific/Chatham', 'Pacific/Fiji', 'Pacific/Honolulu', 'America/Anchorage', 'America/Los_Angeles',
         'America/Denver', 'America/Phoenix', 'America/Chicago', 'America/New_York', 'America/Halifax',
         'America/St_Johns', 'America/Sao_Paulo', 'America/Argentina/Buenos_Aires', 'America/Caracas', 'America/Mexico_City',
         'Atlantic/Azores', 'Asia/Jerusalem', 'Asia/Kabul', 'Asia/Yangon', 'Asia/Colombo', 'Pacific/Kiritimati']
UTC = dt.timezone.utc

def at(zone, ms):
    d = dt.datetime.fromtimestamp(ms / 1000, UTC).astimezone(ZoneInfo(zone))
    return d

def offset_min(zone, ms):
    return int(at(zone, ms).utcoffset().total_seconds() // 60)

def local_min(zone, ms):
    d = at(zone, ms)
    return d.hour * 60 + d.minute, (d.weekday() + 1) % 7   # Sunday = 0

def sets_for(p, shoulder):
    s, e = p['start'], p['end']
    if s == e:
        work = set(range(1440))
    elif s < e:
        work = set(range(s, e))
    else:
        work = set(range(s, 1440)) | set(range(0, e))
    sh = {(s - k) % 1440 for k in range(1, shoulder + 1)} | {(e + k) % 1440 for k in range(0, shoulder)}
    return work, sh - work

def lvl(p, ms, weekdays_only, shoulder, cache={}):
    key = (p['start'], p['end'], shoulder)
    if key not in cache:
        cache[key] = sets_for(p, shoulder)
    work, sh = cache[key]
    m, dow = local_min(p['zone'], ms)
    if weekdays_only and dow in (0, 6):
        return 2
    return 0 if m in work else (1 if m in sh else 2)

WEIGHTS = [0, 1, 4]

def scan(people, day0, step=30, weekdays_only=True, shoulder=120, every_minute=True):
    out = []
    for k in range(1440 // step):
        t = day0 + k * step * 60000
        mins = range(step) if every_minute else (0, step - 1)
        lv = [max(lvl(p, t + j * 60000, weekdays_only, shoulder) for j in mins) for p in people]
        out.append((t, lv, max(lv), sum(WEIGHTS[v] for v in lv)))
    return out

def best(slots, step=30):
    key = lambda s: (s[2], s[3])
    m = min(key(s) for s in slots)
    runs = []
    for s in slots:
        if key(s) == m:
            if runs and runs[-1][1] == s[0]:
                runs[-1][1] = s[0] + step * 60000
            else:
                runs.append([s[0], s[0] + step * 60000])
    return m[0], m[0] * 1000000 + m[1], runs

def rand_people(r, n):
    out = []
    for i in range(n):
        s = r.choice([0, 360, 420, 480, 540, 540, 600, 630, 720, 1320])
        ln = r.choice([240, 360, 480, 480, 540, 600])
        out.append({'name': 'p%d' % i, 'zone': r.choice(ZONES), 'start': s, 'end': (s + ln) % 1440})
    return out

def main():
    r = random.Random(20261218)
    cases = {'offsets': [], 'scans': [], 'changes': []}
    lo = int(dt.datetime(1995, 1, 1, tzinfo=UTC).timestamp() * 1000)
    hi = int(dt.datetime(2045, 1, 1, tzinfo=UTC).timestamp() * 1000)
    for z in ZONES:
        for _ in range(40):
            ms = r.randrange(lo, hi)
            m, dow = local_min(z, ms)
            cases['offsets'].append({'zone': z, 'ms': ms, 'off': offset_min(z, ms), 'min': m, 'dow': dow})
    # instants right around real transitions (the minute before and after), found by scanning 2026-2027
    base = int(dt.datetime(2026, 1, 1, tzinfo=UTC).timestamp() * 1000)
    for z in ZONES:
        prev = offset_min(z, base)
        t = base
        while t < base + 2 * 366 * 86400000:
            t += 3600000
            o = offset_min(z, t)
            if o != prev:
                # find the exact minute by bisection
                a, b = t - 3600000, t
                while b - a > 60000:
                    mid = (a + b) // 120000 * 60000
                    if offset_min(z, mid) == prev: a = mid
                    else: b = mid
                for ms in (b - 60000, b, b + 60000):
                    m, dow = local_min(z, ms)
                    cases['offsets'].append({'zone': z, 'ms': ms, 'off': offset_min(z, ms), 'min': m, 'dow': dow})
                prev = o
    for i in range(300):
        n = r.choice([2, 2, 3, 3, 4, 5])
        ppl = rand_people(r, n)
        day0 = (r.randrange(int(dt.datetime(2020, 1, 1, tzinfo=UTC).timestamp()), int(dt.datetime(2032, 1, 1, tzinfo=UTC).timestamp())) // 86400) * 86400000
        wk = r.random() < 0.8
        sh = r.choice([60, 120, 120, 180])
        sl = scan(ppl, day0, 30, wk, sh)
        w, k, runs = best(sl)
        cases['scans'].append({'people': ppl, 'day0': day0, 'weekdaysOnly': wk, 'shoulder': sh,
                               'levels': [s[1] for s in sl], 'scores': [s[3] for s in sl], 'worst': w, 'key': k, 'runs': runs})
    for i in range(100):
        ppl = rand_people(r, r.choice([2, 3]))
        year = r.choice([2024, 2025, 2026, 2027, 2028])
        frm = int(dt.datetime(year, 1, 1, tzinfo=UTC).timestamp() * 1000) + r.randrange(0, 300) * 86400000
        days = 120
        wins = {}
        def w_on(day0):
            if day0 not in wins:
                sl = scan(ppl, day0, 30, True, 120, every_minute=False)
                w, k, runs = best(sl)
                wins[day0] = (w, [(a - day0, b - day0) for a, b in runs], runs)
            return wins[day0]
        evs, seen = [], set()
        end_offs = lambda day0: [offset_min(p['zone'], day0 + 86400000 - 60000) for p in ppl]
        for d in range(days):
            t = frm + d * 86400000
            if end_offs(t) == end_offs(t - 86400000):
                continue
            for i in range(7):
                u = t + i * 86400000
                cur, old = w_on(u), w_on(u - 7 * 86400000)
                if (cur[0], cur[1]) != (old[0], old[1]):
                    if u not in seen:
                        seen.add(u)
                        evs.append({'day': u, 'after': cur[2], 'before': old[2]})
                    break
        evs.sort(key=lambda e: e['day'])
        cases['changes'].append({'people': ppl, 'from': frm, 'days': days, 'events': evs})
    json.dump(cases, open('test/cases.json', 'w'))
    print({k: len(v) for k, v in cases.items()})

main()
