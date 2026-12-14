---
title: Tree Ring Diary - How It Works
type: ai-project
project: Tree Ring Diary
note: how-it-works
date: 2026-12-14
tags: [ai-project, architecture]
---

# Tree Ring Diary: How It Works

## Overview

A pure engine (`src/engine.js`, no DOM, usable from Node) holds all the logic. A thin page (`src/app.js` and `index.html`) draws a canvas and wires up the form. The diary is a plain object from `YYYY-MM-DD` to `{score, note}`.

## Architecture

```mermaid
flowchart TD
  F[Form, keys, clicks] --> S[(store: date to score and note)]
  I[CSV import] --> N[normalise] --> S
  S --> B[build: widths, smoothing, cumulative radii]
  S --> T[stats]
  B --> C[Canvas wedges]
  B --> X[hit: point to ring and day]
  S --> E[CSV export and localStorage]
```

## File map

| File | Role |
|---|---|
| `index.html` | Page, styles (light and dark), layout |
| `src/engine.js` | Dates, normalise, CSV, rings, hit test, statistics, demo |
| `src/app.js` | Canvas drawing, form, keyboard, import and export, persistence |
| `test/engine.test.mjs` | 23 unit tests |
| `test/oracle.py`, `test/dump.mjs` | Independent Python oracle and the Node dump it reads |
| `test/mutants.py` | 65 engine mutants |
| `test/browser.mjs` | 25 checks in headless Chromium |

## Core mechanisms

- **Slots.** A circle of 366 slots in a leap-year calendar. Slot = days since 1 January in that calendar, so the same date sits at the same angle every year. 29 February of a common year is not a day; its slot copies 28 February's width.
- **Widths.** `0.4 + 0.3 * (score - 1)` for a written day, 0.2 for an unwritten one. A circular box average (radius 6) smooths each year.
- **Stacking.** The outer radius of ring *i* at a slot is the pith radius plus the sum of widths of rings 0 to *i* at that slot. Years between the first and last entry are rings of unwritten days.
- **Drawing.** For every ring and slot a quadrilateral between two radii and two angles is filled with the day's colour (inner 70 percent) and a darker latewood band (outer 30 percent), with a thin line at each ring edge. Roughly 366 times the number of years, twice, is about 4,400 quads for six years.
- **Hit test.** Convert the click to polar form from the pith, find the slot from the angle (0 at the top, clockwise) and the first ring whose outer radius exceeds the distance. The page maps the slot back to a date for that ring's year.
- **Ring-width index.** Mean width of a year divided by the mean over all years.
- **Statistics.** Streaks use day ordinals; the current streak starts today, or yesterday if today is blank. Best and worst week are windows of seven consecutive written days, first one wins ties.

## Data and formats

CSV `date,score,note`, RFC 4180 quoting, optional header and BOM, either line ending. Notes beginning with `=`, `+`, `-` or `@` are written with a leading apostrophe and exactly one apostrophe is removed on import. `localStorage` holds the same CSV text under one key. Rows that fail validation are counted and skipped.

## Performance

Building the rings for 30 years takes about 4 ms in Chromium; drawing six years is far below a frame budget. Hover only updates the tooltip, it does not redraw. The picture is a 900 by 900 canvas scaled by CSS.

Related: [[Tree Ring Diary]] · [[Tree Ring Diary - Origin & Decisions]]
