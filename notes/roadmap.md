# OpenNova roadmap

The main development roadmap: milestones and their tasks, in as much detail as is
useful. The [status page](https://micahnyc.github.io/OpenNova/) (`docs/index.html`)
shows a summary of it for players and visitors. The code and tests are the authority on
what is built: check them before changing a status here.

Statuses: **Done**, **In progress**, **Next**, **Later**. Tasks are checklists:
`[x]` built, `[~]` in progress, `[ ]` to do.

Free Lunar Base keeps its own to-do list in
[`../freelunarbase/NOTES.md`](../freelunarbase/NOTES.md), with a summary
[below](#free-lunar-base).

## Current focus

**Free Star Trader, Milestone 2: travel between the stars.** The maps, jumps between
stars and other systems' zones run in OpenSpace but aren't finished (12 Dec 2026).

## Free Star Trader

### Milestone 1: one ship, one system, one trade

**Status:** Done (12 Dec 2026)

- [x] Build a pinned OpenSpace with the generic `GameEngine` module: one flyable ship,
  keyboard input, chase camera, the game's WebSocket topic.
- [x] Node backend and browser UI.
- [x] Fly the courier around Earth, dock at Meridian Station, buy and sell water, and
  see credits and cargo change.
- [x] Jump between Earth orbit and lunar orbit (Highland Depot) and back.
- [x] Save and load.

### Milestone 2: travel between the stars

**Status:** In progress

**Goal:** travel between real star systems, using OpenSpace's real stars and the known
exoplanets, as well as between zones within a system.

- [~] Two maps beside the ship, to its right on screen. `M` cycles the system map, the
  galaxy map and neither. The galaxy map shows the star systems within jump range (20
  light years) of where the player has been: known exoplanet systems and, with
  OpenSpace, the other stars in its catalogue within 500 light years of the Sun; the
  system map is a small model of the current
  system with planets moving on their orbits.
- [~] Picking a destination: the Navigation panel lists the places on the map showing,
  `[` and `]` step through them, and the pick gets a marker. `J` or the panel's button
  jumps there.
- [~] Jumps between real stars, behind a white flash, and to their planets. Arrival is in
  deep space near the star; each planet with a known orbit is a zone. The current system
  sits at the scene's origin and the Sun and star field shift instead.
  - [ ] Check the white flash on screen in OpenSpace.
- [ ] Our own jump camera in `GameEngine`, so the planet left behind shrinks and the next
  one grows ahead. OpenSpace's camera paths can't aim the shot that way.
- [ ] Go-to routes: several jumps to a star beyond range, drawn on the map.
- [ ] Exoplanet zones with generated surfaces.

### Menus and screens

**Status:** In progress, alongside Milestone 2. Plan: `notes/freestartrader-main-menu.md`.

- [~] A main menu as the first screen: New Game, Load Game, Options and Quit Game, with
  Credits as a smaller link. Runs in the browser preview; not yet tried in OpenSpace.
- [~] New Game opens a prologue (the story so far, with artwork), then the race picker.
- [~] Load Game lists the saved games, with a message when there are none.
- [~] Options: the window layout to start with next time (full screen, a window, two
  monitors, two windows), restart to apply, and the station markers. Tried in OpenSpace
  on 13 Dec 2026; the Options screen itself hasn't been looked at there.
- [~] The ship's computer: with `-Windows two-monitors` or `two-windows`, the UI gets a
  window of its own, and each panel's "HUD" button shows it over the view too. HUD and
  marker settings are OpenSpace user properties. Tried with two windows on 13 Dec 2026;
  not yet on two monitors or a cluster. See ADR 0003.
- [~] Quit Game closes OpenSpace: the backend calls `openspace.toggleShutdown(0)` (the
  page has no `openspace` object of its own). Closed OpenSpace when tried on 13 Dec 2026;
  the browser preview says it can't quit there.
- [x] UI artwork from the shared folder: originals in `<game>/ui-source/`, small WebP
  copies made by `npm run ui-images` (13 Dec 2026). See `notes/freestartrader-ui-assets.md`.

### Milestone 3: fighting

**Status:** Next

- [ ] Guns, lasers and missiles; hits and collisions.
- [ ] AI pilots (pirates, traders, patrols) defined in data.

### Milestone 4: economy, ships and factions

**Status:** Later

- [ ] More commodities, with prices that differ by station.
- [ ] Shipyard and outfitter; more hulls, from shuttles (15–40 m) to freighters (100 m+).
- [ ] More missions, and faction standing that changes how the player is treated.
- [ ] The other nine races, which need weapons, hulls, research or fuel to exist first.

### Milestone 5: your character and story

**Status:** Later

- [ ] Skill tree, backgrounds and the varied starts.
- [ ] A home base: a personal place to keep things and come back to, not something to
  grow or manage.
- [ ] Faction story arcs, signature weapons and betrayal.

### Later

- [ ] The targeting-computer outfit and its levels.
- [ ] Spectator mode, then multiplayer.
- [ ] Fix an engine crash: OpenSpace can crash if a model is removed while it is still
  loading, for example when a saved game is loaded twice in quick succession.

## Free Lunar Base

**Status:** Prototype scaffold. Its rules, plans and detailed to-do list are in
[`../freelunarbase/CLAUDE.md`](../freelunarbase/CLAUDE.md) and
[`../freelunarbase/NOTES.md`](../freelunarbase/NOTES.md); summarise its milestones here
when they are set.

## Shared engine and infrastructure

- Keep the generic C++ `GameEngine` free of game-specific concepts.
- Keep OpenSpace changes as small, self-contained patches suitable for upstream; follow
  [the OpenSpace patch workflow](openspace-patches.md).
- Keep the OpenSpace and macOS port pins aligned; treat engine upgrades as deliberate
  compatibility work.

## Keeping this roadmap

- Add tasks here in whatever detail helps, under the milestone they belong to. Use
  GitHub issues for bugs and for discussion of a single task, and link them here.
- Tick a task or change a status only after checking the code, tests or the running game.
- When a milestone's status or the current focus changes, update the "To build" summary
  on the status page (`docs/index.html`) in the same commit, with its "updated" time.
- Record durable decisions in [`decisions/`](decisions/README.md), and notable progress
  or findings in [`dev-log.md`](dev-log.md).
- The project owner sets priorities. Ask when the intended direction is unclear.
