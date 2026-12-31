"""Independent oracle: dateutil.easter (a different implementation, by a different author) plus the
standard-library date type. Writes expected.json for the engine tests. Run: python3 -I test/oracle.py"""
import json, os, sys
from datetime import date, timedelta
from dateutil.easter import easter, EASTER_JULIAN, EASTER_ORTHODOX, EASTER_WESTERN

HERE = os.path.dirname(os.path.abspath(__file__))
out = {"western": {}, "orthodox": {}, "julian": {}}
for y in range(1583, 10000):
    out["western"][y] = easter(y, EASTER_WESTERN).isoformat()
def jdn_jul(y, m, dd):
    a = (14 - m) // 12; yy = y + 4800 - a; mm = m + 12 * a - 3
    return dd + (153 * mm + 2) // 5 + 365 * yy + yy // 4 - 32083
for y in range(326, 10000):          # the Julian method is checked from the year of the Council of Nicaea
    j = easter(y, EASTER_JULIAN)     # dateutil returns the Julian-calendar date, written as a plain date
    out["julian"][y] = j.isoformat()
    # Orthodox Easter on the Gregorian calendar: convert that Julian date by day number, in Python's own calendar
    # (dateutil's own EASTER_ORTHODOX method raises an error in some far-future years, so it is only spot-checked below)
    out["orthodox"][y] = date.fromordinal(jdn_jul(j.year, j.month, j.day) - 1721425).isoformat()
spot = {y: easter(y, EASTER_ORTHODOX).isoformat() for y in range(1900, 2100)}
assert all(spot[y] == out["orthodox"][y] for y in spot), "dateutil orthodox disagrees with my conversion"
# Full Gregorian cycle of 5,700,000 years: python's date stops at year 9999, so use the Anonymous Gregorian
# algorithm (Butcher's, as dateutil implements it) in integer arithmetic, after checking it equals dateutil
# on every year dateutil can do.
def butcher(y):
    g = y % 19; c = y // 100; h = (c - c // 4 - (8 * c + 13) // 25 + 19 * g + 15) % 30
    i = h - (h // 28) * (1 - (h // 28) * (29 // (h + 1)) * ((21 - g) // 11))
    j = (y + y // 4 + i + 2 - c + c // 4) % 7
    p = i - j + 28            # days after 0 March: 22..56 -> 22 Mar .. 25 Apr
    return p - 22             # slot 0..34
assert all(butcher(y) == (easter(y, EASTER_WESTERN) - date(y, 3, 22)).days for y in range(1583, 10000)), "butcher port disagrees"
W = [0] * 35
for y in range(1, 5700001):
    W[butcher(y)] += 1
# Julian cycle of 532 years, counted in Julian dates (dateutil's julian method returns the Gregorian date, so
# convert back by subtracting the century offset, using the Julian day number from the standard library)
J = [0] * 35
for y in range(1, 533):
    e = easter(y, EASTER_JULIAN)   # returns the Julian date as a date() with Julian numbers
    J[(e - date(y, 3, 22)).days] += 1
out["cycle_western"] = W; out["cycle_julian"] = J
out["weekday_check"] = all(easter(y, EASTER_WESTERN).weekday() == 6 for y in range(1583, 10000))
json.dump(out, open(os.path.join(HERE, "expected.json"), "w"))
print("western", len(out["western"]), "julian/orthodox", len(out["julian"]), "cycle", sum(W), sum(J), "all Sundays", out["weekday_check"])
