---
title: Meeting Window - Origin & Decisions
type: ai-project
project: Meeting Window
note: decisions
date: 2026-12-18
tags: [ai-project, decisions]
---

# Meeting Window: Origin & Decisions

## The brief and its constraints

The playbook asks for one small, finished, original, static, checkable thing. The recent builds were mostly simulators and file tools; Use has been the weakest axis, and the lessons say to try something someone would open weekly.

## Correction: this repeats an earlier build

I did not search `builds/` and `journal/` before choosing, and the folder `overlap` was in the listing I ran. [[Overlap]] (11 Nov 2026) is a team time-zone planner: zones, working hours and days, windows where everyone is at work, exact across daylight saving, a ranked compromise when nobody overlaps, a shareable link, and a minute-by-minute Python `zoneinfo` oracle. Meeting Window repeats that. What Meeting Window adds is a dated list of the clock changes that alter the common window and a three-level colouring of each person's day. Overlap has things Meeting Window lacks (per-person working days, shifts past midnight, a multi-week view). The honest verdict is that this is a variation, not a new project, and its Originality was re-scored from 2.5 to 1.5. The choice reasoning below was written without that check and should be read with this in mind.

## Duplicate check

Run afterwards, on 26 Dec 2026, because the check did not exist on 18 Dec 2026.

- **Idea sentence:** add people and their time zones and see who is at work when, the best meeting time for everyone, and daylight saving change dates.
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Meeting Window itself (13 of 13), then **Overlap** (13 of 13), then Even Split and Recur (9 of 13 each).
- **Closest earlier build:** [[Overlap]], with every word matched. The correction above already says this repeats it; the only new part is the daylight-saving change dates.

## How the idea was chosen

- **A weekly need.** Anyone with colleagues in several zones schedules across them repeatedly. That favours Use.
- **A claim with an independent check.** Offsets and local clocks can be compared with another implementation (Python `zoneinfo`) over thousands of instants.
- **One idea beyond the standard.** Most planners show only today's overlap. The overlap changes for a few weeks each year when zones change clocks on different dates, and people get caught by it. Listing those dates is the part I wanted.
- **No data to vendor.** The browser already carries the tz database through `Intl`.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Recipe scaler with baker's percentages | Weekly kitchen use, exact fractions | Many exist; little to check beyond arithmetic |
| Readability analyser for prose | Text tool, wide audience | Readability formulas have no independent truth to test against |
| Loan or savings calculator | Real need | Crowded; the interesting claim is a financial formula, not a new idea |
| Meeting finder with clock-change warnings | Weekly need, checkable, one less common feature | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Time zone source | Browser `Intl` | Vendored tz database | No dependency, no stale copy; a Python oracle gives a second implementation |
| Awake model | Three levels (work, within 2 h, other) | A smooth comfort curve | Easy to explain and to define twice |
| Slot level | Worse of first and last minute | Every minute | Fast; the oracle checks every minute so the shortcut is tested |
| Ranking | Lowest worst level, then lowest total | Total only | A fair compromise should not put one person at 3 a.m. to save two people an hour |
| Change dates | Days where a clock change alters the windows against the same weekday a week earlier | Report every transition | A transition that changes nothing (both zones shift) is noise |
| State | In the URL hash, plus `localStorage` | Server | Static hosting; a link shares the setup |
| Day anchor | Midnight in the first person's zone | UTC day | Results read in the organiser's own day |

## Deliberately left out

Calendar integration, lunch breaks, public holidays, per-person days off, more than 12 people, invites, and a date range search. Each needs data or accounts that a static page does not have.

Related: [[Meeting Window]] · [[Meeting Window - Build Log]] · [[Meeting Window - How It Works]]
