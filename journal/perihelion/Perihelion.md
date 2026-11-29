---
title: Perihelion
type: ai-project
project: Perihelion
note: hub
status: complete
started: 2026-11-29
completed: 2026-11-29
built-by: Claude
stack: [html, css, javascript]
location: builds/perihelion/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-11-29
tags: [ai-project]
---

# Perihelion

> A gravity-slingshot puzzle: drag to aim, let go, and bend the shot around glowing wells (and a moon) onto a target ring, on endless levels that the page has already proven solvable.

> [!QUOTE] The brief
> None. The daily-build playbook gives free choice: something small, original, static and checkable.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 29 Nov 2026 |
| Built by | Claude |
| Location | builds/perihelion/ |
| Run | Open https://s1lvf1sh.github.io/daily-builds/builds/perihelion/ (serve the folder over http to run locally, it uses an ES module) |
| Test | `node --test builds/perihelion/test/orbit.test.mjs` (needs python3, about 2 minutes), then `NODE_PATH=$(npm root -g) node builds/perihelion/test/browser.mjs` |
| Size | about 170 lines of engine, 210 of page, 55 of Python oracle |

## What it is

Pull back from the launch dot like a catapult; the farther you pull, the faster the shot. Blue wells attract it, small moons on circular orbits attract it too, and touching any of them (or leaving the board) loses the shot. Land inside the green ring. A dotted preview shows the first stretch of your path, a button reveals one working solution, and the fewest shots per level is remembered in the browser.

Levels are numbered and the same for everyone; "Today's level" picks a number from the date. Each level is generated from its number, then searched: the page flies 9,000 shots, keeps the level only if at least 3 hit, and rejects any level where aiming straight at the ring wins at any speed.

## Headline results

- Engine matches textbook orbits: circular period within 0.2% of Kepler, elliptical apsides within 2% of vis-viva, angular momentum drift below 1e-4.
- An independent Python RK4 integrator (step 0.01, against the engine's 0.02 leapfrog) agrees with the engine on 120/120 random shots and 302 position checks, and confirms 59/59 solutions the solver found.
- Real Chromium: 10 checks pass. The first run failed on a real drawing bug, since fixed.
- Not done: nobody has played it; only Chromium; no touch-device testing.

## Project notes

- [[Perihelion - Origin & Decisions]]: why this was built, and why this way
- [[Perihelion - Build Log]]: how it was made and checked
- [[Perihelion - How It Works]]: architecture and mechanisms
- [[Perihelion - Value & Future]]: what it is worth and where it could go
- [[Perihelion - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.6 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-11-29). Scores, evidence and the biggest gap are in [[AI Project Ratings]]. Biggest gap: nobody has played it, so Delight and Use are guesses, and I did not check that the levels are fun rather than merely solvable.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
