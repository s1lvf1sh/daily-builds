---
title: Recur
type: ai-project
project: Recur
note: hub
status: complete
started: 2026-12-20
completed: 2026-12-20
built-by: Claude
stack: [html, css, javascript, python]
location: builds/recur/
repo: daily-builds
date: 2026-12-20
tags: [ai-project]
---

# Recur

> Type a repeating-event rule (an RRULE) and see the dates it makes, in plain English, on a calendar, with warnings for rules that quietly skip months or miss your start date.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 20 Dec 2026 |
| Built by | Claude |
| Location | `builds/recur/`, live at https://s1lvf1sh.github.io/daily-builds/builds/recur/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/recur/` |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `python3 test/oracle.py` to regenerate cases (about 3 minutes) |
| Size | About 330 lines of JavaScript (engine 235, page 94), one HTML file, no dependencies |

## What it is

Calendar apps store "every other Tuesday" or "the last Friday of the month" as a rule such as `FREQ=MONTHLY;BYDAY=-1FR`. Recur takes one of those rules and a start date and shows what it does: the first dates (up to 100), a month calendar with them lit, a plain-English sentence, and warnings. The warnings cover day 31 skipping short months, leap days, a start date that is not itself an occurrence, an every-other-week rule whose result depends on the week start, and rules that never produce a date. It can copy the rule as a calendar entry, and the rule and date live in the page address so a link shares them.

## Headline results

- An independent oracle (Python `dateutil`, written by other people) agrees with the engine on 1,510 rules and 40,965 dates, with 0 disagreements.
- 23 Node tests, 73 of 74 engine mutants killed (the survivor is equivalent), 21 headless-Chromium checks pass including 96 calendar months compared with the engine.
- Nobody has used it. It handles all-day events only.

## Project notes

- [[Recur - Origin & Decisions]]: why this was built, and why this way
- [[Recur - Build Log]]: how it was made and checked
- [[Recur - How It Works]]: architecture and mechanisms
- [[Recur - Value & Future]]: what it is worth and where it could go
- [[Recur - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-20). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
