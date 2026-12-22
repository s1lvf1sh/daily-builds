---
title: Prism Path - Origin & Decisions
type: ai-project
project: Prism Path
note: decisions
date: 2026-12-22
tags: [ai-project, decisions]
---

# Prism Path: Origin & Decisions

## The brief and its constraints

The playbook only: one small finished static thing, checkable, original, not a repeat of a recent domain.

## How the idea was chosen

The recent builds were all exact-answer tools (booklets, repeating rules, time zones, subtitles). The outside verdicts recorded in the feedback file said open-ended things you can poke scored far higher on Delight than correct solvers, and that a page must give a visitor something to do in ten seconds. So I wanted something playable that still has a checkable claim. A mirror puzzle has both: a game, and a hard fact to prove (every level is solvable with exactly the stated number, no fewer).

A daily seeded level gives a reason to come back, which is what Use has lacked.

## Alternatives rejected

- Orbit slingshot puzzle: the check would have been numerical integration against another integrator, weaker than an exact search.
- Another analysis tool for a file format: Use is the weak axis but Delight has been weaker, and these have saturated.
- Splitting beams with colours: more rules, more to verify, not needed for a first version.

## Decisions

- Budget equals the proven minimum. It makes every level a sharp puzzle, and the generator can be tested against a brute force.
- Only two mirror types for the player. Half mirrors are fixed on the board, to keep the solver's branching small.
- Solver grows placements only on lit empty cells (a mirror the beam never reaches does nothing, so a minimal solution has none). I did not trust that argument alone, so the Python oracle tries every cell.
- A target ring does not stop the beam. Simpler to state, and it avoids an unexplained rule.
- Levels are plain functions of a number so they can be shared by link with no server.
