---
title: Recur - How It Works
type: ai-project
project: Recur
note: how-it-works
date: 2026-12-20
tags: [ai-project, architecture]
---

# Recur: How It Works

## Overview

A rule string is parsed into a small object. The engine walks the calendar one period at a time (a day, a week, a month or a year, stepping by the interval), lists every day in the period that satisfies the rule's filters, optionally keeps only chosen positions, drops days before the start date, and counts them until `COUNT`, `UNTIL` or the year-2200 limit.

## Architecture

The engine (`src/recur.js`) has no browser dependencies and runs in Node and in the page. The page (`src/ui.js`) reads the fields, calls the engine and draws; it holds no rule logic.

## File map

| File | What it is |
|---|---|
| `index.html` | Page and styles (light and dark) |
| `src/recur.js` | Engine: dates, parser, expansion, explanation, warnings, format, calendar-entry export |
| `src/ui.js` | Fields, presets, calendar, list, share link, copy |
| `test/engine.test.mjs` | 23 tests, including the oracle comparison |
| `test/oracle.py`, `test/cases.json` | `dateutil`-based oracle and its 1,510 cases |
| `test/mutants.mjs` | 74 engine mutants |
| `test/browser.test.mjs` | 21 Chromium checks |

## Core mechanisms

- **Day numbers.** A date is the count of days since 1970-01-01, converted with a civil-calendar algorithm (no `Date`). Weekday is `(z + 3) mod 7` with Monday as 0.
- **Periods.** Daily: one day. Weekly: seven days from the week start (set by `WKST`, which matters when the interval is above 1). Monthly: the month. Yearly: the year.
- **Filters.** A day passes if its month is in `BYMONTH`, its day of month (positive or negative) is in `BYMONTHDAY`, and its weekday matches `BYDAY`. A numbered weekday (`2TU`, `-1FR`) counts from either end of the month, or of the year when no month is named. Numbered and plain entries in one `BYDAY` are a union.
- **Defaults.** With no day filter: weekly uses the start weekday, monthly the start day of month, yearly the start month and day.
- **`BYSETPOS`.** Applied to the period's sorted list before the start date and count are applied.
- **Limits.** Days past `UNTIL` or 31 Dec 2200, or 4,000 empty periods in a row, end the search, so impossible rules (30 February) finish.
- **Warnings** are computed from the rule and from a one-date expansion.

## Data and formats

Input: `FREQ`, `INTERVAL`, `COUNT`, `UNTIL`, `BYDAY`, `BYMONTHDAY`, `BYMONTH`, `BYSETPOS`, `WKST`. Output: dates as ISO strings and long dates, and a `VEVENT` with `DTSTART;VALUE=DATE` and the canonical `RRULE`. Address: `#r=<rule>&s=<date>`.

## Performance

The 1,510-case oracle test runs in about 0.2 s in Node. The page recomputes on every keystroke; a 100-date list is immediate. The slow part is the Python oracle (about 3 minutes), because `dateutil` walks impossible rules to the year 2200.

Related: [[Recur]] · [[Recur - Build Log]] · [[Recur - Value & Future]]
