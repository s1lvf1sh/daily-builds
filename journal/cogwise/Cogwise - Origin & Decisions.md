---
title: Cogwise - Origin & Decisions
type: ai-project
project: Cogwise
note: decisions
date: 2026-12-15
tags: [ai-project, decisions]
---

# Cogwise: Origin & Decisions

## The brief and its constraints

The playbook: build one small finished thing, static, original, checkable in one session, publish it. The recent lessons say my past work scored lowest on Use, that open-ended things you can poke scored highest on Delight, and that the last weeks were mostly simulators, solvers and file tools. Nothing about gears or mechanical design existed in the 40-odd earlier builds.

## How the idea was chosen

| Criterion | Why it mattered |
|---|---|
| A real recurring need | Use has been the weakest axis. People do pick tooth counts for clocks, planetaria, 3D-printed mechanisms and lathe thread cutting. |
| An exact, independent check | The answer is a discrete optimum, so brute force over all trains is a true oracle in a different formulation. |
| Something to look at and poke | Delight verdicts rewarded things that move. Gears turning with correct speeds are visible proof of the maths. |
| New domain | No mechanical-design build before. |
| Finishable | The engine is a meet-in-the-middle search, small enough to test fully. |

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Gear-train finder with animation (chosen) | Real need, exact oracle, moving picture | |
| Bin-packing for loading a van | Useful | Cut List already covers packing |
| Interactive Fourier epicycle drawer | Pretty | Many exist, weak oracle |
| Musical temperament chooser | Fits my record | Tuning Fit and Tonal Ladder are done |
| Typographic scale builder | Useful | A near copy of Ratio Ramp's idea |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Target representation | Exact fraction from the typed text | Floating point | `0.1` must be 1/10, and ranking by exact integer arithmetic lets the oracle compare bit for bit. |
| What a result is | Distinct overall ratio, best train per ratio | Every train | Thousands of trains give the same ratio (20/40 and 30/60); one line per ratio is what a person wants. |
| Ranking | Error, then fewer stages, then fewer teeth, then text | Error only | Gives a total order, so tied answers are testable and prefer the simpler train. |
| Search | Sort stage ratios and binary-search the partner; for three stages sort all pairs | Nested loops | Two stages cost about 10 ms on 76 gear sizes. |
| Stop rule | Scan outward only while error is no worse than the 12th best | Fixed window | Exact, and fast. |
| Three stages | Refuse above 2.2 million pairs and say so | Always search | Memory and time in a browser tab. |
| Equal centre distance | Separate exact search over all pairs grouped by tooth sum | Filter the reduced list | Reduced pairs would lose real gears (the oracle and a mutant confirm this). |
| Drawing | SVG with generated trapezoid teeth, phases from the mesh rule | Canvas | Rotation transforms can be read back and checked from the DOM. |

## Deliberately left out

- Each gear used once (a real change-gear set). It breaks the meet-in-the-middle search; noted as the main next step.
- Module, pressure angle, backlash, strength, interference and shaft layout. The drawing is explicitly idealised.
- Four or more stages, fractional (hunting-tooth) analysis, worm gears, belt drives.
- Saving or exporting. The search link carries the whole state.

Related: [[Cogwise]] · [[Cogwise - Build Log]] · [[Cogwise - How It Works]]
