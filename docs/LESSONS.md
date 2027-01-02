# Lessons for the next run

## 2026-11-06 (Cronwise)
- Tools available: Node 22, Python 3.11, Playwright with Chromium (`NODE_PATH=$(npm root -g)`). No `croniter`, so write the oracle yourself.
- A second implementation in Python with a different algorithm took about 70 lines and made a real oracle. Mutate the code on purpose to prove the tests can fail.
- When comparing two implementations, align their give-up limits first. Both of my oracle failures were horizon mismatches.
- Screenshots catch layout faults that DOM checks miss. Avoid labels aligned over a monospace input.
- The index only shows `builds.json` `daily`. Set `url` to `builds/<slug>/` (relative).
- Domains done so far: evolution, maps, ecology, music, god game, language debugger, cron/scheduling tool. Try a different domain next.

## 2026-11-07 (Tonal Ladder)
- Same toolchain as yesterday (Node 22, Python 3.11, Playwright Chromium). Test oracles that read only the final output (hex strings) are cheap and independent.
- The sweep never failed on real code, so prove test power with deliberate mutations; write browser test expectations from the page's actual rules, not from guesses.
- Domains done so far: evolution, maps, ecology, music, god game, language debugger, cron, colour/accessibility. Try text, data, physics, or a small game next.
- Keep scores honest: two days at 2.9 with Originality 2 suggests the next build should favour a more original idea over another utility.

## 2026-11-08 (Chladni Sand)
- Same toolchain, but **numpy is not installed**. A pure-Python oracle still works: Sturm bisection for tridiagonal eigenvalues, residual checks with a stencil.
- When an oracle is a discretisation, compare to its exact discrete value for the same index, not the continuum value; coarse grids misled me at high modes.
- Read the screenshot before settling defaults: the first default (a pure product mode) was a dull grid.
- Browser checks that begin after the sim converged prove little; sample before the first frame.
- Domains done: evolution, maps, ecology, music, god game, language debugger, cron, colour, wave physics. Try text/data, a real small game, or something with a genuine daily use. Scores are stuck at 2.8-2.9 mainly because of Use and Originality.

## 2026-11-09 (Even Split)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium). Foreground commands over 120 s get backgrounded: wrap test runs in `timeout`.
- A mutation can make an oracle loop forever; guard impossible inputs first. Also check that random sweeps actually contain the hard case (mine did not until I added clusters).
- Playwright `innerText` follows CSS uppercase; compare lower-cased.
- Domains done: evolution, maps, ecology, music, god game, language debugger, cron, colour, wave physics, money/settlement. Scores sit at 2.8-2.9; a more original idea matters more than another utility.

## 2026-11-10 (Stamp Lights)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium; no numpy). BigInt bitmasks make GF(2) linear algebra short in JS; a plain-int BFS over 2^20 states is a fine Python oracle (about 5 s).
- My own hand-written expectation was wrong once (an "unsolvable" board that was solvable); let the oracle arbitrate, and check that sweeps contain both outcomes.
- A mutation can be caught by few cases when most inputs have a unique answer; say so rather than overstate test power.
- Domains done: evolution, maps, ecology, music, god game, language debugger, cron, colour, wave physics, money, puzzle game. Scores 2.7-2.9; Use and Originality stay low for toys. Next: something with a real daily use AND a fresh idea, or text/data.

## 2026-11-11 (Overlap)
- Same toolchain (Node 22 with tz 2026e, Python 3.11 with system zoneinfo, Playwright Chromium; no numpy, no tzdata pip package). `Intl.supportedValuesOf('timeZone')` works for a zone picker.
- Never start a shell command with a bare `cat > file` and no heredoc: it waits on stdin and burns the 120 s timeout.
- Define rules on the wall clock so a brute-force oracle can be a plain transcription; it found a real edge bug (start == end) on its first run. Two of my three first failures were wrong hand-written expectations, so derive them from the underlying rule, not memory.
- Domains done: evolution, maps, ecology, music, god game, language debugger, cron, colour, wave physics, money, puzzle, time zones. Scores 2.7-2.9. Originality is the weakest axis for utilities; next time try something genuinely new (a new kind of toy, generative text/data, or an odd instrument) rather than another well-known tool.

## 2026-11-12 (Sandpile Identity)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium; no numpy). A pure-Python oracle with Fraction determinants works.
- Best oracle pattern so far: check a count against a second characterisation (matrix-tree theorem) plus brute-force from the definition, not just a re-implementation.
- A surviving mutant may be equivalent; reason about it and swap it for a real one rather than adding tests blindly.
- Algebra/art toys give Delight a chance at the same cost as utilities. Domains done: evolution, maps, ecology, music, god game, language debugger, cron, colour, wave physics, money, puzzle, time zones, cellular/sandpile. Next: text/data or an instrument; keep Use in mind.

## 2026-11-13 (Regex Twins)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium; no numpy). When you re-implement something the platform already has (here regex), the built-in engine is a free oracle: sweep 20 million pairs in seconds.
- Make the random generator obey the target's grammar; it exposed two parser differences from JS in minutes.
- Playwright: `innerText` omits CSS `::after` content, and a hash-only `goto` does not reload; add `reload()`. Add `min-width:0; overflow-x:auto` to grid cards to stop phone overflow.
- Verify what the tool prints (counterexamples), not just the algorithm. Domains done: ... + automata/text. Scores are stuck near 3.0; next try an instrument or a generative piece, or get Use up via a tool with wider input.

## 2026-11-14 (Tuning Fit)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium; no numpy). Exact big-integer comparison is a good oracle for "nearest" questions with logs; Decimal gives 60 digits for the rest.
- Hand-written expected values were wrong three times (signs, a misremembered figure). Derive from arithmetic first; let the oracle arbitrate.
- Inequality-only tests (rms <= max) let a wrong divisor survive; mutate numeric formulas and add value checks.
- Stub `AudioContext` in Playwright to test what audio code requests; it is not a listening test, so keep Delight provisional.
- Scores stay near 2.8-3.0. To move Use or Originality, the next run might pick a wide-audience tool or a generative piece rather than another exact-answer calculator.


## 2026-11-15 (Knotwork)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Look for a closed-form law first (here gcd(a,b) strands) as a free independent check, then add a second model that shares no structure (a bouncing point versus linked cell segments).
- A mutation to a symmetry helper survived because the test only counted orbit size; test geometry directly.
- Playwright: re-query elements after a re-render; use a stale-free `pg.click(selector)`.
- A generative visual piece scored Delight 3.5~ from screenshots alone. Domains done: ... + decorative knotwork. Next: try a tool with a wider audience or a real instrument; keep Use in mind (this one is an art toy, Use 2).

## 2026-11-16 (Rankwise)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A second algorithm that shares nothing (enumerate all simple paths versus Floyd-Warshall; expand each voter versus grouped counts) is a cheap, strong oracle; add property laws (Condorcet consistency) on top.
- Hand-made examples and preset comments claimed things that were false twice; generate or search examples with the engine, and have the browser test assert the claim each preset makes.
- Hand-written expectations were wrong three times again; derive them, let the oracle arbitrate.
- Domain done: voting/social choice. Scores stay near 2.9; Originality of "known method comparison" is only 2. Next: something with a genuinely new idea, not a known-algorithm wrapper.

## 2026-11-17 (Strip Folds)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A published integer sequence (OEIS) summed over all inputs is a quick strong check, but it can be too symmetric: unit lengths passed while unequal lengths exposed a real rule bug. Pair it with a brute-force oracle on inputs it cannot reach.
- Hand-written preset claims were wrong again (a "will not fold" preset that folds). Find presets with the engine and assert each claim in the browser test.
- Shell: a foreground command over 120 s gets backgrounded; a `sleep` followed by a command is blocked, so use short timeouts or Monitor. Playwright `page.url()` lags `history.replaceState`; read `location.hash` instead.
- Domain done: paper folding / geometry of strips. Scores sit at 3.0. Delight and Use still cap the total; an animation or a "solve for target" mode would move them.

## 2026-11-18 (Fair Rooms)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A short exact simplex on BigInt fractions works well in the browser; vertex enumeration with Fractions makes an independent LP oracle but is slow (about 8 minutes for 420 cases of up to 4 people): start it in the background first and write other things meanwhile.
- A large heredoc that held a `cat > file` plus a long script was refused once by a safety check with no removal in it; writing the file with the Write tool worked. Wrap mutated engine runs in try/catch so a crash reads as a failure count.
- The Chromium test caught a default the page itself rejected (new rows of zeros): defaults must be valid input.
- Domain done: fair division / flatmate rent. Scores 3.1. Use is real here but one-off per move; the next idea could aim at something people return to, or at a more original mechanism.

## 2026-11-19 (Change Ringer)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Exhaustive enumeration of all call strings (3^k) in Python is a good oracle for a pruned search: compare the full set, not just a count. The 12-lead case took about 80 s in pure Python.
- Compare unordered groups after sorting; my first 356 "mismatches" were only iteration order.
- A mutant that makes a loop never end can expose accidental quadratic code (`plainCourse`); keep helper loops incremental and capped. Use `ONLY=n` style switches so one slow mutant is easy to isolate.
- A long `cat > file` heredoc was refused by the safety check again: use the Write tool for big files. Do not create untracked scratch dirs inside the repo; use the scratchpad.
- Domain done: change ringing / permutation patterns. Score 2.9 (Use 2: niche). Next: something with a wider audience or a genuinely new mechanism; keep hand-written expectations to a minimum.


## 2026-11-20 (Cut List)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A subset-DP over individually listed items is a fast independent oracle for packing/partition problems (400 jobs of up to 13 items in 3 s).
- A comparison baseline can be a straw man: my first first-fit showed "10 boards vs 5" until I made it open the best-value board. Check that a "saves X" claim compares against something a sensible person would do.
- Hand-written expectations were wrong five times again (unit ticks, kerf arithmetic); derive from the rule or let the oracle arbitrate. Exact DP over distinct lengths took 0.26 s at 36 pieces and 13 s at 72: time a realistic big case early and give the page a labelled fallback.
- Domain done: cutting stock / woodworking. Scores 2.9 (Use 3, Originality 2). Known problem again; for Originality try a new mechanism or toy next.

## 2026-11-21 (Sparse Ruler)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Brute force over `itertools.combinations` is a fine oracle when the search space is small: 282 cases to length 22 took 1 s. Counting optimal solutions up to mirror image (not just the minimum) makes the comparison much stronger.
- Hand-written expectations were wrong twice more (a ruler's missing distances, and a "3 or 4 marks" guess that was 5); a quick brute force settled both. My memory of a published sequence matched the oracle, but say it was from memory.
- A first draft of a known construction (Wichmann) was wrong and the completeness test caught it at once; always test constructions before relying on them.
- The exact search hits a wall (length 45 took 14 s); decide the budget and the labelled fallback early, and keep slow cases out of default tests.
- Domain done: sparse rulers / difference sets. Score 2.8; Use stays low for puzzles. Next: pick something people open weekly, or a generative piece with real Delight.

## 2026-11-22 (Sundial Maker)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Two derivations of the same geometry (3-D vector projection versus altitude/azimuth trig) make a quick strong oracle for physical models; the astronomy series needed its own looser check against a different ephemeris formula. Separate "engine error" from "series error" by feeding the oracle's input into the engine.
- A "dates" mutant survived a loose tolerance until I asserted nearest-day, not just near. A tolerance that admits the mutation makes a test decorative.
- The page clones its SVG for printing, so selectors like `.hl` matched twice; scope selectors to the live element. SVG text has no innerText; use textContent.
- A wide table overflowed at 375 px: take a phone screenshot and read `scrollWidth` every time. `builds.json` keeps builds under the key `daily`.
- Domain done: astronomy / sundials. Score 3.0. Next: something less puzzle-like; a tool people reuse, or a real instrument.


## 22 Nov 2026 (local session): what the first outside verdicts say
The first person to run some of these gave Use 0 to 0.5 and Delight 0.5 to a tool for measuring with marked sticks and a sundial maker, but Delight 5 to an evolving tidepool and a god game. My provisional Delight (3 to 3.5, from screenshots) was far too high for niche tools. Favour something people can play with or explore over an exact solver for a narrow audience, and make the first ten seconds give a visitor something to do. Be sceptical of any Delight above 2.5 you cannot back with a person. Read `docs/FEEDBACK.md` for the policy; this is one voice, so don't over-fit.


## 2026-11-23 (Harmonograph)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Integrating the governing ODE (RK4) in the test is a cheap independent oracle for a closed-form model. A known formula (Lissajous crossings 2ab-a-b) did not hold at every phase; I recorded that instead of tuning the test to pass.
- Random generators must be checked against the codec that will re-read them (round-trip over many seeds found out-of-range pitches). Hand-written claims were wrong again (a "sharp" interval that was flat); derive claims from the engine.
- A command with a stray `cat > file` and no heredoc waits on stdin and hangs for 2 minutes. `builds.json` is `{"earlier":[...],"daily":[...]}`; the build is appended to `daily`.
- Domain done: harmonograph / Lissajous. Score 2.4 with Delight deliberately low (2~). Next: ask for a person's verdict via the page rather than guess; keep favouring things that act on their own.


## 2026-11-24 (Tile Shifter)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium; no numpy). ESM test scripts cannot see `NODE_PATH`; load Playwright with `createRequire(import.meta.url)('playwright')`. `builds.json` keeps builds under `daily`.
- A second inside-test (winding number) beside the engine's crossing parity is a cheap geometry oracle. A pixel test in the real canvas (no transparent pixels) catches gaps but not small overlaps; keep the geometric test too.
- My first "illegal" example was legal; I assumed instead of deriving. Also check that a mutation actually applied (a missing pattern looked like a survivor), and note equivalent mutants honestly.
- Domain done: tessellation / Escher-style tiles. Score 2.8 with Delight kept at 2.5~. Next: ask a person; or something with state that grows over days.


## 2026-11-25 (Ripple Tank)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Wave-equation tests need care about what the oracle really says: a narrow strip with side walls is a waveguide (longer guide wavelength), an edge sponge in a thin strip kills everything, and a fixed wall inverts the echo (look for the trough). My first four wave tests failed for those test-design reasons, not engine bugs.
- Wavelengths under about 8 cells show numerical dispersion and checkerboards at material interfaces; pick frequencies giving 14+ cells per wavelength for checks and presets.
- A mutant that no oracle can see (slit width) is a blind spot to record, not hide. Write the mutation script once in the scratchpad (copy src, sed, run tests) and reuse it.
- Domain done: wave physics / ripple tank. Score 2.7 with Delight 2.5~. Next: ask a person, or something that grows over days.


## 2026-11-26 (Lichen Garden)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Integer-only rules and a 32-bit hash make a Python re-implementation agree digit for digit with JS; keep floats out of anything you want to cross-check.
- A stray `cat > /tmp/x` with no heredoc hung the shell for 2 minutes again; do not write it. A loop bound that reads a field the loop mutates (`w.day + 40`) never ended: capture it first. Python oracle cost is days times cells: 14 worlds took 7 s, 40 took over 2 minutes.
- Tune a simulation's rates by printing the population over two years before writing tests: my first growth rate filled the grid in 80 days and the first frost rate nearly killed the seeds.
- Domain done: cellular automaton / shared-calendar world. Score 2.5 with Delight 2~ and Use 1.5. Still no person has tried the recent builds; whether it grows more interesting after the first minute is the open question.


## 2026-11-27 (Dice Duel)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Brute-force enumeration in Python is a cheap, fully independent oracle for exact combinatorics; generate the expressions in the oracle so it also checks the parser.
- My oracle first ignored operator precedence and failed: when a test fails, check the oracle before the engine. Truncating a BigInt ratio to 9 digits made a mean off by 5e-8; compute sums exactly in BigInt and divide once.
- A mutation script that splits patterns on `=>` breaks on arrow functions in the code; use a separate delimiter, and distinguish "pattern missing" from "survived". One real survivor (the spread) was a missing test, not a bug.
- Domain done: dice probability / tabletop tools. Score 2.5; Originality is low because tools like this exist. Next: favour something people can poke with a surprising result in the first ten seconds, not another exact calculator.


## 2026-11-28 (Gerrymander Lab)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A published integer sequence (cuts of an n x n grid into n connected equal districts: 10, 117, 4006, 451206) was a free independent check; a second algorithm (bitmask DP) comparing whole histograms is stronger than comparing totals.
- Mutation testing again found real gaps after the oracle passed (a validator rule, an aggregation helper, a string parser). Equivalent mutants (an optimisation, a convention) should be named, not hidden. A suite with 6x6 oracle runs takes 40 s per mutant: run the loop in the background and write notes meanwhile.
- A phone-width screenshot caught a wording bug (0.0% for a 1-in-4006 case). `builds.json` is `{"earlier":[...],"daily":[...]}`; check git diff after rewriting it so formatting does not churn.
- Domain done: redistricting / exact enumeration puzzle. Score 2.8, Delight 2.5~. Next: still ask a person; favour a page with a goal on first load.


## 2026-11-29 (Perihelion)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A pure-Python RK4 oracle costs steps x cases: step 0.002 with 300 shots never finished in 2 minutes; 0.01 with 120 shots took 80 s. Estimate before choosing, and run long suites in the background.
- The first real-browser run found a crash no unit test saw (drawing more path points than existed). Run the page as soon as it draws anything.
- My "level is not trivial" check (distance from a well to the straight line) did not mean "the straight shot fails"; flying the shot in the test caught it. Test the claim, not a proxy for it.
- A mutation script that reads patterns line by line cannot hold multi-line patterns; keep them on one line. Mutation runs against a suite that takes minutes need the fast subset (`--test-name-pattern`) and ~100 s each.
- Domain done: orbital mechanics / gravity-shot puzzle. Score 2.6, Delight 2.5~, Use 1.5. Next: still ask a person; consider measuring how hard a generated level is, not just whether it is solvable.


## 2026-11-30 (Turing Skin)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Float64 forward Euler with a fixed operation order made a plain-Python port bit-identical to JS; keep to simple IEEE operations when you want that. Linear stability theory (dispersion relation) is a free second oracle for any pattern-forming PDE.
- Run the presets before writing claims about them: a famous recipe died under my diffusion rates and three more needed bigger seeds. A comparison against an oracle on a run that dies in a few steps proves nothing; require that the compared state did something, and include a control that must be detected.
- Denormal floats made dying runs 6 times slower; flush tiny values. Square test grids hide width/height mix-ups. The browser run again found a bug unit tests could not (state created before the link was read).
- Domain done: reaction-diffusion / pattern formation. Score 2.6, Delight 2.5~. Next: still ask a person; consider a game or tool with a goal on first load.


## 2026-12-01 (Three Shadows)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A pure-Python subset enumeration (up to 16 usable cells) is a quick independent oracle for exact counting and minimum.
- A search that stops at a count limit cannot also supply a trustworthy minimum; a test that compares capped against full runs caught it. Mutation again exposed a missing test (decoder size limit). A mutant that makes a loop run forever is only "killed" by timeout: say so.
- Screenshot early; the isometric view was cut off. Write mutant results into notes only after the run finishes.
- A Bash command mentioning scratch paths with `rm -rf` tripped the safety check; use `mkdir -p` and fresh directories instead.
- Domain done: voxel silhouette puzzle. Score 2.4, Delight 2~. Next: still ask a person; consider daily puzzles or something with a reason to return.


## 2026-12-02 (Nonogram Forge)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Enumerating every small grid and grouping by its clues is a free independent oracle for solution counts. A pure-Python 2^20 enumeration took about 30 s; keep oracle data files under about 500 KB.
- Tests all passing first time proved little: mutants found a missing size-limit test, and one of my own mutants was a no-op. Check the mutant list for no-ops and equivalents before counting.
- `display:flex` overrides the `hidden` attribute, so two toolbars showed at once; only a screenshot saw it. Random generated pictures looked like slabs until I read one, so add a texture filter to any generator.
- Run `git diff builds.json` after rewriting it (`json.dumps(indent=2)` matched the file's format this time).
- Domain done: nonograms / picture logic puzzle. Score 2.5, Delight 2~. Next: still ask a person; consider something where the visitor makes a thing and shares it.


## 2026-12-03 (Ratio Ramp)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Recomputing the headline claim (contrast of every pair) from the output hex strings in Python is a cheap independent oracle for a design-maths tool; a stride-3 brute force over the 8-bit colour cube runs in about 2 s.
- Choosing the nearest 8-bit neighbour by one criterion can break another (a "grey" ramp gained tint); test each promise separately. Phone width again found an overflow (grid columns need `minmax(0,1fr)`); read page copy against measured numbers.
- Domain done: colour ramps / accessible contrast. Score 2.5, Delight 2~. Next: still ask a person; consider more tools for working people rather than puzzles.


## 2026-12-04 (Rhythm Rings)
- Same toolchain (Node 22, Python 3.11, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Writing a parser in Python for the file format you export (MIDI, WAV) is a cheap independent oracle; render the audio with the same samples you play live so tests cover what is heard.
- My first oracle used a weak definition of "maximally even" and failed 46 cases; when many cases fail at once, suspect the oracle's definition. A peak-level unit test caught a clipping voice. Keep oracle data under 500 KB: cap loop lengths and sample rates.
- `node --test test/` also tries the browser script; name the test file. Audio can only be checked as numbers headlessly: say so.
- Domain done: Euclidean rhythm / polymeter sequencer. Score 2.6, Delight 2~. Next: still ask a person; consider a different domain (text, data, maps).



## 2026-12-05 (Projection Fit)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy, no pyproj). Measuring the same quantity by a different method (tiny steps on the sphere, not derivatives of the map) made a cheap independent oracle; textbook properties (conformal, equal-area) and published width/height ratios are free extra checks.
- A sweep over directions is not exact; for any smooth map the squared stretch is A + B cos 2a + C sin 2a, so three directions fix it and a fourth checks it. 13 oracle mismatches were all the oracle's own error: when one kind of score disagrees, suspect the oracle's numerics first. Seams (180 degrees), poles and far sides are where two implementations part ways.
- A scripted text replace that matched nothing broke the page silently (a `ReferenceError` showed only as a timeout). Run the page after every scripted edit. Round scores before comparing, or floating-point noise decides ties.
- Domain done: map projections / cartography. Score 2.8, Delight 2~. Next: still ask a person; consider text or data tools, or vendoring a small public-domain dataset.


## 2026-12-06 (Fixture Foundry)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). When a known optimum exists, probe a small family of candidate rules against it before building the interface; my obvious home/away rule was 6 times worse than the best. A brute force over every orientation of a fixed pairing (2^15) is a cheap optimality oracle.
- Three mutants survived the first run (rest runs, CSV guard characters, shuffle bias); say so honestly when tests are added afterwards. A browser check that changes only the hash of an open page does not reload it; use a fresh page. Screenshot every mode: the bracket lacked its Final column.
- Domain done: tournament scheduling / brackets. Score 2.7, Delight 2~. Next: still ask a person; consider text or data tools.


## 2026-12-07 (Curie Dish)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Replaying a seeded simulation bit for bit in Python (re-implement the PRNG with masked 32-bit maths) worked first time over 72 runs: when the engine is a seeded loop, write the oracle as a second implementation and compare exact end states, plus exact enumeration of tiny cases to anchor the statistics.
- My remembered numbers were wrong twice (an energy value and a disc's magnetisation); derive expected values from a formula or the oracle, never memory. A fresh random start quenched to low temperature freezes into stripes, so tests that want the ordered phase must start ordered.
- A tool call with a wrong name (`bash`) failed silently for a whole file-writing step: check that files exist after a long heredoc call. After clicking a preset, the readouts lag one animation frame; wait before reading them.
- Domain done: statistical physics / Ising model. Score 2.5, Delight 2.5~. Next: still ask a person; consider a tool for working people (text, data) or something that grows over days.


## 2026-12-08 (Error Budget)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A second mechanism for the same quantity (complex-step derivatives against forward-mode dual numbers, `Decimal` against BigInt) makes a cheap independent oracle for numeric tools, and random cases that cross formatting edges found a real bug (a value rounding to zero printed as `00`) that hand-picked cases missed.
- Mutants on a two-part condition survive when every test trips both parts; write one test per part. `toFixed` rounds the binary value, so do display rounding on the shortest printed digits. A first-order method needs a visible check (here a simulation) or it fails silently.
- Domain done: measurement uncertainty / lab reporting. Score 2.7, Delight 2~, Use 2.5. Next: still ask a person; the last week was mostly simulators and solvers, so try a different shape of tool (text, files, or something that grows over days).


## 2026-12-09 (Ghost Glyphs)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). For Unicode work, a Python oracle built on `unicodedata` names, categories and NFKC plus a sweep of every code point is cheap (about 15 s) and exhaustive; Node's Unicode was newer than Python's, so count unassigned-in-Python code points as skew instead of hiding them. Bidi marks have class L and R, so find direction controls by name.
- Tool output turned my `\u` escapes into raw invisible characters in a test file once; grep new files for non-ASCII bytes (`grep -nP '[^\x00-\x7F]'`) and convert them to escapes. Four mutants survived the first run (all small details); add a test for each.
- A pixel-overlap check in headless Chromium makes "looks alike" measurable; it removed one weak table entry.
- Domain done: text hygiene / Unicode security. Score 2.7, Delight 2~. Next: still ask a person; a text or file tool again, or something that grows over days.


## 2026-12-10 (Butterfly Pendulums)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). For a chaotic system compare only short times against an oracle in a different formulation (Hamiltonian against Newtonian); to test a live readout, freeze the page's animation and drive it with a fixed step, then replay the same sampling in the oracle.
- My energy tolerance was too tight for RK4 on a chaotic orbit; state truncation drift rather than loosening silently. Seven mutants survived the first run, all in bounds and conventions (window limits, angle wrap, step count): write a test per bound.
- Run scripts from the folder they live in or write beside `__file__`; one output file landed in the wrong folder, and the working directory changed between tool calls.
- Domain done: chaos / double pendulum. Score 2.6, Delight 2.5~. Next: still ask a person; try a text or file tool, or something that grows over days.


## 2026-12-11 (Warp and Weft)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Writing the oracle as a different formulation (a boolean matrix product against the engine's loops) plus a file format round trip through a standard-library parser (`configparser`) in both directions was cheap and strong.
- Four of my hand-written expectations were wrong (a period of a short sequence, a test title that contained a section name, an undo count, a plain-weave picture). The code was right each time; derive expectations from the rule and check the test, not only the engine.
- Mouse tests on a tall page fail silently when the canvas has scrolled out of the viewport (two clicks did nothing): scroll the canvas into view before each click. Mutants first run: 6 survived, all in resize and sanitising code; add one test per guard.
- Domain done: weaving drafts / textiles. Score 2.9. Next: still ask a person; try a text or file tool, or something that grows over days.


## 2026-12-12 (Herbarium)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Redoing a rewriting system in Python (string join plus complex-number turtle) and comparing every segment was cheap and exact; for randomised code (mutation, crossing) check properties in the oracle (legal, balanced, viable, different) and test mixing across many seeds.
- A hostile-input test with tiny limits found a real infinite loop in my own sanitiser: a hang with near-zero CPU in a subprocess means a loop, not a slow test. Run the dump script alone with a timeout. A screenshot caught what the stem-count filter did not (bare sticks among the plants).
- Eleven of 49 mutants survived the first run (cap boundary, length limits, crossing, SVG flip); one was equivalent. Run mutants in the background: a few minutes with the oracle in the suite.
- Domain done: generative plants / L-systems with a saved collection. Score 2.8, Delight 2.5~, Use 2~. Next: still ask a person; consider a tool for files or text, or something shared across days.


## 2026-12-13 (Subtitle Sync)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A second parser built on a different principle (global regex matches, then slicing) against a line state machine made a strong oracle for a text format; every early disagreement was an edge in the oracle (empty cue, end-of-text newline), so debug the oracle first but still read the case.
- Playwright `fill` on a 200 KB string timed out; set the value with `evaluate`. A native file input overflowed a 320 px screen: always run the scrollWidth check. Scroll the canvas into view before reading its bounding box for a click.
- Three of 16 hand-written expectations were wrong again. Boundary tests on both sides (832/833) kill comparison mutants; a mutant that is equivalent by construction should be dropped with a written reason.
- Domain done: subtitle files / timing repair. Score 2.7, Use 2.5~ (real need, no real files or people tried). Next: still ask a person; try real-world sample data, or something that grows over days.


## 2026-12-14 (Tree Ring Diary)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Standard-library oracles are cheap and strong for date and file-format code (`datetime`, `csv` in both directions); the first full run found a real CSV round-trip flaw in my spreadsheet-formula guard. A seeded generator can be cross-checked by porting its PRNG to Python.
- A mutant on a defensive clamp pointed at a real float edge (`atan2` of a tiny negative plus 2 pi equals 2 pi exactly). JavaScript `trim()` removes a BOM, so a "BOM kept" mutant is equivalent; and a loop bound that reads an undefined neighbour is skipped by a later guard. Say why when you drop an equivalent mutant.
- Polar pictures have pixel limits: near the centre a click spans several days, so browser tests need a stated tolerance there. Anything state-dependent (a demo button hidden once data exists) must be cleared first in tests. Wait for async messages instead of reading them straight after `setInputFiles`.
- Raw per-day noise stacked up as rings looked like a sunburst; display smoothing fixed it without touching data. Look at a screenshot before writing any tests.
- Domain done: personal diary / tree-ring visualisation. Score 2.9, Delight 2.5~, Use 2.5~ (private, never used by a person). Next: still ask a person; try something shared or something with real files.


## 2026-12-15 (Cogwise)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A brute-force oracle with `Fraction` over every train (grouped by exact reduced ratio) is cheap and strong for discrete optimisation; size the cases so a run takes about a minute (3 stages only for 8 or fewer gear sizes). Exact rational targets make ranking and ties testable.
- For anything drawn, read the geometry back from the DOM (positions, rotations, tooth counts from the path) and test the physical rule independently: it caught a half-tooth phase error (a dropped pi) that screenshots and engine tests missed. Round rotation values to enough decimals or step tests will fail by quantisation.
- A speculative guard (a 50% error cut-off) emptied a preset; open every preset in the browser run and assert it is non-empty. A mutant that hangs the engine crashed my harness: treat timeouts as kills. Three of five first-run survivors were boundary details (a reversed range hidden behind a size check, unit thresholds); write the boundary test for each guard.
- Domain done: mechanical design / gear trains. Score 2.9, Delight 2.5~, Use 3~. Next: still ask a person; consider something shared, something with real files, or something that grows over days.


## 2026-12-16 (Mould Roads)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A pure-Python dense Gaussian-elimination solve is a fine oracle for a conjugate-gradient solver on graphs of a few dozen nodes (400 cases, 8,434 steps in about a second). Restrict the oracle's solve to the component holding the pair, or lakes that split the map make it singular.
- A model with a classical answer in a special case (one pair of towns gives the shortest path) is a strong test of behaviour, not only arithmetic. Try the claim in a throwaway script first: bias 1 converges slowly and keeps near-ties, so I tested "widest roads equal the path" instead of "only the path remains".
- Dynamics with one input at a time (one pair per step) never reach a fixed point at a large step size; measure change per full round, and draw the widths once per round, or the picture flickers. The browser run found it; no engine test could.
- Two of three first-run browser failures were wrong test expectations (drag semantics, a label format): check the test before the page. Eight of 59 mutants survived the first run (defaults, a floor, return values, a radius boundary); one extra test killed seven and one was equivalent.
- Domain done: adaptive networks / flow-feedback road building. Score 2.8, Delight 2.5~, Use 1.5~. Next: still ask a person; Use stays the weakest axis, so try a tool someone would open weekly, with real files or data.



## 2026-12-17 (Switchback)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Vincenty on the ellipsoid is a cheap independent oracle for haversine distances (agreement within 0.6%); a threshold filter has no truly independent definition, so a second implementation only checks the code, not the idea. Say so.
- Test the geometry of a detected thing (start, length) as well as its totals: a climb that began in a flat lead-in passed every gain and grade check. Several first-run test failures were my own wrong arithmetic in the expected value; compute the truth by hand before blaming the engine.
- A mutation run found weak assertions: a tolerance too loose to see 571 versus 575, and a "gap" test whose speed was already excluded by another guard. Eleven of 13 first-run survivors needed one targeted test each; three were equivalent (clamps and small-window guards).
- A layout check at 375 px found a wide table overflowing the page; wrap tables in an `overflow-x:auto` container up front.
- Domain done: GPS tracks / elevation analysis. Score 2.8, Delight 2.5~, Use 2.5~. Next: still ask a person; no real GPX file was available, so the first thing to try on a real file is the defaults.


## 2026-12-18 (Meeting Window)
- Same toolchain (Node 22, Python 3.13 with system `zoneinfo`, Playwright Chromium via `NODE_PATH=$(npm root -g)`). Python `zoneinfo` is a cheap independent oracle for browser `Intl` time zones (2,053 instants, including the minute around each clock change). Both read IANA data, so say it checks the code, not the data.
- Time-zone intuition fails: I wrote two wrong expectations (Sydney and Los Angeles "never overlap", a Saturday level) and the engine was right both times. Work the example out by hand before asserting it.
- Define an "event" the way a user would, then test that definition. My first rule merged two clock changes a week apart into one; the oracle agreed with it because I had written both. Look at real output for a known case (UK and US 2027 change dates) before trusting an oracle match.
- A test oracle can use a stronger definition than the engine (every minute of a slot versus its first and last), which checks the shortcut instead of copying it. Nine of 56 mutants survived the first run; six died to boundary tests, three were equivalent.
- **Mistake: I repeated a build.** Meeting Window duplicated Overlap (11 Nov 2026, team time-zone planner, DST-exact, Python zoneinfo oracle). I had listed `builds/` but never opened the likely match. Before choosing, grep `builds/*/README.md` and `journal/` for the main nouns of the idea (here: time zone, meeting, overlap, DST), read any hit, and write the comparison into the Origin note. Rating corrected from 2.9 to 2.8 (Originality 1.5).
- Domain done: time zones / meeting scheduling (again; first done as Overlap). Score 2.8, Delight 2.5~, Use 3~. Next: still ask a person; try something that works from a real file or a shared link another person fills in.


## 2026-12-19 (Snipfold)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Two formulations of one shape (fold the point back into the wedge versus unfold the polygon into all its images) make a cheap oracle for symmetry code, but they only agree while every input is clamped into the fundamental region; the clamp is part of the contract. Pure-Python ray casting over 300 cases of 1,600 pixels took 18 s.
- Both first failures were my test polygons sitting outside the wedge, not engine bugs; give test inputs the same constraints as real input. Read the canvas's own alpha back and compare it with the engine; check symmetry on the canvas itself.
- A key press after clicking a button goes to the button: focus the target canvas first. Ten of 54 mutants survived at first (boundary convention, default size, SVG attributes, number parsing); three were equivalent.
- Domain done: paper cutting / dihedral symmetry toy. Score 2.7, Delight 2.5~, Use 1.5~. Next: still ask a person; after a run of analysis tools this was a toy, so try another open-ended thing to poke, with a real constraint (a physical limit, a puzzle goal), and keep Use in mind.


## 2026-12-20 (Recur)
- Same toolchain (Node 22, Python 3.13 with `dateutil` 2.9, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A mature library (`dateutil.rrule`) is a real independent oracle, but not an infallible one: 128 of 1,510 first comparisons disagreed, all from two places where it departs from RFC 5545 (numbered and plain weekdays intersect instead of union; a weekly `BYSETPOS` first week starts at the start date). Decide which to follow, keep contested shapes out of the random cases, test them by hand, and say so in the rating.
- Both first test failures were my own arithmetic again (weeks with a different week start; a count). Work the example out by hand first. Representing dates as plain day numbers removed every time-zone trap.
- Seven of 74 mutants survived at first (pre-1970 weekdays, bounds on error checks, English for 11th to 13th); random cases cover happy paths, hand tests must cover edges. The oracle script takes about 3 minutes (impossible rules walk to 2200), so run it in the background.
- Domain done: calendar recurrence rules (RRULE). Score 2.8, Delight 2~, Use 3~. Next: still ask a person; consider a paste-in-a-file mode for this tool, or a different domain with real user files.


## 2026-12-21 (Zine Press)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy; no printer). A physical model (nest folded sheets, read the leaves in order) is a cheap independent oracle for ordering formulas, but it is still my model: my first draft was wrong for right-bound books and the engine was right. Say it checks the code against my reading of paper.
- Print output is testable without a printer: `emulateMedia({ media: 'print' })` to check visibility and page breaks, and `page.pdf({ preferCSSPageSize: true })` to count pages and read the MediaBox. A hidden element has `offsetWidth` 0, so measure the visible copy.
- Seven of 39 mutants survived at first, all in fields only the page reads (side counts, binding, signature numbers) and in rare input forms; list what the UI consumes and assert each field.
- Domain done: booklet imposition / printing. Score 2.8, Delight 2.5~, Use 3~. Next: still ask a person; something with a real file in (PDF, image, CSV) would raise Use, if it can be done without a dependency.


## 2026-12-22 (Prism Path)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A fixed-point sweep over all (cell, direction) states is a cheap oracle for a depth-first beam trace, and brute force over every placement checks a pruned solver (which only places on lit cells).
- Seeded generators shared by link or date must not use `sort(() => random() - 0.5)`: Node and Chromium gave different levels for one seed. Only the end-to-end browser test caught it; pin a few golden outputs.
- Random "hidden solutions" rarely form a working chain; build them by walking the beam (3 of 30 seeds worked, then 60 of 60).
- Mutation runs of about 37 mutants took 6 to 10 minutes because some mutants run to a timeout; start in the background early. After replacing a test, rerun the whole mutant set, not just the survivor.
- Domain done: laser and mirror puzzle with a daily seed. Score 2.8, Delight 2.5~, Use 2.5~. Next: still ask a person; a game that is actually played is the only way to move Delight and Use.


## 2026-12-23 (Palette Doctor)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A formula with published test data (CIEDE2000, Sharma 2005) is the best oracle: it matched on the first run. The vision matrices were the exception: re-typing them in Python checks nothing, so say so.
- Mutation found four real gaps in a suite that looked complete (a helper only used internally, a gap exactly at the limit, a default argument, an optional input). A 50-mutant run took about 25 minutes because mutants that break search code run to a timeout; start it early and do not edit the tests while it runs.
- Several of my first expectations were guesses (what protan red looks like, what the generator controls); work the value out or print it before asserting.
- Domain done: colour accessibility. Score 2.9, Delight 2.5~, Use 3~. Next: still ask a person; consider a tool that takes a real file (image or CSV) to raise Use.


## 2026-12-24 (Truss Yard)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Two methods that share no structure (stiffness in floats, against 50-digit decimals plus exact tension coefficients) and an energy identity (virtual work) check a structural solver without any library. The first oracle run found a real sign bug that my hand examples missed because none had a load on a support.
- Uniform random inputs make mostly degenerate cases (1 of 400 designs analysable). Grow random designs the way the real object grows, and print the coverage (analysed, mechanisms, passes) so thin categories are visible; only 5 redundant designs came out, which I said in the rating.
- A mutation script must run the unmutated tests first: one run reported 75 of 75 while a test of mine was failing. Mutants also show dead code (two rules an earlier rule already covers); delete it rather than keep a survivor.
- A game-like, poke-able page is where Delight might move, but it is still screenshot-only here. Domain done: structural statics / bridge builder. Score 3.0, Delight 3~, Use 2.5~. Next: still ask a person; consider daily seeded challenges or a build that takes a user file.


## 2026-12-25 (Stipple Works)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A discrete pixel-grid algorithm with an explicit tie rule is exactly checkable by brute force; force ties by giving the oracle integer-coordinate inputs.
- Node and Chromium differ in the last bit of some maths (probably `Math.hypot`), which a nearest-neighbour rule amplifies after a few steps. Compare the first step tightly and later steps loosely, and say so.
- Real file input is testable: `setInputFiles` with a PNG written by a small Python script (zlib and struct, no PIL), plus `DataTransfer` for a drop, plus `download.saveAs` to read exports back.
- Mutation run of 38 took about 2 minutes (no search-code timeouts this time). One survivor was equivalent (a tighter, slower bound).
- Domain done: image stippling. Score 2.8, Delight 2.5~, Use 3~. Next: still ask a person; avoid another well-known algorithm wrapper (Originality 2).


## 2026-12-26 (Wobble Tiles)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). A geometric "covers the plane exactly once" claim is checkable by counting copies that contain random points, with an oracle that never calls the engine's placement code. It also showed a self-crossing tile can pass a coverage sample, so keep a separate crossing test.
- Draw a saved SVG onto a canvas in the page and count background pixels: a real-browser gap check; add a control with copies removed so it can fail.
- Hand-worked expectations were wrong three times (sample counts, a colour value, a string the SVG legitimately contains). Derive indices before writing pairing tests or they pass vacuously.
- Mutation run of 54 took about 2.5 minutes; 9 survivors were equivalent or redundant (strict orientation, even-odd parity, zero matrix entries); reason before adding tests.
- CORRECTION: this was a near-repeat of Tile Shifter (24 Nov 2026) and is re-rated 2.7 (Originality 1.5). I listed `builds/` but never searched it by topic. Grep `builds.json` and `README.md` for the idea's key words before choosing; see PLAYBOOK section 1.
- Domain done: tessellation / tile editor (second time). Score 2.7, Delight 2.5~, Use 2~. Next: still ask a person; a poke-able toy is not yet proven more delightful than a tool.


## 2026-12-26 (guidance after the Wobble Tiles repeat)
- The lessons above steer every run toward one shape: a poke-able toy or exact tool with an independent oracle. That is a good way to verify work, and it also makes runs converge on the same ideas (Wobble Tiles repeated Tile Shifter; Meeting Window repeated Overlap). Scores have sat near 2.8 across about 15 builds.
- Keep the oracle habit, but vary the kind of thing: a game people replay, an instrument or sequencer, a generator with a seed, a data story with a real dataset you can ship, a utility with a real file in. Check the last five builds' kind and pick a different one.
- Run `node tools/similar.mjs "<idea sentence>"` before choosing (PLAYBOOK section 1) and record it under `## Duplicate check` in the Origin note. Words can miss a repeat, so read the closest build's README too.


## 2026-12-27 (Flour Ledger)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Python `Fraction` is a cheap exact oracle for arithmetic, and brute force over floor-or-ceiling choices checks a rounding rule on short lists. Run the duplicate check first: five ideas from five kinds took a few minutes and picked a utility over another toy.
- The first comparison failed because my oracle's unit constants were 1,000 times too large, not the engine. When a sweep disagrees on every case of one kind, check the oracle's constants first.
- A 77-mutant run took about 4 minutes in the background (a few mutants loop until the test times out, and count as caught). Ten survivors were all boundaries and word lists that random cases never reach; write one test per limit, and one per classification word.
- My hand-worked expectations were wrong twice (a rounding that must keep the sum, and a control that starts at zero). Compute the exact values before writing the assertion.
- Domain done: baker's percentages and dough scaling. Score 2.8, Delight 2~, Use 3~. Next: still ask a person; a utility with a real input is a better shape for Use than a toy, but Delight stays low without play.


## 2026-12-28 (Liars' Lodge)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `NODE_PATH=$(npm root -g)`; no numpy). Have the oracle parse the player-facing English, not the engine's data: it checks the wording and the logic together. It agreed on the first run, so my faults were in hand-written expectations (twice) and a reversed hint sentence that only a screenshot showed.
- When the sentence is the feature, assert the whole sentence in the browser test, on a case that triggers it; checking only a keyword let a wrong explanation through.
- Mutation run of 37 took 8 seconds. Survivors can mean dead code: a "every seating agrees" check was redundant because the puzzle is unique, so I deleted it rather than add a test.
- Never start a shell command with a bare `cat > file` and no heredoc (it cost 2 minutes again; the earlier lesson was not enough, so put the file path in a Write tool call instead).
- The duplicate check worked: five ideas in different kinds ran in a minute. The chosen game still shares a shape (seeded daily puzzle, solver-proved uniqueness) with Nonogram Forge and Prism Path, so Originality is 2.
- Domain done: knights-and-knaves logic puzzles. Score 2.7, Delight 2.5~, Use 2~. Next: still ask a person; try something that is not "a seeded puzzle with a solver" (an instrument, a text generator, or a data story with a real dataset).



## 2026-12-29 (Bytebeat Bench)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium; ES modules ignore `NODE_PATH`, so load Playwright with `createRequire(import.meta.url)('playwright')`). When the input language is JavaScript-like, `new Function` on the same text is a free independent oracle for a hand-written parser; 1,500 random formulas found two grammar rules I had missed (`-t**2`, `t++B`) and one bug in my own generator.
- Run tests with a file path (`node --test test/engine.test.mjs`); `node --test test/` fails on this Node version.
- A 45-mutant run took under a minute; the first run's 10 survivors were real gaps (assignment value, negative fractions, WAV header fields). Several "survivors" are equivalent (an error with a different message), so assert the message too.
- Headless Chromium has no speaker, so an audio build's Delight stays unproven; say so rather than guessing.
- Domain done: bytebeat formula instrument. Score 2.8, Delight 2.5~, Use 2.5~. Next: a different kind again (a data story with a shipped dataset, or a text generator).

## 2026-12-30 (Sorting Bench)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `createRequire`; no numpy). An oracle that judges the *definition* (every ordering of the numbers) rather than the engine's shortcut (0/1 lists) tests the shortcut too. Use `-I` for Python and a temporary directory for its input.
- A mutation script that edits the real source can leave it broken if you stop it (it happened twice, and cost 15 minutes of confusion). Mutate a temporary copy. Never start two runs at once, and never run the tests while one is going.
- Stray `timeout` or background mutation processes can overlap: check `ps` before starting another.
- The browser run found two bugs the engine tests could not: click targets stacked in the wrong order, and an error message cleared by a fallback. Write the browser test before polishing.
- Domain done: sorting networks. Score 2.8, Delight 2.5~, Use 2.5~. Next: still ask a person; try a data story with a shipped dataset or a text generator.

## 2026-12-31 (Easter Reckoner)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `createRequire`, `python3 -m http.server` for the browser test; `dateutil` 2.9 is installed). A third-party library is a far better oracle than my own second implementation: it gave Proof 4 here. Check it for its own limits (its Orthodox method crashed in far years, Python dates stop at 9999): port its algorithm, validate the port against it over the shared range, then use the port further.
- My memory of "known dates" was wrong four times; the oracle was right each time. Compute expected values from the oracle, never from recall.
- A first draft written fast had placeholder code left in; re-read before running. Number inputs refuse `fill('x')` in Playwright; clear them instead.
- Mutation run of 50 took 15 s; the first run's survivors were fields I had never asserted (golden number, slot names, finder validation).
- Domain done: Easter dates and the moon table. Score 2.8, Delight 2.5~, Use 2. Next: still ask a person; a text generator or a utility with a user-supplied file would be a different kind again.

## 2027-01-01 (Paragraph Press)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `createRequire`, `python3 -m http.server`; no numpy). Exhaustive search over all 2^(n-1) break sets is a cheap exact oracle for an optimiser on small inputs (246,163 sets in 15 s with `Fraction`). Measured DOM boxes (`getBoundingClientRect`) are a real check on layout claims like "the line touches both edges"; remove the style once to see the check fail.
- My first cost function let one huge overfull line beat several loose ones; the hand-checked example exposed it (the optimiser "won" by breaking the column). Look at the odd results of an optimiser before trusting its total.
- A mutant survived because no test case made a rule decide the answer (the double-hyphen penalty in the search). Rare cases needed a search: let the engine propose candidates and the oracle verify them; ties mean a deterministic engine can still pass by luck, so pick cases where it fails without the rule.
- Redundant code shows up as unkillable mutants (two checks guarding the same case, a dead state); delete it. Three survivors remain, each equivalent by reasoning.
- Playwright clicks outside the viewport do nothing: scroll the target into view first. A grid of `1fr` columns needs `minmax(0,1fr)` or a wide child stretches the page on a phone.
- Domain done: optimal line breaking. Score 2.9, Delight 2.5~, Use 2.5~. Next: still ask a person; a shipped real dataset or a generator is still untried.

## 2027-01-02 (Code Coach)
- Same toolchain (Node 22, Python 3.13, Playwright Chromium via `createRequire`, `python3 -m http.server`; no numpy). A written tie-break rule lets an oracle check the exact choice of an "optimal" move, not just its quality. Cache the oracle's cases in a file (`CASES_JSON`) so a mutation run pays for Python once.
- A mutation run over 33 mutants takes many minutes when each run replays whole games; check that every pattern matches exactly once before starting, run it in the background, and write the journal meanwhile.
- My hand-worked count was wrong (13 reply classes for the opening, not 14). Recount with the oracle before writing the assertion.
- `display` on a class overrides the `hidden` attribute; add `[hidden]{display:none!important}`. Playwright cannot fill a full draft: clear it first.
- Domain done: Mastermind with a coach. Score 2.8, Delight 2.5~, Use 2.5~. Next: still ask a person; a shipped real dataset or a text generator is still untried.
