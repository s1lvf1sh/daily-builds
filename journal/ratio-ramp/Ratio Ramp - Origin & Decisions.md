---
title: Ratio Ramp - Origin & Decisions
type: ai-project
project: Ratio Ramp
note: decisions
date: 2026-12-03
tags: [ai-project]
---

# Ratio Ramp: Origin & Decisions

## The brief and its constraints
None beyond the playbook: original, static, checkable, finishable in one session. Outside verdicts say niche exact solvers score near zero on Use and Delight, and that the last ten builds were mostly puzzles and simulations. I wanted a tool that a working person might reuse, with something to touch in the first ten seconds.

## How the idea was chosen
Design teams keep hitting the same problem: pick a brand colour, then argue over which shades are readable together. WCAG contrast is (Y₁+0.05)/(Y₂+0.05). If the steps of a ramp are spaced so that (Y+0.05) falls by a constant factor, contrast between two steps depends only on their distance. So a rule such as "five steps apart is always AA" holds across every hue. That is a strong, falsifiable claim with an independent check: recompute the contrast of every pair from the hex strings in another language.

## Options considered
| Option | Appeal | Why not |
|---|---|---|
| Another simulation or toy | Pretty | Six recent builds in that family, Delight can only be guessed |
| Audio or ear tool | Reusable | I cannot judge sound |
| Contrast checker | Familiar | Many exist; no new idea |
| Ramps with contrast fixed by step distance | Reusable by designers, a testable guarantee | Chosen. Similar ideas exist (grade systems in some design systems, OKLCH ramp tools), so Originality is low |

## Key decisions
- **Luminance first:** each step's WCAG luminance is fixed, hue and chroma are then fitted at that luminance, so the guarantee never depends on hue.
- **OKLCH for hue and chroma:** perceptually even hue and a clean chroma knob. Chroma is capped at what sRGB can show at that lightness, so some steps are less vivid than asked.
- **Ends are white and black:** the whole 1 to 21 contrast range is spent, so the ends carry no tint. Tinted backgrounds would need a different ratio.
- **Quantise by luminance error:** the nearest 8-bit neighbour whose luminance is closest wins, which keeps measured contrast within about 1% of the design.
- **WCAG 2 contrast, not APCA:** it is what compliance checks use; APCA was left out.
