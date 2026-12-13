---
title: Subtitle Sync - Build Log
type: ai-project
project: Subtitle Sync
note: build-log
date: 2026-12-13
tags: [ai-project, build-log]
---

# Subtitle Sync: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Oracle] --> D[Page] --> E[Browser test] --> F[Mutants] --> G[Document]
```

## Steps

1. Wrote the engine (parse, format, shift, resync, refps, lint, fix) as one UMD file.
2. Wrote a Python oracle that parses a different way (finds every timeline in the whole text, then slices) and does time maths with `Fraction`. It generates 800 to 1,500 random files with BOMs, CRLF, VTT ids and NOTE blocks, cue settings, short timestamps, dropped blank lines, empty cues and out-of-order cues, and compares 10 outputs per file.
3. Wrote 19 Node tests with hand-derived expectations.
4. Built the page and a 31-check Chromium test.
5. Wrote 51 mutants.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| First `parse` and `resync` drafts were muddled (a half-written blank-line state machine and a nonsense expression) | Re-read before running | Rewrote both with one stated rule each | Clean first test run |
| Oracle disagreed 1,065 times | Only on re-parse of my own output | Oracle bug: empty-text cues split the blank line wrongly | Fixed in the oracle |
| Oracle disagreed 864 times | The "digit line is the next index" rule | Oracle treated the end-of-text newline as a blank line | Fixed in the oracle; 0 mismatches |
| 3 of 16 first unit tests failed | Wrong hand expectations: miscounted skipped lines, a 9 s cue is correctly "long", forgot the last cue is short too | Corrected from the rules | The engine was right each time |
| Page overflowed at 375 and 320 px | Browser check read `scrollWidth` | The native file input was wider than the screen and the grid minimum was 290 px | `max-width:100%` and `minmax(min(290px,100%),1fr)` |
| Timeline click test missed | Canvas had scrolled out of view | `scrollIntoViewIfNeeded` before measuring | Passes |
| Playwright `fill` timed out on a 5,000-cue string | Test hung 30 s | Set the textarea value in the page instead; the page itself loads 5,000 cues in about 350 ms | Passes |
| 4 mutants survived first run | Digit-only cue before another cue, trailing whitespace, fractional ms in `stamp`, and one equivalent | Three tests added | 51 of 51 killed |

## Verification

- `node --test test/engine.test.mjs`: 19 pass.
- `python3 test/oracle.py 1500`: 1,500 files, 12,517 cues, 30,517 comparisons, 0 mismatches.
- `python3 test/mutants.py`: 51 of 51 killed (a mutant is killed if the unit tests or the oracle fail).
- Browser (headless Chromium, file URL): 31 checks. They load the sample, stretch it so a cue lands within 2 ms of its known true time, undo, shift, reject bad input, fix, select by timeline click and arrow key, convert frame rate, download SRT and VTT and re-parse them to exactly the page's cues, open a file through the file input, show `<script>` in a cue as inert text, refuse a junk file, load 5,000 cues, check 375 and 320 px widths and dark mode, and expect no console errors.
- I looked at light and dark screenshots.
- I did not show a browser check failing by breaking the page; failure was shown only for the engine (via mutants) and for the first run of several checks.

## Not verified

- No real subtitle file from a real film or show was used; all test files are synthetic. Real files have odd habits I have not seen.
- Not tried on Safari or Firefox, or on a real phone. Only Chromium.
- Not played against a video, so "in sync" means the arithmetic is right, not that a viewer agrees.
- Non-UTF-8 files (Latin-1, UTF-16) go through the browser's text decoding; untested.
- The 17 chars/s, 42 and 7 s limits are my memory of common guidance, not checked against a standard.
- No person has used it.

Related: [[Subtitle Sync]] · [[Subtitle Sync - Origin & Decisions]] · [[Subtitle Sync - Lessons & Observations]]
