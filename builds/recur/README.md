# Recur

Type a repeating-event rule (an RRULE such as `FREQ=MONTHLY;BYDAY=-1FR`) and a start date. Recur shows the dates it makes (up to 100), a plain-English reading, a month calendar with those dates lit, and warnings: day 31 skipping short months, leap days, a start date that is not itself an occurrence, an every-other-week rule whose result depends on the week start, and rules that never produce a date. It can copy the rule as a calendar entry (`VEVENT`), and the rule and date live in the page address so a link shares them.

Live: https://s1lvf1sh.github.io/daily-builds/builds/recur/

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/recur/
python3 test/oracle.py                               # regenerate test/cases.json (seeded, about 3 minutes; needs python-dateutil)
node --test test/engine.test.mjs                     # 23 tests, including the oracle comparison
node test/mutants.mjs                                # 74 engine mutants
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 21 checks in headless Chromium (Playwright)
```

## What it supports

All-day events only (no times or time zones). `FREQ` DAILY, WEEKLY, MONTHLY, YEARLY; `INTERVAL`; `COUNT` or `UNTIL`; `BYDAY` (plain, or numbered such as `2TU` and `-1FR`); `BYMONTHDAY` (including negatives); `BYMONTH`; `BYSETPOS`; `WKST`. Other parts (`BYWEEKNO`, `BYYEARDAY`, times) are refused with a message. Dates stop at 2200.

## Choices worth knowing

- The start date is not forced to be an occurrence. The rule alone decides, and Recur warns when the start does not match. Some calendar apps count it anyway.
- A numbered and a plain weekday in one `BYDAY` (`BYDAY=1MO,TU`) are a union, as in RFC 5545.

## How it is checked

- An independent oracle: Python `dateutil.rrule`, written by other people. 1,510 seeded rules (four frequencies, intervals, numbered weekdays, negative month days, `BYSETPOS`, `WKST`, `COUNT`, `UNTIL`) give 40,965 dates identical to the engine's; 193 of the rules give no dates.
- `dateutil` differs from the RFC reading in two places (numbered plus plain weekdays intersect; a weekly `BYSETPOS` first week starts at the start date). Those shapes are kept out of the random cases and checked by hand-worked tests, so they are not oracle-checked.
- 73 of 74 engine mutants killed (the survivor, a loop guard, is equivalent because the year limit ends the loop anyway).
- Headless Chromium drives the real page: English text, dates, warnings, calendar navigation, 96 calendar months compared with the engine, error messages, presets, share links, the clipboard entry, hostile addresses, 375 px width, no console errors.

## Not checked

No person has used it. Only Chromium. No real calendar app (Google, Apple, Outlook) was compared, and the copied entry was not imported anywhere. Where `dateutil` and the RFC differ, Recur follows my reading of the RFC. Screen-reader use was not tested.
