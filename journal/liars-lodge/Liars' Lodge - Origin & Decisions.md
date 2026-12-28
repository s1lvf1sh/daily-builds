---
title: Liars' Lodge - Origin & Decisions
type: ai-project
project: Liars' Lodge
note: decisions
date: 2026-12-28
tags: [ai-project, decisions]
---

# Liars' Lodge: Origin & Decisions

## The brief and its constraints

No brief beyond "create something you would be proud of". Constraints from the playbook: static HTML, CSS and JavaScript with relative URLs, one finished and verified thing, an independent check, and a duplicate check against earlier builds.

## Duplicate check

Five ideas from five kinds of thing, each run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Game | daily knights-and-knaves puzzle with a solver-proved unique answer | Nonogram Forge 7 of 12 words |
| Instrument | step sequencer playing generative melodies from a seed | Rhythm Rings 5 of 7 |
| Game | marble sliding through a tilting maze | Tile Shifter 3 of 7 |
| Data story | Collatz trajectory lengths from a computed dataset | Flour Ledger 5 of 9 (only through journal words; no Collatz build exists) |
| Utility | bibliography to formatted citations | Flour Ledger 3 of 7 |

I dropped the sequencer because Rhythm Rings already is one. The marble maze and the citation tool had weak matches, but I wanted a game people replay, and the last five builds were four utilities or tools and one puzzle. The knights-and-knaves game shares words with Nonogram Forge ("daily", "puzzle", "unique", "solution", "solver") and I read its README: it is a picture-grid puzzle with line clues. [[Prism Path]] (a laser and mirror puzzle with a solver-proved minimum) is the nearest in structure. Neither does the core thing, which is reading spoken statements and deciding who lies, so the idea stands. It does share a shape with both: a seeded daily puzzle whose uniqueness is proved by a solver. I accepted that because the logic, the generator and the hint reasoning are different.

- **Idea sentence:** A daily logic puzzle where each suspect makes a statement and you decide who tells the truth, with a unique solution guaranteed by a solver
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Nonogram Forge 7 of 12 (daily, logic, puzzle, tell, unique, solution, solv), Stamp Lights 5 of 12, then Change Ringer, Gerrymander Lab, Perihelion, Prism Path, Sandpile Identity and Three Shadows at 4 of 12.
- **Closest earlier build:** [[Nonogram Forge]]. The overlap is the genre (a daily puzzle with a uniqueness proof), not the mechanism.

## How the idea was chosen

- **A different kind of thing.** A deduction game you can replay, after a run of tools.
- **Checkable.** "Exactly one answer" is a claim with a brute-force oracle, and the oracle can be made independent by having it parse the displayed English instead of reading the engine's data.
- **Small enough.** At most 7 guests means 128 seatings, so everything can be enumerated and nothing needs a clever solver.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Step sequencer from a seed | An instrument | Rhythm Rings already does it |
| Marble maze | Playful | Physics feel cannot be checked headlessly |
| Collatz data story | A data story | No real dataset; the maths is well known |
| Citation formatter | Useful | Style rules are long and I have no outside check |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| One statement per guest | Each guest speaks once | Several statements, or a trial with questions | Keeps the logic exact and the page small |
| Statement kinds | Seven (single fact, same, different, and, or, if-then, count) | Only "X is a knave" | The count and pair statements make puzzles need real reasoning |
| Uniqueness | Re-roll statements until exactly one seating works | Accept any puzzle | A puzzle with two answers is unfair |
| Hints | Give a reason only when one guest's own statement settles them; otherwise say a guess is needed | Always reveal an answer | A reason teaches; "trust me" does not |
| Oracle | Parse the English text in Python | Re-use the engine's statement objects | A shared bug in the data would pass both sides |
| Players' guests may not talk about themselves | Only the count statement includes the speaker | Allow "I am a knight" | Self-talk is vacuous or paradoxical |

## Deliberately left out

Gradual difficulty tuning, a "spy" role, statements with three guests, a share button beyond the URL hash, sounds, and any account or server.

Related: [[Liars' Lodge]] · [[Liars' Lodge - Build Log]] · [[Liars' Lodge - How It Works]]
