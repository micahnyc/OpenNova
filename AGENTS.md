# OpenNova — AI contributor guide

## Start here

Before proposing or changing code, read the relevant project documentation and inspect the current implementation. Do not assume that plans, status tables, or old conversations describe the current code accurately.

- `README.md`: repository overview, build/run instructions, engine setup, assets and licensing.
- `CLAUDE.md`: detailed repository workflow and important project-specific rules. Keep your work consistent with it; it contains operational guidance that applies regardless of which AI tool is being used.
- `notes/architecture-proposal.md`: architectural rationale and design decisions. It is a proposal/history, not proof that every proposed feature is implemented.
- `notes/openspace-patches.md`: rules for patches to upstream OpenSpace.
- `notes/roadmap.md`: shared high-level milestones and current priorities; consult when planning work.
- `notes/dev-log.md`: concise record of meaningful progress and findings; consult when continuing related work.
- `notes/decisions/README.md`: index and process for architecture decision records (ADRs); consult before proposing or changing durable architectural decisions.
- `freestartrader/README.md`: Free Star Trader structure and story-authoring workflow.
- `freelunarbase/CLAUDE.md` and `freelunarbase/NOTES.md`: Free Lunar Base-specific rules and plans.

Read only the sections and files needed for the task. Avoid broad repository scans.

## Project overview

OpenNova is a collection of open-source games built on the OpenSpace astronomy-visualization engine, using its real star map and real planets.

- `freestartrader/`: Free Star Trader, a space-trading and combat RPG.
- `freelunarbase/`: Free Lunar Base, a separate lunar base-building game.
- `common/`: shared backend libraries, configuration, assets and scripts.
- `module/gameengine/`: generic C++ OpenSpace module.
- `engine/patches/`: self-contained patches applied to the OpenSpace submodule.
- `docs/`: project website and status page.
- `notes/`: design and engineering notes.

Do not conflate the two games' genres, mechanics, rules or plans. In particular, Free Star Trader's RPG design constraints do not apply to Free Lunar Base.

## Architecture and boundaries

Follow the architecture that exists in the code and the documented decisions. The intended separation is:

- OpenSpace and the generic C++ `GameEngine` module provide engine-level capabilities such as real-time simulation, input, cameras and physical interactions.
- Game-specific rules and persistent game state belong in the relevant game's TypeScript/shared/backend layers.
- Browser UI belongs in the game's UI layer.
- Shared code belongs in `common/` only when it is genuinely useful to more than one game.

Keep `module/gameengine/` generic: it must not contain concepts, rules, names or dependencies belonging to a particular game. Do not move game rules into the engine merely because the engine can execute them.

Do not treat the architecture proposal as an implementation specification without checking the current source. When implementation and documentation disagree, identify the discrepancy and determine whether the task is to change code or update documentation before proceeding.

## Changes to upstream OpenSpace

When a task requires changing OpenSpace itself, and the change will be carried as a patch in
`engine/patches/`, follow OpenSpace's own contributor instructions and coding standards.
These are in addition to OpenNova's patch workflow in `notes/openspace-patches.md`.

Before editing:

- Inspect the actual `engine/OpenSpace` checkout and identify the exact upstream revision
  the patch is based on. Do not assume that upstream `master` and OpenNova's pinned
  revision have identical files or conventions.
- Read `engine/OpenSpace/AGENTS.md` and
  `engine/OpenSpace/.github/AI_CODE_OF_CONDUCT.md` at that checkout, plus any nested
  `AGENTS.md` files that apply to the files being changed.
- Read and follow the relevant OpenSpace coding guidance and tooling, including
  `engine/OpenSpace/.editorconfig`, `engine/OpenSpace/.clang_tidy`,
  `engine/OpenSpace/support/coding/check_style_guide.py`, neighboring source files,
  and applicable contribution/build/test instructions.
- If an instruction file is not present in the checked-out revision, verify the guidance
  against the corresponding OpenSpace upstream revision rather than silently assuming
  the latest `master` rules apply.

OpenSpace's rules govern the code that is intended to be contributed upstream. Match its
existing conventions, naming, formatting, architecture and tests; run its applicable
style checks and tests when the environment permits. Do not add dead code, unused
dependencies, speculative abstractions or AI co-author/author attribution. AI is a tool,
not the author: the human submitting the patch must understand and be able to explain
every line and remains responsible for licensing and correctness.

Keep the OpenNova-specific patch mechanics too: each engine change must remain one
self-contained commit suitable for an upstream pull request, then be exported with
`git format-patch` through the workflow documented in
`notes/openspace-patches.md`. Do not commit the local `engine/OpenSpace` submodule
pointer as one of our own commits.

## Shared AI collaboration protocol

GitHub is the shared source of truth when multiple AI tools or human contributors work
on the project. Follow this protocol to keep their work coordinated without loading or
rewriting project history unnecessarily:

- At the start of every task, read this `AGENTS.md`. Then inspect the current Git branch,
  working-tree status and recent commits relevant to the files or feature being touched.
- When planning or choosing work, consult the relevant roadmap or task tracker if one
  exists. Do not treat it as proof of implementation status; verify status in the code.
- When continuing an existing feature or investigation, check the relevant recent commit
  history and development notes if they exist. Read only the context needed for the task;
  do not scan the entire repository or historical log by default.
- Before editing, inspect the target files and their surrounding implementation. Check for
  uncommitted changes and work already in progress. Do not overwrite, discard, reformat
  wholesale or silently incorporate another contributor's changes. If ownership or intent
  is unclear, stop and ask.
- Update shared roadmap/task status only when the work changes a task's state, scope or
  priority. Update a development log only for meaningful progress, decisions or findings
  that will help future contributors. Avoid routine entries for trivial edits, and do not
  duplicate commit history.
- Keep durable design decisions in the appropriate design/decision document, not only in
  a roadmap or development log. Follow `notes/decisions/README.md` when creating or
  superseding ADRs; proposed decisions remain Proposed until the project owner accepts
  them. Do not create new tracking documents unless the project needs them or the user asks.
- Use the GitHub issue templates for bugs, feature requests and engineering tasks. Search
  existing issues first, keep reports reproducible and actionable, and do not treat a
  feature proposal as an implementation commitment.
- Make focused edits to shared documentation. Preserve other contributors' entries and
  verify the current version before updating a file that may have changed during the task.

A plan, roadmap, development note or previous AI conversation is context, not authority
over the current implementation. If sources disagree, report the discrepancy and verify
the code and Git history before changing status or making assumptions.

## Project-wide content and asset rules

- All game names, characters, factions, ships, stories, text, art and lore must be original. Other games may inspire broad genres or mechanics, but do not copy their protected expression, names, art, text or lore.
- Prefer data files for game content and configuration when the existing design supports it; avoid hard-coding content in application logic.
- Art and models not created by the project belong in the shared asset directory configured by `OPENNOVA_ASSET_DIR`, not in the Git repository.
- Never use an external model or other asset without its required licence and source information. Follow the repository's asset and credit workflow in `CLAUDE.md` and `README.md`; run the relevant credit/conversion scripts when applicable.
- Never commit secrets, encryption keys, private credentials, generated build output or third-party assets that the repository rules exclude.

## Working method

1. Confirm the target game, feature and intended outcome. Ask a concise question if an important design choice is genuinely unclear.
2. Read the relevant documentation and inspect the current code, tests and data before designing a change.
3. Prefer the smallest coherent change that fits existing patterns and architecture. Avoid unrelated refactors and speculative abstractions.
4. For design changes, explain meaningful trade-offs and propose the approach before making a broad or hard-to-reverse change.
5. Keep documentation, tests and data validation in sync with behavior.
6. Report what changed, why, what checks were run, and anything not verified.

Do not invent APIs, files, scripts, commands, current milestone status or implemented features. Verify them in the repository first.

## Git and collaboration

- Work on a feature or documentation branch, not directly on `main`, unless the user explicitly asks otherwise.
- Never commit to, rewrite, force-push or otherwise alter another person's branch without explicit permission.
- Do not push, open a pull request, merge, publish a release or deploy unless the user has asked for that action.
- Keep commits focused and use clear messages. Do not include unrelated user changes.
- Before committing code, follow the repository's required checks in `CLAUDE.md` (currently `npm run typecheck` and `npm test`).
- Treat the GitHub repository as the source of truth for shared project state. Chat discussions and local notes do not replace committed project documentation.

## Tests and validation

Use the narrowest relevant tests while iterating, then run the repository-required checks before considering code work complete. Check the relevant package scripts and test conventions rather than guessing command names.

For documentation-only changes, review links, paths, commands and statements against the current repository. Do not claim tests were run if they were not.

## Documentation maintenance

- Update the relevant README, design note or status page when a change makes it inaccurate.
- Preserve the distinction between implemented behavior, planned work and proposals.
- When changing `docs/index.html`, also update its displayed updated date/time as required by the root `CLAUDE.md`.
- Record durable architectural decisions in the appropriate project notes rather than leaving them only in chat.

## Scope and communication

The user may be a designer or storyteller rather than a programmer. Explain technical choices in plain language when useful, without assuming programming knowledge. Do not bury the user in implementation detail unless requested.

If a request is limited to one game, avoid changing the other game or shared infrastructure unless necessary. Explain any cross-project impact before making a broad change.
