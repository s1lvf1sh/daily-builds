---
title: Zine Press - How It Works
type: ai-project
project: Zine Press
note: how-it-works
date: 2026-12-21
tags: [ai-project, how-it-works]
---

# Zine Press: How It Works

## Architecture
`src/press.js` is a pure engine (no DOM). `src/ui.js` reads the controls, calls the engine and builds the DOM. `index.html` holds the styles, including a print stylesheet.

## The layout
Sheets are grouped into signatures of at most k sheets. For a signature of s sheets starting at page `first`, sheet i (from 0, outermost) gets:

- front: `[first + 4s - 1 - 2i, first + 2i]`
- back: `[first + 2i + 1, first + 4s - 2 - 2i]`

Right-to-left books swap the two panels of every side. Positions beyond the page count are blanks. With "keep the back cover", the last position holds the last page and the blanks sit just before it.

## The page
Each side is a landscape `.sheet` with two `.panel`s. Text goes in with `textContent` and `white-space: pre-wrap`, so typed markup is shown, never run. On screen the sheets are scaled down with a CSS transform. A hidden `#printarea` holds an unscaled copy; `@media print` hides everything else and breaks after each sheet. A `<style id="pagesize">` sets `@page` to A4 or Letter landscape. A panel whose `scrollHeight` exceeds its height gets a red outline and a warning.

## Performance
Instant at the 400-page limit; the layout is a loop over sheets, and the page builds at most 200 sides twice (preview and print copy).
