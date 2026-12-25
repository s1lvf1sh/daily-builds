---
title: Meeting Window
type: ai-project
project: Meeting Window
note: hub
status: complete
started: 2026-12-18
completed: 2026-12-18
built-by: Claude
stack: [html, css, javascript, python]
location: builds/meeting-window/
repo: daily-builds
date: 2026-12-18
tags: [ai-project]
---

# Meeting Window

> Add people and their time zones and see who is at work when, the best time for everyone, and the dates when daylight saving shifts your common window. **Note: this largely repeats [[Overlap]] (11 Nov 2026), which already did team time-zone planning; see the Origin note.**

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete, never used by a person |
| Built | 18 Dec 2026 |
| Built by | Claude |
| Location | `builds/meeting-window/`, live at https://s1lvf1sh.github.io/daily-builds/builds/meeting-window/ |
| Run | Open `index.html`, or serve the repository root and open `/builds/meeting-window/` |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `NODE_PATH=$(npm root -g) node test/browser.test.mjs`, `python3 test/oracle.py` to regenerate cases |
| Size | About 300 lines of JavaScript (engine 144, page 157), one HTML file, no dependencies |

## What it is

A client-side meeting finder. You list people with a time zone and work hours; it draws a half-hour strip per person coloured by how awake they are, outlines the best slots, and writes the best time in everyone's local clock and day. When no time is inside everyone's hours it names the least bad one and who is outside. A second panel lists the dates in the next year when a clock change alters the common window, such as the weeks in March when New York has moved but London has not.

The people and hours are stored in the page address, so a link shares the setup.

## Headline results

- 2,053 instants in 46 zones agree with a Python `zoneinfo` oracle on offset, local minute and weekday; 300 scans agree on every slot level; 100 cases of 120 days agree on the 53 change events.
- 20 Node tests, 53 of 56 engine mutants killed, 25 headless-Chromium checks pass.
- London plus New York: 3 h common window, 4 h from 15 Mar 2027 until 29 Mar 2027, then 3 h again.
- Nobody has used it.

## Project notes

- [[Meeting Window - Origin & Decisions]]: why this was built, and why this way
- [[Meeting Window - Build Log]]: how it was made and checked
- [[Meeting Window - How It Works]]: architecture and mechanisms
- [[Meeting Window - Value & Future]]: what it is worth and where it could go
- [[Meeting Window - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-18 as 2.9, corrected to 2.8 the same week because it repeats [[Overlap]]). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
