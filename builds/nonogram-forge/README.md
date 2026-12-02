# Nonogram Forge

A nonogram (picross) player with a daily 10×10, random 5×5, 10×10 and 15×15 puzzles, and a drawing mode that tells you whether your picture is a fair puzzle: how many different pictures share its clues, and whether logic alone solves it. "Fix it for me" flips a few cells to make it unique. Live: https://s1lvf1sh.github.io/daily-builds/builds/nonogram-forge/

- **Run:** serve the folder statically (it uses an ES module), e.g. `python3 -m http.server`.
- **Play:** left click or drag fills, right click or the Tool button crosses, arrow keys move, Space fills, X crosses. Check marks cells the clues rule out; Hint points at a logically forced cell.
- **Share:** the picture is in the URL hash (`#p=` to play, `#d=` to edit).
- **Test:** `node --test test/engine.test.mjs` (13 tests, under a second) and `BASE=http://localhost:8000/ NODE_PATH=$(npm root -g) node test/browser.mjs [screenshot dir]` (headless Chromium, 14 checks). `python3 test/oracle.py test/oracle-cases.json` regenerates the oracle data (about 30 s).

## How it is checked
- `test/oracle.py` shares no code with the engine. It enumerates every grid of 3×3, 4×4, 5×4 and 4×5, groups them by clue pair (the group size is the true number of answers) and brute-forces 3000 line cases. The engine matches on all 2845 compared puzzles and all 3000 lines.
- Generated puzzles (60 over six sizes) are unique and solved by logic alone.
- 23 valid hand-made mutants: 21 caught (one only by timeout), 2 equivalent.
- 14 checks in real headless Chromium with real mouse and keyboard input.

## Limits
Oracle covers grids of at most 20 cells; larger sizes are checked by the engine against its own source picture. Only Chromium; touch not tried on a device; nobody else has played it. Random puzzles are blobs, not pictures.
