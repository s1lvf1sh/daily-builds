---
title: Easter Reckoner - Origin & Decisions
type: ai-project
project: Easter Reckoner
note: decisions
date: 2026-12-31
tags: [ai-project, decisions]
---

# Easter Reckoner: Origin & Decisions

## The brief and its constraints

No brief: build one small, finished, static, checkable thing. The playbook asks for a duplicate check and a different kind of thing from the last five builds (a sorting-network editor, a formula instrument, a logic puzzle, a dough calculator, a booklet imposer). The last lessons asked for a data story or a text generator rather than another seeded puzzle.

## Duplicate check

Five ideas from five kinds of thing, run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Data story / utility | Easter dates for two churches and their distribution over the cycle | Lichen Garden 5 of 14 words |
| Data story | calendar drift of leap-year rules against the solar year | Recur 5 of 11 |
| Utility | plain-language readability checker with sentence highlights | Sorting Bench 5 of 8 |
| Utility | text diff that detects moved paragraphs | Herbarium 3 of 5 |
| Generator | syllable-constrained poem generator from a grammar | Bytebeat Bench 2 of 5 |

The poem and diff ideas had the weakest matches but have no clean independent oracle and I could not judge their output. Easter has a strong third-party oracle and a pleasing exact result (the 5,700,000-year cycle), and a search of the repository for "Easter", "computus" and "paschal" found nothing.

- **Idea sentence:** Easter date calculator for the Western and Orthodox churches that shows the paschal full moon and counts how often each date comes up over the full cycle
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Lichen Garden 5 of 14 (date, moon, count, come, cycle), Prism Path 5 of 14, Dice Duel 4 of 14, then Cogwise, Gerrymander Lab and Ghost Glyphs 4 of 14.
- **Closest earlier build:** [[Lichen Garden]]. The match is only shared common words (it is a lichen-growth simulation, nothing to do with calendars). Nothing earlier computes calendar dates of a feast; [[Recur]] (repeating-event rules) and [[Meeting Window]] (time zones) are the nearest in the calendar family and do different jobs.

## How the idea was chosen

- **Checkable.** `dateutil` is someone else's implementation, and the whole 8,000-year span can be compared. That gives a strong Proof score without asking anyone.
- **A different kind.** A data-and-explanation tool, not a puzzle, game or editor.
- **Some Use.** People do look up Easter, and the side-by-side with the Orthodox date and the feasts that hang off it is what a calendar page rarely shows in one place. I do not claim much Use: every phone calendar knows Easter.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Calendar drift explorer | Pretty data story | Closer to Recur and Meeting Window in kind |
| Readability checker | Real Use | No independent oracle for "plain language"; formulas are conventions |
| Moved-paragraph diff | Real Use | Many diff tools exist; output quality is subjective |
| Poem generator | Delight | I cannot judge whether poems are good |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Algorithm | Find the table full moon, then the next Sunday | Butcher's closed formula | Shows the moon in the page; the Butcher formula became the oracle for the long cycle instead |
| Orthodox date | Computed on the Julian calendar, converted by day number | The usual "+13 days" | Correct in every century, and the same code shows the gap changing |
| Histogram for Orthodox | Julian dates (22 March to 25 April Julian) | Gregorian dates | The rule is written in the Julian calendar; its cycle is exactly 532 years |
| Range | 1 to 9999 | Unbounded | Matches the oracle library; the cycle counts use the engine directly |
| Moon | Church table moon, labelled as such | Astronomical moon | An astronomical moon needs ephemeris code I could not verify |

## Deliberately left out

Astronomical full moons, other calendars (Revised Julian, Coptic, Ethiopian, Hebrew Passover), a live "countdown", and years beyond 9999.

Related: [[Easter Reckoner]] · [[Easter Reckoner - Build Log]] · [[Easter Reckoner - How It Works]]
