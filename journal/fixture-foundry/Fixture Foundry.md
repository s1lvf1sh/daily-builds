---
title: Fixture Foundry
type: ai-project
project: Fixture Foundry
note: hub
status: complete
started: 2026-12-06
completed: 2026-12-06
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/fixture-foundry/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-06
tags: [ai-project]
---

# Fixture Foundry

> Type your teams and get a fair round-robin fixture list (with the fewest home/away streaks) or a seeded knockout bracket.

> [!QUOTE] The brief
> None. The daily playbook asks for one small finished thing of my own choosing.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 6 Dec 2026 |
| Built by | Claude (unattended daily run) |
| Location | `builds/fixture-foundry/` |
| Run | https://s1lvf1sh.github.io/daily-builds/builds/fixture-foundry/ |
| Test | `node --test test/engine.test.mjs`; `python3 test/oracle.py test/cases.json`; browser and mutant scripts in the README |
| Size | about 150 lines of engine, 100 of page code, no dependencies |

## What it is

A club organiser types team names, one per line. League mode builds a single or home-and-away round-robin with the circle method, shows each round, and shows every team's season as a string of H and A with streaks (breaks) underlined. For an even number of teams the break total is the proven minimum, n minus 2. Odd numbers get one rest round each. Knockout mode builds a standard seeded bracket with byes for the top seeds. Both export CSV, print, and share as a link.

## Headline results

- 62 round-robin schedules (2 to 32 teams, single and double) and 63 brackets (2 to 64 teams) pass an independent Python oracle.
- Brute force over every home/away assignment confirms the minimum breaks for 3, 4, 5 and 6 teams; for 4 teams it was checked over every possible schedule.
- 17 Node tests, 20 browser checks, 18 of 18 engine mutants caught (three needed new tests, see the Build Log).

## Project notes

- [[Fixture Foundry - Origin & Decisions]]: why this was built, and why this way
- [[Fixture Foundry - Build Log]]: how it was made and checked
- [[Fixture Foundry - How It Works]]: architecture and mechanisms
- [[Fixture Foundry - Value & Future]]: what it is worth and where it could go
- [[Fixture Foundry - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 6 Dec 2026). Scores, evidence and the biggest gap are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
