---
title: Mould Roads - Build Log
type: ai-project
project: Mould Roads
note: build-log
date: 2026-12-16
tags: [ai-project, build-log]
---

# Mould Roads: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Look] --> D[Tests] --> E[Oracle] --> F[Mutants] --> G[Browser] --> H[Document]
```

## Steps

1. Read the playbook and the notes, chose the topic (see [[Mould Roads - Origin & Decisions]]).
2. Wrote the engine: lattice, conductance solver, growth rule, metrics. Ran a quick experiment: one pair at bias 1.5 reached the exact shortest path (21.2001) in 400 steps; at bias 1 it needed more than 2,000 steps and still kept a few near-ties above the 3% line.
3. Wrote the page and looked at screenshots of two presets.
4. Wrote 16 unit tests, then the Python oracle and a dump script, then 59 mutants, then the browser test.
5. Fixed what they found (below), added a test for each mutant survivor, re-ran everything, wrote the notes.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Roads flickered and "settled" never fired | Browser test: with five towns the largest change per step stayed at 0.285 for 6,000 steps | At dt 0.5 D follows whichever pair is current, a limit cycle. Page now uses dt 0.15, shows widths from the end of each full round of pairs, and calls it settled when three rounds in a row change by under 1e-4 of the widest road | Settled message appears; picture steady |
| Oracle crashed (singular matrix) | Case with a lake that cut off a region | Oracle solves only the component that holds the pair | Fixed in the oracle, not the engine |
| Three first-run browser failures | Two were my test's sequencing (a drag that starts on a lake drains it; the label for bias 1 is "1.0"), one was the settle problem above | Fixed the tests, and the real finding in the page | All pass |
| 8 of 59 mutants survived | Default gamma and dt, the floor, the step return value, `maxD` ignoring blocked roads, the nearest-node radius and its boundary, a guard | Added one test covering them; the blocked-source guard mutant is equivalent (a blocked source has no usable edge, so `!comp[snk]` returns null anyway) and was dropped with a note | 59 of 59 killed |

## Verification

- `node --test`: 17 pass.
- Oracle: 400 cases, 8,434 steps, worst relative difference in D 3.6e-13, 0 mismatches, 15 steps were unjoinable pairs (the engine and oracle agree on those too).
- Mutants: 59 of 59 killed.
- Browser: all 43 checks pass, three runs in a row after the fixes.
- Screenshots looked at: Seven towns and Two cities and a lake in light, Hub and four in dark.

## Not checked

- No person used it; Delight and Use are my guesses.
- Not tried in Firefox or Safari; only headless Chromium.
- Phone layout was checked for overflow at 375 and 320 px and a touch tap places a town, but I did not look at the phone screenshot closely or try dragging lakes on a touch screen.
- Convergence with several towns is observed (round-to-round change about 1e-14 at bias 1.5), not proven; at bias 1 the network is still thinning after 8,000 steps in my test.
- Large lattices or more than 12 towns: not tried.
- The "shortest tree of straight lines" is a Euclidean minimum spanning tree, not a Steiner tree, so a ratio below 1 is possible.

Related: [[Mould Roads]] · [[Mould Roads - Origin & Decisions]] · [[Mould Roads - Build Log]] · [[Mould Roads - How It Works]] · [[Mould Roads - Value & Future]] · [[Mould Roads - Lessons & Observations]]
