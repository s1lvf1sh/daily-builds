# Bytebeat Bench

A bytebeat instrument: type one line of arithmetic in `t` (the sample number) and hear it. Four knobs (`A` to `D`), variables `a` to `z` that keep their value between samples, byte and float output, a scope, a picture of the first 65,536 samples (256 per row), share links and WAV export.

Live: https://s1lvf1sh.github.io/daily-builds/builds/bytebeat-bench/

## Run

Open `index.html` through any static server (for example `python3 -m http.server`). No build step, no dependencies.

## Rules

Numbers are JavaScript's: doubles, with bitwise operators working on 32-bit integers, so `/` is real division (write `floor(t/3)` for whole-number division). Byte mode keeps the whole part of the answer modulo 256 (128 is silence); float mode clips to -1..1. The formula is parsed by this project's own parser; `eval` and `Function` are never used.

## Test

```
node --test test/engine.test.mjs        # 14 tests
node test/mutate.mjs                    # breaks the engine 45 ways; all should be caught
NODE_PATH=$(npm root -g) node test/browser.mjs   # headless Chromium, 14 checks
```

How it is checked: the oracle is JavaScript itself. Each random formula's text is run through `new Function` and compared with this engine's values (1,500 formulas, 300 values of `t` each), including which texts are errors. The browser test checks the picture against the engine bytes and reads a downloaded WAV with Python's `wave` module.

## Not checked

Nobody has listened to it (the browser has no speaker), and it was not tried in Safari, Firefox or on a phone. Formulas written for C players may sound different because division is not whole-number division here.
