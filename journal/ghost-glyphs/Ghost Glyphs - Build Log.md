---
title: Ghost Glyphs - Build Log
type: ai-project
project: Ghost Glyphs
note: build-log
date: 2026-12-09
tags: [ai-project, build-log]
---

# Ghost Glyphs: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Fix] --> E[Page] --> F[Mutants] --> G[Browser] --> H[Document]
```

## Steps

1. Wrote the engine: per-code-point kind, then neighbour rules (joiners, variation selectors), mixed-script words, styled letters, then cleaning, tag-message decoding and an escaped view.
2. Wrote a Python oracle that re-implements the written rules from `unicodedata` (categories, names, NFKC) and compares engine output on 4,000 seeded random texts and on every code point in two contexts.
3. Fixed what the oracle found (below), wrote 15 unit tests, then the page and samples.
4. Wrote 31 mutants; four survived; added a test for each; all killed.
5. Browser test in headless Chromium, including a glyph-overlap check of the lookalike table; looked at desktop and 375 px screenshots.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Roman numeral Ⅱ counted as a Latin letter | oracle: 37 fuzz mismatches | a Latin word needs a Latin *letter* (`\p{L}` as well as Script=Latin) | 0 mismatches |
| One Mongolian selector missing | sweep: U+180F unflagged | added to the list | sweep agrees |
| Unicode version skew | sweep: 37 code points flagged by Node only | oracle skips code points Python calls unassigned and prints the count | documented, not hidden |
| Test file contained raw invisible characters | a test I wrote did not mean what I intended | rewrote the test file with `\u` escapes only | readable and exact |
| Weak lookalike | rendering check scored Cyrillic komi de 0.35 | removed it from the table | min overlap 0.51 |
| Chips read "36 hidden tag character" | screenshot | chips now read "Label: count" | fixed |

## Verification

- `node --test test/engine.test.mjs`: 15 pass (including the oracle test, about 14 s).
- `python3 test/oracle.py`: fuzz 4000 cases 0 mismatches; sweep ascii and non-ASCII contexts 0 disagreements; 332 names checked against Unicode names, 0 wrong.
- `python3 test/mutants.py`: 31 of 31 killed.
- `node test/browser.mjs`: 20 ok. A deliberately broken copy (one direction control removed) made it fail, as it should.

## Not verified

- Only Chromium; no Firefox or Safari. Only Linux fonts: the overlap check used DejaVu Sans, so lookalikes in other fonts may differ (many fonts draw Cyrillic and Latin identically, some do not).
- The oracle shares the author and the spec; where I misjudged a rule (for example that ZWJ between ASCII is suspicious) both would agree. Unicode data came from Node's ICU (Unicode 17) and Python 3.13 (15.1).
- No real-world pastes (chatbot output, PDFs, email) were tried, only my four samples and random texts.
- Clipboard copy was not exercised in the browser test; the fallback path is untested.
- No screen reader or keyboard-only pass.
- Nobody else has used it.
