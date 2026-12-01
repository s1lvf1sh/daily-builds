---
title: Three Shadows - Origin & Decisions
type: ai-project
project: Three Shadows
note: decisions
date: 2026-12-01
tags: [ai-project, decisions]
---

# Three Shadows: Origin & Decisions

## The brief and its constraints
None beyond the playbook: original, static, checkable, finishable in one session. Recent days were simulations and exact calculators; feedback said exact solvers for narrow audiences scored Use and Delight near zero, and favoured things with a goal on first load.

## How the idea was chosen
I wanted a puzzle that opens on a goal (match three shadows), where a computer can say something a player cannot easily know (how many answers, the fewest cubes), and where the claims have a brute-force check.

## Options considered
| Option | Appeal | Why not |
|---|---|---|
| Another physics toy | Pretty | Four recent builds already; hard to check beyond the model |
| Text/regex or scheduling tool | Useful | Same exact-calculator shape that people rated low |
| Silhouette puzzle (chosen) | Goal on load, exact oracle | Genre exists (voxel silhouette puzzles) so Originality is low |

## Key design decisions
| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Answers | Any figure with the right shadows | One hidden figure | Many answers exist; judging by shadows is honest |
| Solver | Depth-first count over the maximal figure, plus branch and bound for the minimum | SAT or ILP | No dependencies; small sizes |
| Puzzle source | Grow a random connected figure, keep puzzles with 2+ answers and a proven minimum | Hand-made | Endless and guaranteed solvable |
| Sharing | Puzzle in the URL hash | Seed only | Survives engine changes |

## Deliberately left out
Difficulty rating, sound, touch drag-painting, a daily puzzle, 3D rotation, accounts.

Related: [[Three Shadows]] · [[Three Shadows - Build Log]]
