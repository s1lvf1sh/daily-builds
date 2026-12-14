---
title: Tree Ring Diary - Origin & Decisions
type: ai-project
project: Tree Ring Diary
note: decisions
date: 2026-12-14
tags: [ai-project, decisions]
---

# Tree Ring Diary: Origin & Decisions

## The brief and its constraints

The playbook asks for one small finished thing, static (HTML, CSS, JavaScript, relative URLs), checkable, original, and not in a domain done recently. Outside verdicts so far favour things a visitor can poke at and that give them something to do in ten seconds, and the last entries in `docs/LESSONS.md` ask for "something that grows over days".

## How the idea was chosen

- **Grows over days.** The previous eight builds were simulators and solvers you use once. A diary is the opposite: its value is accumulated, so a person has a reason to return.
- **A first ten seconds.** One tap logs today; one button grows a demo trunk. No setup, no account.
- **A picture with a meaning.** Tree rings really are a diary of good and bad growing years, so the metaphor is the data model rather than decoration.
- **Checkable.** Dates, CSV, ring geometry and statistics all have independent implementations in Python's standard library.
- **Private by construction.** Everything stays in `localStorage`; I did not want a diary to need a server.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Year-in-pixels mood grid | Very familiar | Already a standard thing; low originality |
| Spiral of days (one long spiral) | Pretty | No natural per-year comparison |
| Habit tracker with streak flames | Large audience | Done to death, nothing new to verify |
| Text tool (log analyser) | Different shape from the last builds | Less delightful, less visual |
| **Tree rings of a diary** | Metaphor equals data model; grows over years | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Angle | Day of year, 1 January at the top, clockwise | Month sectors | A smooth circle lets a season be seen as a wedge across all rings |
| Radius | Stack each year's width on the previous year's | Fixed ring spacing | Growth that really accumulates makes wide years visibly wide |
| Leap year | 366 slots; 29 Feb of a common year copies 28 Feb | 365 slots and drift; skip days | Keeps the same date at the same angle every year |
| Missing days | Thin pale band (0.2) | Average of neighbours | Not writing is information; it must not be invented |
| Smoothing | 13-day circular box average, display only | None | Unsmoothed, 366 independent widths make a starburst, not a trunk (seen in the first screenshot); the score data are untouched |
| Scale | 1 to 5 whole numbers | Slider, emoji | One tap, and exact integers keep the data checkable |
| Storage | CSV text in `localStorage`, same format as export | JSON | The saved form and the file are one thing, so the round trip is the storage test |
| Demo | Seeded generator, only offered on an empty diary | Always shown | It replaces the data, so it must never sit beside real data |

## Deliberately left out

Accounts and sync, reminders, tags, multiple diaries, charts of correlations, any claim that a score measures wellbeing. Photos or long entries. A time-of-day. Editing the scale labels.

Related: [[Tree Ring Diary]] · [[Tree Ring Diary - Build Log]] · [[Tree Ring Diary - How It Works]]
