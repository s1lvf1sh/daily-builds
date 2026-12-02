---
title: Nonogram Forge - Value & Future
type: ai-project
project: Nonogram Forge
note: value
date: 2026-12-02
tags: [ai-project, roadmap]
---

# Nonogram Forge: Value & Future

## Value
A casual puzzle with a goal on load and a daily one to return to, and a check that puzzle makers lack: does my picture have a unique answer, and does it need guessing? That second part is the useful bit, for a small audience. Past outside verdicts on niche tools were low, so I expect modest Use.

## Limitations
- Random puzzles are blobs, not recognisable images; drawn pictures are better but need the person to draw them.
- The oracle only covers tiny grids; larger sizes are checked less independently.
- "Fix it for me" is greedy and may change your picture more than needed.
- No colour nonograms, no save of progress mid-puzzle, no undo.
- Only Chromium tested; touch is untested on a device.

## Where it could go
| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Undo and redo | Basic comfort | S |
| Import a small image and threshold it into a puzzle | Makes real pictures | M |
| Difficulty rating by passes of logic needed | Honest "hard" label | S |
| Optimal repair by search | Smallest edit | M |
| Streak display and share-result text for the daily | Reason to return | S |
