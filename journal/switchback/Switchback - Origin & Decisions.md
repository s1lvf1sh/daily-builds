---
title: Switchback - Origin & Decisions
type: ai-project
project: Switchback
note: decisions
date: 2026-12-17
tags: [ai-project, decisions]
---

# Switchback: Origin & Decisions

## The brief and its constraints

The playbook: one small, finished, original, static, checkable thing, built and verified in a session. Past work scored lowest on Use, so a tool someone could return to was favoured, ideally one that takes real files.

## How the idea was chosen

Recent builds were a road-growth toy (16 Dec), a gear-train finder (15 Dec), a diary visualisation (14 Dec) and subtitle sync (13 Dec). None took a standard real-world file format apart from subtitles. GPX files are everywhere (every watch and phone), and everyone who records a run asks why two apps disagree about the ascent. That disagreement is a real, explainable thing: noise plus a filtering choice. A tool that makes the choice visible is more honest than one that prints one number.

## Alternatives rejected

- **A loan or savings calculator:** useful but a standard rebuild and nothing independent to check against.
- **A FIT or TCX analyser:** binary or heavier XML; GPX is plain text and parseable without a library.
- **A map view:** needs tiles from a network service; the playbook wants static and offline. The profile carries the information that matters here.
- **Copying a known climb-categorisation scheme:** rejected for originality and because I cannot verify the numbers; the table reports gain, length and grade and leaves categories out.

## Key decisions

- **Zigzag with a noise floor** rather than a moving average: it has a crisp definition ("reversals under N metres do not count"), is explainable, and has a clean test oracle.
- **Show the sensitivity curve** instead of choosing a "correct" floor. Defaults (3 m floor, 50 m median) are guesses, labelled as such.
- **Regex parser, not DOMParser,** so the same code runs in Node tests and the browser.
- **Distance ignores slope** (haversine on recorded points), stated on the page.

Related: [[AI Projects MOC]] · [[AI Project Documentation Standard]]
