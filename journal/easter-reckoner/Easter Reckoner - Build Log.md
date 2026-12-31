---
title: Easter Reckoner - Build Log
type: ai-project
project: Easter Reckoner
note: build-log
date: 2026-12-31
tags: [ai-project, build-log]
---

# Easter Reckoner: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Browser test] --> F[Mutants] --> G[Document]
```

## Steps

1. Read the playbook, ran the duplicate check, chose Easter.
2. Wrote the engine (two day-number conversions, the Gregorian and Julian table moons, next-Sunday rule, feasts, distributions, coincidence, finder).
3. Wrote the Python oracle with `dateutil`, then the engine tests.
4. Wrote the page, took screenshots at desktop and 375 px dark, fixed what they showed.
5. Wrote 20 browser checks, then a 50-mutant run, then added tests for the survivors.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| First engine draft was full of placeholder code | Re-read it before running | Rewrote it cleanly | Tests passed on the clean version |
| `dateutil` raises an error for the Orthodox method in some far years | Oracle crashed | Used its Julian method and converted by my own Python day-number code; spot-checked its Orthodox method for 1900 to 2099 | 9,674 years compared |
| Python dates stop at year 9999 | Oracle crashed on the 5.7 million-year cycle | Ported Butcher's formula in integers and checked it against `dateutil` on every year 1583 to 9999 first | Cycle oracle takes 2 seconds |
| Four hand-typed "known dates" were wrong (1818 and 1961 Orthodox, 1943 Orthodox, and I forgot 2038 is also 25 April) | Engine tests failed, oracle agreed with engine | Fixed my expectations | Same lesson as before: compute, do not remember |
| First axis label clipped ("2 Mar") | Desktop screenshot | Anchor the end labels | Fixed |
| 17-column day strip cramped on a phone; dark-mode links hard to read | 375 px screenshot | 7 columns under 600 px; link colour | Fixed |
| First mutation run: 41 of 51 caught | Survivors list | Added tests for golden number, slot names, gap sign, finder validation, Orthodox finder, gap table against the oracle; dropped a no-op mutant | 48 of 50 |

## Verification

- `python3 -I test/oracle.py`: 8,417 Western years, 9,674 Julian and Orthodox years, 5,700,000-year and 532-year counts, all Easters Sundays.
- `node --test test/engine.test.mjs`: 19 of 19 pass (about 0.3 s).
- `node test/mutants.mjs`: caught 48 of 50 (about 15 s).
- Browser (Playwright Chromium): 20 of 20 checks pass; I read desktop and mobile dark screenshots.
- The tests can fail: the first runs failed on my wrong expectations, and the mutants fail them on purpose 48 times.

## Not verified

- No church's published calendar was consulted; the oracle is a Python library, which could share a convention with my code (both use the standard tables).
- The two survivors: `year type` is redundant with the other checks (probably equivalent); a one-unit change to a rounding constant in the day-number to Gregorian conversion survived, and I did not prove it equivalent (the conversion is round-tripped over 400 years of days).
- Years 1 to 325 for the Julian method were not compared with the oracle, and Western 1 to 1582 is proleptic with no oracle.
- Only Chromium, no screen reader, no touch device, no print test.
- Nobody else has used it.

Related: [[Easter Reckoner]] · [[Easter Reckoner - Origin & Decisions]] · [[Easter Reckoner - Lessons & Observations]]
