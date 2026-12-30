---
title: Sorting Bench - How It Works
type: ai-project
project: Sorting Bench
note: how-it-works
date: 2026-12-30
tags: [ai-project, architecture]
---

# Sorting Bench: How It Works

## Overview

A network is an array of `[i, j]` pairs with `i < j`. A page rebuilds its diagram from that array after every click. All logic lives in one pure module.

## Architecture

```mermaid
flowchart TD
  U[Click or text] --> S[state: n, net, step]
  S --> E[net.js: analyze, redundant, layout, bestNext]
  E --> R[render: verdict, chips, SVG]
```

## File map

| File | Role |
|---|---|
| `src/net.js` | Engine: run, trace, bitmask check, idle gates, layers, hint, parse, serialize, presets |
| `index.html` | Page: SVG diagram, controls, step slider |
| `test/engine.test.mjs` | 9 tests including the 600-network oracle sweep |
| `test/oracle.py` | Independent permutation-based oracle |
| `test/browser.mjs` | Playwright run in Chromium |
| `test/mutate.mjs` | 35 engine mutants, run on a temporary copy |

## Core mechanisms

- **Bitmask run.** Bit w of a mask is the value on wire w. A gate swaps when wire i holds 1 and wire j holds 0, which is one XOR. A list is sorted when its 1s fill the bottom wires.
- **0-1 principle.** A network sorts all numbers if and only if it sorts all 0/1 lists, so `analyze` checks 2^n masks (256 at n = 8).
- **Idle gates.** A gate that never swaps on any 0/1 list never swaps on any list at all, so it is deleted without changing the function (tested on 2,400 random permutations).
- **Layers.** Each gate goes in the earliest layer after the last gate on either of its wires; depth is the layer count.
- **Hint.** Try every pair, append it, count failures, keep the smallest count (ties go to the lowest wires). Greedy, not optimal.
- **Text and links.** `5:0-1 3-4 ...` with parsing that refuses out-of-range wires, equal wires and more than 60 gates.

## Data and formats

State is `{n, net, pick, vals, step}`; the link hash holds the text form.

## Performance

A hint at n = 8 tries 28 pairs times 256 lists times the network length: well under a frame in practice (the hint loops in the browser test finish in a fraction of a second). I did not measure it more precisely.

Related: [[Sorting Bench]] · [[Sorting Bench - Origin & Decisions]]
