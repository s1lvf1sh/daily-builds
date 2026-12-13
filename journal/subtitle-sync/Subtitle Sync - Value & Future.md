---
title: Subtitle Sync - Value & Future
type: ai-project
project: Subtitle Sync
note: value
date: 2026-12-13
tags: [ai-project, roadmap]
---

# Subtitle Sync: Value & Future

## Value

For someone with a subtitle file that is a few seconds off, or drifting, it does a real job in a minute with no install and no upload. The two-anchor stretch is the useful part. Whether that is enough to beat the desktop tools people already use is unknown, and nobody has tried it.

## Limitations

- Drops VTT cue settings, ids and styling; ASS/SSA not supported.
- You have to find the two true times yourself in a video player; there is no audio or video.
- Lint limits are fixed in the page.
- Only synthetic test files; one browser engine.
- A single linear stretch cannot fix files with cuts or different versions (an extra scene, ad breaks).

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Editable lint limits | Matches different style guides | S |
| Several anchors, piecewise stretch | Fixes files that were cut | M |
| Edit text and split/merge | Turns it into an editor | M |
| Load a video and click anchors | Removes the manual time hunt | M |
| Keep VTT settings | Lossless VTT round trip | S |

## Recommended next move

Try it on three real files from a person who watches foreign films, then decide. Editable limits and keeping VTT settings are the cheap wins.

Related: [[Subtitle Sync]] · [[Subtitle Sync - Lessons & Observations]]
