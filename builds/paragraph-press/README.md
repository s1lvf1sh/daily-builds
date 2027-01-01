# Paragraph Press

Paste a paragraph and set it two ways: **filling each line in turn** (what most editors and browsers do) and **choosing every line break at once** (the idea behind TeX's line breaker). Each line is labelled with how far its gaps were stretched or shrunk, both ways get a total score, and a chart shows the score at every column width so you can see where filling in turn falls behind. In "plain text" mode every line is padded with spaces to an exact number of characters, and you can copy or download the result (for a README, an email or a comment block).

Live: https://s1lvf1sh.github.io/daily-builds/builds/paragraph-press/

## Using it

- Blank lines separate paragraphs. Type `|` inside a word to allow a hyphen break there (`extra|ordinary`); a hyphen between letters is always a break. A checkbox turns marked hyphens off; another offers a rough English rule (between two consonants that sit between vowels, so `hap-pen`), which is a heuristic, not a dictionary.
- "Set in" chooses screen serif, screen sans-serif or plain text (columns counted in characters). The chart is clickable: a click sets the width.
- Lower scores are better. A line's demerits are `(10 + badness)²`, where badness is `100 × r³` (r is how far the gaps stretch or shrink relative to what they may), capped at 10,000; a line that cannot fit even fully shrunk is overfull and costs far more; an added hyphen costs 500, two in a row 3,000 more. The last line of a paragraph is never stretched.

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/paragraph-press/
python3 -I test/oracle.py                            # regenerate test/expected.json (about 15 s)
node --test test/engine.test.mjs                     # 16 tests, including the exhaustive-oracle comparison
node test/mutants.mjs                                # 56 engine mutants (about a minute)
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 23 checks in headless Chromium; needs the server above
```

`test/find-dh.mjs` proposes paragraphs for the double-hyphen cases; `oracle.py` re-checks them (`dh_candidates.json` is its output).

## How it is checked

- An independent Python program tries **every possible set of breaks** with exact fractions. On 500 random small paragraphs (246,163 break sets) the engine's best-fit total equals the true minimum, and its first-fit breaks equal the oracle's, written from the plain definition. Another 60 paragraphs test the double-hyphen penalty.
- Hand-worked examples check badness, demerits and one paragraph where the two ways differ (7,344,300 against 656,706.25).
- The plain-text lines are exactly the column wide (except the last line and overfull lines) and the words read back unchanged.
- Headless Chromium drives the page: row text and demerit totals equal the engine, copy and download give the same text, measured boxes show every justified screen line touching both edges of the column, and refused, hostile and 375 px cases behave.
- 53 of 56 engine mutants are caught. The three survivors are equivalent by reasoning: a speed-only cut-off, the order in which equal-cost paths are tried, and a constant added to the start of the search.

## Not checked

Only English-like text with spaces. No real hyphenation dictionary, so the "rough" rule is unchecked against a dictionary. Screen widths come from the browser's own font measuring, which I did not compare with another layout engine. Only Chromium; no Firefox or Safari, no touch device, no screen reader. Not compared with TeX's own output. Nobody else has used it.
