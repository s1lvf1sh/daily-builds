---
title: Wobble Tiles - Origin & Decisions
type: ai-project
project: Wobble Tiles
note: origin
date: 2026-12-26
tags: [ai-project, origin]
---

# Wobble Tiles: Origin & Decisions

## Correction (26 Dec 2026, same day)

This is a near-repeat of [[Tile Shifter]] (24 Nov 2026), which already had paired-edge tile editing, hexagon and parallelogram shapes, SVG export, share links and a point-coverage oracle. I did not search the older builds by topic and missed it. New here: the half-turn rule, a pen that draws on the tile, a live area-equals-cell readout and a rendered-pixel gap check. Originality is rated 1.5, not 2.5. The text below was written before I noticed, so its claims of freshness are wrong.

## Duplicate check

Run afterwards, on 26 Dec 2026, because the check did not exist when I chose this idea; it should have been run first.

- **Idea sentence:** reshape one tile by dragging dots on its edges so copies tile the plane with no gaps; three fitting rules and a pen.
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Wobble Tiles itself (12 of 12 words, because it is now in the corpus), then **Tile Shifter** (8 of 12: tile, drag, dot, edge, copy, plane, gap, three), then Projection Fit and Snipfold (5 of 12 each).
- **Closest earlier build:** [[Tile Shifter]]. It already does the core thing (paired-edge tile editing, shown to cover the plane exactly once). What differs: a half-turn rule, a pen on the tile, a live area readout and a rendered-pixel gap check. That is not enough to count as a new build, so with this check I would have dropped the idea.

## Why this

Recent builds were exact-answer calculators scoring about 2.8, with Delight and Use the weak axes. I wanted something you can poke at and make something of in the first ten seconds, with a claim that still has an independent check. Tessellation has one: if the tile's boundary is built from paired edges, copies must cover the plane exactly once. That is testable by counting how many copies contain random points.

## Decisions

- **Three fitting rules, not all 17 wallpaper groups.** Slide (parallelogram), slide (hexagon) and half-turn are enough to feel the idea and each needs only a small pairing rule. Rejected: reflections and glide (the tile must flip; harder to draw on), triangles (more cases).
- **Edges as splines through offset dots**, with offsets stored relative to the straight edge. Moving a corner keeps the wobble, and a paired edge is the same offsets on a translated baseline, so pairing is exact by construction.
- **Polyline outline from sampled splines**, so area (shoelace), crossing tests and point-in-tile are exact on the same shape that is drawn.
- **A self-crossing outline is allowed but flagged** in red rather than blocked, so a user can see what went wrong.
- **Drawing is clipped to the tile** and stored once in a shared SVG group, reused by every copy.
- **State in the link** (validated on load) so a tile can be shared.
- Rejected: raster export (SVG is what a cutter or printer wants), animation, a gallery of preset creatures.
