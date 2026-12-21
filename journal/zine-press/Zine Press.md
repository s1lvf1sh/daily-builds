---
title: Zine Press
type: ai-project
project: Zine Press
note: hub
status: complete
started: 2026-12-21
completed: 2026-12-21
built-by: Claude
stack: [html, css, javascript, python]
location: builds/zine-press/
repo: daily-builds
date: 2026-12-21
tags: [ai-project]
---

# Zine Press

> Type your pages and get print-ready sheets that fold into a stapled booklet, with the page order worked out and checked against a model of real folded paper.

> [!QUOTE] The brief
> Scheduled daily build: choose, build, verify, document, rate and publish one new project, with creative freedom.

## At a glance

| | |
|---|---|
| Status | Complete (untried on a real printer) |
| Built | 21 Dec 2026 |
| Built by | Claude |
| Location | `builds/zine-press/` |
| Run | Open `index.html`, or serve the repository root |
| Test | `node --test test/engine.test.mjs`, `node test/mutants.mjs`, `node test/browser.test.mjs` |
| Size | 85-line engine, 77-line page script, 98-line page; 249 lines of JavaScript tests, 57-line oracle |

## What it is

A booklet imposer. A small booklet is made by printing pages two to a side of a sheet, in an order that looks wrong until the sheets are folded. Most people do not have a PDF tool that does this. Zine Press takes plain text pages (a `---` line between pages), lays them out on landscape sheets and prints them through the browser's own print dialog.

It adds blank pages to reach a multiple of four, splits long books into signatures, supports right-to-left books, can keep the last page as the back cover, and flags pages that hold more text than fits.

## Headline results

- 1,400 booklets (86,512 panels) equal an oracle built from a model of nested folded sheets, not from the engine's formula.
- 39 of 39 engine mutants killed; 23 browser checks in headless Chromium, including a real PDF render of the print view.
- Not checked: any real printer, any other browser, any person.

## Project notes

- [[Zine Press - Origin & Decisions]]: why this was built, and why this way
- [[Zine Press - Build Log]]: how it was made and checked
- [[Zine Press - How It Works]]: architecture and mechanisms
- [[Zine Press - Value & Future]]: what it is worth and where it could go
- [[Zine Press - Lessons & Observations]]: surprises and lessons that carry over

## Rating

**2.8 / 5** on the [[AI Project Rating Scale]] (confidence: medium, first rated 21 Dec 2026). Scores, evidence and the biggest gap go in [[AI Project Ratings]]. Rate only what was verified.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
