# OpenNova — AI contributor guide

Guidance for any AI tool or person working on OpenNova. The project rules are in
`CLAUDE.md` (it applies whatever tool you use); this file adds how to find your way and
how to work alongside other contributors. Claude Code loads this file through `CLAUDE.md`.

## Where things are

Read only the files and sections a task needs; don't scan the repository.

- `README.md`: overview, building, running, engine setup, assets and licences.
- `notes/roadmap.md`: the main roadmap, with milestones and detailed tasks.
- `notes/decisions/README.md`: architecture decision records (ADRs).
- `notes/dev-log.md`: notable progress and findings.
- `notes/architecture-proposal.md`: design rationale. A proposal and history, not proof
  that a feature exists.
- `notes/openspace-patches.md`: how changes to OpenSpace are carried as patches.
- `freestartrader/README.md`: Free Star Trader and story writing.
- `freelunarbase/CLAUDE.md`, `freelunarbase/NOTES.md`: Free Lunar Base, a separate game
  with its own rules. Don't carry either game's rules or plans over to the other.

Plans, the roadmap, notes and old conversations are context, not proof. Check the code
before relying on them, and say so when they disagree with it.

## Architecture

- OpenSpace and the generic C++ `GameEngine` module: real-time simulation, movement,
  input, cameras, collisions. Nothing game-specific.
- Each game's TypeScript backend: game rules and saved state. Its browser UI: screens and
  HUD, sending the player's intents to the backend.
- `common/`: only what more than one game uses.

See ADR 0001. Don't move game rules into the engine just because it could run them.

## Changes to OpenSpace itself

For a patch in `engine/patches/`, follow OpenSpace's own contributor rules as well as
`notes/openspace-patches.md`:

- Find the exact OpenSpace commit `engine/OpenSpace` is on; its files and conventions may
  differ from upstream `master`.
- Read, at that checkout, `engine/OpenSpace/AGENTS.md`,
  `engine/OpenSpace/.github/AI_CODE_OF_CONDUCT.md` and any nested `AGENTS.md` for the
  files changed, and follow `.editorconfig`, `.clang_tidy`,
  `support/coding/check_style_guide.py` and the neighbouring code. If a file is missing
  there, check the matching upstream revision rather than assuming `master`.
- Match its conventions and tests, and run its style checks when possible. No dead code,
  unused dependencies or speculative abstractions.
- **No AI author or co-author lines in patch commits.** The person submitting the patch
  is its author, must understand every line, and is responsible for licensing and
  correctness.
- One self-contained commit per patch, exported with `git format-patch`.

## Working alongside others

GitHub is the shared record. Chat and local notes don't replace committed docs.

- **Use a feature branch** (for example `docs/...`, `startrader/...`) for every change,
  not `main`, unless the user asks otherwise. Merge to `main` when the work is ready,
  then delete the branch, locally and on GitHub, if it has no commits left beyond `main`
  (only your own or the user's branches).
  A change only to Markdown files (`*.md`) or to `docs/` needs no branch: commit it on
  `main`. The other rules still apply, such as asking before pushing.
- When a task touches shared work (files someone else may be changing, a feature in
  progress, roadmap or decisions), check the branch, `git status` and the recent commits
  for those files first. For a small self-contained task, don't.
- Don't overwrite, discard, wholesale reformat or quietly absorb someone else's changes.
  Never commit to or rewrite another person's branch without asking. If ownership or
  intent is unclear, ask.
- Don't push, open or merge a pull request, release or deploy unless asked.
- Only act on this repository (`Micahnyc/OpenNova`). Don't push to, or open issues, pull
  requests or comments on, any other repository, including OpenSpace and the mac port,
  unless the user asks for that specific action. OpenSpace patches stay as files in
  `engine/patches/` until a person chooses to submit them.
- Update `notes/roadmap.md` when work changes a task's status, scope or priority.
  Add to `notes/dev-log.md` only for progress or findings that will help someone later,
  not routine edits.
- Durable design decisions go in an ADR (`notes/decisions/`). New ones stay **Proposed**
  until the project owner accepts them.
- Use the GitHub issue forms for bugs, feature requests and engineering tasks, after
  searching existing issues. A feature request is not a promise to build it.
- Keep edits to shared docs focused, keep others' entries, and re-read a file before
  updating it if it may have changed meanwhile.

## Working method

1. Confirm the game, feature and outcome. Ask briefly if an important design choice is
   unclear.
2. Read the relevant docs and look at the current code, tests and data before designing.
3. Make the smallest change that fits the existing patterns. No unrelated refactors.
4. Before a broad or hard-to-reverse design change, explain the trade-offs and propose it.
5. Keep docs, tests and data in step with behaviour.
6. Report what changed, what was checked, and what wasn't.

Don't invent APIs, files, commands, status or features: check them in the repository.
For documentation-only changes, check links, paths and commands against the repository,
and don't claim tests ran if they didn't.
