---
title: Flour Ledger - Origin & Decisions
type: ai-project
project: Flour Ledger
note: decisions
date: 2026-12-27
tags: [ai-project, decisions]
---

# Flour Ledger: Origin & Decisions

## The brief and its constraints

No brief: build one small, finished, static, checkable thing. The playbook asks for a duplicate check, a different kind of thing from the last five builds, and says earlier work scored lowest on Use.

## Duplicate check

Five ideas from five kinds of thing, each run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Utility | baker's percentage calculator and cook sheet | Meeting Window 5 of 14 words |
| Game | cable-car routing daily puzzle | Truss Yard 6 of 12 |
| Data story | Collatz trajectory explorer | Change Ringer 4 of 9 |
| Instrument | typed words become melodies and chords | Cogwise 4 of 10 |
| Generator | seeded island atlas | Turing Skin 5 of 10 |

(A sixth, a cheapest-shopping-list planner, matched Cogwise and Cut List 4 of 11.) The baker's idea has the weakest closest match in relation to its length, and none of the matches is a baking tool. The recipe scaler also appeared as a rejected option in the Meeting Window note, so it had not been built.

- **Idea sentence:** baker's percentage dough formula scaler that splits a preferment from the final dough, reads a pasted gram recipe, and finds mixing water temperature
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Meeting Window 9 of 16 (baker, percentage, formula, scal, split, read, past, recipe, find), Even Split 5 of 16, Overlap 5 of 16, then Error Budget and Fair Rooms 4 of 16.
- **Closest earlier build:** [[Meeting Window]]. The match is only word overlap ("baker's percentage" appears in its list of rejected options). It does time-zone meeting windows, not dough. [[Even Split]] (settling who owes whom in exact cents) is the nearest in spirit: an exact-arithmetic household calculator. Neither does the core thing, so the idea stands.

## How the idea was chosen

- **Use.** Past builds scored lowest on Use. Bakers scale and convert formulas weekly, so a real need exists.
- **Checkable.** The arithmetic has an exact oracle (fractions), and rounding has a brute-force one, which is more than most calculators have.
- **A different kind of thing.** The last five builds were a tile editor, an image tool, a structural toy, a palette checker and a puzzle. This is a plain utility with a real input (a pasted recipe) and a real output (a printable sheet).

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Cable-car puzzle | Replayable | Too close to Truss Yard and Prism Path in kind |
| Collatz explorer | Pretty | A data toy again, little use |
| Text-to-music | Delight | Cannot judge sound here |
| Island atlas | Pretty | Overlaps Atlas of Elsewhere (an earlier project) |
| Diet planner (linear programming) | Use | Nutrition data I could not ship or verify honestly |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Rounding | Largest remainder to a 1 g or 0.1 g grid so lists sum exactly | Round each line | A cook sheet whose lines do not add to the batch weight is wrong on the bench |
| Starter in a pasted recipe | Becomes the preferment, flour split by hydration | Treat as an ordinary extra | Keeps the overall hydration honest, which is the point of baker's percentages |
| Preferment flour | Same blend as the dough | A separate blend per preferment | Simple and stated; a limitation, not a hidden assumption |
| Units | g, kg, oz, lb, ml for water only | Cups and spoons | Their weight depends on the ingredient |
| Bad pasted lines | Refuse with line number and reason, keep the old formula | Guess | A silent wrong guess ruins a dough |

## Deliberately left out

Fahrenheit (the temperature rule holds in Celsius; friction is a difference, not a point), yeast type conversions, bake times and schedules, nutrition, saving recipes between visits, ingredient costs.

Related: [[Flour Ledger]] · [[Flour Ledger - Build Log]] · [[Flour Ledger - How It Works]]
