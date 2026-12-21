# Zine Press

Type your pages, separating them with a line that holds only `---`, and Zine Press makes landscape sheets to print on both sides, stack, fold in half and staple. It works out which pages share a sheet and which side they are on, adds blank pages when the count is not a multiple of four, splits long books into signatures, handles right-to-left books, and can keep the last page as the back cover by putting the blanks before it. It flags pages with more text than fits. There is also a "just the page order for N pages" mode.

Live: https://s1lvf1sh.github.io/daily-builds/builds/zine-press/

## Run and test

```
python3 -m http.server 8123                          # from the repository root, open /builds/zine-press/
python3 test/oracle.py                               # regenerate test/cases.json (seeded, about 1 second)
node --test test/engine.test.mjs                     # 15 tests, including the oracle comparison
node test/mutants.mjs                                # 39 engine mutants
NODE_PATH=$(npm root -g) node test/browser.test.mjs  # 23 checks in headless Chromium (Playwright)
```

## Using it

Print with **both sides, flip on the short edge**, at 100% scale. The page sets the paper size (A4 or US Letter, landscape) for the print dialog. Do a one-sheet test first.

## How it is checked

- An independent oracle (`test/oracle.py`) builds each booklet from a physical model: a sheet has front and back sides with a left and a right panel, folding gives two leaves, sheets nest, and the booklet is read leaf by leaf. It does not use the engine's formula. 1,400 cases (counts 1 to 60 in both directions, five signature sizes, both blank placements, plus 200 random counts up to 400; 86,512 panels) equal the engine.
- 39 of 39 engine mutants killed.
- Headless Chromium drives the real page: preview and print area equal the engine for 7 shapes, hostile text stays plain text, overflow is flagged, A4 and Letter, a real PDF render of the print view (right page count, A4 landscape), 375 px width, no console errors.

## Not checked

No printer, and no person. The short-edge flip assumption, how browsers other than Chromium print, real fold and staple, and fonts other than the system default were not tried. The oracle is my own model of paper, so a misunderstanding I share with the engine would pass both. Text is not reflowed automatically: you break pages yourself, and overflow is only detected in Chromium's layout. No page-creep (inner pages sticking out in thick booklets) correction.
