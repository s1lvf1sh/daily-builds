---
title: Palette Doctor - Value & Future
type: ai-project
project: Palette Doctor
note: value
date: 2026-12-23
tags: [ai-project, roadmap]
---

# Palette Doctor: Value & Future

## Value

For someone choosing chart or UI colours it answers a question that otherwise needs an extra tool, and it turns the answer into an action. Honestly: simulators and palette checkers already exist; this one pairs a pair-by-pair report with a minimal repair and can pin colours. The numbers are well checked, but whether the result serves real colour-blind readers is untested.

## Limitations

- Full dichromacy only; most colour-blind people have a milder form.
- The limit of 10 is my rule of thumb; small marks (thin lines) need larger gaps than big areas.
- Repair works on a coarse grid and may land on dull colours; it ignores hue identity (a repaired red can drift).
- Lightness contrast against the page background is shown, not enforced.
- Up to 24 colours.

## Next steps

1. Have a colour-blind person try it on a real chart; adjust the default gap from what they say.
2. Add a lightness-only (greyscale print) check.
3. Let repair keep each colour's hue family.
4. Image upload to recolour a picture, using the same engine.

Related: [[Palette Doctor]] · [[Palette Doctor - Build Log]] · [[Palette Doctor - Lessons & Observations]]
