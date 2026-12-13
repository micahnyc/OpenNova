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
- **Stars without known planets** (Micah, 13 Dec 2026): with OpenSpace, every other
  star in OpenSpace's star catalogue within 500 light years is a system too, with only
  a deep-space zone: 38,287 more, so 39,749 in all. The limit is `galaxy.catalogueDistance` in `data/game.json`. The catalogue is the
  AMNH Digital Universe atlas, whose licence doesn't let us ship an extract, so the
  backend reads OpenSpace's downloaded copy when it first connects
  (`freestartrader/backend/src/starCatalogue.ts`). The browser preview, which has no
  OpenSpace, has only the planet systems.
- **Free jumping** (Micah, 12 Dec 2026): no lanes. A ship can jump to any system within
  range, at most **20 light years** for now (Micah, 13 Dec 2026, down from 25 once the
  catalogue stars were in; 10 was tried and left too few systems within reach).
- **Reach** (measured 13 Dec 2026, with the catalogue stars): how many systems chains of
  jumps from Sol reach. At 20 ly, 67 systems are one jump from Sol. At 10 ly only five
  are: Proxima Centauri, Rigil Kentaurus, Barnard's Star, Sirius and GJ 729. Reach
  changes fast around 10 ly: the catalogue lacks many faint red dwarfs, so the stars
  are sparser than the real sky.
  Without the catalogue stars (12 Dec), 25 ly jumps reached only 414 systems, out to
  170 ly.

  | Jump range | Reachable from Sol | With planets | Farthest reachable |
  |---|---|---|---|
  | 8 ly | 118 | 43 | 54 ly |
  | 10 ly | 1,077 | 195 | 159 ly |
  | 12 ly | 3,784 | 420 | 205 ly |
  | 15 ly | 9,444 | 720 | 299 ly |
  | 20 ly | 23,191 | 1,107 | 500 ly |
  | 25 ly | 33,524 | 1,354 | 500 ly |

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
- **Galaxy context** (Micah, 12 Dec 2026): local stars only. No zoomed-out Milky Way
  level. An arrow to the galactic centre was tried and taken out the same day.

- **The current system sits at the origin** (Micah, 12 Dec 2026): at a star's real
  distance (10¹⁷ m and more) OpenSpace's double-precision positions are only good to
  tens of metres or worse, too coarse to fly a 20 m ship. So the system the ship is in is
  always at the scene's origin, and the rest of the galaxy moves instead: the Sol system
  and OpenSpace's star field shift by minus that system's position, so the sky looks as
  it would from there. (First idea: park the other systems at the Milky Way's centre;
  moving them to their true places costs nothing more and keeps the sky right.)
- **Arriving in deep space** (Micah, 12 Dec 2026): a system with no station of its own in
  `game.json` is arrived at in deep space near its star, with nothing to dock at.
  Jumping to a system with stations, such as Sol, arrives at its first station. Systems
  don't get a station each.
- **Only what's needed is in the scene** (Micah, 12 Dec 2026): for another system, its
  star and the arrival point; a planet only once the ship jumps to it (it stays until the
  ship leaves the system). Nothing for the other 1,460 systems. The exoplanets module's
  `addExoplanetSystem` was the model, but we copy only the parts we want (star, glare,
  planet on its Kepler orbit), from our own data, without its habitable zones or orbit
  uncertainty discs.
- **Two maps** (Micah, 12 Dec 2026): a system map, a small model of the system the ship
  is in with its planets on their orbits and their trails, for jumps within the system;
  and the galaxy map, for jumps to other stars. **M** cycles: system map, galaxy map,
  neither. Both sit to the right of the ship on screen, not round it.
- **Picking** (Micah, 12 Dec 2026): from the list for the map showing in the Navigation
  panel, or with **[** and **]**; **J** jumps to the pick. The pick gets a marker on the map.
- **Flash transition** (Micah, 12 Dec 2026): a jump to another star flashes the screen
  white; under it the old system is taken down and the new one set up. If systems ever
  take long to load (models, generated surfaces), preload them at startup, or show a
  loading screen.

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
- `freestartrader/backend/src/starCatalogue.ts` reads OpenSpace's star catalogue (the
  SPECK file of the `Stars` node) on the first scene sync. It finds each planet system's
  star in it, by Hipparcos number where the exoplanet table gives one, else by direction
  and distance (allowing more angle for nearby stars, which move fast across the sky).
  It adds the remaining stars within `catalogueDistance` as systems. Their names are
  the catalogue's proper name, else the Gliese, HD or Hipparcos number. Their
  temperature comes from the colour index, by the formula OpenSpace's star shader uses,
  and their radius from luminosity and temperature, so they are drawn like the planet
  systems' stars. Every system then knows its catalogue entry, which is what
  `StarFade` hides on arrival. Many faint red dwarfs, such as Proxima Centauri, aren't
  in the catalogue.
- **M**, or the Galaxy map button in the Navigation panel, opens and closes it. It is not
  in the browser preview yet.

### Two maps and travel between stars

Built and tried in OpenSpace on 12 Dec 2026.

- **Zones of other systems** (`galaxy.ts`, `zonesOfSystem` in `index.ts`): deep space,
  `star:<system>`, and one round each planet with a known orbit,
  `planet:<system>:<letter>`. Sol's zones are those in `game.json`, each naming its
  `body` for the system map. `jump` in `game/rules.ts` goes between any zones of the
  ship's system; `jumpToSystem` checks the range and adds to `visitedSystems`.
- **The scene** (`scene.ts`, `starSystemNodes.ts`): `Kepler_Ecliptic` (the Sol system's
  root) and `Stars` get a translation of minus the system's position in galactic metres.
  Another system's `StarTrader_System` node sits at the origin on the ecliptic axes,
  with the star (a plain-coloured globe and glare, coloured from the star field's B-V
  colour map), the deep-space anchor √L AU out (at least 0.05 AU), and, under a node in
  the frame the archive's orbits use (z towards the Sun, as the module has it), each
  planet the ship has been to with its zone anchor. Models are lit by the current star.
- **The maps** (`galaxyMap.ts`, `systemMap.ts`): both hang from `StarTrader_MapFrame`,
  which keeps the zone's axes. Overhead it is `mapOffset` metres east of the ship (right
  on screen, with north up); behind the ship it is `mapChaseOffset` metres ahead and to
  the right. It moves between the two with `openspace.setParent` when the view changes.
  The system map is scaled so the farthest place to jump to is `systemMapRadius` out, so
  in Sol, Earth's orbit fills it and the outer planets reach beyond. Sol's orbits come
  from `common/assets/solarsystem/orbits.asset`. Bodies are globes drawn
  `systemMapBodySize` metres across; trails are `RenderableTrailOrbit`s. Markers: cyan for
  where the ship is, amber for the pick.
- **Jumping**: the drive spools as for an in-system jump; for another star the UI then
  flashes white (`JumpFlashSeconds`), and once the screen is white the backend swaps
  systems (`SceneMirror.jumpToSystem`).

Still to do or check:

1. The flash, on screen.
2. The star seen up close in deep space: the deep-space point is far from a small star,
   so it may show as little more than a point; the module's `sun.jpg` surface texture
   isn't in our scene, so the globe is plain colour. A texture of our own may be wanted.
3. Planets use the module's stand-in values for angles the archive leaves out (and our
   `exoplanets.csv` doesn't fetch the argument of periapsis or transit times yet).
4. In Sol the Moon sits on Earth at the system map's scale, so their markers overlap.

## Things that need care

1. **Scale.** The Milky Way is about 100,000 ly across, and our map covers about 170 ly
   of it. One scale can't show both, so the map shows only the local stars (decided
   above).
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
