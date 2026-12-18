---
title: Meeting Window - How It Works
type: ai-project
project: Meeting Window
note: how-it-works
date: 2026-12-18
tags: [ai-project, architecture]
---

# Meeting Window: How It Works

## Overview

A pure engine (`src/zones.js`) with no DOM, and a thin page (`src/ui.js`) that reads state, calls the engine and draws strips and lists.

## Architecture

```mermaid
flowchart TD
  P[people: zone, start, end] --> S[scan: 48 half-hour slots]
  S --> L[level per person per slot]
  L --> B[best: lowest worst level, then total]
  B --> R[result text and outlined slots]
  P --> C[changes: clock-change days, windows vs a week earlier]
  C --> D[daylight-saving list]
  P --> H[URL hash and localStorage]
```

## File map

| File | Role |
|---|---|
| `index.html` | Layout, styles (light and dark), strips and key |
| `src/zones.js` | Engine: offsets, levels, scan, best, changes, parse, encode and decode |
| `src/ui.js` | Editor, rendering, sharing, persistence |
| `test/oracle.py` | Python oracle and case generator |
| `test/engine.test.mjs` | 20 Node tests |
| `test/mutants.mjs` | 56 engine mutants |
| `test/browser.test.mjs` | 25 Chromium checks |

## Core mechanisms

- **Offset.** `formatToParts` gives the local calendar fields for a whole second; `Date.UTC` of those fields minus the instant is the offset in minutes.
- **Local clock.** Minute of day and weekday come from the instant plus the offset by integer arithmetic (1 Jan 1970 was a Thursday).
- **Level.** 0 inside work hours (wrapping past midnight if the end is before the start), 1 within the shoulder (2 h before the start or after the end), else 2. A local Saturday or Sunday is 2 when weekends are off.
- **Scan.** 48 slots from the start of the day. If a person's offset is the same at the start and the end of the day, it is reused for every slot; otherwise it is read per slot.
- **Best.** The key is the worst level times a million plus the summed weights (0, 1, 4). Slots with the lowest key form runs.
- **Changes.** For each day, compare each person's offset at the end of the day with the day before. For each transition day, look at that day and the next six for the first day whose windows differ from the same weekday a week earlier. Events are deduplicated by that day.

## Data and formats

Share link: `#p=name~zone~start~end|...&w=1` with start and end in minutes, URL-encoded. Decoding drops entries with an unknown zone, out-of-range times or the wrong field count, and keeps at most 12 people. Names are inserted as text, never as HTML.

## Performance

A 365-day change scan for two people takes about 25 ms in Node; five full recomputes in Chromium took 51 ms.

Related: [[Meeting Window]] · [[Meeting Window - Origin & Decisions]]
