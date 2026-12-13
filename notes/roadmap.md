# OpenNova roadmap

This is the shared, high-level plan for OpenNova. It tracks milestones and meaningful
priorities, not every small task. The code and tests are the authority on what is
implemented; verify them before changing a status here.

For project rules and collaboration, see [`../AGENTS.md`](../AGENTS.md). For technical
design, see [`architecture-proposal.md`](architecture-proposal.md). For the current
implementation and setup, see [`../README.md`](../README.md) and the relevant game's
README.

## Current focus

**Free Star Trader: Milestone 2 — travel between the stars.**

The Free Star Trader README says Milestone 1 is complete and Milestone 2 is next. The
root README still describes Free Star Trader as not started in its layout table; that
description is stale and should be reconciled when the root README is next updated.

## Free Star Trader

### Milestone 1 — one ship, one system, one trade

<badge>Reported complete</badge>

The game's README reports this milestone complete. Its original acceptance slice, as
recorded in [the architecture proposal](architecture-proposal.md#first-milestone-and-next-steps),
was:

- Build a pinned OpenSpace release.
- Provide the generic GameEngine capabilities needed for one flyable body, input, camera
  and the game WebSocket topic.
- Run the Node backend and browser UI.
- Fly one ship in a local zone, dock at a station, buy and sell one commodity, and update
  credits.
- Jump between two local planetary zones and return.
- Save and load the game state.

The milestone's completion status is taken from the game's README, not independently
re-tested as part of creating this roadmap.

### Milestone 2 — travel between the stars

<badge color="info">Next</badge>

**Goal:** extend travel beyond local planetary zones so the player can travel between
real star systems, using OpenSpace's real star and planet data.

Before implementation, turn this goal into a reviewed, testable milestone plan. Confirm
the travel model, system selection/map experience, jump requirements, loading/transition
behavior, persistence, and any required engine or data work against the current code and
the architecture proposal. Do not assume these details are already decided or implemented.

### Later Free Star Trader work

These are ideas or longer-term directions from the architecture proposal, not committed
milestones or promises. Revisit and prioritize them when Milestone 2 is better defined:

- Expand ships, equipment, commodities, stations, factions, missions and original story
  content.
- Develop combat and AI behavior beyond the current prototype.
- Improve the content-authoring workflow and tools.
- Consider spectator or multiplayer features as a separate future milestone.

## Free Lunar Base

<badge color="warning">Needs a current implementation review</badge>

The root README describes Free Lunar Base as a prototype scaffold. The architecture
proposal describes a possible first playable slice: place three module types near a real
lunar landing site, simulate resources such as air and power, show them in the UI, and
save/load the base. That proposal is not proof that this slice is implemented or still the
right priority.

Before adding detailed milestones, review `freelunarbase/CLAUDE.md`,
`freelunarbase/NOTES.md` and the current source. Maintain Free Lunar Base's own
priorities separately from Free Star Trader.

## Shared engine and infrastructure

- Keep the generic C++ `GameEngine` free of game-specific concepts.
- Keep OpenSpace modifications as small, self-contained patches suitable for upstream
  contribution; follow [the OpenSpace patch workflow](openspace-patches.md).
- Keep the OpenSpace and macOS port pins aligned. Treat engine upgrades as deliberate
  compatibility work and test the games on supported build environments.
- Preserve the project's asset licensing, provenance and packaging rules.

## Roadmap maintenance

- Keep this document to major milestones, priorities and meaningful dependencies.
- Use GitHub issues or focused task notes for detailed implementation checklists when
  those are useful; do not turn this file into a giant task dump.
- Change a milestone's status only after checking the relevant code, tests and evidence.
- Record significant decisions in the appropriate design/decision document. Record
  completed work and useful findings in [`dev-log.md`](dev-log.md).
- When priorities change, update the current focus and explain the reason briefly.
- Do not let an AI independently redefine project priorities; ask the project owner when
  the intended direction is unclear.
