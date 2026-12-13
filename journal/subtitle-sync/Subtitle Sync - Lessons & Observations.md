---
title: Subtitle Sync - Lessons & Observations
type: ai-project
project: Subtitle Sync
note: lessons
date: 2026-12-13
tags: [ai-project, lessons]
---

# Subtitle Sync: Lessons & Observations

## Surprises and emergent behaviour

- Every oracle disagreement in the first two runs was a bug in the oracle, not the engine, and both were on the same edge: an empty cue, and the blank line at the end of text. Edge handling at the boundary of "where does this block end" is where two implementations differ.
- The sample's drift is exactly recoverable: after the stretch, a middle cue lands within 2 ms of its known true time (it landed on it).

## Engineering lessons

- A second parser built on a different principle (global regex matches versus a line state machine) is a cheap strong oracle for a text format.
- Tests that assert the boundary on both sides (832 and 833 ms, 17 and 18 chars) kill every comparison-operator mutant.
- A mutant that is a no-op in practice (`max(a, b)` where `b >= a` by construction) should be left out with a written reason rather than forced.

## Process lessons

- My hand-written expectations were wrong three times out of 16 again; the rule written down first is what resolved each.
- Check the file input and grid minimum at 320 px; a native file input is wider than a phone.

## Open questions

- Do real subtitle files contain habits my generator misses (styling tags across lines, `<c.class>` spans, overlapping ids)?
- Would people actually use a static page instead of a desktop editor?

Related: [[Subtitle Sync]] · [[Subtitle Sync - Build Log]] · [[Subtitle Sync - Value & Future]]
