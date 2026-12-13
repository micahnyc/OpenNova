# Free games on OpenSpace

Two open-source games built on the OpenSpace astrovisualization engine: Free Star Trader
(`freestartrader/`, space trading and missions) and Free Lunar Base (`freelunarbase/`).
`README.md` has the layout, `notes/roadmap.md` the roadmap and tasks, and
`notes/architecture-proposal.md` the design decisions.

@AGENTS.md

Some people here write stories and game design rather than code. Find out which kind of
help is wanted, and explain things without assuming programming knowledge.

## Setting up to write stories

When someone wants to write missions or events, or see the game without OpenSpace, do the
setup for them. It needs only Git and Node.js 20 or newer, on Windows, macOS or Linux. It
does **not** need OpenSpace, its submodule, Visual Studio, CMake or vcpkg, so skip those.

1. Check `node --version`. If Node is missing or older than 20, help them install the
   current LTS from https://nodejs.org.
2. Be on an up-to-date `main`, or a branch made from it. Older branches may not have the
   story editor. Don't discard uncommitted work to get there.
3. Run `npm install` in the repository root. Repeat it after pulling changes.
4. Run `npm run dev:startrader` in the background. It keeps running and prints two links:
   - Story editor: http://localhost:7720/freestartrader/editor.html
   - The game in a browser: http://localhost:7720/freestartrader/preview.html
5. Open both. Suggest the "Thirsty Highlands" example first, then "New mission".

If it stops with `EADDRINUSE`, port 7720 is taken, often by another copy of the game. Use
that copy, or build once with `npm run build` and run
`npm run start -w freestartrader/backend -- --http-port 7721 --local`, changing the port
in the links to match.

Ports 4680–4682 and 4690 belong to OpenSpace (its web GUI, servers and GUI dev server).
Only OpenSpace's own launch of the game uses 4680, and it passes that port itself. Don't
give standalone dev servers any of those numbers.

The editor only works on the computer it runs on. Restart the command after changing
code or the files directly in `freestartrader/data/`. Saving a story in the editor needs
no restart.

## Writing stories

- `freestartrader/README.md` is the guide to steps, goals, flags and the editor.
- Each story is one file in `freestartrader/data/stories/`, named by its `id`. The format
  is defined in `freestartrader/shared/src/story.ts`. Don't change the `id` of a story
  that has been shared: saved games refer to it.
- Prefer the editor. If you write or edit a story file directly, check it with
  `npm test -w freestartrader/backend`, which reports problems in every story.
- Only use stations, zones, commodities, races and factions that exist in
  `freestartrader/data/`. If a story needs something the game can't do yet, say so and
  suggest the nearest thing that works.
- To share stories, commit the files on a branch and push it. Ask before pushing.

## Rules for everyone

- All names, characters, factions, ships and story are original. Other games can inspire
  roles and mechanics, but don't use their names, text, art or lore.
- Free Star Trader is an RPG, not a 4X game. The player is one character with a ship, growing through
  skills, gear, reputation, faction standing and story. No colonies, settlements,
  populations, empires, conquest, tribute or governing. A player's base is a personal home,
  like a house in Skyrim: somewhere to keep things and come back to, not something to grow
  or manage. Factions can gain and lose power in the background, but the player doesn't
  run it.
  None of this applies to Free Lunar Base, a base-building game with its own rules, notes
  and to-do list: see `freelunarbase/CLAUDE.md` and `freelunarbase/NOTES.md`.
- Content is data (`data/*.json`), not code, wherever possible.
- Models and other art we didn't make live in the shared folder (`OPENNOVA_ASSET_DIR`),
  never in git, and each needs its licence info (`info/licence.txt` or `credits.txt`,
  and `info/url.txt`) before it is converted or used. After using one, run
  `npm run credits`. See "Models and other art" in `README.md`.
- `module/gameengine/` is generic C++: nothing in it may know about a particular game.
- Changes to OpenSpace itself are patch files in `engine/patches`, one self-contained
  commit each that could become a pull request to OpenSpace. Never commit the
  `engine/OpenSpace` pointer to one of our own commits. See `notes/openspace-patches.md`.
  Patch commits carry no AI co-author line (OpenSpace's AI code of conduct).
- Never commit to or rewrite another person's branch without asking them.
- Whenever you change `docs/index.html` (the status page), also set its "updated" line
  near the top to the current date and time in Eastern time (as `date` gives it), in
  the same commit. `npm test` checks this (`common/backend/test/statuspage.test.ts`).
  On Windows, Git Bash doesn't know time zone names, so `TZ=America/New_York date`
  quietly gives GMT. Use PowerShell instead:
  `[TimeZoneInfo]::ConvertTimeBySystemTimeZoneId([DateTime]::UtcNow, 'Eastern Standard Time')`.
- `notes/roadmap.md` is the main roadmap; the status page's "To build" is a summary of
  it. When a milestone's status or the current focus changes, update both together.
- Before committing code, run `npm run typecheck` and `npm test`.

## Keeping token use down

- Never search, list or measure inside `engine/OpenSpace`, `engine/openspace-mac-port`,
  `node_modules/`, `build/` or `dist/` unless the task is engine work. They are huge, and
  even `du` on them is slow. Our own code is about 170 files: search with
  `git ls-files` or Grep scoped to `freestartrader/`, `freelunarbase/`, `common/` or
  `module/`.
- Don't read binary or generated files: `*.glb`, `*.blend`, images, `*.dmp` crash dumps,
  `package-lock.json`.
- `notes/architecture-proposal.md` is long (about 11k tokens). Grep its `##` headings and
  read only the section needed. `docs/index.html` (the status page) is about 6k tokens, so
  edit it in place rather than rereading it whole.
- For story work, read `freestartrader/README.md` and `freestartrader/shared/src/story.ts`
  first. They are usually enough, without exploring the backend.
- Run long commands like `npm test` and builds with quiet output, or filter to the
  failures, rather than pasting full logs.

Building OpenSpace itself is only needed for engine work, and is slow the first time. On
Windows use `common/scripts/build.ps1`; on Apple silicon Macs `common/scripts/build-mac.sh`,
which uses the unofficial mac port in `engine/openspace-mac-port`. `engine/OpenSpace` stays
on the OpenSpace commit the mac port pins: move both with
`common/scripts/repin-mac-port.sh`, never one alone. See `README.md`.
