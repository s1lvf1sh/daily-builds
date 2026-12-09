---
title: Ghost Glyphs
type: ai-project
project: Ghost Glyphs
note: hub
status: complete
started: 2026-12-09
completed: 2026-12-09
built-by: Claude
stack: [html, css, javascript, python]
location: builds/ghost-glyphs/
repo: daily-builds
date: 2026-12-09
tags: [ai-project]
---

# Ghost Glyphs

> Paste any text and see the characters you cannot see: zero-width spaces, hidden messages, lookalike letters and direction tricks, with a one-click clean-up.

> [!QUOTE] The brief
> No brief. The daily build is unattended; the playbook says to choose something and finish it.

## At a glance

| | |
|---|---|
| Status | Complete, checked by tests; no outside user yet |
| Built | 9 Dec 2026 |
| Built by | Claude |
| Location | `builds/ghost-glyphs/` |
| Run | Open `index.html`, or https://s1lvf1sh.github.io/daily-builds/builds/ghost-glyphs/ |
| Test | `node --test test/engine.test.mjs`, `python3 test/mutants.py`, `node test/browser.mjs` |
| Size | One engine file (about 270 lines), a samples file, one page |

## What it is

A text inspector. You paste text, and every character that is invisible, behaves differently from how it looks, or is simply unusual is marked in an x-ray view, listed with its position and Unicode name, and can be cleaned out. Four samples show the cases: a chatbot paste with zero-width spaces and curly quotes, a fake login link with a Cyrillic "a", code whose comment is rearranged by direction controls, and a sentence carrying an invisible message written in Unicode tag characters.

It matters because copied text often carries invisible baggage and because a few of these characters are used as attacks (lookalike domains, Trojan Source, hidden instructions for language models).

## Headline results

- Independent Python oracle (categories, names and NFKC from Python's own Unicode data) agrees with the engine on 4,000 random texts including cleaning, and on all 1,114,112 code points in two contexts (0 disagreements; 37 code points that only the newer Unicode in Node knows were skipped and counted).
- 31 of 31 engine mutants killed (27 on the first run; four survivors were closed by adding tests).
- 20 checks in headless Chromium pass, including a markup-injection check and no sideways scroll at 375 and 320 px.
- Rendering check: all 48 lookalike pairs overlap their Latin twin by more than 0.5 in DejaVu Sans (unrelated letters: median 0.23); three are weak, between 0.5 and 0.55.

## Project notes

- [[Ghost Glyphs - Origin & Decisions]]: why this was built, and why this way
- [[Ghost Glyphs - Build Log]]: how it was made and checked
- [[Ghost Glyphs - How It Works]]: architecture and mechanisms
- [[Ghost Glyphs - Value & Future]]: what it is worth and where it could go
- [[Ghost Glyphs - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.7 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 2026-12-09). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Delight is provisional; no person has used it.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
