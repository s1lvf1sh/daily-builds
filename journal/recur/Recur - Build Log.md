---
title: Recur - Build Log
type: ai-project
project: Recur
note: build-log
date: 2026-12-20
tags: [ai-project, build-log]
---

# Recur: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Build] --> C[Measure] --> D[Tune] --> E[Verify] --> F[Document]
```

## Steps

1. Read the playbook, the ratings and the lessons; checked the toolchain (Node 22, Python 3.13 with `dateutil` 2.9, Playwright Chromium).
2. Wrote the engine (`src/recur.js`): calendar arithmetic, parser, expansion by period, explanation, warnings, canonical format, calendar-entry export.
3. Wrote the oracle (`test/oracle.py`): seeded random rules expanded by `dateutil.rrule`, plus 10 hand-picked classics.
4. Wrote 23 engine tests, the page, and the browser test; looked at desktop and 375 px screenshots.
5. Ran a 74-mutant check and added tests for the survivors.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Two wrong expectations of mine | An every-other-week test and a yearly `COUNT=3` test failed on the first run | Worked the weeks and the count out by hand; the engine was right both times | Fixed the tests |
| Oracle ran past 2 minutes | First oracle run was moved to the background | Waited; it takes about 3 minutes (impossible rules make `dateutil` walk to 2200) | Fine |
| 128 of 1,510 oracle cases disagreed | Engine versus `dateutil` | Traced all to two `dateutil` behaviours: numbered-and-plain weekdays intersect instead of union, and a weekly `BYSETPOS` first week starts at the start date, not the week start | Kept the RFC reading; generated cases avoid those shapes; wrote hand-worked tests for both. 0 disagreements after |
| 7 mutants survived the first run | Pre-1970 weekdays, `INTERVAL` upper bound, numbered day with DAILY, ordinal range, English for 11th to 13th, weekly default sentence, loop guard | One targeted test each | 73 of 74 killed; the loop-guard one is equivalent (the year limit ends the loop anyway) |

## Verification

- `node --test test/engine.test.mjs`: 23 tests pass, including the oracle test: 1,510 rules, 40,965 dates compared, 193 rules with no dates, 0 disagreements. About 0.2 s.
- `node test/mutants.mjs`: 73 of 74 killed.
- `NODE_PATH=$(npm root -g) node test/browser.test.mjs`: 21 checks pass in headless Chromium. They cover English text, dates, warnings, calendar navigation, 4 rules x 24 months (96 months) of calendar highlights against the engine, error messages, the 100-date list, presets, share links, the clipboard entry, hostile addresses, 375 px width and no console errors. I read desktop and phone screenshots.
- I broke the engine on purpose 74 times (the mutants); every non-equivalent break made a test fail.

## Not verified

- No person used it.
- Only Chromium. Not run in Firefox or Safari (the date input looks different there).
- The oracle is Python code, not the iCalendar standard. Where `dateutil` and the RFC differ I followed my reading of the RFC, checked by hand only.
- Not compared with real calendar apps (Google, Apple, Outlook), which each have their own quirks. The clipboard entry was not imported into any of them.
- Dates after 2200 are not produced. Rules with 100,000 occurrences were not stress-tested.
- Screen-reader behaviour was not tested; the calendar is a plain table with labels on the lit days.

Related: [[Recur]] · [[Recur - Origin & Decisions]] · [[Recur - Lessons & Observations]]
