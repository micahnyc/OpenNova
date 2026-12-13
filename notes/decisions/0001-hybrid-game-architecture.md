# ADR-0001: Use a hybrid game architecture

- **Date:** 2026-12-11
- **Status:** Accepted
- **Deciders:** Project owner
- **Related:** [Architecture proposal](../architecture-proposal.md)

## Context

OpenNova needs OpenSpace's real-time simulation and rendering capabilities, while also
needing game-specific rules, persistent state and an interface that can be developed
quickly. Putting all game logic in C++ would couple game rules to the engine. Putting
per-frame movement and input in a web application would make responsive control depend
on communication round trips.

OpenNova also contains more than one game, so reusable engine capabilities must not
become coupled to an individual game's rules or vocabulary.

## Decision

Use a hybrid architecture with three responsibilities:

- **OpenSpace and the generic C++ `GameEngine` module:** real-time simulation, movement,
  input, cameras, collisions and other engine-level capabilities. The module remains
  game-agnostic.
- **TypeScript Node backend:** authoritative game rules and persistent game state,
  including economy, missions, saves and game-specific decisions.
- **TypeScript web frontend:** player-facing screens and HUD, rendering state and sending
  player intents to the backend.

Shared TypeScript types define contracts between the backend, frontend and engine
protocol. The frontend sends game actions to the backend; it does not own game rules.

## Consequences

- Time-critical movement and input can run in the engine without waiting for network
  round trips.
- Game rules and content can be developed in TypeScript and remain separate from the
  generic engine module.
- The same engine module can support multiple OpenNova games.
- The project must maintain and test a clear protocol between the backend and engine,
  as well as shared contracts used by the frontend.
- The implementation spans C++ and TypeScript, so contributors must respect the
  responsibility boundaries and validate both sides of an interface change.

This ADR records the architectural decision; it does not assert that every capability
listed in the architecture proposal is already implemented.

## Alternatives considered

- **Standalone web/Electron client:** simpler engine integration, but separates the game
  from OpenSpace's in-window experience and leaves real-time control dependent on socket
  communication.
- **Web UI with all game logic and motion in JavaScript:** faster to prototype, but
  per-frame control would depend on calls across the engine interface.
- **Native C++ UI and game rules:** tightly integrated with the engine, but makes game
  rules and UI iteration slower and couples game-specific logic to C++.

## References

- [Architecture proposal — Summary and recommendation](../architecture-proposal.md#summary-and-recommendation)
- [Architecture proposal — UI layer options](../architecture-proposal.md#ui-layer-options)
- [Architecture proposal — Where game logic and state live](../architecture-proposal.md#where-game-logic-and-state-live)
