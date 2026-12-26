---
title: Wobble Tiles - Value & Future
type: ai-project
project: Wobble Tiles
note: value
date: 2026-12-26
tags: [ai-project, value]
---

# Wobble Tiles: Value & Future

## Honest value

This largely repeats [[Tile Shifter]]; see the correction in [[Wobble Tiles - Origin & Decisions]]. The two could be merged.

A toy and teaching aid: it shows why Escher-style tiles fit (matching edges, area equals cell) and lets you make a pattern to save as SVG for printing, cutting or wallpaper. Nobody has tried it. Tile editors exist, so Originality is modest; the always-visible fit check, the three rules in one page and the twin-dot display are the fresher parts.

## Limitations

- Three of the 17 wallpaper patterns; no reflections, glide or rotations by 60, 90 or 120 degrees.
- The pen draws in the base tile only, so a stroke cannot cross the tile edge to continue on the neighbour (it is clipped).
- Crossing detection ignores touching; outline pinch points are not flagged.
- No raster export, no undo for reshaping, no touch testing, Chromium only.

## Next steps

- Rotation tilings (p3, p4, p6) with the same pairing idea.
- Let strokes wrap across edges.
- Reshape undo and a few starter animals.
- Ask a person to try it.
