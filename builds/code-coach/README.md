# Code Coach

A Mastermind-style code-breaking game that shows, after every guess, how many secret codes are still possible, how well your guess split them, and what the best guess would have been. A second tab works as a helper for a real board game: type in your guesses and the black and white replies, and it lists what is left and suggests the next guess.

**Live:** https://s1lvf1sh.github.io/daily-builds/builds/code-coach/ (serve over http; browsers block ES modules from `file://`)

Codes have 3 or 4 pegs and 4 to 8 colours (colours may repeat). The default is 4 pegs and 6 colours, 1,296 codes. Today's code is the same for everyone (a hash of the date); "New code" gives a random one.

## The coach's rule

Among all codes, choose the guess whose worst reply leaves the fewest possible codes. Break ties by preferring a guess that could itself be the answer, then by the smallest expected number left (sum of squared class sizes), then by the lowest code number. With 4 pegs and 6 colours it opens with A A B B and wins every one of the 1,296 codes in at most 5 guesses (mean 4.454).

## Run and test

```
cd builds/code-coach && python3 -m http.server 8000      # then open http://localhost:8000/
node --test test/engine.test.mjs                          # engine vs. the Python oracle (about 90 s)
NODE_PATH=$(npm root -g) node test/browser.mjs            # drives the page in Chromium
node test/mutate.mjs                                      # breaks the engine 33 ways (30 caught, 3 equivalent), expects the tests to fail
```

## How it is checked

- `test/oracle.py` is an independent Python program (tuples and `Counter`, no shared code). It generates 2,000 feedback pairs, 220 random histories with their remaining codes, the coach's pick and split numbers where at most 120 codes remain, 40 contradictory histories with the rows to blame, and 100 whole games. The engine must match every one exactly.
- The engine also has to win all 1,296 codes in 5 guesses or fewer.
- `test/browser.mjs` drives the real page: the remaining-code count after each guess is compared with a separate Python count, impossible replies are refused, the contradiction finder is read, and a helper-mode game is played to the end with the coach's picks.
- Not checked: how it feels to play, audio (there is none), any browser but Chromium, screen readers beyond labels, and the 4-peg, 8-colour space in the browser (the engine handles it, but the first coach pick takes about a second).
