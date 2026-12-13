# ADR-0003: The UI as a ship's computer in its own window, with panels on the HUD

- **Date:** 2026-12-13
- **Status:** Proposed
- **Deciders:** Project owner
- **Related:** [ADR-0001](0001-hybrid-game-architecture.md),
  [architecture proposal](../architecture-proposal.md) ("How OpenSpace is structured")

## Context

OpenSpace can open several windows, and spread them over the computers of a cluster,
from one window layout file (an SGCT configuration). A window tagged `GUI` shows only
the browser UI. The other windows show the 3D view, with screen-space renderables over
it but no browser UI. A planetarium dome and a tiled wall both work this way.

Until now, Free Star Trader ran in one window, its browser UI drawn over the view. We
want two more ways to run it. In the first, the UI is a ship's computer in a window or
on a monitor of its own, with the view on another. In the second, the view is spread
over a cluster's computers, and the ship's computer is on the master. Some panels, such
as the helm, are worth seeing over the view as well.

## Decision

1. **Window layouts are files**, kept in `common/config/windows`, or anywhere for a
   cluster. `run.ps1 -Windows <name or file>` gives the file to OpenSpace (`--config`)
   and to the game's backend (the `GAMES_WINDOWS` environment variable). Without it,
   the game runs in OpenSpace's single window, as before.
2. **The ship's computer is the whole UI**, in the window tagged `GUI`. Keys work while
   that window has focus. We don't forward keys from the view's windows.
3. **A HUD panel is a page of the UI** (`?panel=<name>`) that shows that one panel and
   sends nothing. The backend shows it over the view as a `ScreenSpaceBrowser`. A "HUD"
   button in each panel's corner puts it there or takes it off. This works only when the
   UI has a window of its own. The choices are kept with the player's settings, not in
   saved games.
4. **The display settings are OpenSpace user properties while it runs**
   (`UserProperties.StarTrader_HudHelm`, ..., `UserProperties.StarTrader_MarkersInView`).
   The backend creates them, fills them from the saved settings, and follows their
   changes. The UI's buttons set them, and so can anything in OpenSpace, such as a key
   binding in the view's window, an operator's console or a script. A cluster's
   computers all have them.
5. **Things that track the scene stay native**, such as station markers. They are
   `GameEngine` renderables, and the player can hide them in the view.
6. **In a cluster, the master is the game.** Only the master starts the backend
   (`openspace.isMaster()` in `game_ui.asset`). The layout's `serveraddress` names the
   master. When that is a network address, the backend also listens on the network, and
   HUD pages load from that address, so every computer shows the same game.

## Consequences

- Panels are written once, in HTML, for the computer and for the HUD alike. They need no
  C++, and have the same look and fonts.
- Each panel on the HUD is a browser of its own, on every computer that draws it. That
  costs memory (a guess: tens of megabytes each), so it suits a handful of panels, not
  dozens.
- HUD panels take no input: they are for looking at.
- HUD positions assume the 80° by 50.5° view of our layouts. Other fields of view, such
  as a dome's, place them off. Moving panels, or placing them by field of view, is
  follow-on work.
- On a cluster, the backend's game socket is open to the cluster's network. So is the
  master's port 4680, which its firewall must allow. Anyone on that network can send the
  game intents. The story editor still answers only on the computer it runs on. A
  cluster's network is normally private; a public one would need more than this.
- **Not yet tried:** whether the panel pages come out see-through in OpenSpace, and any
  cluster at all.

## Alternatives considered

- **Forward keys from every window to the UI** (an OpenSpace patch). Not needed while
  the computer window takes the keys; it can come later if play wants it.
- **Native C++ HUD panels** (`ScreenSpaceRenderable` types in `GameEngine`). These would
  be faster, but every panel would be written twice, in HTML and C++, with a separate
  look. We keep native code for what tracks the scene.
- **One HUD page with all the chosen panels.** This would use a single browser, but a
  page the size of the whole view wastes pixels, and can't place panels one by one.

## References

- `common/config/windows/`, `common/scripts/run.ps1`, `common/backend/src/windows.ts`
- `freestartrader/backend/src/hud.ts`, `freestartrader/ui/src/main.ts` (`hudPanel`)
- OpenSpace: `modules/webbrowser/src/screenspacebrowser.cpp`,
  `src/rendering/renderengine.cpp` (screen-space renderables skip the GUI window),
  `config/gui_projector.json`
