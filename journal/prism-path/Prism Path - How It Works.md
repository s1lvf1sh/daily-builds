---
title: Prism Path - How It Works
type: ai-project
project: Prism Path
note: how-it-works
date: 2026-12-22
tags: [ai-project, architecture]
---

# Prism Path: How It Works

## Overview

An 8 by 8 board is a string of characters: `.` empty, `#` wall, `o` ring, `S` lamp, `s` and `z` half mirrors. Player mirrors are a separate map of cell number to `/` or `\`.

## Architecture

```mermaid
flowchart LR
  seed[Level number or date] --> gen[generate]
  gen --> board[Board, direction, budget]
  board --> solve[solve]
  gen --> solve
  placed[Player mirrors] --> trace
  board --> trace
  trace --> page[Canvas drawing and win check]
  solve --> hint[Hint and Show solution]
```

## Mechanisms

- **trace**: a stack of (cell, direction) states. Each step moves one cell, stops at the edge, a wall or the lamp, lights the cell, and turns via a four-entry table (`/` swaps up with right and down with left). A half mirror emits both the straight and the turned beam. A visited set of (cell, outgoing direction) makes loops end.
- **solve**: iterative deepening on mirror count k. At each node it traces, and if rings remain unlit it tries both mirror types on every lit empty cell, memoising on the placement. A minimal solution has no mirror the beam misses, and its mirrors can be ordered so each lies on the beam of those before it, so nothing is lost by this.
- **generate**: mulberry32 random numbers from the seed; walls, a lamp on an edge firing inward, 0 or 1 half mirror; a hidden path of 4 to 6 mirrors made by walking the beam; 3 or 4 rings chosen from the lit cells at least 2 apart (Manhattan); the solver gives the minimum; accept 3 to 5. The budget is the minimum.
- **Daily level**: the local date as YYYYMMDD is the seed. The streak is kept in `localStorage`; solutions revealed by the button are not counted.

## Files

`src/prism.js` engine (148 lines), `src/ui.js` canvas, input, links (156), `index.html` (55), `test/` oracle, cases, tests, mutants.

## Performance

Generating 60 levels took between 0.5 and 3.4 s in Node depending on machine load (roughly 10 to 55 ms a level; the slow figures were taken while a mutation run used the CPU). I saw no delay loading the page in headless Chromium. Not measured on a phone.
