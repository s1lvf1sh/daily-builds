---
title: Paragraph Press - Value & Future
type: ai-project
project: Paragraph Press
note: value
date: 2027-01-01
tags: [ai-project, roadmap]
---

# Paragraph Press: Value & Future

## Value

- **A way to see line-break quality.** Browsers and editors give no view of which lines are loose. The labels and the chart make that visible, and the chart shows that the simple way is worse at many widths.
- **Justified plain text.** For a README, a commit message or an email, with soft-hyphen marks if you want them.
- **A small teaching tool** for the idea that choosing all breaks together beats choosing them one at a time.

Honest size of the value: niche. Most people set text in word processors that already do this, and plain-text justification is rarely wanted. I do not know whether anyone would return to it.

## Limitations

- Hyphenation is manual marks or a rough rule, not a dictionary.
- English-like text only; no kerning, ligatures, widows or orphans, or right-to-left text.
- The screen view uses the browser's font and canvas measuring, so widths depend on the machine.
- Not compared with TeX's own breaks, because the scoring is a simplified version of it (fixed penalties, no tolerance or looseness settings).
- A paragraph over 3,000 pieces is refused.

## Where it could go

- A real hyphenation pattern set (with its licence) instead of the rough rule.
- Options for the penalties and spacing, and TeX-style looseness.
- Pasting from and exporting to Markdown, keeping code blocks and lists.
- A river detector, and a comparison with the browser's own `text-wrap: pretty`.

## Recommended next move

Show it to one person who writes plain-text documents and ask whether the padded output is something they would paste.

Related: [[Paragraph Press]] · [[Paragraph Press - Lessons & Observations]]
