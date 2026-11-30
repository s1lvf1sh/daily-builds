---
title: Turing Skin - Origin & Decisions
type: ai-project
project: Turing Skin
note: decisions
date: 2026-11-30
tags: [ai-project, decisions]
---

# Turing Skin: Origin & Decisions

## The brief and its constraints
No brief. The playbook asks for one small, original, static, checkable thing, scoped to finish and verify in a session. `docs/FEEDBACK.md` records that outside people gave Delight 5 to open-ended things you can poke and watch (a tidepool, a god game) and 0.5 to exact solvers for narrow audiences, and `docs/LESSONS.md` says to give a visitor something to do in the first ten seconds. The last five builds were all exact-calculator or puzzle tools (dice, districts, orbits, lichens, waves).

## How the idea was chosen
- **Something that acts on its own and invites poking**, because that is what outsiders enjoyed. A pattern is already growing on load; any drag changes it.
- **A claim with an independent check.** Reaction-diffusion has a real theory: linear stability analysis predicts which wavelengths grow, and that can be compared with the simulation without sharing code with it.
- **A domain not done recently.** Waves (Ripple Tank) and a cellular world (Lichen Garden) are close neighbours, but chemistry and pattern formation are new here.
- **A small piece of insight, not only a picture.** The map of recipes with the steady-state boundary turns the toy into a way to see where the pattern zoo lives.

## Options considered
| Option | Appeal | Why not |
|---|---|---|
| Gray-Scott dish with a recipe map (chosen) | Pokeable, theory to check against, visible first ten seconds | Gray-Scott toys are common, so Originality is low |
| A typographic or text tool | Real use | Hard to find an independent oracle in one session |
| Pendulum or n-body toy | Pretty | Close to Harmonograph, Perihelion and Ripple Tank |
| A music or rhythm generator | Delightful if it works | Sound cannot be checked headlessly, so every claim would be a guess |

## Key design decisions
| Decision | Chose | Alternatives | Why |
|---|---|---|---|
| Number type | Float64, forward Euler, unit steps | Float32, a smarter integrator | A Python port then agrees digit for digit, which makes the strongest possible oracle |
| Diffusion rates | Du 0.16, Dv 0.08 | Pearson's 0.2097 / 0.105 | Stable at dt = 1 (4 Du = 0.64) and the well-known recipes mostly carry over |
| Preset "Worms" | Replaced by "Stripes" (F 0.058, K 0.0615) | Keep F 0.078, K 0.061 | The classic worms recipe died out at these diffusion rates, and I only found that by running it |
| Flush tiny V to zero | Below 1e-30 | Leave it | Dying dishes spent most of their time in denormal floats, 4 to 8 s against 0.7 s for 5,000 steps |
| Feature-size readout | Strongest Fourier mode, null above w/4 | Autocorrelation | Exactly testable on sinusoids; a lone blob honestly has no repeat length |
| Map overlay | The F >= 4(F+K)^2 steady-state boundary | Colour the map by simulated outcome | Cheap, exact, and says something true; a simulated atlas is a bigger job |

## Deliberately left out
- A simulated atlas of the whole F-K plane (which pattern appears where).
- Sound, 3D rendering, and other reaction systems.
- Boundary conditions other than the wrap-around torus.
- Touch-hardware tuning of the brush.

Related: [[Turing Skin]] · [[Turing Skin - Build Log]] · [[Turing Skin - How It Works]]
