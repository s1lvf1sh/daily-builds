---
title: Subtitle Sync - How It Works
type: ai-project
project: Subtitle Sync
note: how-it-works
date: 2026-12-13
tags: [ai-project, architecture]
---

# Subtitle Sync: How It Works

## Overview

One pure engine (`src/engine.js`) holds all logic on arrays of cues `{start, end, text}` with integer milliseconds. The page (`src/app.js`) holds an array and an undo stack, calls the engine, and redraws.

## Architecture

```mermaid
flowchart TD
  F[file / paste] --> P[parse]
  P --> C[(cues array)]
  C --> L[lint] --> UI[timeline + table + chips]
  UI -->|shift / resync / refps / fix| T[engine transform]
  T --> C
  C --> W[format SRT or VTT] --> D[download]
```

## File map

| File | Role |
|---|---|
| `index.html` | Layout and styles (light and dark) |
| `src/engine.js` | Parse, format, shift, resync, refps, lint, fix |
| `src/app.js` | DOM, canvas timeline, undo, files |
| `test/engine.test.mjs` | 19 unit tests |
| `test/oracle.py`, `test/dump.mjs` | Independent oracle and the Node side that feeds it |
| `test/mutants.py` | 51 engine mutants |
| `test/browser.mjs` | 31 real-browser checks |

## Core mechanisms

- **Parse.** A line matching `start --> end` opens a cue (VTT settings after the end time are ignored); text runs to the next blank line. If a cue is followed straight by another timeline with no blank line, a last text line made only of digits is dropped as the next index. Lines outside cues (SRT numbers, VTT ids, NOTE blocks) are skipped and counted.
- **Resync.** Two anchors (a1 to b1, a2 to b2) define `t' = b1 + round((t - a1) * (b2 - b1) / (a2 - a1))`, with the product exact in integers (under 2^53 because times are capped at 99:59:59.999) and rounding half up. Results clamp to the valid range.
- **Frame rate.** Times are multiplied by `from / to` using integer thousandths, so 23.976 is exactly 23976/1000.
- **Reading speed.** Characters per second counts code points, ignoring `<tags>`, `{braces}` and newlines.
- **Lint kinds:** zero or negative length, empty, overlap with next, out of order, too short, too long, too fast, line too wide, too many lines.
- **Fix.** Stable sort by start, trim each end to the next start, then lengthen cues under the minimum where the next cue leaves room.

## Data and formats

SRT out: numbered, comma milliseconds. VTT out: `WEBVTT` header, no numbers, dot milliseconds. Cue settings, styling and ids are dropped on output; text tags are kept.

## Performance

5,000 cues load in about 350 to 430 ms in headless Chromium; the table shows the first 3,000 rows (all cues are still edited and saved). Time and text handling are linear.

Related: [[Subtitle Sync]] · [[Subtitle Sync - Origin & Decisions]]
