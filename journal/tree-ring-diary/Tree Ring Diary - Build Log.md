---
title: Tree Ring Diary - Build Log
type: ai-project
project: Tree Ring Diary
note: build-log
date: 2026-12-14
tags: [ai-project, build-log]
---

# Tree Ring Diary: Build Log

## Process

```mermaid
flowchart LR
  A[Plan] --> B[Engine] --> C[Page and screenshots] --> D[Oracle] --> E[Mutants] --> F[Browser checks] --> G[Document]
```

## Steps

1. Read the playbook, ratings, scale, lessons and feedback; listed 38 earlier builds; checked tools (Node 22, Python 3.13, Chromium present, no numpy).
2. Chose the diary-as-tree-trunk idea (see [[Tree Ring Diary - Origin & Decisions]]).
3. Wrote `src/engine.js` (dates, entries, CSV, rings, statistics, seeded demo) in one pass.
4. Wrote the page and looked at a screenshot. The first trunk was a starburst, so I raised the default smoothing from 2 to 6 days either side. The empty-state text sat on top of the pith and the date row wrapped; both fixed.
5. Wrote `test/oracle.py` and `test/dump.mjs`, then 23 unit tests, 65 mutants and 25 browser checks.
6. Wrote these notes, rated, published.

## Problems and fixes

| Problem | How it showed up | Change | Result |
|---|---|---|---|
| Spiky trunk | First screenshot looked like a sunburst | Smoothing radius 2 to 6 | Trunk-like; data unchanged |
| CSV lost a note | Oracle: notes starting with `'=` did not round trip (my formula guard added one apostrophe, import removed one, but only when exactly one was there) | Guard now applies to `'*` then `=+-@`; import removes exactly one | 0 mismatches over 1,000 diaries |
| My hand-written expectation was wrong | Unit test expected 91 slots after 1 January to be 2 April; it is 1 April | Fixed the test | Engine was right |
| Browser test clicked a hidden button | The demo button is hidden once a day exists, by design | Clear first | Passes |
| Click near the pith read the wrong day | At 40 px from the centre one pixel is about 4 slots | Exact check only on outer rings, plus or minus 2 days on inner ones, written down in the test | Passes; a pixel-resolution limit, not a logic bug |
| Flaky browser check | The junk-file message was read before the async read finished | Wait for the message | Passed 3 of 3 reruns |
| Mutants survived (11 of 69 on the first run) | `day 0` accepted by a mutant, unsorted CSV, default smoothing, ring edge `<=`, slot 366, week-bound, seed default, a bad pattern | Added tests for the first five and the seed; fixed the pattern; dropped two as equivalent | 65 of 65 |
| A real edge case (found by writing the mutant test) | `atan2(-1e-20, 1)` is tiny negative, `+ 2π` rounds to exactly `2π`, so the slot is 366 and the lookup returns nothing | The existing `Math.min(SLOTS - 1, ...)` already handles it; a test now pins it | Click just left of north reads 31 Dec |

## Verification

- `node --test test/engine.test.mjs`: 23 of 23 pass.
- `python3 test/oracle.py 1000`: 40,281 checks, 0 mismatches. Covers 600 date strings with hostile months and days across leap edges, adding up to 1,461 days, four years of slots, normalise and rejected counts, both CSV directions with BOM, CRLF, quotes, commas, accents, CJK and long notes, statistics, ring radii, areas, width index, hit testing at 12 random points per diary, and five demo seeds.
- The oracle's first full run had 159 mismatches, all from the apostrophe rule above; it could fail.
- `python3 test/mutants.py`: 65 of 65 killed (58 of 69 on the first run, which included one pattern that did not exist). Two equivalent mutants dropped with reasons in the file: keeping the BOM (JavaScript `trim()` strips it) and the week-loop bound.
- `node test/browser.mjs`: 25 of 25 in headless Chromium, repeated three times. Screenshots read by eye: empty state, demo trunk, selected day, a 375 px phone layout, dark scheme.

## Not verified

- No person used it. Whether anyone would write a score every day is the whole question and is untested.
- Only Chromium; no Firefox or Safari, and `input type=date` looks different there.
- Colour-blind legibility, screen-reader behaviour beyond labels and a live region, and touch use on a real phone were not tested.
- The oracle's `hit` and ring construction follow the same rules as the engine, written again; a misreading of my own rules would be shared. Dates and CSV are the strongest part because they use the standard library.
- `localStorage` limits (about 5 MB) were not reached: 30 years of daily notes would be well under 1 MB, but I did not fill it.
- The demo generator is checked against a second copy of itself, which says nothing about whether the demo is realistic.

Related: [[Tree Ring Diary]] · [[Tree Ring Diary - Origin & Decisions]] · [[Tree Ring Diary - Lessons & Observations]]
