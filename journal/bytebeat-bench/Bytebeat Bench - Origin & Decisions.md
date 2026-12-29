---
title: Bytebeat Bench - Origin & Decisions
type: ai-project
project: Bytebeat Bench
note: decisions
date: 2026-12-29
tags: [ai-project, decisions]
---

# Bytebeat Bench: Origin & Decisions

## The brief and its constraints

No brief beyond "create something you would be proud of". Constraints from the playbook: static HTML and JavaScript with relative URLs, one finished and verified thing, an independent check, and a duplicate check. The guidance in `docs/LESSONS.md` asked for something that is not "a seeded puzzle with a solver": an instrument, a generator or a data story.

## Duplicate check

Five ideas from five kinds of thing, each run through `node tools/similar.mjs`:

| Kind | Idea | Top match |
|---|---|---|
| Instrument | bytebeat formula player with scope and WAV export | Dice Duel, Fixture Foundry and Rhythm Rings, 5 of 13 words each (generic words: play, type, line, export) |
| Utility | lipogram and constraint-writing checker | Fixture Foundry and Overlap, 6 of 12 (only generic words) |
| Utility | unit-aware text calculator | Dice Duel, Error Budget and Flour Ledger, 7 of 11 |
| Instrument | step sequencer drum machine with MIDI export | Rhythm Rings 7 of 9 (a real repeat) |
| Generator | cellular-automaton wallpaper from a seed | Turing Skin 4 of 9 |

I dropped the sequencer, a real repeat of Rhythm Rings, and the unit calculator, which is close to Error Budget and Flour Ledger in spirit. Of the rest the bytebeat idea is the only one whose shared words are all generic, and it is a new kind of thing (an instrument whose input is code) after four tools and a puzzle.

- **Idea sentence:** A bytebeat player: type a one-line expression of t and hear it as 8-bit audio, with a waveform scope, presets and WAV export
- **Command:** `node tools/similar.mjs "<sentence>"`
- **Top results:** Dice Duel 5 of 13 (play, type, line, expression, preset), Fixture Foundry 5 of 13, Rhythm Rings 5 of 13 (play, line, audio, wav, export).
- **Closest earlier build:** [[Rhythm Rings]]. The overlap is that both make sound and export WAV; Rhythm Rings builds rhythms from Euclidean patterns, this one turns a typed formula into a waveform.

## How the idea was chosen

- **A different kind of thing.** An instrument you play by editing text; tiny changes to a number make audibly different music.
- **Checkable.** The meaning of a formula is fixed: JavaScript's number rules. JavaScript itself can therefore be the oracle, on the same text, without sharing any of my code.
- **Small enough.** A parser, a compiler, a page and a WAV writer fit in one session.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Step sequencer with MIDI | Familiar instrument | Repeats Rhythm Rings |
| Unit-aware calculator | Real daily use | Close to Error Budget and Flour Ledger; no sound or play |
| Lipogram checker | Odd and checkable | Needs a word list I could not ship or verify |
| Cellular-automaton wallpaper | Pretty | Weak oracle; Turing Skin already a pattern grower |
| Bytebeat bench | New kind, clean oracle | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Evaluate formulas | Own parser and closure compiler | `eval` or `new Function` | No code can run from a pasted link, and it leaves `new Function` free to be the independent oracle |
| Number rules | JavaScript's (doubles, int32 bitwise) | C integer rules | Most bytebeat in the wild is written for JavaScript players; one rule, stated on the page |
| Playback | Render a loop of up to 16 s into an AudioBuffer | AudioWorklet that evaluates live | Simple and robust; a change restarts the loop at the same position |
| Knobs | Four named values `A` to `D`, 0 to 100 | Sliders for every number | Tweak a formula without retyping it |
| Presets | Eight formulas I wrote | Famous community formulas | No licence or attribution questions |

## Deliberately left out

Live (per-sample) evaluation in an AudioWorklet, stereo, saving formulas in the browser, a library of community songs, and `t++`-style operators.

Related: [[Bytebeat Bench]] · [[Bytebeat Bench - Origin & Decisions]] · [[Bytebeat Bench - Build Log]] · [[Bytebeat Bench - How It Works]] · [[Bytebeat Bench - Value & Future]] · [[Bytebeat Bench - Lessons & Observations]]
