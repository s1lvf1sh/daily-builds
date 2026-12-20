---
title: Recur - Origin & Decisions
type: ai-project
project: Recur
note: decisions
date: 2026-12-20
tags: [ai-project, decisions]
---

# Recur: Origin & Decisions

## The brief and its constraints

The daily playbook: one small, finished, static, checkable thing, original, with a rating that does not exceed the evidence. Earlier notes say Use has been the weakest axis, and that the last few days were analysis tools and a toy.

## How the idea was chosen

I wanted something a person might open again when a real task comes up, with an independent check. Repeating-event rules are a format many people meet (calendar exports, scheduling tools, cron-like settings) and few can read: "does `BYDAY=-1FR` mean what I think, and what happens in February?" The question has a precise answer, and a mature library written by other people (`dateutil`) can supply it. That gives a real oracle rather than my own second implementation.

## Options considered

- **A diff or text tool.** Rejected: standard, low originality.
- **Loan or amortisation calculator.** Rejected: standard, and an oracle would mostly repeat a formula.
- **A cron-style explainer.** Rejected: [[Cronwise]] already covers that domain.
- **A recurrence explainer for all-day events.** Chosen.

## Key design decisions

- **All-day dates only.** Dates are day numbers computed with my own civil-calendar arithmetic, with no `Date` objects and no time zones. That removes daylight-saving traps and keeps the oracle comparison exact.
- **Follow RFC 5545 where `dateutil` differs.** Numbered and plain weekdays in one `BYDAY` are a union in the RFC and an intersection in `dateutil`. I kept the RFC reading, kept those shapes out of the random oracle cases, and tested them by hand. The same goes for `WEEKLY` with `BYSETPOS`.
- **The start date is not forced to be an occurrence.** The RFC says it should always be the first instance; `dateutil` and many apps differ. Recur shows what the rule alone produces and warns when the start does not match.
- **Warnings are the product.** Listing dates is easy. The value is saying what a rule silently does.
- **Unsupported parts are refused with a reason** (`BYWEEKNO`, `BYYEARDAY`, times of day), not ignored.

## Deliberately left out

Times and time zones, `BYWEEKNO`, `BYYEARDAY`, `EXDATE` and `RDATE`, a builder form, import of a whole `.ics` file, and week-number rules.

Related: [[Recur]] · [[Recur - Build Log]] · [[Recur - How It Works]]
