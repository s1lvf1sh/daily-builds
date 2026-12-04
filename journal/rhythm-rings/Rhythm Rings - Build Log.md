---
title: Rhythm Rings - Build Log
type: ai-project
project: Rhythm Rings
note: build-log
date: 2026-12-04
tags: [ai-project]
---

# Rhythm Rings: Build Log

## Process
```mermaid
flowchart LR
  A[Engine] --> B[Python oracle] --> C[Node tests] --> D[Page] --> E[Browser run] --> F[Mutants] --> G[Document]
```

## Steps
1. Wrote the engine: Bjorklund, rotation, necklace identity, gaps, event scheduling in two modes, MIDI writer, drum synth, WAV writer, share codec.
2. Wrote `oracle.py` and `make-cases.mjs`: brute-force maximally even search, a MIDI parser and a WAV decoder.
3. Wrote 16 unit tests, then the page and `browser.mjs`, then `mutants.py`.

## Problems and fixes
- My first oracle used "minimise the sum of squared gaps", which does not single out one rhythm (many patterns share the same gap multiset), so 46 cases failed. The right definition maximises the sum of pairwise chord lengths (Block and Douthett); the engine passed under it. The oracle was wrong, not the engine.
- A unit test found the hat voice peaking at 1.48, which would clip; scaled it down.
- `cases.json` was 6.8 MB because pulse-mode loops of random ring lengths get huge; capped loop length and lowered the WAV test rate to get 0.45 MB.
- Browser test: Re-even keeps the hit count after an edit (so the count changes by one), my expectation was wrong; and a reload gave `mute: false` fields, so I compared the encoded form.
- Mutation run: 4 survivors; two (gap of a single hit, evenness tolerance) were missing tests and now have them. Two remain.

## Verification
- `node --test test/engine.test.mjs`: 16 pass.
- Oracle: 152 Euclidean rhythms, 40 MIDI files, 3 WAV files, ALL OK; WAV timing error at most 0.95 ms (in the first run, before the sample rate was lowered to 16 kHz, 0.63 ms after).
- Browser (headless Chromium): 23 pass; I read the desktop (playing) and phone screenshots; no horizontal overflow at 375 px.
- Mutants: 19 of 21 caught after adding two tests. Survivors: note-off ordering at equal ticks (only matters when the same note repeats within 60 ticks, which never happens at 32 steps per bar), and WAV output scale (no test fixes a loudness).

## Not verified

- Nobody listened. Audio was checked as numbers and bytes only; whether it sounds good is unknown.
- Playback timing in a real browser with sound output (the scheduler's lookahead) was not measured; headless Chromium only showed that the playhead moves.
- Only Chromium; no Firefox or Safari. Importing the MIDI into a DAW or player was not tried (my parser is the check).
- The seven rhythm names were typed from memory and not checked against the source paper.
- Editing while playing restarts the loop from the start, which I noticed but did not fix.
