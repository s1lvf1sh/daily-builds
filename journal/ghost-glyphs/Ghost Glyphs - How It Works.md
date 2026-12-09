---
title: Ghost Glyphs - How It Works
type: ai-project
project: Ghost Glyphs
note: how-it-works
date: 2026-12-09
tags: [ai-project, how-it-works]
---

# Ghost Glyphs: How It Works

## Overview

`analyze(text)` splits the text into code points, tags each with a kind or none, and returns findings with line, column, UTF-16 offset, Unicode name and a replacement. `clean` applies the replacements for the enabled kinds, repeated to a fixed point.

## Architecture

Pure functions in `src/engine.js` (a plain script, works as a browser global and as a Node module). `src/samples.js` holds the sample texts as escapes. `index.html` is the only interface and builds all output with `textContent`.

## File map

| File | Role |
|---|---|
| `src/engine.js` | classification, cleaning, tag encode/decode, escaped view |
| `src/samples.js` | four sample texts |
| `index.html` | page, x-ray rendering, options, copy buttons |
| `test/engine.test.mjs` | 15 tests, one of which runs the oracle |
| `test/oracle.py`, `test/dump.mjs` | independent oracle and the bridge that prints engine answers |
| `test/mutants.py` | 31 mutants |
| `test/browser.mjs` | headless Chromium checks and glyph-overlap check |

## Core mechanisms

1. **Context-free kind** from Unicode general categories (Cf, Cc, Zs, Co), a direction-control list, tag range E0000 to E007F, a few "blank letters" (Hangul fillers, grapheme joiner), noncharacters and lone surrogates.
2. **Neighbour rules**: ZWJ and ZWNJ are flagged only when both neighbours are ASCII or edges; variation selectors only after ASCII (and not a keycap); high variation selectors always.
3. **Mixed-script words**: maximal runs of letters, digits and marks (plus invisible characters, so one cannot split a word). If a run holds a Latin letter and a Cyrillic or Greek letter, each member of the 48-letter lookalike table is flagged with the letter it imitates.
4. **Styled letters**: a non-ASCII character whose NFKC form is printable ASCII (fullwidth, mathematical bold, ligatures, Roman numerals).
5. **Hidden message**: tag characters E0020 to E007E minus E0000 are ASCII; decoding is subtraction.

## Data and formats

Findings carry `kind`, `cp`, `hex`, `name`, `rep`, `line`, `col`, `index`, `offset`. Nothing is stored or sent.

## Performance

The all-code-point sweep (1.1 million analyses, each on a 3-character string) takes about 6 s in Node. A 100 KB paste was not timed; the table is capped at 300 rows but analysis is not capped.
