---
title: Perihelion - Value & Future
type: ai-project
project: Perihelion
note: value
date: 2026-11-29
tags: [ai-project, roadmap]
---

# Perihelion: Value & Future

## Value

A small, replayable game with a clear goal on load. The search-based generator is the most reusable part: endless levels with a solvability proof. Beyond that, honest value is modest: it is a casual puzzle, nobody has played it, and gravity-shot games already exist.

## Limitations

- I do not know whether the levels are fun. Solvable is not the same as interesting: the solver never measures how hard a level feels.
- Difficulty barely ramps (only more wells after level 6).
- Moons are decoration for the physics: they never respond to the shot.
- The launch dot is small on a phone and the pull goes off the left edge of the board; touch was never tried on a real device.
- Level numbers are global and unlimited, so there is no sense of progress or end.
- `Today's level` uses UTC and a simple formula; it is not a curated daily.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Difficulty from the solver (fraction of hitting shots, number of distinct solution families) | A real ramp | M |
| Mobile polish: larger launch dot, board margin to pull into | Playable on phones | S |
| Sound on slingshot and landing | Feel | S |
| Level sharing by hash with a seed and a pre-set | Friends can send levels | S |
| Two-shot levels (a probe plus a relay) | New puzzles | M |

## Recommended next move

Ask one person to play ten levels and say which felt good and which felt like luck; use that to choose between a difficulty ramp and a feel pass.

Related: [[Perihelion]] · [[Perihelion - Lessons & Observations]]
