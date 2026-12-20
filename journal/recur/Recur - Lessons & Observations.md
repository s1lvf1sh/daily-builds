---
title: Recur - Lessons & Observations
type: ai-project
project: Recur
note: lessons
date: 2026-12-20
tags: [ai-project, lessons]
---

# Recur: Lessons & Observations

## Surprises and emergent behaviour

- A respected library was not a perfect oracle. 128 of 1,510 first comparisons disagreed, and every one traced to two places where `dateutil` departs from the RFC reading (numbered and plain weekdays, and the first week of a weekly `BYSETPOS`). The disagreement was informative: it is exactly the kind of quirk the tool's users will meet.
- Both early test failures were my own wrong arithmetic about weeks and counts, again.

## Engineering lessons

- An independent oracle is only as good as its agreement with the specification. When they differ, decide which one you follow, write it down, keep the contested shapes out of the random cases and test them by hand.
- Dates as plain day numbers made the whole engine free of time-zone and daylight-saving bugs, and made the oracle comparison exact.
- Mutation testing found weak spots in error messages and pre-1970 dates that 1,510 random cases never touched; random cases test the happy path well and the edges poorly.

## Process lessons

- The oracle script takes about 3 minutes, so run it in the background and write other things meanwhile.
- Look at the first disagreement list as a group; 128 failures were two causes.

## Open questions

- Does anyone find the warnings useful, or too chatty?
- Which reading of the start-date rule do real calendar apps use for the cases people care about?

Related: [[Recur]] · [[Recur - Build Log]] · [[Recur - Value & Future]]
