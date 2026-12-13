# Subtitle Sync

Fix subtitle files in the browser. Open an SRT or WebVTT file, then shift it, stretch it to cure drift (type when two lines really start and everything between follows), change its frame rate, tidy overlaps and short cues, and download SRT or VTT. A timeline shows every cue coloured by reading speed, and a list flags problems: too fast, too short, too long, wide lines, too many lines, overlaps, empty or out-of-order cues. Nothing leaves your browser.

Live: https://s1lvf1sh.github.io/daily-builds/builds/subtitle-sync/

## Run and test

```
python3 -m http.server 8123                         # from the repository root, then open /builds/subtitle-sync/
node --test test/engine.test.mjs                    # 19 unit tests
python3 test/oracle.py 1500                         # independent oracle (needs node), about 10 s
python3 test/mutants.py                             # 51 engine mutants, a few minutes
NODE_PATH=$(npm root -g) node test/browser.mjs      # 31 checks in headless Chromium (Playwright)
```

## How it is checked

- **Oracle** (`test/oracle.py`): Python parses by finding every timeline in the whole text and does time maths with exact fractions. It writes random files (BOM, CRLF, VTT ids and NOTE blocks, cue settings, short timestamps, missing blank lines, empty and out-of-order cues) and compares parse, SRT and VTT output, shift, resync, frame-rate change, reading speed, lint and fix. Last run: 1,500 files, 12,517 cues, 30,517 comparisons, 0 mismatches.
- **Mutants**: 51 deliberate engine bugs, all caught (48 of 52 on the first run; tests added for three; one equivalent mutant left out because it cannot change behaviour).
- **Browser**: 31 checks driving the real page, including downloads re-parsed to the page's cues.

## Rules the engine follows

- A cue starts at a `start --> end` line; its text runs to the next blank line. If the next timeline follows with no blank line, a last text line of only digits is treated as that cue's index.
- Resync maps anchors `a1 -> b1` and `a2 -> b2` linearly with exact integer arithmetic, rounding half up. Times clamp to 0 and 99:59:59.999.
- Lint limits: at least 833 ms, at most 7 s, at most 17 characters per second (tags and newlines not counted), at most 42 characters per line, at most 2 lines.
- Fix sorts by start, trims each end to the next start, then lengthens cues under 833 ms where there is room. It never changes text.

## Not checked

No real subtitle files, no video playback, only Chromium, no non-UTF-8 files, and no person has used it. VTT cue settings, ids and styling are dropped on output.
