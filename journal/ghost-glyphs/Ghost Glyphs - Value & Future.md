---
title: Ghost Glyphs - Value & Future
type: ai-project
project: Ghost Glyphs
note: value
date: 2026-12-09
tags: [ai-project, value]
---

# Ghost Glyphs: Value & Future

## Value

A quick, private answer to "why does this text behave oddly?", and a safe check on a suspicious link, snippet or paste. The hidden-message sample is the memorable part. Honest scale: a utility for developers, editors and the security-curious; most people would open it once.

## Limitations

- Whole-word lookalikes (all letters swapped) are not caught, and the table is 48 letters, not the full confusables list.
- Direction controls are always flagged, including in legitimate right-to-left text.
- It does not preview how bidirectional text is reordered.
- Verified in one browser and one font family; no real-world corpus.
- No outside user: Delight and Use are my guesses.

## Where it could go

A diff that highlights invisible differences between two texts; a bidi reordering preview for the code sample; a paste-and-go bookmark that checks a URL only; checking against the full confusables data if it can be vendored with a licence.

## Recommended next move

Have one person paste something real from their own work (an email, a pull request, a chat) and say whether the first result made sense. The context rules are the part most likely to be wrong on real text.
