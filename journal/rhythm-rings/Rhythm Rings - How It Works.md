---
title: Rhythm Rings - How It Works
type: ai-project
project: Rhythm Rings
note: how-it-works
date: 2026-12-04
tags: [ai-project]
---

# Rhythm Rings: How It Works

## Overview

A ring is `{n, k, rot, voice, mute, steps?}`. The engine turns rings into events (tick, ring, voice), and the same event list drives live audio, MIDI and WAV.

## Architecture
```mermaid
flowchart LR
  R[Rings] --> P[ringPattern] --> V[events in ticks] --> M[toMidi]
  V --> W[renderLoop, toWav]
  V --> L[Web Audio scheduler]
  R --> C[share codec]
```

## File map
- `src/engine.js`: all logic, no DOM.
- `src/app.js`: SVG drawing, controls, scheduler, downloads.
- `index.html`: page and styles.
- `test/`: unit tests, oracle, case generator, browser run, mutants.

## Core mechanisms
- **Bjorklund**: start with k groups `[1]` and n-k groups `[0]`; repeatedly append one remainder group to each head group until one remainder is left. Results are maximally even.
- **Same bar**: step i of n sits at `round(i * 3840 / n)` ticks. **Same pulse**: every step is 240 ticks and the loop is the least common multiple of the ring lengths.
- **Audio**: each voice is rendered once to samples (decaying sines and a seeded noise generator, so it is deterministic); the page schedules buffer sources against the audio clock, about 1.5 s ahead.
- **MIDI**: format 0, 960 ticks per quarter note, channel 10, note-offs 60 ticks after on.
- **Codec**: `n.k.rot.voice.mute[.hexsteps]` joined by `~`, then mode and tempo; decode validates every field and returns null on bad input.

## Data and formats
Share link in the URL hash. MIDI and WAV are built in memory and downloaded as blobs.

## Performance
Not measured beyond tests: the full oracle run takes under 1 s, the unit tests about 1 s. Pulse mode with long coprime rings can make a very long loop (for example 31 and 32 steps give 992 steps), which is scheduled in one go.
