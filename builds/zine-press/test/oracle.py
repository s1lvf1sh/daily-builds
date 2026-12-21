"""Independent oracle for Zine Press: builds each booklet from a physical model of folded paper,
instead of the formula the engine uses. Writes test/cases.json.

Model. A sheet has a front side and a back side, each with a left and a right panel. Turn the sheet
over about its vertical axis and the back's left panel sits behind the front's right panel (and the
back's right panel behind the front's left). Fold the sheet down the middle with the front outside:
each half becomes one leaf. For a left-bound book the right half is the leaf that comes first.
Nest the folded sheets (sheet 1 outermost). Reading order is leaf A1, A2 ... As, then Bs ... B1,
turning each leaf front to back (recto, then verso).
"""
import json, random

def split(sheets, per):
    size = per if per > 0 else sheets
    out = []
    while sheets > 0:
        s = min(size, sheets); out.append(s); sheets -= s
    return out

def build(n, rtl, per, keep_back):
    sheets = -(-n // 4); total = sheets * 4; blanks = total - n
    seq = list(range(1, n + 1)) + [None] * blanks
    if keep_back and blanks:
        seq = list(range(1, n)) + [None] * blanks + [n]
    result = []; label = 1
    for s in split(sheets, per):
        # reading order of leaves
        leaves = [('A', i) for i in range(s)] + [('B', i) for i in reversed(range(s))]
        panels = {}                                  # (sheet, side, position) -> label
        for half, i in leaves:
            recto, verso = label, label + 1; label += 2
            # which physical half is this leaf?  Left-bound: A = right half, B = left half.
            right_half = (half == 'A') != rtl
            # The outer face of a half is a front panel; the inner face is the back panel behind it.
            # Right half: front-right / back-left.  Left half: front-left / back-right.
            outer = ('front', 1 if right_half else 0); inner = ('back', 0 if right_half else 1)
            # The first leaves (A) show their outer face first; the last leaves (B) show their inner face first.
            first_face, second_face = (outer, inner) if half == 'A' else (inner, outer)
            panels[(i,) + first_face] = recto; panels[(i,) + second_face] = verso
        for i in range(s):
            f = [seq[panels[(i, 'front', p)] - 1] for p in (0, 1)]
            b = [seq[panels[(i, 'back', p)] - 1] for p in (0, 1)]
            result.append([f, b])
    return {'n': n, 'binding': 'right' if rtl else 'left', 'perSig': per, 'keepBack': bool(keep_back),
            'total': total, 'blanks': blanks, 'sheets': result, 'sigs': split(sheets, per)}

random.seed(20261221)
cases = []
for n in range(1, 61):
    for rtl in (False, True):
        for per in (0, 1, 2, 3, 5):
            for kb in (False, True):
                cases.append(build(n, rtl, per, kb))
for _ in range(200):
    cases.append(build(random.randint(61, 400), random.random() < .5, random.choice([0, 1, 2, 4, 7, 10, 25]), random.random() < .5))
json.dump(cases, open('test/cases.json', 'w'), separators=(',', ':'))
print(len(cases), 'cases;', sum(len(c['sheets']) * 4 for c in cases), 'panels')
