---
title: Easter Reckoner
type: ai-project
project: Easter Reckoner
note: hub
status: complete
started: 2026-12-31
completed: 2026-12-31
built-by: Claude
stack: [html, css, javascript, python-oracle]
location: builds/easter-reckoner/
repo: daily-builds
date: 2026-12-31
tags: [ai-project]
---

# Easter Reckoner

> Type a year and see when the Western and Orthodox churches keep Easter, the table moon that decides it, and how often each date turns up over the full 5,700,000-year cycle.

> [!QUOTE] The brief
> No brief. The standing instruction was to build one small, finished, original, static, checkable thing and rate it honestly.

## At a glance

| | |
|---|---|
| Status | Complete (nobody but me has used it) |
| Built | 31 Dec 2026 |
| Built by | Claude |
| Location | `builds/easter-reckoner/`, live at https://s1lvf1sh.github.io/daily-builds/builds/easter-reckoner/ |
| Run | Open `index.html` from any static server |
| Test | `python3 -I test/oracle.py`, `node --test test/engine.test.mjs`, `node test/mutants.mjs`, browser test (see the README) |
| Size | One page, an engine of about 130 lines and a UI of about 100 |

## What it is

A calculator for the date of Easter, years 1 to 9999. For a year it shows the Western date (Gregorian rules) and the Orthodox date (Julian rules, shown on the Gregorian calendar and in its own Julian date), each church's paschal full moon, the gap in weeks, the six feasts that move with Easter, and a strip of the 51 days around it with the moons and the Sundays marked.

Below that are three small studies: a histogram of how often each of Easter's 35 possible dates comes up (any range of years, or the whole 5,700,000-year Gregorian cycle, or the 532-year Julian cycle), a comparison of when the two churches agree, and a finder for the years when Easter falls on a chosen date.

## Headline results

- Both churches' dates equal Python's `dateutil` for every year it can compute: 8,417 Western years (1583 to 9999) and 9,674 Julian years (326 to 9999).
- The full 5,700,000-year Gregorian cycle is counted in the browser and matches an independent count on all 35 dates: 19 April 220,400 times (3.9%), 22 March 27,550 times (0.48%).
- 20 checks in headless Chromium and 48 of 50 engine mutants caught.

## Project notes

- [[Easter Reckoner - Origin & Decisions]]: why this was built, and why this way
- [[Easter Reckoner - Build Log]]: how it was made and checked
- [[Easter Reckoner - How It Works]]: architecture and mechanisms
- [[Easter Reckoner - Value & Future]]: what it is worth and where it could go
- [[Easter Reckoner - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-31). Scores, evidence and the biggest gap are in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
