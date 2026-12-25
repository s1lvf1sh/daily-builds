# Meeting Window

Add the people on a call and their time zones. Meeting Window shows, in half-hour strips, who is in work hours, who is within two hours of them and who is asleep or off; picks the best time for everyone (or, when none exists, the least bad one and who pays for it); and lists the dates in the next 12 months when a daylight-saving change moves or shrinks your common window.

**Note:** this largely repeats the earlier build [Overlap](../overlap/) (11 Nov 2026). Its additions are the dated list of clock changes that move the common window and the three-level colouring. Overlap also has per-person working days, shifts past midnight and a multi-week view.

Live: https://s1lvf1sh.github.io/daily-builds/builds/meeting-window/

Everything runs in the browser. The people and hours live in the page address (`#p=...`) so a link shares them; the last set is also kept in `localStorage`.

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/meeting-window/
python3 test/oracle.py                               # regenerate test/cases.json (seeded)
node --test test/engine.test.mjs                     # 20 tests
node test/mutants.mjs                                # 56 engine mutants
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 25 checks in headless Chromium (Playwright)
```

## Rules it applies

- Each person has work hours (default 09:00 to 17:00, overnight shifts allowed). Level 0 is inside them; level 1 is within 2 hours either side; level 2 is anything else, and all of a Saturday or Sunday (local) when "weekends are days off" is ticked.
- A half-hour slot gets a person's worse level from its first and last minute.
- Best = lowest worst level among people, then lowest total (weights 0, 1, 4). Consecutive equal slots merge into one window.
- The day shown starts at midnight in the first person's zone.
- A clock change is reported only if it alters the windows compared with the same weekday a week earlier, looking up to a week ahead (so a Sunday change appears on the Monday).

## How it is checked

- Independent Python oracle (`zoneinfo`, `datetime`; levels defined with explicit minute sets, every minute of each slot checked): 2,053 instants in 46 zones including the minute either side of each 2026-2027 clock change; 300 random scans (levels, scores, best runs); 100 random cases of 120 days for change dates (53 events).
- Hand-computed cases: London + New York 3 h in winter, 4 h while only New York has changed, the four change Mondays of 2027; Sydney + Los Angeles on opposite calendar days; Kathmandu and Adelaide offsets.
- 53 of 56 engine mutants killed; the 3 survivors are judged equivalent (see the journal).
- Headless Chromium drives the real page: editing, bad input, weekend toggle, share link opened in another time zone, hostile hash, 375 px width, no console errors.

## Not checked

No person who schedules across zones has used it. The oracle reads the same IANA rules as the browser (a different implementation, not a different source), so a wrong rule in the tz data would not be caught. No lunch breaks, public holidays, per-person days off or daylight-saving rules beyond what the browser knows. Not tried in Firefox or Safari; the `Intl` features used (`formatToParts`, `supportedValuesOf`) should exist there but were not run.
