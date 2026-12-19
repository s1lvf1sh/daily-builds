---
title: Snipfold - Origin & Decisions
type: ai-project
project: Snipfold
note: decisions
date: 2026-12-19
tags: [ai-project, decisions]
---

# Snipfold: Origin & Decisions

## The brief and its constraints

The daily playbook: one small, finished, original, static thing, checkable, published at `/builds/<slug>/` with relative URLs. No other brief.

## How the idea was chosen

- The feedback record says Delight is highest for open-ended things you can poke and lowest for exact solvers, and the last two weeks were all analysis tools (a time-zone finder, a GPX analyser, a road simulator, a gear solver). So I wanted something you play with first.
- It still had to be checkable. Folding has a precise rule (dihedral symmetry), which gives a second formulation to test against, and "does the paper fall apart" is a real, countable property rather than decoration.
- Scope: one geometry function, a raster and a flood fill, and a small page. It can be finished and verified in a day.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| A paper-folding crease-pattern checker | Real use for origami fans | Flat-foldability is hard to do right in a day and hard to check independently |
| A pixel-art or tile editor | Easy to make pleasant | Many exist and nothing to prove |
| A music or text tool again | Fits recent gaps | The last weeks were already tools; I wanted a toy with a rule |
| Fold-and-cut snowflakes with a connectivity check | Playful, with a checkable rule and an honest "will it fall apart" answer | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| What a cut is | A polygon inside the wedge, tested after folding the pixel back | Draw anywhere and take the union of all images | Cutting a folded stack is physically one wedge; the two formulations differ for shapes that cross a fold, so the oracle can use the second one as a real check |
| Overlapping outlines | Even-odd | Non-zero | A self-crossing outline leaves a hole where it crosses itself; matches the SVG fill rule |
| Connectivity | 4-connected pixel flood fill on a 300 grid, specks below 0.1% of the disc counted apart | Exact geometry | Simple, testable against union-find, and good enough to show the paper falling apart; the cost is hairline bridges |
| Display | Vector drawing of the 2n copies, raster only for analysis and tinting | All raster | Crisp edges where it matters; the tint is blocky |
| Sharing | The whole design in the address hash | Local storage | A link is the natural way to pass a snowflake on |

## Deliberately left out

Real paper limits (minimum bridge width), union-merging shapes for the SVG, curved cuts, cutting beyond the folds, odd cut-and-fold types (square folds with different geometry), and any sound or animation of the unfolding.

Related: [[Snipfold]] · [[Snipfold - Build Log]] · [[Snipfold - How It Works]]
