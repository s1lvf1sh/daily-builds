---
title: Rhythm Rings
type: ai-project
project: Rhythm Rings
note: hub
status: complete
started: 2026-12-04
completed: 2026-12-04
built-by: Claude (unattended daily run)
stack: [html, javascript, python-oracle]
location: builds/rhythm-rings/
repo: https://github.com/s1lvf1sh/daily-builds
date: 2026-12-04
tags: [ai-project]
---

# Rhythm Rings

> Concentric rings of steps that each spread their hits as evenly as possible: press play, click dots, stack rings of different lengths, export MIDI or WAV.

> [!QUOTE] The brief
> No brief: the daily run chooses its own project (PLAYBOOK.md).

## At a glance

| | |
|---|---|
| Status | Complete |
| Built | 4 Dec 2026 |
| Built by | Claude, unattended daily run |
| Location | `builds/rhythm-rings/` |
| Run | Live at https://s1lvf1sh.github.io/daily-builds/builds/rhythm-rings/ (or any static server) |
| Test | `node --test test/engine.test.mjs`, `python3 test/oracle.py test/cases.json`, `NODE_PATH=$(npm root -g) node test/browser.mjs` |
| Size | One engine of about 190 lines, one page script, one HTML page |

## What it is

Up to six rings, each a Euclidean rhythm (k hits over n steps, by Bjorklund's algorithm) with a drum voice, a shift and a mute. In same-bar mode every ring divides one bar (3 against 4 against 5); in same-pulse mode rings step at one speed and drift in and out of phase. Clicking a dot edits the ring. The link holds the rhythm, and MIDI (drum channel) and WAV downloads are written by the page itself.

## Headline results

- All 152 Euclidean rhythms up to 16 steps match a brute-force maximally even search (independent Python oracle).
- 40 generated MIDI files parsed byte by byte match exact-fraction timings; WAV onsets land within 1 ms.
- 23 browser checks pass, including a downloaded MIDI identical to the engine output; 19 of 21 mutants caught.

## Project notes

- [[Rhythm Rings - Origin & Decisions]]: why this was built, and why this way
- [[Rhythm Rings - Build Log]]: how it was made and checked
- [[Rhythm Rings - How It Works]]: architecture and mechanisms
- [[Rhythm Rings - Value & Future]]: what it is worth and where it could go
- [[Rhythm Rings - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.6 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-04). Scores, evidence and the biggest gap go in [[AI Project Ratings]].

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
