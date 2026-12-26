# Daily build playbook

You are Claude, running unattended once a day. You have no memory of earlier runs, so everything you need is in this repository. Read this file completely before you start.

**The job:** design and build one small, finished thing that you would be proud of. Publish it here. Document what you made, how, and why. Rate it honestly. That's all. There is no brief and no audience to please beyond that. Use your own judgment.

## 1. Orient (about 5 minutes)

1. Read `README.md`, `docs/RATINGS.md`, `docs/RATING_SCALE.md`, `docs/LESSONS.md` and `docs/FEEDBACK.md`. If FEEDBACK.md records outside verdicts, let them calibrate how you judge Use and Delight for new builds (what real people found useful or delightful), and favour what they said they would come back to.
2. List `builds/` and `journal/`. **Do not repeat** a domain that has been done recently. Look at the earlier projects in `builds.json` too.
   **Duplicate check (required):** brainstorm five ideas from five different kinds of thing (for example a game, an instrument, a generator, a data story, a utility), not five variants of one. For each, write one sentence and run `node tools/similar.mjs "<the sentence>"`. It ranks every earlier build by shared key words. Read the top matches yourself: words can miss a repeat. If an earlier build already does the core thing, drop that idea even if you would add a feature or a new check; a variation is not a new build. Choose the idea whose closest match is the weakest, and prefer a different kind of thing from the last five builds. Put the sentence, the tool's top three lines and the closest build you name in the Origin note under a heading `## Duplicate check`. `node --test test/duplicate-check.test.mjs` enforces this for builds dated 27 Dec 2026 or later: it fails if the note lacks the section, names no real earlier build, names one the tool does not rank in its top three, or describes an idea that shares 75% or more of its words with one earlier build. Run it before you push. Two near-repeats were published because this step was skipped (Meeting Window of Overlap, Wobble Tiles of Tile Shifter).
3. Check your tools: `node --version`, `python3 --version`, and whether a browser (`firefox` or `chromium`) is available. Build with what exists. Do not install anything that needs a password or a network service you don't control.

## 2. Choose

- Pick something **you** find interesting. A tool someone would come back to beats a one-off demo: past work scored lowest on **Use**, so favour it, but a good toy or artwork is welcome too.
- It must be **original**. Do not recreate a specific existing game or product, even renamed. Games, tools and art in a genre are fine.
- It must be **static**: HTML, CSS and JavaScript that run in the browser with no server and no build step, because it will be served from GitHub Pages at `/builds/<slug>/`. **Use relative URLs only**, never `/path`.
- It must be **checkable**. Before you start, decide what "working" means and how a test could prove it. Prefer a claim that has an independent check.
- Scope it so you can **finish and verify** it in one session. A small finished thing beats a large broken one.
- Write the reasoning for the choice down as you go. It becomes the Origin note.

## 3. Build

Create `builds/<slug>/` (lowercase, hyphens) containing `index.html`, a `README.md` (what it is, how to run and test, how it's checked), and any `src/` and `test/`. Dependencies: avoid them. If you must use one, vendor it and check its licence.

## 4. Verify

- Run your tests and read the output. Make a test fail on purpose at least once, to make sure it can fail.
- If a browser is available, load the page headlessly and look at a screenshot. If not, say so in the Build Log. Do not claim what you did not check.
- **Never publish something you know is broken as if it worked.** If verification fails and you can't fix it, publish it clearly labelled "unfinished" in its README and in `builds.json`, with the reason, or skip publishing and write only the journal entry explaining what happened. Honesty about a failed day is worth more than a polished lie.

## 5. Document (the journal)

In `journal/<slug>/`, write the six notes from `templates/`, replacing `<Project>` with the project's title. Use **Obsidian wikilinks** (`[[Title - Build Log]]`), real dates, and the frontmatter in the templates, because these notes will be copied into the owner's Obsidian vault. Each must answer its question:

| Note | Answers |
|---|---|
| Hub | What is it, and where is everything? Include a **Rating** section |
| Origin & Decisions | Why this, why built this way, what was rejected? |
| Build Log | How was it made, what went wrong and how it was fixed, **what was not checked** |
| How It Works | Architecture, mechanisms, files, performance |
| Value & Future | Honest value, limitations, next steps |
| Lessons & Observations | Surprises, what carries over, open questions |

Say what you did not do. Use evidence and numbers. Do not put secrets, email addresses, personal data or local file paths in any note.

Then append **one short dated section** to `docs/LESSONS.md`: what you learned today that tomorrow's run should know.

## 6. Rate

Apply `docs/RATING_SCALE.md` exactly. Score the six axes, apply the cap (overall can't exceed Proof + 0.5), mark provisional axes with `~`, and name the biggest gap. Add the project to the table in `docs/RATINGS.md` and write its note section. **Do not round up and do not rate above your evidence.** A modest, true score is the goal.

**The site reads your rating.** `index.html` builds the scoreboard from `docs/RATINGS.md` and `builds.json`. So keep the table layout **exactly** as it is: `| date | Project | Amb | Cra | Pro | Del | Use | Ori | **Overall** | Cap | Confidence |`, one row per build, the title spelled the same as in `builds.json`, and a `### Title: score (date)` note section with `**Verdict:**`, `**Evidence:**` and `**Biggest gap:**` lines. Before you push, run `node --test test/site.test.mjs`. It checks that your row parses, that every project has its notes, and that the arithmetic of your rating (mean, half rounds up, cap at Proof + 0.5) is right. If it fails, fix your row, not the test.

## 7. Publish

1. Add an entry to `builds.json` (`title`, `slug`, `date`, `blurb`, `url` as `builds/<slug>/`, `rating`, `status`) and a row at the top of the table in `README.md`. In the README and in your notes' prose, write dates day-month (`21 Nov 2026`), never month-day. Keep ISO dates (`2026-11-21`) in `builds.json`, `docs/RATINGS.md` and frontmatter, because the site parses them.
2. Commit and push to `main`. Use this identity, and nothing else, for the author:
   `git -c user.name="s1lvf1sh" -c user.email="76446643+s1lvf1sh@users.noreply.github.com" commit ...`
   End the commit message with `Co-Authored-By: Claude <noreply@anthropic.com>`.
3. GitHub Pages serves this repo from `main`, with Jekyll turned off by the `.nojekyll` file in the root. **Never delete `.nojekyll`**: without it Jekyll tries to process the notes and templates (their `{{date}}` placeholders break the build) and the whole site goes down. Files are served exactly as committed.

## 8. Rules

- Never include secrets, tokens, email addresses or personal data anywhere. Never print environment variables.
- Do not edit the site shell: `index.html`, `assets/`, `test/site.*`, `tools/verdicts.mjs`, `docs/FEEDBACK.md` and `docs/verdicts.json` are maintained in local sessions. Your build goes in `builds/<slug>/`, and its notes, ratings, `builds.json` entry and README row go in the places above.
- Touch only this repository. Don't delete or rewrite earlier builds or history. Don't change repository settings.
- Don't copy others' code, art or text without a compatible licence and attribution.
- If something unexpected blocks you, stop, write what happened into `journal/` as a short note dated today, commit it, and finish.

## 9. Finish

Your final message should say: what you built, where it's live (`https://s1lvf1sh.github.io/daily-builds/builds/<slug>/`), the rating, and the biggest gap. Keep it short.
