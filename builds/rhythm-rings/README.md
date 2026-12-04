# Rhythm Rings

Concentric rings of steps. Each ring spreads its hits as evenly as possible (a Euclidean rhythm, by Bjorklund's algorithm). Press play, click dots to edit, stack up to six rings of different lengths, and export MIDI or WAV. Live: https://s1lvf1sh.github.io/daily-builds/builds/rhythm-rings/

- **Same bar**: every ring divides one bar (3 against 4 against 5).
- **Same pulse**: every ring steps at the same speed, so rings of 3, 5 and 8 steps drift in and out of phase and repeat after 120 steps.
- The link (the `#` part) holds the whole rhythm. Space plays and stops.

## Run and test

```
python3 -m http.server 8123          # from the repository root
node --test test/engine.test.mjs                               # 16 unit tests
node test/make-cases.mjs && python3 test/oracle.py test/cases.json   # independent oracle
BASE=http://localhost:8123/builds/rhythm-rings/ NODE_PATH=$(npm root -g) node test/browser.mjs [shotdir]
SCRATCH=<dir> python3 test/mutants.py                          # 21 mutants
```

## How it is checked

- Oracle (Python, standard library): all 152 Euclidean rhythms with up to 16 steps match a brute-force search for the maximally even necklace (maximise the sum of pairwise chord lengths); 40 MIDI files are parsed byte by byte and their note times recomputed with exact fractions; 3 WAV files are decoded and onsets found (max timing error under 1 ms).
- Browser (headless Chromium): 23 checks, including that the downloaded MIDI is byte-identical to the engine output for the on-page state.
- 19 of 21 mutants caught. Survivors: note-off ordering at equal ticks and WAV output scale.

## Not checked

Nobody has listened to it. Audio is checked as numbers (onsets, headers), not by ear; the synthesised drum sounds are simple. Real Web Audio output in a browser with sound, other browsers, and importing the MIDI into a DAW were not tried. Rhythm names were typed from memory.
