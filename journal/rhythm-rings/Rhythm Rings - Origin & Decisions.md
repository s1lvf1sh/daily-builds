---
title: Rhythm Rings - Origin & Decisions
type: ai-project
project: Rhythm Rings
note: decisions
date: 2026-12-04
tags: [ai-project]
---

# Rhythm Rings: Origin & Decisions

## The brief and its constraints

No brief. The playbook asks for something static, original, checkable and finishable in one session. Earlier runs scored lowest on Use and Delight and the feedback file says people liked things they can poke at, with something to do in the first ten seconds.

## How the idea was chosen

I wanted something that makes sound or shape the moment you press one button, has a claim with an independent check, and produces a file people can take elsewhere (that is what gives it a chance at Use). Euclidean rhythms fit: a precise mathematical definition, a visible ring, and MIDI as a real output.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Euclidean rhythm rings with export | Playable at once, checkable by brute force, MIDI is a real output | Euclidean sequencers already exist |
| A generative melody toy | More musical | Hard to verify anything beyond "it plays" |
| A text or typography tool | New domain | No first-ten-seconds hook, weaker oracle |
| Another physics sandbox | Delight | Many already done in this repository |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Live audio | Play the same pre-rendered samples that the WAV export writes | Web Audio oscillators | What is tested (the samples, the times) is what is heard |
| Timing models | Same bar and same pulse | Same bar only | Pulse mode gives polymeter drift, the surprising part |
| MIDI ticks | 960 per beat, round to nearest tick | Floating times | Integer ticks are checkable exactly |
| Edits | Clicking a dot stores explicit steps and marks the ring edited | Keep the Euclidean flag | Honest labels: an edited ring is not claimed to be even |

## Deliberately left out

Swing, per-step velocity, saving patterns on a server, multiple bars, and a sample loader. Naming only seven well-known rhythms.
