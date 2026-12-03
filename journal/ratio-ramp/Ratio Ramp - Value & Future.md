---
title: Ratio Ramp - Value & Future
type: ai-project
project: Ratio Ramp
note: value
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp: Value & Future

## Value
For someone building a UI theme, a rule such as "text five steps from its background always passes" removes a lot of contrast checking, and the export drops straight into CSS. The cross-ramp property is the useful part: brand, accent and neutral shades all interlock. Past verdicts suggest tools for a narrow audience score low, so I expect modest Use, higher than a pure solver only if a designer actually tries it.

## Limitations
- The ends are pure white and black, so there is no tinted light background or off-black, which many designs want.
- WCAG 2 contrast only; no APCA, no colour-blind checks.
- Chroma is limited by sRGB at the extreme steps, so ramps are grey-ish at the ends and some hues are weak in the middle.
- No wide-gamut output, no named token formats beyond CSS variables.
- Hex values are rounded, so contrast is within about 1% of design.
- Only Chromium; nobody has used it.

## Where it could go
| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Fewer or more steps, or a scale that does not span the full 1 to 21 range | Tinted ends | S |
| APCA readout alongside WCAG | The newer standard | M |
| Colour-blind simulation per swatch | Distinguishability, not only contrast | M |
| Snap the ramp so a brand hex lands exactly on a step | Real brand colour in the system | M |
| Export to design-token JSON, Tailwind config | Easier adoption | S |
