# Palette Doctor

Paste the colours of a chart or a design. Palette Doctor shows how each one looks to someone with red-blind, green-blind or blue-blind vision, lists the pairs that become hard to tell apart, and repairs the palette by moving as few colours as possible, as little as possible. It can also make a new palette of colours that stay apart under all four kinds of vision and against a white or dark background.

Live: https://s1lvf1sh.github.io/daily-builds/builds/palette-doctor/

## Use

- Type or paste hex colours (`#e41a1c`, `#e41`, any separators). The page updates as you type.
- The slider sets the smallest allowed gap (CIEDE2000 units; the default of 10 is my rule of thumb, not a standard).
- **Repair the palette** moves only colours in failing pairs. Tick **keep** to pin a colour. **Undo** goes back.
- **Make a palette** generates n colours against a white or dark background.
- The address carries the palette (`#c=e41a1c,4daf4a&t=10`), so a link shares it.

## Run and test

No build step: open `index.html`.

```
node --test test/engine.test.mjs                                  # 15 tests, about 20 s
NODE_PATH=$(npm root -g) node test/browser.test.mjs               # real Chromium, 20 checks
node test/mutants.mjs                                             # 50 engine mutants, about 25 minutes
node test/gen_cases.mjs && python3 -I test/oracle.py test/cases.json test/expected.json   # rebuild oracle answers
```

## How it is checked

- CIEDE2000 reproduces 17 published test pairs (Sharma, Wu, Dalal 2005) and 400 random Lab pairs against a separate Python implementation (degrees formulation).
- Lab conversion, the three vision simulations, every pair table of 150 random palettes, the energy and result of 30 repairs and the minimum distance of 16 generated palettes are recomputed by `test/oracle.py`. A brute force over every pair of grid colours gives the best possible 2-colour palette; the greedy generator reaches 94.7% of it.
- 20 checks drive the page in headless Chromium.
- Mutation testing breaks the engine 50 ways and requires the tests to fail each time (48 killed; the two survivors are equivalent).

## Limits

The vision model uses the published Machado 2009 matrices, which the Python oracle re-types, so the matrices themselves are **not** independently checked. Partial colour deficiency is not modelled. No person with colour-blindness has used it.
