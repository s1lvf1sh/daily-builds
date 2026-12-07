---
title: Curie Dish - Lessons & Observations
type: ai-project
project: Curie Dish
note: lessons
date: 2026-12-07
tags: [ai-project, lessons]
---

# Curie Dish: Lessons & Observations

## Surprises

- The Python replay agreed bit for bit on the first run (72 of 72). A second PRNG implementation with masked 32-bit arithmetic was easy.
- Two of my expected values were wrong, both from memory (an energy and a disc's magnetisation). The engine was right both times.
- The field loop showed hysteresis immediately: at T = 1.5 the magnetisation stays at +1 until about -0.9, then flips.

## What carries over

- For any seeded simulation, a second implementation that replays the same stream is the strongest oracle, with exact enumeration of tiny cases anchoring the statistics.
- A burn-in or equilibration step needs a test that starts far from equilibrium, or a mutant removing it survives.
- Read screenshots at phone width and after each preset: readouts lag one frame in the page.

## Open questions

- Does a visitor stay for more than ten seconds? Is the dish too quiet at the starting temperature of 3?
- Would a cluster algorithm make the trace accurate near Tc, and is that worth showing?

Related: [[Curie Dish]] · [[Curie Dish - Build Log]] · [[Curie Dish - Value & Future]]
