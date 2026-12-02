---
title: Nonogram Forge - Origin & Decisions
type: ai-project
project: Nonogram Forge
note: decisions
date: 2026-12-02
tags: [ai-project, decisions]
---

# Nonogram Forge: Origin & Decisions

## The brief and its constraints
None beyond the playbook: original, static, checkable, finishable in one session. Feedback on earlier builds says niche exact calculators score near zero on Use and Delight, while things you can poke with a goal on load score high.

## How the idea was chosen
Nonograms open on an obvious goal and are fun with no explanation. The hole I saw is on the maker's side: people draw a picture, turn it into clues and discover it has several answers, with no way to tell until a solver finds a second one. A drawing mode that answers "is this a fair puzzle?" gives a reason beyond playing. It also has a strong independent check: enumerate every small grid, group by clues, and the group size is the true number of answers.

## Options considered
| Option | Appeal | Why not |
|---|---|---|
| Another physics or cellular toy | Pretty, open-ended | Four recent builds in that family; hard to check beyond the model |
| Audio tool (Morse, ear trainer) | Reusable | I cannot judge sound, so Delight would be a guess |
| Plain nonogram player | Familiar | The genre is old; alone it would score low on Originality and Use |
| Nonogram player with a uniqueness-checking maker | Goal on load, plus a tool for puzzle makers | Chosen |

## Key decisions
- **Logic-solvable generation:** the generator rejects any puzzle that line logic cannot finish, so no puzzle forces a guess. Cost: random pictures are blobby, not drawn images.
- **Any grid that satisfies the clues wins**, not only the author's picture; otherwise ambiguous drawings would punish a correct answer.
- **Hint and Check use forced cells only**, never the stored answer, so they stay honest for ambiguous puzzles.
- **Fix it for me is greedy** (single cell flips scored by answer count, then unknown cells) and says so when it fails.
- **No dependencies, no build step.**
