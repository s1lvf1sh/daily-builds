---
title: Fixture Foundry - How It Works
type: ai-project
project: Fixture Foundry
note: how-it-works
date: 2026-12-06
tags: [ai-project, architecture]
---

# Fixture Foundry: How It Works

## Overview

Pure functions in `src/engine.js` produce schedules and brackets; `src/app.js` renders them as HTML and handles buttons.

## Architecture

```mermaid
flowchart LR
  T[team names] --> C[cleanNames] --> R[roundRobin / bracket] --> V[venueStrings, breaksOf] --> P[page, CSV, link]
```

## File map

| File | Role |
|---|---|
| `index.html` | page and styles |
| `src/engine.js` | schedules, breaks, bracket, shuffle, CSV, share codec |
| `src/app.js` | rendering and events |
| `test/engine.test.mjs` | 17 unit tests |
| `test/make-cases.mjs`, `test/oracle.py` | dump engine output, recheck independently |
| `test/browser.mjs` | 20 checks in headless Chromium |
| `test/mutants.py` | 18 mutants |

## Core mechanisms

- **Circle method:** teams 0 to m-2 sit on a circle, team m-1 is fixed. Round r pairs the fixed team with r, and the teams at offsets i and -i from r. Odd n adds a dummy team and its opponent rests.
- **Venues:** the fixed team alternates; at circle offset i the clockwise team is home when i is even. This yields n minus 2 breaks for even n.
- **Bracket:** start with [1], then for each doubling s put s+1-x after every x. Seeds above n become byes, so the top seeds rest.
- **Shuffle:** Fisher-Yates driven by mulberry32 from a seed, so a link reproduces an order.

## Data and formats

Share link: `mode~d|s~seed~name~name...` with percent-encoded names. CSV is RFC 4180 with CRLF.

## Performance

32 teams build instantly (the page re-renders per keystroke; not measured beyond that).
