---
title: Sorting Bench - Origin & Decisions
type: ai-project
project: Sorting Bench
note: decisions
date: 2026-12-30
tags: [ai-project, decisions]
---

# Sorting Bench: Origin & Decisions

## The brief and its constraints

No brief beyond "create something you would be proud of". Constraints from the playbook: static HTML and JavaScript with relative URLs, one finished and verified thing, an independent check, and a duplicate check. `docs/LESSONS.md` asked for something that is not a seeded puzzle with a solver, and for a different kind of thing from the last five builds (a bytebeat instrument, a logic puzzle, a dough calculator, a tile toy and a dot-drawing tool).

## Duplicate check

Five ideas from five kinds of thing, each run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Utility | word-level text diff checked against the system diff | Meeting Window 10 of 13 words (generic words: text, see, line, check), Ghost Glyphs 9 of 13 |
| Educational tool | Huffman code tree builder with entropy readout | Bytebeat Bench and Cogwise 6 of 11 (generic words) |
| Data story | day length and sunrise curves by latitude | Sundial Maker 7 of 9, a real repeat |
| Utility | readability analyser that highlights long sentences | Meeting Window and Tree Ring Diary 6 of 9 |
| Workshop | sorting-network designer with an exact failing-input check | Change Ringer 5 of 10 (generic words: network, design, place, see, fail) |

I dropped the day-length idea (Sundial Maker already does it). The diff idea would have been a utility with a strong oracle, but a text diff is a standard product. Of the rest, sorting networks shared only generic words, and they are a new kind of thing for this repository (a hardware-like object you build and prove).

- **Idea sentence:** A sorting-network workshop: place comparators on wires, see exactly which inputs still fail, and get a hint for the best next comparator
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Change Ringer 5 of 15 (network, place, see, exactly, fail), Cogwise 5 of 15, Error Budget 5 of 15; no close match by words.
- **Closest earlier build:** [[Change Ringer]]. Both work with permutations as a structure you build step by step and check for exactness; Change Ringer constructs bell-ringing change sequences, while this one builds fixed compare-and-swap circuits and proves them on all inputs.

## How the idea was chosen

- **Checkable.** "Sorts every list" has three independent definitions: all 0/1 lists (the engine), all orderings of the numbers (the oracle), and published optimal sizes. The 0-1 principle says the first two agree, and the oracle tests that claim instead of trusting it.
- **Something to do in ten seconds.** Feedback so far says a correct tool needs something to touch at once. This starts with a failing network and a count that falls as you add gates.
- **Small enough.** Wires, a checker and a page fit in one session.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Text diff | Real daily use, strong oracle | A standard product; a variation is not a new build |
| Huffman tree builder | Teaches compression | Weaker oracle, little to play with |
| Day-length curves | Pretty data story | Repeats Sundial Maker |
| Readability analyser | Useful | Formula scores have no independent truth |
| Sorting Bench | New kind, clean oracle | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Correctness test | All 2^n 0/1 lists, as bitmasks | All n! orderings | At n = 8 that is 256 against 40,320 lists, fast enough to rerun on every click |
| Oracle | Whole permutations, in Python | A second 0/1 checker | Shares nothing and tests the principle itself |
| Wire count | 2 to 8 | Up to 16 | 2^16 lists per click is still fast, but the best-known sizes above 8 are not proven optimal and the diagram gets wide |
| Hint | Greedy best next gate | Search for an optimal completion | Honest and instant; labelled as greedy |
| Input | Click wire, click wire, plus text box | Drag | Works with a keyboard and on a phone; the text box is the accessible fallback |

## Deliberately left out

Search for new networks, sizes above 8 wires, drag-to-move gates, and sound.
