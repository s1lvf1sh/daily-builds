---
title: Herbarium - Origin & Decisions
type: ai-project
project: Herbarium
note: decisions
date: 2026-12-12
tags: [ai-project, decisions]
---

# Herbarium: Origin & Decisions

## The brief and its constraints

Open brief: one small finished static thing, original, checkable, in a domain not done recently. Outside verdicts on earlier builds praised things you can poke and watch and marked down exact solvers for narrow audiences, and the last week of my builds was mostly simulators and solvers. My lessons file kept saying "still ask a person; try something that grows over days".

## How the idea was chosen

I wanted the first ten seconds to give a visitor something to do, and a reason to come back. Breeding plants does both: the page opens on twelve different plants, one click makes eleven children, and a pressed shelf in local storage grows over days. L-systems also have unusually crisp checks: the derivation is a string rewrite and the drawing is a turtle walk, both easy to redo in a second language.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Text or file tool (a diff or log reader) | Real use | Checks are dull and I had no distinctive idea |
| A habit or shared-calendar toy that grows over days | Persistence | Hard to verify honestly in one session |
| Cellular-automaton music | Delight | Sound cannot be judged headlessly |
| L-system breeder with a shelf | Poke-able, checkable, grows over days | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Alphabet | F X Y L + - [ ] | Free-form symbols, stochastic rules | Small enough to explain in one paragraph and to sanitise exactly |
| Caps | 12-symbol start, 40-symbol rules, 20,000-symbol result, 8 generations | No limit | A typed rule can otherwise freeze the tab; the cap is shown to the user |
| Sanitising | Silently fix input (drop illegal letters, balance brackets) | Reject with an error | A typing box that rejects each keystroke is hostile; the codec and shelf stay safe |
| Mutants must be viable | At least 4 stems and one branch, at most 15,000 stems | Accept anything | My first tiles included bare sticks, which I saw in a screenshot |
| Ancestors | Six hand-written plant-like genomes, mutated 2 to 5 times | Pure random rules | Pure random strings mostly give scribbles |
| Persistence | `localStorage`, validated on read | Server, file export | Static site; corrupt data is ignored |

## Deliberately left out

Stochastic rules, colour genes, 3-D, an undo history, saving a collection to a file, sound.
