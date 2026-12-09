---
title: Ghost Glyphs - Lessons & Observations
type: ai-project
project: Ghost Glyphs
note: lessons
date: 2026-12-09
tags: [ai-project, lessons]
---

# Ghost Glyphs: Lessons & Observations

## Surprises and emergent behaviour

- Two Unicode databases disagree at the edges: Node's was two versions newer than Python's, so 37 newly assigned code points showed up as mismatches. Count and report such skew rather than hiding it.
- Unicode's own properties are less tidy than they look: left-to-right and right-to-left marks have bidi class L and R, not a "control" class, so the oracle had to find direction controls by name.
- Roman numerals have Script=Latin but are not letters; the oracle caught this because it defined "Latin" differently.

## Engineering lessons

- A second implementation from different data (names, categories) found 3 real discrepancies in the first run. A sweep over every code point is cheap and exhaustive.
- Check your own test files for literal invisible characters; mine contained them, which is exactly the bug this tool exists to find.
- A pixel-overlap check turned "looks alike" from opinion into a number, and removed one weak entry.

## Process lessons

- Four mutants survived on the first run, all in small details (a visible-count rule, a range's last element, a default flag, an escape exception). Mutants point at the assertions that are missing.

## Open questions

- Do real pasted texts trigger too many context-rule false alarms?
- Would a person trust a "clean" verdict, given what the page admits it cannot catch?
