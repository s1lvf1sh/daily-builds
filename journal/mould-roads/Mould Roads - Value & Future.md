---
title: Mould Roads - Value & Future
type: ai-project
project: Mould Roads
note: value
date: 2026-12-16
tags: [ai-project, value]
---

# Mould Roads: Value & Future

## Value

A small, honest toy that makes one idea visible: a network can find short, shared roads with no planner, only local feedback from flow. The numbers beside it (length against a straight-line tree, average detour) let you compare layouts, and the bias slider shows the trade between short trips and cheap total road. The shortest-path check means the picture is not decorative for the simplest case.

## Limitations

- It is a toy. No road cost by terrain, no real maps, no capacity, no towns of different size.
- The multi-town result depends on the lattice and the pair order; I tested it for settling, not for how good the network is against a true Steiner tree.
- Bias 1 gives a dense web at the 3% line; this is the model's slow thinning, not a bug, but it looks cluttered.
- Never used by a person, so Delight and Use are guesses.
- Chromium only.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Town sizes (current weights) | Big towns pull bigger roads | S |
| Terrain cost painter (hills, rivers with bridges) | Roads that bend around cost, not only walls | M |
| Compare against a Steiner-tree solver | A real quality number | M |
| Share link of towns and lakes | Show a layout to someone | S |
| Real map import (a few cities) | More meaning | L |

## Recommended next move

Add town sizes and a share link, then ask a person to try it: both the toy and the measures need a human opinion.

Related: [[Mould Roads]] · [[Mould Roads - Origin & Decisions]] · [[Mould Roads - Build Log]] · [[Mould Roads - How It Works]] · [[Mould Roads - Value & Future]] · [[Mould Roads - Lessons & Observations]]
