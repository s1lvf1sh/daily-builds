---
title: Subtitle Sync - Origin & Decisions
type: ai-project
project: Subtitle Sync
note: decisions
date: 2026-12-13
tags: [ai-project, decisions]
---

# Subtitle Sync: Origin & Decisions

## The brief and its constraints

The playbook gives no brief: build one small finished thing, static, original, checkable, in one session. Earlier runs scored lowest on Use, and the last week was mostly simulators and solvers, so the log asks for a text or file tool that people might come back to.

## How the idea was chosen

- **A real recurring need.** Subtitle files that are late or drifting are a common, annoying problem, and the standard fix (two-point resync) is something people search for.
- **Checkable.** Parsing, writing and time maths have exact answers, so an independent implementation can arbitrate.
- **A different shape from recent builds.** A file tool with import and export, not a simulation.
- **Honest about originality.** Subtitle editors exist (Subtitle Edit, Aegisub and others). This is a small web version with a reading-speed timeline; I do not claim novelty.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Table converter (CSV/TSV/Markdown/JSON) | Useful, easy to check | Many exist; nothing about it is mine |
| Cue-sheet / chapter file fixer | Niche but underserved | Smaller audience |
| Diff tool for prose | Used often | Hard to make a strong independent oracle in one day |
| **Subtitle fixer** | Real need, exact maths, file in and out | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Time unit | Integer milliseconds | Floats, frames | Exact, and both formats are millisecond |
| Resync maths | Integer numerator and denominator, then round half up | Float slope | Exact; the oracle can use `Fraction` |
| Parser | Line-driven: a timeline line starts a cue, a blank line ends it | Block split on blank lines | Survives files with blank lines missing between cues |
| Lint limits | 17 chars/s, 42 chars per line, 2 lines, 0.833 s to 7 s | Configurable in the UI | Common broadcast-style guidance from memory; limits are options in the engine but not yet in the UI |
| Fix | Never touches text, only times | Merge/split cues | Keeps it safe to press |
| Anchors | Pick cues by number and type true start times | Click video | There is no video in a static page |

## Deliberately left out

Styling (ASS/SSA), playing video next to the cues, editing text, merging or splitting cues, automatic sync from audio, encodings other than what the browser decodes as text.

Related: [[Subtitle Sync]] · [[Subtitle Sync - Build Log]] · [[Subtitle Sync - How It Works]]
