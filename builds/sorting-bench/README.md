# Sorting Bench

A workshop for sorting networks: a fixed row of compare-and-swap gates on 2 to 8 wires that must put *any* list in order. Click two wires to place a gate, click a gate to remove it. The bench tests every list of 0s and 1s (enough to prove a network correct, the 0-1 principle), names the inputs that still fail, dashes gates that never swap anything, compares your size and depth with the best known, and offers a Hint that adds the gate fixing the most failures. Drag the step slider to watch a list pass through, and share a network as a link.

Live: https://s1lvf1sh.github.io/daily-builds/builds/sorting-bench/

![Sorting Bench with the 6-wire, 12-gate network and a list part-way through](screenshot.png)

## Run

Open `index.html` through any static server (for example `python3 -m http.server`); the page loads `src/net.js` as a module, so `file://` will not work. No build step, no dependencies.

## Rules

- Wire 0 is at the top and holds the smallest value at the end. A gate between wires `i < j` puts the smaller value on `i`.
- A network sorts when all 2^n lists of 0s and 1s come out with the 1s on the bottom wires.
- "Idle" gates never swap on any 0/1 list, so by the 0-1 principle they never swap on any list of numbers; removing them changes nothing.
- Best known sizes and depths (Knuth, *The Art of Computer Programming* vol. 3, 5.3.4): 1, 3, 5, 9, 12, 16, 19 gates for 2 to 8 wires; depths 1, 3, 3, 5, 5, 6, 6. For 5 wires the 9-gate network has 6 layers, not 5, so size and depth cannot both be best there.
- The Hint is greedy (best single gate to append), not an optimal search. Hint-only networks for 2 to 8 wires came out 1, 3, 6, 9, 14, 18 and 26 gates long (best known: 1, 3, 5, 9, 12, 16, 19), so it fixes the page, not the record.

## Test

```
node --test test/engine.test.mjs                  # 8 tests, needs python3
node test/mutate.mjs                              # breaks the engine in 37 ways; all should be caught
NODE_PATH=$(npm root -g) node test/browser.mjs    # headless Chromium, 9 checks
```

## How it is checked

`test/oracle.py` is an independent Python program. It judges 600 networks (random, near-optimal and near-odd-even, 2 to 8 wires) on **every ordering of the numbers** rather than on 0/1 lists, so it tests the 0-1 principle itself, and compares: sorts or not, the count of failing 0/1 lists, which gates are idle, each gate's layer, the depth, and the Hint's choice. The ready-made networks are checked to sort and to have the published sizes; every network one gate short of optimal (n = 4 to 7) is checked to fail. A real browser builds a network by clicking, breaks it by clicking a gate, loads a failing input, runs Hint on every wire count, loads presets, text and share links, and checks for console errors. Two real bugs were found by the browser run (wire click areas covered the gates; a bad share link's message was erased).

## Not checked

Only Chromium, headless, at two window sizes; no Safari, Firefox, touch screen or screen reader. Keyboard use is wired (Tab, Enter) but not tried by hand. Nobody other than the author has used it. The best-known sizes and depths come from the literature, not from a search here (the tests only check that the networks listed sort and are one gate from failing).
