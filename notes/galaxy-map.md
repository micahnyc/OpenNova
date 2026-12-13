# Galaxy map (Free Star Trader)

The galaxy map is one of the game's main features: a small 3D map of the real stars
around the player, carried with their ship. It is where the player plans jumps, sees
where they have been, and later sees how the galaxy around them is divided up. This
note collects the decisions and the ideas for it. The travel model it belongs to is in
`architecture-proposal.md`, under "Travel model".

Decisions are marked with who made them and when. Untested assumptions are marked
**(guess)**.

## Decided

- **Systems** (Micah, 12 Dec 2026): known exoplanet systems within 500 light years of
  the Sun, from the NASA Exoplanet Archive's composite planet table. They are kept in
  `freestartrader/data/exoplanets.csv` (one row per planet) and fetched again with
  `node freestartrader/scripts/exoplanets/fetch-exoplanets.mjs`. That is 2,087 planets
  in 1,461 systems.
- **Free jumping** (Micah, 12 Dec 2026): no lanes. A ship can jump to any system within
  range, at most **25 light years** for now (to be tuned).
- **Reach** (measured 12 Dec 2026): with 25 ly jumps, chains of jumps from Sol reach
  414 systems, out to 170 ly. 691 systems have no other known exoplanet system within
  25 ly, so nothing can reach them yet.

  | Jump range | Reachable from Sol | Farthest reachable |
  |---|---|---|
  | 15 ly | 131 | 79 ly |
  | 20 ly | 220 | 132 ly |
  | 25 ly | 414 | 170 ly |
  | 30 ly | 567 | 211 ly |
  | 50 ly | 958 | 496 ly |

- **The map is in the 3D scene, attached to the ship** (Micah, 12 Dec 2026):
  - A scene graph node, a child of the player's ship, scaled down so the map is a small
    3D model of the stars.
  - A `RenderableStars` node in it shows the systems the ship can travel to, from a star
    file we generate from `exoplanets.csv`.
  - Selecting a star puts a marker node on it, like a search result marker.
  - Nodes for the systems visited, joined by `RenderableNodeLine`s, draw the ship's
    route on the map.

- **Shown like a hologram** (Micah, 12 Dec 2026): the map is off during flight and the
  player toggles it on, for example when plotting a jump.
- **Size** (Micah, 12 Dec 2026): about 100 m across or bigger, several times the length
  of the ship (ships are 15–40 m). Sizes to be tried in play.
- **Revealed by exploring** (Micah, 12 Dec 2026): the map shows only systems within jump
  range (25 ly) of a system the player has visited. More appear as they explore. At the
  start that is the systems within 25 ly of Sol.
- **Galaxy context** (Micah, 12 Dec 2026): local stars only, with an arrow pointing to
  the galactic centre. No zoomed-out Milky Way level.

## What OpenSpace already gives us

Checked by reading OpenSpace's code, not yet tried in the engine:

- `RenderableStars` positions stars through its node's transform, scale included, so a
  scaled node attached to the ship shrinks the whole star field and moves it with the ship.
- When its file setting changes, it loads the new file. So revealing stars can work by
  the backend writing a new star file (under a new name, since OpenSpace caches loaded
  files) and pointing the map's star node at it.
- It reads `.csv` as well as `.speck` star files, so a script of ours can write the star
  file: positions, plus colour and brightness from each star's temperature and size.
- `RenderableNodeLine` draws a line between two scene graph nodes, so each leg of the
  route is two nodes and one line.

## How it is built

First version, 12 Dec 2026 (steps 1 and 2 of the plan: data and the map in OpenSpace).

- `freestartrader/shared/src/galaxy.ts` turns `exoplanets.csv` into star systems with
  positions in light years along the J2000 ecliptic axes, the frame the zones' anchor
  nodes use. It also has jump range (`systemsInRange`) and what the map shows
  (`revealedSystems`). Tests are in `freestartrader/backend/test/galaxy.test.ts`.
- `data/game.json` `galaxy`: `jumpRange` (light years), `mapScale` (metres on the map per
  light year) and `mapStarSize` (metres for a Sun-like star). Tried in OpenSpace on
  12 Dec 2026: at 2 m per light year the map was small in the overhead view; at 4 m per
  light year the starting neighbourhood, 25 ly around Sol, is 200 m across and reads
  well, with Sun-like stars 10 m across. Red dwarfs' colour is capped so OpenSpace's
  colour map doesn't turn them purple.
- Game state keeps `visitedSystems`. Zones have a `system`, "sol" when left out.
- `freestartrader/backend/src/galaxyMap.ts` adds the map's nodes under the ship's node and
  writes the star file to the computer's temporary folder, named by its contents since
  OpenSpace caches files by name. Star colours come from each star's temperature, and
  sizes from its absolute magnitude.
- The map node uses GameEngine's `BodyRotation` with `Body` (the ship) and `Inverse`, which
  undoes the ship's turn every frame, so the map keeps the zone's axes while it moves
  with the ship. Without GameEngine it is turned to match from the backend.
- **M**, or the Galaxy map button in the Navigation panel, opens and closes it. It is not
  in the browser preview yet.

## Things that need care

1. **Scale.** The Milky Way is about 100,000 ly across, and our map covers about 170 ly
   of it. One scale can't show both, so the map shows only the local stars, with an
   arrow to the galactic centre (decided above).
2. **Star size on a small map.** The star renderer sizes each star by its brightness and
   distance from the camera, tuned for real distances. Shrunk to a map a few metres
   across, stars may come out too big or too small. Its size settings can probably
   correct this **(guess)**.
3. **Selecting a star.** OpenSpace can't click individual stars in a star field.
   Selection happens in the game's panel (list, search, nearest in range), or the
   backend works out which star is under the pointer from the camera ray.
4. **Matching the real sky.** OpenSpace keeps star positions in galactic coordinates and
   rotates them to match its sky. Our star file has to use the same convention so the
   map's directions match the real stars around the ship.

## Open questions

- Stars without known planets as stepping stones, to connect the 691 cut-off systems?
- The map's exact size, to be tried in play.

## Later layers

The map is meant to carry more information over time. Each layer is game data drawn
on top of the stars.

- **Faction regions** (idea, Micah, 12 Dec 2026): surfaces around the stars each
  faction controls, so the map shows how the galaxy is divided. In keeping with the
  game's rules, this is background power: factions gain and lose ground through the
  story and the simulation, and the player never conquers or governs territory.
  Possible ways to draw them, untested:
  - Work out each faction's region as a 3D field (for example, influence falling off
    with distance from its stars), turn it into a surface mesh in a script of ours,
    and show it as a model on the map.
  - OpenSpace's volume rendering, showing the field directly as a translucent volume.
- Other possible layers: danger and pirate activity, trade prices or demand, rumours and
  mission locations, routes of other ships.
