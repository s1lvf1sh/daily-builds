---
title: Meeting Window - Lessons & Observations
type: ai-project
project: Meeting Window
note: lessons
date: 2026-12-18
tags: [ai-project, lessons]
---

# Meeting Window: Lessons & Observations

## Surprises and emergent behaviour

- Sydney and Los Angeles do share working hours, on different calendar days. I was sure they did not, wrote the test that way, and the engine proved me wrong. Time zones defeat intuition; compute the example by hand before asserting it.
- With weekends off, two clock changes a week apart (UK on 31 Oct, US on 7 Nov 2027) merged into one event under my first definition. The "same weekday a week earlier" comparison hides a second change that lands inside the window of the first.
- The overlap between London and New York is 3 h for most of the year and 4 h for two weeks in March (15 to 28 Mar 2027) and one week in November (1 to 7 Nov 2027), which is exactly the surprise the tool is for.

## Engineering lessons

- An independent oracle can use a stronger definition than the engine (every minute versus first and last); that tests the shortcut instead of repeating it.
- Define "event" before testing it. The first definition passed its own oracle and was still wrong for users; the oracle only checks that the code does what I said.
- Boundary tests (a fractional millisecond before a transition, the last day of a range) killed six of nine first-run survivors.

## Process lessons

- Three test failures in the first run were wrong expectations of mine, not engine bugs. Check the test first, as earlier notes say.
- A screenshot found a layout bug and a confusing sentence that no assertion would have.

## Open questions

- Which rules do real teams want to change first: shoulder width, lunch, or holidays?
- Is a list of dates better than a seven-day picture of the shift?

Related: [[Meeting Window]] · [[Meeting Window - Build Log]] · [[Meeting Window - Value & Future]]
