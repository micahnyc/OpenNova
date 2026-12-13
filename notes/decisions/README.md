# Architecture decision records

Architecture decision records (ADRs) capture significant decisions and their reasoning.
They supplement the broader [architecture proposal](../architecture-proposal.md); they
do not replace it.

## Records

| ADR | Decision | Status |
| --- | --- | --- |
| [0001 — Hybrid game architecture](0001-hybrid-game-architecture.md) | Separate generic engine capabilities, game rules/state and player-facing UI. | Accepted |
| [0002 — Real astronomical geography](0002-real-astronomical-geography.md) | Use real stars and planets as game geography, with local flight and jumps between locations. | Accepted |
| [0003 — Ship's computer and HUD](0003-separate-computer-and-hud.md) | The UI in a window of its own (or a cluster's master), with chosen panels drawn over the view as screen-space browsers. | Proposed |

## Writing an ADR

1. Create the next sequential file, for example `0003-short-decision-title.md`.
2. Start from [the ADR template](0000-template.md).
3. Use ADRs for decisions with meaningful long-term architectural, technical or project
   consequences—not routine implementation details.
4. Mark a new proposal **Proposed**. Change it to **Accepted** only after the project
   owner confirms the decision.
5. Do not silently rewrite history. If an accepted decision changes, mark the old ADR
   **Superseded** and link the replacement.
6. Update this index when adding a record or changing its status.

An accepted decision does not mean every part of it has been implemented.
