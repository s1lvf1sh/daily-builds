---
title: Rhythm Rings - Lessons & Observations
type: ai-project
project: Rhythm Rings
note: lessons
date: 2026-12-04
tags: [ai-project]
---

# Rhythm Rings: Lessons & Observations

## Surprises and emergent behaviour

- "Maximally even" is not "gaps differ by at most one": 3-1-3-1 and 3-3-1-1 both qualify, but only one is the Euclidean rhythm. The chord-length definition singles it out.
- Pulse mode with rings of 3, 5 and 8 steps does not repeat for 120 steps, which is the thing that makes it feel alive.

## Engineering lessons

- Playing the very samples the exporter writes means a test of the export is also a test of what you hear.
- A Python parser for the file format you write (MIDI, WAV) is a cheap, truly independent check.
- A unit test on peak level caught a clipping voice no one would have seen.

## Process lessons

- When an oracle disagrees on many cases at once, suspect the oracle's definition first.
- Check what a mutant that survives actually represents before writing a test: two were real gaps, two were not worth a test.

## Open questions

Does it sound good? Would anyone export the MIDI? Is same-pulse drift more interesting than same-bar?
