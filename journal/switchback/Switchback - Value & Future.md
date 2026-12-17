---
title: Switchback - Value & Future
type: ai-project
project: Switchback
note: value
date: 2026-12-17
tags: [ai-project, value]
---

# Switchback: Value & Future

## Honest value

For a runner, walker or cyclist with a GPX export, it answers "why does my watch say 600 m and my phone 900 m?" in a way a single number cannot: by showing the curve. Climb detection and splits are handy extras. Everything is local, so private routes stay private.

It is a small, honest tool, not a replacement for a training platform. Its defaults are untested on real data, and elevation quality (GPS versus barometer, device smoothing) dominates the result more than any filter can fix.

## Limitations

- Never run on a real file; defaults are guesses.
- Distance is on-the-ground-plane, not along the slope.
- One file at a time; multiple segments are joined end to end, so a jump between segments adds distance.
- No map, no heart rate, no TCX or FIT.
- Time zones and `<extensions>` are ignored.

## Next steps

1. Try it on a few real exports and set the defaults from what looks right.
2. Offer two or three named presets (watch-like, phone-like) only once real files justify them.
3. Compare two files of the same route (the sensitivity curves overlaid).
4. Let a person say whether the curve was the useful part.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
