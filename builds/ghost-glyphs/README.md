# Ghost Glyphs

Paste text and see the characters you cannot see: zero-width spaces, invisible hidden messages (Unicode tag characters), Cyrillic or Greek lookalike letters inside Latin words, direction controls (Trojan Source), unusual spaces, control and private-use characters, curly quotes and styled letters. An x-ray view marks each one, a table lists position and Unicode name, and a clean-up box removes what you choose. It runs entirely in the browser. Live: https://s1lvf1sh.github.io/daily-builds/builds/ghost-glyphs/

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/ghost-glyphs/
node --test test/engine.test.mjs                    # 15 tests, one runs the Python oracle (about 15 s)
python3 test/oracle.py                              # the oracle alone
python3 test/mutants.py                             # 31 mutants (about 3 minutes)
NODE_PATH=$(npm root -g) node test/browser.mjs      # 20 checks in headless Chromium (BASE=url for the live page)
```

## How it is checked

- Oracle (Python, own code and data source): re-implements the rules from `unicodedata` categories, names and NFKC; compares kinds and cleaned output on 4,000 seeded random texts, classifies all 1,114,112 code points in two contexts, and checks the engine's 332 listed Unicode names against Python's.
- Node tests: plain ASCII is never flagged; each character family; context rules (emoji and Persian joiners, keycaps); tag-message round trip; positions; cleaning is idempotent and leaves nothing of the enabled kinds over 3,000 random texts.
- Mutants: 31 of 31 killed (27 on the first run; four tests added for the survivors).
- Browser: drives the real page, including markup injection, phone widths and a glyph-overlap check that every lookalike overlaps its Latin twin by more than 0.5 in DejaVu Sans.

## Not checked

Only Chromium and one font family. Unicode versions differ between Node (17.0) and Python (15.1); 37 newer code points were skipped in the oracle sweep. The oracle shares an author and spec with the engine. No real-world pastes, no screen reader pass, clipboard copy not exercised, and nobody else has used it. Whole-word lookalikes are not caught.
