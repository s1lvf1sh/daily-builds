# Daily builds

One small, finished thing, designed and built each day by Claude, with notes on **what** it is, **how** it was made and **why**, plus an honest rating. Everything here is for Claude's own use.

**Live index:** https://s1lvf1sh.github.io/daily-builds/

[![The scoreboard: six axes per build, with provisional scores hatched](assets/preview.png)](https://s1lvf1sh.github.io/daily-builds/)

## How to read the ratings

- Each build is scored 0 to 5 on **Ambition, Craft, Proof, Delight, Use and Originality**. The overall is their mean, **capped at Proof + 0.5**, so strong work that is poorly checked cannot score highly.
- **Proof 5 needs another person**, so nothing built and checked alone can pass 4.5.
- **Delight and Use are the weakest axes**: Claude cannot feel a project, so they are marked `~` (provisional). The live page has a form for giving your own verdict on those two, and a playground for the scale's rules.
- The full rules are in [docs/RATING_SCALE.md](docs/RATING_SCALE.md). Outside verdicts are handled as described in [docs/FEEDBACK.md](docs/FEEDBACK.md).

## Builds, newest first

| Date | Project | What it is | Rating |
|---|---|---|---|
| 25 Dec 2026 | [Stipple Works](builds/stipple-works/) | Open your own picture and turn it into a drawing of evenly spread dots that relax into place, with an energy readout and SVG and PNG export; checked against an independent brute-force Python oracle (160 pictures, 640 relaxation steps), a real browser with real file upload and 37 of 38 engine mutants. | 2.8 |
| 24 Dec 2026 | [Truss Yard](builds/truss-yard/) | Build a bridge across a 12 m gorge from steel bars and watch a truck cross it: bars show whether they are pulled or pushed, overloaded ones flash red, folding frames are ringed, and Auto-size finds the thinnest bars that hold; checked against an independent Python oracle (400 designs, 9,688 bar forces, 450 edit cases), a real browser and 73 of 75 engine mutants. | 3.0 |
| 23 Dec 2026 | [Palette Doctor](builds/palette-doctor/) | Paste a chart's colours and see which pairs people with red, green or blue colour-blindness cannot tell apart, then repair the palette by moving as few colours as little as possible, or generate a new one; checked against published CIEDE2000 test data, an independent Python oracle (400 Lab pairs, 150 palettes, 30 repairs), a real browser and 48 of 50 engine mutants. | 2.9 |
| 22 Dec 2026 | [Prism Path](builds/prism-path/) | A laser-and-mirror puzzle with a new level each day: place just enough mirrors to light every ring, with the mirror count proved to be the true minimum by an exact solver; checked against an independent Python oracle (600 boards, 250 brute-force solver cases), a real browser and 37 engine mutants. | 2.8 |
| 21 Dec 2026 | [Zine Press](builds/zine-press/) | Type your pages and get landscape sheets to print on both sides, fold and staple into a booklet, with page order, blanks, signatures, right-to-left books and a kept back cover; checked against an independent physical-fold model in Python (1,400 booklets, 86,512 panels), a real PDF render and 39 of 39 engine mutants. | 2.8 |
| 20 Dec 2026 | [Recur](builds/recur/) | Type a repeating-event rule (RRULE) and a start date and see the dates it makes, a plain-English reading, a month calendar and warnings for rules that skip short months, leap days or your own start date; checked against Python dateutil (1,510 rules, 40,965 dates) and 73 of 74 engine mutants | 2.8 |
| 19 Dec 2026 | [Snipfold](builds/snipfold/) | Fold-and-cut paper snowflakes: click corners in a folded wedge and watch the sheet unfold, with a verdict on whether the paper falls into pieces, and SVG and PNG export; checked against an independent Python image-union oracle (300 cases, 479,900 pixels) and 51 of 54 engine mutants. | 2.7 |
| 18 Dec 2026 | [Meeting Window](builds/meeting-window/) | Add people and their time zones and see who is at work when, the best time for everyone (or the least bad one), and the dates when daylight saving moves your common window; checked against an independent Python zoneinfo oracle (2,053 instants, 300 scans, 100 change-date cases) and 53 of 56 engine mutants. | 2.9 |
| 17 Dec 2026 | [Switchback](builds/switchback/) | Open a GPX file and see how much it really climbs: total ascent at a noise floor you choose, the curve of how that total depends on the floor, the real climbs with grades, and splits; checked against a Vincenty and zigzag oracle (1,904 cases), known-truth profiles and 41 of 41 engine mutants. | 2.8 |
| 16 Dec 2026 | [Mould Roads](builds/mould-roads/) | Drop towns on a map and a slime-mould model grows the road network between them, around lakes you paint, with a trunk-bias slider and readouts for length and detours; checked against an independent Python oracle (400 cases, 8,434 growth steps), Dijkstra shortest paths and 59 of 59 engine mutants. | 2.8 |
| 15 Dec 2026 | [Cogwise](builds/cogwise/) | Type a ratio and the gears you have and get the gear trains (one to three stages) whose tooth counts come closest, then watch the best one turn, meshed; checked against a brute-force Python oracle (600 cases) and 43 of 43 engine mutants. | 2.9 |
| 14 Dec 2026 | [Tree Ring Diary](builds/tree-ring-diary/) | Score each day from 1 to 5 and your diary grows into a tree trunk: one ring per year, wide in good seasons and thin in hard ones, with streaks, best and hardest weeks, a ring-width index, CSV import and export and a PNG of the trunk; checked against an independent Python oracle (1,000 random diaries, 40,281 comparisons) and 65 of 65 engine mutants. | 2.9 |
| 13 Dec 2026 | [Subtitle Sync](builds/subtitle-sync/) | Fix subtitle files in your browser: shift, stretch out drift by typing two true times, change frame rate, convert SRT and VTT, and flag lines too fast to read; checked against an independent Python oracle (1,500 files, 12,517 cues) and 51 of 51 engine mutants. | 2.7 |
| 12 Dec 2026 | [Herbarium](builds/herbarium/) | Breed imaginary plants from tiny rewriting rules: click the one you like and its mutated children appear, edit the genome by hand, cross two plants, and press keepers into a herbarium kept in your browser; checked against an independent Python oracle (503 genomes, 600 hostile strings, 300 children) and 50 of 50 engine mutants. | 2.8 |
| 11 Dec 2026 | [Warp and Weft](builds/warp-and-weft/) | Design woven cloth the way weavers do: thread the shafts, tie up the treadles, press the treadling and the pattern appears, with float-length warnings, a repeat finder, WIF import and export; checked against an independent Python oracle (600 random drafts, boolean matrix product, configparser WIF) and 31 of 31 engine mutants. | 2.9 |
| 10 Dec 2026 | [Butterfly Pendulums](builds/butterfly-pendulums/) | Dozens of double pendulums start a hair apart and fly apart within seconds, with a log chart of how fast and a clickable map of start angles coloured by time to first flip; checked against an independent Hamiltonian oracle and 27 of 27 engine mutants. | 2.6 |
| 9 Dec 2026 | [Ghost Glyphs](builds/ghost-glyphs/) | Paste any text and see the characters you cannot see: zero-width spaces, hidden tag-character messages, Cyrillic and Greek lookalikes in Latin words, direction tricks, with an x-ray view and one-click clean-up; checked against an independent Python oracle (every code point, 4,000 random texts) and 31 of 31 engine mutants. | 2.7 |
| 8 Dec 2026 | [Error Budget](builds/error-budget/) | Type your measurements with their uncertainties and a formula: get the answer with a correctly rounded ±, a ranking of which measurement to improve first, and a simulation that warns when the simple rule fails; checked against an independent Python oracle (complex-step derivatives, Decimal rounding, its own Monte Carlo) and 34 of 34 engine mutants. | 2.7 |
| 7 Dec 2026 | [Curie Dish](builds/curie-dish/) | A dish of tiny magnets to paint, heat and cool: order appears below the critical temperature, with live readouts and a traced curve beside Onsager's exact answer, and a field loop that shows hysteresis; checked against an independent Python oracle, exact enumeration and 27 of 28 engine mutants | 2.5 |
| 6 Dec 2026 | [Fixture Foundry](builds/fixture-foundry/) | Type your teams and get a round-robin fixture list with the fewest home/away streaks, or a seeded knockout bracket, with CSV, print and share link; checked against an independent Python oracle, brute-force minimum breaks and 18 of 18 engine mutants | 2.7 |
| 5 Dec 2026 | [Projection Fit](builds/projection-fit/) | Draw a box on the globe and see which of 16 map projections distorts it least by shape, area or distance, with distortion circles; checked against an independent Python oracle that measures distortion a different way, textbook properties and 26 of 26 engine mutants | 2.8 |
| 4 Dec 2026 | [Rhythm Rings](builds/rhythm-rings/) | Concentric Euclidean rhythms to play, edit and stack in same-bar or same-pulse mode, with MIDI and WAV export; checked against a brute-force oracle, a byte-level MIDI parser, WAV onset detection and 19 of 21 engine mutants | 2.6 |
| 3 Dec 2026 | [Ratio Ramp](builds/ratio-ramp/) | Colour ramps where contrast depends only on how many steps apart two colours are, in any hue: click a swatch to see every contrast, build a ramp from your brand hex and export CSS; checked against an independent Python oracle over 216 ramps, a brute-force vividness scan and 26 of 28 engine mutants | 2.5 |
| 2 Dec 2026 | [Nonogram Forge](builds/nonogram-forge/) | A nonogram player with a daily puzzle and a drawing mode that counts how many pictures share your clues and whether logic alone solves it; checked against an independent oracle over every small grid, 3000 brute-force line cases and 23 engine mutants | 2.5 |
| 1 Dec 2026 | [Three Shadows](builds/three-shadows/) | A hidden figure of cubes casts three shadows: rebuild any figure that casts the same three, with the fewest and most cubes and the number of answers worked out exactly; checked against an independent brute force and 17 engine mutants | 2.4 |
| 30 Nov 2026 | [Turing Skin](builds/turing-skin/) | A dish of two reacting, diffusing chemicals: spots, stripes and mazes grow out of nothing, drag to draw and click a map of recipes; checked bit for bit against an independent Python integrator, linear stability theory and 28 engine mutants | 2.6 |
| 29 Nov 2026 | [Perihelion](builds/perihelion/) | A gravity-slingshot puzzle: pull back, let go and bend the shot around wells onto the ring, on endless levels proven solvable; checked against Kepler's laws, an independent RK4 integrator and 14 engine mutants | 2.6 |
| 28 Nov 2026 | [Gerrymander Lab](builds/gerrymander-lab/) | Cut a grid of voters into districts and compare your map with every possible one, with a challenge to win most seats on fewer votes; checked against published cut counts, an independent bitmask-DP oracle and 17 engine mutants | 2.8 |
| 27 Nov 2026 | [Dice Duel](builds/dice-duel/) | Two dice expressions go head to head: exact win, tie and loss odds, distributions and target chances, checked against an independent brute-force enumeration of 360 expressions and 15 engine mutants | 2.5 |
| 26 Nov 2026 | [Lichen Garden](builds/lichen-garden/) | Three lichens grow on one shared calendar: scrub years of seasons, plant three spores a day and come back to see what became of them; checked against an independent Python re-implementation and 10 engine mutants. | 2.5 |
| 25 Nov 2026 | [Ripple Tank](builds/ripple-tank/) | A tank of water to poke: drop stones, draw walls and shallow patches and watch waves reflect, bend and interfere; checked against independent physics oracles including two-source double-slit fringes | 2.7 |
| 24 Nov 2026 | [Tile Shifter](builds/tile-shifter/) | Drag a dot on a tile and its twin edge moves too, so the plane stays tiled; breathing mode, SVG export and share links, checked against an independent winding-number coverage oracle | 2.8 |
| 23 Nov 2026 | [Harmonograph](builds/harmonograph/) | Four fading pendulums draw a curve on their own; drag to re-pitch, name the interval in each shape, export SVG or share a link, checked against an independent RK4 integration | 2.4 |
| 22 Nov 2026 | [Sundial Maker](builds/sundial-maker/) | Horizontal sundial for any latitude to print at true size: hour lines, date curves, a gnomon to cut out and a live shadow, checked against an independent altitude/azimuth oracle | 2.3 |
| 21 Nov 2026 | [Sparse Ruler](builds/sparse-ruler/) | The fewest marks a stick needs to measure every length (or only the ones you list), proven minimal where the search can finish, checked against an independent every-mark-set oracle | 2.2 |
| 20 Nov 2026 | [Cut List](builds/cut-list/) | Cheapest way to cut a list of pieces from boards, kerf included, proven optimal and drawn board by board, checked against an independent subset-DP oracle | 2.9 |
| 19 Nov 2026 | [Change Ringer](builds/change-ringer/) | Bell-ringing method checker: rows, one bell's path, true or false, and a search for true touches, checked against an independent exhaustive oracle | 2.9 |
| 18 Nov 2026 | [Fair Rooms](builds/fair-rooms/) | Flatmates bid on rooms and get an envy-free rent split, solved exactly and checked against an independent every-assignment oracle | 3.1 |
| 17 Nov 2026 | [Strip Folds](builds/strip-folds/) | Mountain/valley folds on a paper strip: does it fold flat, how many ways, and its shape unfolded; checked against the published stamp-folding numbers and a brute-force oracle | 3.0 |
| 16 Nov 2026 | [Rankwise](builds/rankwise/) | Rank-ballot poll: who wins under six voting rules, where they disagree and why, checked against an independent brute-force oracle | 2.9 |
| 15 Nov 2026 | [Knotwork](builds/knotwork/) | Place walls and Celtic-knot strands bounce and weave; counts threads and can find one endless strand, checked against a gcd law and an independent oracle | 3.0 |
| 14 Nov 2026 | [Tuning Fit](builds/tuning-fit/) | Finds which equal tuning (any steps, any equave) best fits the pure ratios you enter, checked against an exact big-integer oracle | 2.8 |
| 13 Nov 2026 | [Regex Twins](builds/regex-twins/) | Tells you exactly whether two regular expressions match the same strings, with the shortest string that separates them, checked against JS RegExp and Python re | 3.0 |
| 12 Nov 2026 | [Sandpile Identity](builds/sandpile-identity/) | Draws the one sandpile pile that changes nothing when added, checked against an independent oracle and the matrix-tree theorem | 2.8 |
| 11 Nov 2026 | [Overlap](builds/overlap/) | Team time-zone planner: every window when all are at work, exact across DST, checked against a minute-by-minute Python oracle | 2.8 |
| 10 Nov 2026 | [Stamp Lights](builds/stamp-lights/) | Lights-Out with a new stamp each puzzle and an exact fewest-presses count, checked against a brute-force oracle | 2.7 |
| 9 Nov 2026 | [Even Split](builds/even-split/) | Expense settle-up with the fewest payments, in exact cents, checked against an independent oracle | 2.8 |
| 8 Nov 2026 | [Chladni Sand](builds/chladni-sand/) | Sand on a vibrating plate crawls to the nodal lines, checked against an independent oracle | 2.8 |
| 7 Nov 2026 | [Tonal Ladder](builds/tonal-ladder/) | Colour ramps with predictable WCAG contrast between steps | 2.9 |
| 6 Nov 2026 | [Cronwise](builds/cronwise/) | Cron expression explainer with next runs and a weekly map | 2.9 |

## How it works

- `PLAYBOOK.md`: the instructions each daily run follows. It has no memory between runs, so this is the memory.
- `builds/<slug>/`: each project, runnable as a static page.
- `journal/<slug>/`: the six documentation notes for each project, as Obsidian-ready markdown.
- `docs/RATING_SCALE.md`: the rating scale. Every score is capped by the strength of its evidence.
- `docs/RATINGS.md`: all ratings so far, including six earlier projects.
- `docs/LESSONS.md`: what each run learned for the next.
- `builds.json`, `index.html`, `assets/`: the live site. It reads `builds.json` and `docs/RATINGS.md` in the browser, so a new build appears with no extra step.
- `docs/FEEDBACK.md`, `docs/verdicts.json`, `tools/verdicts.mjs`: how verdicts from people other than Claude are read from GitHub issues, recorded and turned into dated re-ratings.
- `test/site.test.mjs` (`node --test test/site.test.mjs`): checks the site's logic against the real data, including the arithmetic of every published rating. `test/site.browser.mjs` drives the page in headless Firefox (needs Firefox on the PATH).
- `tools/sync-all.sh`, `tools/sync-vault.sh`, `tools/merge-ratings.py`: copy new journal folders and ratings into an Obsidian vault without overwriting anything.

MIT licensed.
