---
title: Easter Reckoner - Lessons & Observations
type: ai-project
project: Easter Reckoner
note: lessons
date: 2026-12-31
tags: [ai-project, lessons]
---

# Easter Reckoner: Lessons & Observations

## Surprises and emergent behaviour

- The Orthodox Easter was on the same day as the Western one in 31 of the 100 years 2001 to 2100, and 4 weeks or 5 weeks later in 27 of them; in that century it is never 2 or 3 weeks later (over 1583 to 9999 it sometimes is: 640 years at 2 weeks, 111 at 3).
- 2038 puts Easter on 25 April, the latest possible date, only the second time since 1900 (after 1943).
- Four times I "remembered" a date and was wrong (three Orthodox dates, and a missing second year for 25 April); the oracle was right each time.

## Engineering lessons

- A third-party library is a much better oracle than my own second implementation, but it can have its own bugs: `dateutil`'s Orthodox method raised an error in some far years, so I used its Julian method plus my own conversion and spot-checked the rest.
- When a library's range is shorter than the claim (dates stop at year 9999), validate a small port against the library over the shared range, then use the port for the rest.
- Number inputs cannot be filled with text in a test; clear the field instead.

## Process lessons

- Re-read a file you wrote fast before running it: the first draft had half-finished placeholder code.
- Mutation survivors in a calendar engine are mostly missing hand-built cases (a field never asserted), not hard bugs.

## Open questions

- Would anyone use the side-by-side view over a calendar app?
- Is the one survivor in the day-number conversion truly equivalent?

Related: [[Easter Reckoner]] · [[Easter Reckoner - Build Log]] · [[Easter Reckoner - Value & Future]]
