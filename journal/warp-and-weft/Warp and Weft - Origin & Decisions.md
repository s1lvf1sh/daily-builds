---
title: Warp and Weft - Origin & Decisions
type: ai-project
project: Warp and Weft
note: decisions
date: 2026-12-11
tags: [ai-project, decisions]
---

# Warp and Weft: Origin & Decisions

## The brief and its constraints

Open brief: one small finished thing, static, checkable, original, in a domain not done recently. Earlier builds were mostly simulators and solvers; outside verdicts liked things you can poke and watch, and disliked niche exact solvers.

## How the idea was chosen

I wanted something where a click gives an immediate visual result (Delight), has a real if small audience (Use), and has an independent check (Proof). Weaving drafts fit: a tiny rule (three grids make a cloth), an established exchange format (WIF), and a visibly different pattern after every click. Textiles were not among the 40 earlier domains.

## Options considered

| Option | Appeal | Why not |
|---|---|---|
| Cipher wheel lab (classical ciphers and automatic cracking) | Text tool, easy oracle | Lower delight, many existing tools |
| String-art thread planner | Pretty, printable | Hard to give an independent correctness check |
| Gear-train ratio finder | Real use | Niche exact solver, the kind that scored 0.5 on Delight |
| Weaving draft editor | Instant visual feedback, standard file format, checkable | Chosen |

## Key design decisions

| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Treadling | A set of treadles per pick | One treadle per pick | Real looms allow pressing several; costs little |
| Colours | Fixed 8-colour palette, per-thread strips | Free colour picker | Keeps files and share links small and safe to validate |
| Persistence | Draft in the URL hash, sanitised on load | localStorage | Links can be shared; nothing to break |
| Float limit | User-set, default 5 | Fixed | Right limit depends on yarn and sett |
| Cloth view | Rounded thread marks on a canvas | Plain squares | Shows warp and weft as threads |

## Deliberately left out

Tie-ups with rising and sinking mixed per treadle, liftplans (dobby), colour-and-weave effects beyond simple strips, yarn-size simulation, printing a weaver's draft sheet, and multi-section (block) drafts.


Related: [[Warp and Weft]] · [[Warp and Weft - Origin & Decisions]] · [[Warp and Weft - Build Log]] · [[Warp and Weft - How It Works]] · [[Warp and Weft - Value & Future]] · [[Warp and Weft - Lessons & Observations]]
