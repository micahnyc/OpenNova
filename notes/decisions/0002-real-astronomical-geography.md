# ADR-0002: Use real astronomical geography

- **Date:** 2026-12-11
- **Status:** Accepted
- **Deciders:** Project owner
- **Related:** [Architecture proposal](../architecture-proposal.md)

## Context

OpenNova is built on OpenSpace, which provides astronomical data and visualization.
The project needs a coherent geography shared by its games while retaining the ability
to define original gameplay, locations and stories.

## Decision

Use the real stars and planets represented by OpenSpace as the underlying game
geography. In Free Star Trader, systems correspond to real stars and destinations
include real planets. The intended travel model distinguishes local free flight around
a planet or station from jumps between planets or star systems.

This decision concerns the underlying geography and broad travel model. It does not
settle every gameplay detail of navigation, jump costs, restrictions, route planning or
transition presentation.

## Consequences

- Game locations can be grounded in real astronomical data rather than an invented
  coordinate map.
- The project must work with the identifiers, coverage, precision and limitations of
  OpenSpace's astronomical datasets.
- Game-specific names, stations, factions, missions and stories remain original content
  layered onto that geography.
- Local flight and inter-location travel are distinct gameplay modes and need clear
  transitions and persistence behavior.
- Design details not covered by this ADR remain open for later decisions.

## Alternatives considered

- **Entirely fictional star map:** gives complete control over geography but discards
  the real astronomical foundation that distinguishes OpenNova.
- **Realistic continuous flight between all stars:** preserves physical continuity but
  is not the intended gameplay scale or travel model in the architecture proposal.

## References

- [Architecture proposal — Summary and recommendation](../architecture-proposal.md#summary-and-recommendation)
- [Architecture proposal — Travel model: local flight plus jumps](../architecture-proposal.md#travel-model-local-flight-plus-jumps)
