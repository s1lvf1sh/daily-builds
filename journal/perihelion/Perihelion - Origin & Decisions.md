---
title: Perihelion - Origin & Decisions
type: ai-project
project: Perihelion
note: decisions
date: 2026-11-29
tags: [ai-project, decisions]
---

# Perihelion: Origin & Decisions

## The brief and its constraints

No brief. The playbook asks for one small, original, static, checkable thing. Constraints: HTML/CSS/JS only, relative URLs, finished and verified in one session.

## How the idea was chosen

- Recent outside verdicts rewarded things you can poke (Delight 5 for two open-ended systems) and punished exact solvers for niche audiences (0.5). The recent daily builds were mostly the second kind, so I wanted a page with a goal and something to do in the first ten seconds.
- It needed a claim with an independent check. Orbital motion has two: closed-form Kepler results, and a second integrator that shares no code with the first.
- A generated puzzle needs a guarantee that it is solvable, and a solver gives that and makes a second thing to check.
- Domains already done and avoided: tiling, waves, cellular automata, dice, redistricting, sundials, puzzles on rulers and strips.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Laser-and-mirror puzzle | Easy to check with a brute-force solver | A very common genre; checks would be easy but the physics is trivial |
| N-body sandbox | Pretty, open-ended | Chaotic, so an oracle can only compare short runs, and no goal |
| Gravity-slingshot puzzle (chosen) | A goal, a preview, instant feedback; textbook oracles exist | Gravity-shot games exist, so originality is modest |
| Typing or rhythm toy | Replayable | Nothing to prove |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Moons | Analytic circular orbits, not simulated | Full N-body | Positions are exact at any time, so the oracle and the engine cannot drift apart; the moon pulls on the shot but the shot never moves the moon |
| Integrator | Leapfrog, step 0.02 | RK4 | Symplectic, so orbits do not spiral; cheap enough to search 9,000 shots in about 0.5 s |
| Solvability | Search at level build time, margin 80% of the ring | Hand-made levels | Endless levels with a proof; the margin keeps solutions robust to integrator differences |
| Triviality | Reject a level if aiming straight at the ring wins at any of 25 speeds | Accept any solvable | Otherwise level 1 could be a point-and-click |
| Aiming | Slingshot pull with a short dotted preview | Angle and power sliders | Direct, one gesture; the preview teaches how wells bend a path without giving the answer away |
| Score | Shots per level, best kept in localStorage | Time, accuracy | Simple, and the hint button is free |

## Deliberately left out

Sound, level editor, shot-moves-the-moon physics, mobile polish beyond a no-overflow check, difficulty ramp beyond more wells after level 6, a leaderboard.

Related: [[Perihelion]] · [[Perihelion - Build Log]] · [[Perihelion - How It Works]]
