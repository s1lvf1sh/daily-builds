---
title: Paragraph Press - Origin & Decisions
type: ai-project
project: Paragraph Press
note: decisions
date: 2027-01-01
tags: [ai-project, decisions]
---

# Paragraph Press: Origin & Decisions

## The brief and its constraints

No brief: build one small, finished, static, checkable thing. The last five builds were a utility (Easter dates), a workshop (sorting networks), an instrument (bytebeat), a game (Liars' Lodge) and a calculator (Flour Ledger). The lessons asked for a different kind again and warned against another "seeded puzzle with a solver".

## Duplicate check

Five ideas from five kinds of thing, run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Typesetting tool | optimal paragraph line breaking against filling each line, with an adjustable column | Sorting Bench 4 of 13 words |
| Utility | paste a CSV or TSV table and get an aligned markdown table | Subtitle Sync 6 of 7 (it already converts tables and formats) |
| Game | a Mastermind-style code-breaking game with entropy hints | Liars' Lodge 4 of 7 |
| Generator | a seeded L-system plant generator | Turing Skin 3 of 5 |
| Text checker | a lipogram and constrained-writing checker | Bytebeat Bench 4 of 7 (common words only) |

The table converter was too close to Subtitle Sync. Mastermind is a known game and close to the logic-puzzle builds. The plant generator and the lipogram checker had no independent oracle. Line breaking matched nothing on topic (the shared words are "line", "text" and "optimal"), and a search of the repository for "justif", "typograph" and "line break" found no earlier build.

- **Idea sentence:** Optimal paragraph line breaking Knuth Plass versus greedy text justification with adjustable column width
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Sorting Bench 4 of 13 (optimal, line, greedy, text), Butterfly Pendulums 3 of 13, Cogwise 3 of 13.
- **Closest earlier build:** [[Sorting Bench]]. The match is shared common words: it edits compare-and-swap networks and has nothing to do with typesetting. Nothing earlier sets text in lines or scores line breaks.

## How the idea was chosen

- **Checkable.** "Best" has an exact definition (the smallest total score over every possible set of breaks), so for small paragraphs a program that tries all of them is a fully independent oracle.
- **A different kind.** A typesetting tool you can look at, and a plain-text output you can paste somewhere.
- **Some Use.** Justified text for a README or email is a real, if small, need, and seeing which lines are loose is something browsers do not show.
- **Scoped.** The dynamic programme is short; the work is in the cost rules, the layout and the tests.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| CSV to markdown table | Clear Use | Too close to Subtitle Sync's table conversion; Python's `csv` is an easy but dull oracle |
| Mastermind with entropy hints | Replayable | A known game; close to existing deduction puzzles |
| L-system plants | Delight | No way to judge the look; no oracle |
| Lipogram checker | Fun | Too simple to need an oracle, little Use |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Widths | A measuring function passed to the engine | Fixed character widths only | Tests use integers; the page uses canvas font measuring |
| Unit | "Atoms" (word pieces with what follows each) | Words and a separate list of hyphen points | One list keeps the search and the tests simple |
| Overfull lines | Cost 1,000,000 plus the overflow | Same cost scale as loose lines | My first version let one huge overfull line beat several loose ones; the oracle and a hand example showed it |
| Comparison | Same scoring for both ways | Separate scores | Makes the totals comparable |
| Hyphenation | Marked points, plus a labelled rough rule | A dictionary | I could not ship or verify a dictionary; honesty about the rule matters more |
| Plain-text padding | Extra spaces alternate sides by row | Always the left | Avoids a vertical river of wide gaps |

## Deliberately left out

Real hyphenation, kerning, widows and orphans, non-English text, right-to-left scripts, and TeX's looseness and "tolerance" settings.

Related: [[Paragraph Press]] · [[Paragraph Press - Build Log]] · [[Paragraph Press - How It Works]]
