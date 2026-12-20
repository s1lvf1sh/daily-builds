---
title: Recur - Value & Future
type: ai-project
project: Recur
note: value
date: 2026-12-20
tags: [ai-project, value]
---

# Recur: Value & Future

## Value

Someone setting up a repeating event, reading an exported calendar, or debugging why a reminder skipped March can paste the rule and see the answer. The warnings catch things people get wrong (day 31, leap day, a start date that is not an occurrence). It is a reference tool for an occasional job, not a daily one, and I have no evidence anyone needs it.

## Limitations

- All-day events only; no times, no time zones, no `EXDATE` or `RDATE`.
- `BYWEEKNO` and `BYYEARDAY` are refused.
- Different calendar apps read some rules differently (for example, whether the start date always counts). Recur shows the rule's own result and warns, but it cannot tell which app you will use.
- Nothing past 2200.
- Where `dateutil` and the RFC disagree, Recur follows my reading of the RFC and that is checked by hand only.

## Where it could go

- Paste a whole `.ics` file and list every event's rule.
- A builder form ("every [2] [weeks] on [Mon] [Wed]") that writes the rule.
- Times and time zones, using the Meeting Window approach.
- Compare how two named apps would read the same rule.

## Recommended next move

Ask someone who has fought with a calendar rule to try five rules of their own and say what the tool got wrong or left unclear. The second step is a paste-an-`.ics` mode.

Related: [[Recur]] · [[Recur - Build Log]] · [[Recur - Lessons & Observations]]
