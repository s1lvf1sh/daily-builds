---
title: Flour Ledger - How It Works
type: ai-project
project: Flour Ledger
note: how-it-works
date: 2026-12-27
tags: [ai-project, architecture]
---

# Flour Ledger: How It Works

## Overview

A pure engine (`src/ledger.js`) takes a formula and a target and returns exact quantities; a cook-sheet step rounds them; a small UI file draws forms and tables. No dependencies, no build.

## Architecture

```mermaid
flowchart TD
  P[Pasted recipe] --> R[parseRecipe] --> F[formulaFromRecipe]
  E[Formula editor] --> V[validate]
  F --> V
  V --> B[batch: exact grams]
  T[Target amount] --> B
  B --> C[cookSheet: rounding]
  C --> UI[Tables, text, print]
  W[waterTemp] --> UI
  E --> Link[encodeState / decodeState]
```

## File map

| File | Role |
|---|---|
| `index.html` | Page, styles, print rules |
| `src/ledger.js` | Engine; `window.Ledger` in a browser, `module.exports` in Node |
| `src/ui.js` | Forms, tables, presets, copy, print |
| `test/engine.test.mjs` | 26 engine tests, including the oracle comparison |
| `test/oracle.py` | Exact-fraction oracle; writes `cases.json` and `expected.json` |
| `test/mutants.mjs` | 77 mutants |
| `test/browser.test.mjs` | 34 Playwright checks |

## Core mechanisms

- **Batch.** Let S be water + salt + yeast + extras (percent). The flour weight is `total / (1 + S/100)`; every line is flour times its percent. In flour mode the total is derived instead. Pieces mode multiplies pieces by weight and by `1 + loss`.
- **Preferment.** Its flour is `flourPct` of all flour, split in the dough's flour shares; its water is flour times hydration; its yeast is a chosen share of the total. The final dough is overall minus preferment, line by line. Final hydration is `(water - pfWater) / (flour - pfFlour)`.
- **Rounding.** `roundToSum` floors each line on the grid, then gives the missing units to the largest fractional parts (ties to the earlier line); if there are too many, it takes units back from the smallest. The preferment is rounded to its own whole total, the final dough to the batch total minus that, so the whole sheet adds up. The largest move seen over 1,814 lists was 0.95 of a step.
- **Recipe reading.** One line is amount, optional fraction, unit, name. Names are classified by words (starter, water, salt, yeast, flour, else extra). A starter's flour is `grams / (1 + hydration)` and is spread over the flours by weight; its water is the rest.
- **Temperature.** `water = k x target - room - flour - friction (- preferment)`, k = 3, or 4 with a preferment; warns below 1 or above 43 degrees.
- **Links.** The state is JSON in the address, cleaned (control characters and angle brackets removed, names cut to 40 characters, at most 6 flours and 12 extras) and fully validated before use; anything else falls back to the default.

## Data and formats

State is `{formula:{flours,water,salt,yeast,extras,pf}, target}`. All text from the user goes through `textContent` escaping before it reaches the page.

## Performance

All calculations are instant (microseconds); the 600-case oracle comparison runs in about 70 ms. The mutation run is slow (about 4 minutes) because a few mutants make rounding loops run until the test times out.

Related: [[Flour Ledger]] · [[Flour Ledger - Origin & Decisions]]
