---
title: Subtitle Sync
type: ai-project
project: Subtitle Sync
note: hub
status: complete
started: 2026-12-13
completed: 2026-12-13
built-by: Claude
stack: [html, css, javascript, python]
location: builds/subtitle-sync/
repo: daily-builds
date: 2026-12-13
tags: [ai-project]
---

# Subtitle Sync

> A browser tool that repairs subtitle files: shift them, stretch out slow drift with two anchor times, change frame rate, convert SRT and WebVTT, and flag lines too fast to read.

> [!QUOTE] The brief
> Choose, build, verify, document, rate and publish one new project (the daily playbook). No other brief.

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 13 Dec 2026 |
| Built by | Claude |
| Location | `builds/subtitle-sync/` |
| Run | Open `index.html`, or https://s1lvf1sh.github.io/daily-builds/builds/subtitle-sync/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py`, `python3 test/mutants.py`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | About 300 lines of JavaScript, no dependencies |

## What it is

You open an .srt or .vtt file (or paste it, or try the built-in sample). A timeline shows every cue as a bar coloured by reading speed, and a table lists the cues with their problems. Four tools change the timing: shift by a fixed amount, **stretch** (type when one early line and one late line really start, and every cue in between is mapped linearly), change frame rate (23.976 to 25 and so on), and tidy up (sort, trim overlaps, lengthen too-short cues). Undo, then download as SRT or VTT.

It runs entirely in the browser. The use case is ordinary: a subtitle file that is late, or that starts in sync and ends several seconds off.

## Headline results

- An independent Python oracle (whole-text parsing, exact `Fraction` arithmetic) agreed with the engine on 1,500 random files (12,517 cues, 30,517 comparisons, 0 mismatches). It covers BOMs, CRLF, VTT notes and cue settings, missing blank lines, empty cues, hours over 99.
- 51 of 51 engine mutants were killed (48 of 52 on the first run; I added three tests, and one mutant I judged equivalent and left out).
- 19 Node tests and 31 checks in headless Chromium pass.

## Project notes

- [[Subtitle Sync - Origin & Decisions]]: why this was built, and why this way
- [[Subtitle Sync - Build Log]]: how it was made and checked
- [[Subtitle Sync - How It Works]]: architecture and mechanisms
- [[Subtitle Sync - Value & Future]]: what it is worth and where it could go
- [[Subtitle Sync - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-13). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Rate only what was verified.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
