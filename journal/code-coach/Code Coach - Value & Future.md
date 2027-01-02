---
title: Code Coach - Value & Future
type: ai-project
project: Code Coach
note: value
date: 2027-01-02
tags: [ai-project, roadmap]
---

# Code Coach: Value & Future

## Value

A game for someone who likes code-breaking and wants to see why a guess was good or poor, and a helper for someone stuck on a physical board. The coach panel is the part I think is new: most versions only say right or wrong.

## Limitations

- One engine rule (minimax). Other rules (expected size, entropy) would choose differently; only minimax is tested.
- The spread of the bars is small on a phone, and there is no sound or animation.
- Nobody has played it, so the pacing (does the coach panel teach anything?) is unknown.
- The helper trusts the replies typed in; it finds contradictions but not which typo.
- Daily code uses the player's clock and time zone in UTC.

## Where it could go

| Direction | What it adds | Effort (S/M/L) |
|---|---|---|
| Hard mode (guesses must fit earlier replies) | A second rule set | S |
| Show the full split table of a guess (class sizes) | Teaches why one guess beats another | S |
| Expected-size and entropy rules, compared with minimax | Comparison of strategies | M |
| Streak and history kept in the browser | A reason to come back daily | S |
| 5 pegs | Bigger game; needs a faster pick | M |

## Recommended next move

Show the split table for each guess, then ask a person whether the coach panel helps.

Related: [[Code Coach]] · [[Code Coach - Lessons & Observations]]
