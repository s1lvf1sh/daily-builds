# Truss Yard

Build a bridge across a 12 m gorge from steel bars and see what a truck does to it. Every bar is drawn blue when it is being pulled and red when it is being pushed, thicker bars are thicker steel, a faint ghost shows how far the span sags (magnified), and any bar that would snap or buckle is drawn in flashing red. If the bars can fold up like a rectangle, the joints that can move are ringed in orange.

Live: https://s1lvf1sh.github.io/daily-builds/builds/truss-yard/

![A Pratt truss under a 150 kN truck with overloaded bars in red](screenshot.png)

## Play

- **Build:** click a point for a joint. Drag from one joint to another (or click two joints) for a bar. A click on empty space after a joint draws on from it; Escape stops. A joint placed on a bar splits it.
- **Thickness:** click a bar to cycle its steel size (4, 8, 16, 32, 64 cm²). **Erase** removes joints and bars. **Auto-size** gives each bar the thinnest size that carries its worst load.
- The two grey triangles are the abutments (left fixed, right free to slide). Road joints are the ones at height 0; the road between neighbours must be a bar, at most 4 m long.
- The truck (60, 100 or 150 kN) stands on each road joint in turn. Move the slider or press *Drive across*. The budget is a target for you, not a proven minimum.
- Keyboard: focus the grid, arrows move a cursor, Enter places or connects, Delete removes, Escape cancels, Ctrl+Z undoes. A JSON box and a share link save the design.

## Run and test

No build step: open `index.html`.

```
node --test test/engine.test.mjs                                   # 20 tests, incl. the oracle comparison
NODE_PATH=$(npm root -g) node test/browser.test.mjs                # real Chromium, 38 checks (also calls the Python oracle on the page's own design)
node test/mutants.mjs                                              # 75 engine mutants, about 20 seconds
node test/gen_cases.mjs && python3 -I test/oracle.py test/cases.json test/expected.json   # rebuild the oracle answers
```

## How it is checked

- `test/oracle.py` is a separate Python implementation: the stiffness method in 50-digit decimals with a different pivoting order, mechanisms from an exact rational rank (Fractions), and exact integer geometry for edit rules. For statically determinate trusses it also solves by the tension-coefficient method in exact fractions and checks the two methods agree (difference below 1e-20 kN on 240 designs).
- 400 generated designs (939 truck positions, 9,688 bar forces), 300 candidate bars and 150 candidate joints match. The first run found a real engine bug (the dead weight on a support joint was subtracted from the reaction instead of added).
- Hand-worked cases: a triangle with an apex load, an off-centre load, Euler buckling, a virtual-work (energy) check of the sag.
- 38 checks in headless Chromium build a Warren truss with real clicks and drags, run Auto-size, and then give that design to the Python oracle.
- 75 engine mutants: 73 are caught; the other two are argued to be equivalent (see the journal's Build Log).

## What it does not do

A teaching model, not an engineering check: pinned joints and axial forces only, one point load on a joint (never between joints), no wind, fatigue, connections or safety factor, and only the stiffness and strength constants written in `src/truss.js`. Those constants and the capacity formulas are retyped in the oracle, so they are *not* independently checked.
