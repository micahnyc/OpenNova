# OpenNova architecture proposal

Drafted 10–11 Dec 2026 with Micah. Status: proposal, open for review.

## Summary and recommendation

OpenNova is a hybrid (confirmed by Micah on 11 Dec 2026). All game rules (ships, economy, missions, AI decisions, saves) live in TypeScript, in our Node backend and web frontend. OpenSpace gains one new C++ module, `GameEngine`, that is game-agnostic: it adds the real-time features any game on OpenSpace would need, with no ships, credits or missions in it. We keep that module clean enough to offer upstream to OpenSpace as a pull request later.

- **`GameEngine` C++ module (generic):** runtime entities, per-frame movement, input actions, game cameras, collision and proximity events, projectiles, a game clock, scene transitions, and a fast state-and-event channel over OpenSpace's WebSocket server. Only OpenSpace concepts, no game nouns.
- **Node backend (OpenNova rules):** replaces the stock `webgui` backend. It holds the authoritative game state, runs the rules tick, loads game data, saves games, and later hosts multiplayer.
- **Web frontend (OpenNova UI):** a TypeScript app in OpenSpace's browser overlay, replacing the stock GUI. It shows state and sends player intents.
- **Travel:** you fly freely only in the space around one planet or station. Going to another planet is a jump, and so is going to another star.

The first milestone is one flyable ship around one planet with a docking screen that buys and sells one commodity, then a jump to a second planet. It proves every layer end to end before any content work starts.

Findings come from a read of the OpenSpace source at commit `6f79909` (master, 10 Dec 2026) and its docs. Anything I did not confirm in code is marked **(guess)**.

## How OpenSpace is structured

OpenSpace is a C++23 / OpenGL 4.6 engine built around a scene graph, a Lua scripting layer and optional feature modules; its own GUI is a separate web app loaded into an embedded browser.

| Part | What it is | Why it matters to OpenNova |
| --- | --- | --- |
| Core (`include/openspace`, `src`) | Engine, render engine, scene graph, camera, time manager, navigation, script engine | We build on it, not in it. Core must never depend on a module. |
| Modules (`modules/<name>`) | About 38 optional modules, each an `OpenSpaceModule` subclass that registers renderables, translations and Lua functions in `internalInitialize` | Our generic GameEngine features become one more module. |
| Frame callbacks (`globalscallbacks.h`) | Hooks for `preSync`, `postSyncPreDraw`, `render`, `draw2D`, `postDraw`, keyboard, mouse, scroll and touch | Lets GameEngine move bodies each frame and take flight input directly. |
| Scene content (`data/assets/*.asset`, `data/profiles/*.profile`) | Lua assets add scene graph nodes; JSON profiles pick which assets load | Ships, stations and planets are nodes; a game profile replaces `default.profile`. |
| Lua API (`*_lua.inl` + codegen) | Every engine feature is scriptable as `openspace.*` functions; properties are addressed by URI | GameEngine adds generic `openspace.gameengine.*` functions for UI and modding. |
| Server (`include/openspace/topic`) | TCP on port 4681 and WebSocket on 4682, localhost only by default, JSON "topics": `luascript`, `get`, `set`, `subscribe`, `camera`, `time`, `event`, `flightcontroller` and more | The UI talks to the engine through this. We can add our own topic. |
| Web GUI (`webgui` + `cefwebgui` + `webbrowser` modules) | CEF renders a web page into a texture drawn over the 3D view; the page URL is the `GuiUrl` property; the stock React frontend is downloaded as a zip by `util/webgui.asset` | Swapping the stock GUI is a config change, not an engine change. |
| ImGui module | Developer panels (properties, scene, time, missions) | Good enough for our debug tools, not for the game UI. |
| Windowing | SGCT, which also drives domes and tiled displays | Single-window desktop play works; window code is not ours to own. |

Other facts that shape the plan:

- **License:** MIT, with third-party libraries listed in `THIRD_PARTY_LICENSES.md`. Our game can use any license; copyleft libraries in CEF or vcpkg dependencies still need a check before we ship binaries.
- **Platforms:** Windows and Linux only. macOS is unsupported because Metal lacks double precision.
- **Precision:** camera and scene positions are `glm::dvec3` doubles, which is how OpenSpace spans planets to galaxies.
- **External clients:** official [JavaScript](https://github.com/OpenSpace/openspace-api-js) and [Python](https://docs.openspaceproject.com/latest/building-content/api/index.html) client libraries wrap the WebSocket topics.
- **Module location:** on current master the build only scans the repo's own `modules/` folder for modules, so an out-of-tree module is not supported out of the box **(guess, from `modules/CMakeLists.txt`; older releases had an external-modules path)**.

## UI layer options

**Decision: option 4, the hybrid.** Our own web app runs in OpenSpace's existing browser overlay, game rules run in our Node backend, and a generic C++ `GameEngine` module handles everything that must happen every frame. It reuses the path the stock GUI already takes, so we avoid writing a renderer, and it keeps time-critical motion and input inside the engine.

| Option | How it works | Strengths | Weaknesses |
| --- | --- | --- | --- |
| 1. Separate app over the server API | An Electron or browser app in its own window drives OpenSpace through WebSocket topics | No C++; fastest to prototype | Two windows; every input and state read crosses a socket. Fine for tools, poor for play. |
| 2. Web app in the CEF overlay, everything in JS | Our page replaces the stock GUI via `GuiUrl`; game rules and per-frame motion run in JS and call Lua | One window; no engine changes | Ship motion tied to socket round trips; flight feel suffers |
| 3. Native in-engine UI (RmlUi or ImGui) in a C++ module | Module draws UI in `draw2D` with its own renderer | Lowest latency; one language | We write a UI backend; ImGui looks like a dev tool; slow UI iteration; game rules stuck in C++ |
| **4. Hybrid (chosen)** | Generic C++ `GameEngine` module does per-frame motion, input, cameras and collisions; Node backend runs game rules; web app in the CEF overlay owns screens and HUD panels | Smooth flight plus fast iteration; game code in one language (TypeScript); engine module reusable by other games | Two languages; we must define a clean protocol between rules and engine; CEF overlay cost on low-end machines |

How the hybrid splits work:

- Flight keys map to generic input actions in `GameEngine`, which applies them to the player's body every frame. Steering never waits on a socket. The backend sets what those actions do (thrust, turn rate, top speed) from the ship's stats.
- `GameEngine` streams entity snapshots and events (collision, entered radius, projectile hit) to subscribers at a set rate, and takes batched commands back (spawn, set body parameters, fire, jump).
- Things that must track the 3D view every frame, such as target brackets and the radar, are drawn natively by generic `GameEngine` HUD markers, not in the web page.
- The stock GUI asset is left out of our profile, so OpenSpace's own panels never appear in a player build. The ImGui panels stay available as developer tools.

### Our own Node backend

OpenSpace already runs a Node process for its GUI, so we can replace it rather than add a second server. The `WebGui` module starts the bundled `node` with whatever script the `Modules.WebGui.ServerProcessEntryPoint` property names, passing `--directories`, `--http-port` (4680 by default), `--ws-address`, `--ws-port` (the engine's WebSocket, 4682) and `--auto-close`. The stock backend is a `backend.js` downloaded as a zip by `util/static_server.asset`.

- We ship `backend/` in our repo and point `ServerProcessEntryPoint` at it from our own asset, leaving the stock asset out of the game profile.
- It must keep the stock contract: serve the UI's static files on the HTTP port and exit when the engine does. Anything else is ours to add.
- Good fits for Node services: save-slot management and cloud sync, mod and content-pack loading, news or galaxy-event feeds, settings files, and calls to outside web services. The backend is also where the game rules run (next section).
- The UI talks to Node over HTTP on 4680 and to the engine over the WebSocket on 4682. Node can also open its own WebSocket client to the engine when a service needs game state **(guess: the stock backend may already do this; not checked)**.

## Where game logic and state live

The Node backend is the single source of truth for game state, and `GameEngine` is the single source of truth for where things are right now. The backend decides what should happen; the engine makes it move smoothly and reports back what physically happened.

![OpenNova architecture: the Node backend runs the game, GameEngine moves it, the UI shows it](images/architecture.png)

The backend decides, the engine moves things and reports what happened, and the UI shows it and sends back what the player wants.

| Layer | Owns | Does not own |
| --- | --- | --- |
| Game data (JSON files in our repo) | Ship hulls, outfits, commodities, factions, systems, mission templates | Anything that changes during play |
| Node backend (TypeScript) | Authoritative game state: player, cargo, credits, economy, missions, factions, AI decisions, jumps, saves; later the multiplayer host | Per-frame motion or rendering |
| Web frontend (TypeScript, CEF overlay) | Docking screens, trading, outfitting, shipyard, mission board, galaxy map, menus, HUD panels | Rules. It sends intents to the backend and renders state. |
| `GameEngine` C++ module (generic) | Runtime entities, per-frame motion, input actions, game cameras, collisions, projectiles, game clock, transitions, HUD markers | Any game noun: no ships, credits, factions or missions |
| OpenSpace core and scene graph | Rendering, real star and planet data, camera, windowing, WebSocket server | Game anything |

Shared TypeScript types for game state and for the `GameEngine` protocol live in one package used by both the backend and the frontend. The frontend talks only to the backend for game actions, so there is one place that validates them.

Game data uses only original names, ships, factions and story. Nothing from Escape Velocity Nova's data files or art is imported, even as placeholders.

### What the GameEngine module provides

Each capability is phrased in OpenSpace terms so it would make sense to any game or interactive experience, and each is reachable from Lua and from a WebSocket topic.

| Capability | What it does | Example OpenNova use |
| --- | --- | --- |
| Runtime entities | Spawn and remove many lightweight scene graph nodes from templates (model or sprite, scale, tint), faster than adding full assets one by one | Ships, asteroids, cargo pods |
| Bodies and motion | Per-frame kinematics in a local frame around an anchor node: position, velocity, heading, thrust, turn rate, top speed, drag, optional lock to a plane | Ship flight, drifting debris |
| Input actions | Map keys and gamepad to named actions; apply them to a chosen body natively; switch input between UI and game; forward actions as events | Thrust, turn, fire, target next |
| Steering targets | Simple built-in behaviours a remote controller can set: seek, arrive, orbit, flee, hold | AI pilots driven by backend decisions |
| Game cameras | Chase, top-down and fixed rigs that follow an entity; turn OpenSpace free navigation off and on | The flight camera |
| Collisions and triggers | Sphere-based overlap tests, proximity radii, enter and exit events | Landing range, hits, mission waypoints |
| Projectiles | Batched, short-lived moving points with lifetime and hit events | Weapons fire |
| Game clock | Fixed-step tick, pause and time scale, independent of OpenSpace's astronomical clock | Pause menu, slow motion |
| Transitions | Load and unload groups of entities and assets; camera path with fade or effect between two anchors | Planet and star jumps |
| HUD markers | Screen-space brackets, labels, off-screen arrows and a radar tied to entities | Target brackets, radar |
| State and event channel | A `game` WebSocket topic: subscribe to entity snapshots at a chosen rate plus an event stream; send batched commands | The backend's link to the engine |

### Simulation timing

Two loops run at different rates, and each owns different state.

- **Engine loop (every frame, fixed 60 Hz step inside it, guess):** `GameEngine` integrates motion, applies the player's input, runs steering behaviours, moves projectiles, tests collisions and draws HUD markers. It owns positions and velocities.
- **Rules loop (Node, about 10 Hz, guess):** the backend reads snapshots and events, then decides: AI picks targets, damage is applied, cargo changes, missions advance, the economy ticks. It sends commands that change parameters, not positions every frame.
- **Consequence:** a hit is detected in the engine within a frame, but its effect (shields drop, ship explodes) shows up one rules tick later, about 100 ms. That's fine for this genre **(guess; to test in milestone 1)**, and the engine can play immediate generic feedback, such as a flash, on the hit event itself.
- **Saving:** the backend saves its own state plus the latest entity snapshot, so a load can restore positions too.

## Travel model: local flight plus jumps

You fly freely only in a local zone around one planet or station; going to another planet is a jump, and going to another star is a longer jump. This avoids the real-scale problem entirely: no ship ever crosses interplanetary distances in real time, so OpenSpace can render planets, moons and stars at their true sizes and positions.

- **Local zones:** each zone is a flat play area around one body, roughly from low orbit out to a few planet radii **(guess, to be tuned in play)**. Stations, traffic, pirates and mission targets live here. Ships move in 2D (x, y, heading) on a plane through the zone, using GameEngine bodies locked to a plane around the zone's anchor node.
- **Camera:** a top-down or slightly tilted chase camera locked to the player's ship, provided by a GameEngine camera rig. OpenSpace's free orbit navigation is off in play. The planet fills part of the view below the flight plane, which gives each zone its own look.
- **In-system jump:** pick another planet, spool up, then a short camera flight across the system using OpenSpace's camera paths, possibly sped up or cut with an effect. The departure zone unloads and the arrival zone loads.
- **Interstellar jump:** the same mechanism over a longer path, along the real star-to-star vector, with the star field streaming past. Jump range, fuel and travel time are game rules in the backend; the transition itself is a generic GameEngine feature.
- **Galaxy map:** systems are real stars or invented systems placed in the real Milky Way model, shown with OpenSpace's star and galaxy renderers.
- **Time:** game time is ours. OpenSpace's clock is held or slowed so planets don't visibly move during a fight.
- **Combat and AI:** fights stay inside one zone. NPCs that "travel" between zones are simulated abstractly in the backend and are spawned in the engine when they arrive.

Side effect: real planets are usable at true scale, so real stars and planets become a cheap option for the map. Invented planets would need their own textures and assets.

Open question: real stars and real planets, or an invented cluster placed inside real space? Real stars give a free, recognisable map with ready-made planet data; invented systems give more freedom for factions and story.

## Multiplayer

Astrocast can't carry gameplay multiplayer, but it's a good fit for a spectator mode. It is a one-host broadcast through a relay server, not peer to peer, and only the host can send anything.

What Astrocast does (from `include/openspace/network/astrocast.h` and `src/network/astrocast.cpp`):

- **Topology:** every instance opens a TCP connection to a relay server, [Wormhole](https://github.com/OpenSpace/Wormhole). Peers never talk to each other directly.
- **Roles:** one host at a time. Clients can request hostship and the host can resign, but there is never more than one sender.
- **What it syncs:** three message types only. Camera keyframes (position, rotation, focus node, scale), simulation-time keyframes, and Lua scripts the host runs, which clients replay.
- **Timing:** keyframes go out every 0.1 s by default, and clients buffer 0.2 s and interpolate. That's about 0.3 s plus network latency, fine for a guided tour and too slow for a dogfight.
- **Client input:** `sendScript` returns early unless the caller is the host, so a client's actions never reach anyone else.

So it could carry one player's view to many watchers, but not several players flying, shooting and trading together. Abusing host scripts to carry game state would be fragile and would let the host run any Lua on every client.

Recommended path:

- **Now:** keep multiplayer out of milestone 1, but design backend state for it: stable entity ids, serializable state, and player input as discrete commands. Saves and the UI protocol need the same things, so it costs little.
- **Spectator mode (cheap, later):** use Astrocast as is so friends can watch a session. The host's game camera is already a normal OpenSpace camera.
- **Real multiplayer (later, separate milestone):** with game rules in Node, one player's backend becomes the host and the others' backends or frontends connect to it. The host runs the rules for everyone and sends state and entity snapshots. Each player's own `GameEngine` predicts their own ship locally and shows other ships as remote-driven bodies that interpolate between snapshots.
- **Engine support it needs:** remote-driven bodies with interpolation, and correction of a locally predicted body. Both are generic features any networked OpenSpace experience could use, so they fit in `GameEngine`.
- **Transport:** WebSockets between backends are easy and fine for trading and co-op missions. Fast dogfights may need an unreliable transport such as WebRTC data channels in Node, plus a relay in the style of Wormhole for players who can't connect directly **(guess; not evaluated yet)**. Local zones help, because each zone is a small, separate simulation to sync.

## Key risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Rules and engine split | Game rules in Node and motion in C++ means some effects land one rules tick after the event, and two places hold parts of the state | Clear ownership (engine: positions; backend: everything else); immediate generic feedback on engine events; measure in milestone 1 |
| Keeping `GameEngine` generic | Game-specific shortcuts creep in under deadline pressure and block an upstream PR | Review rule: no game nouns in the module; a tiny second demo (for example an asteroid toy) that uses it too |
| Upstream acceptance | OpenSpace maintainers may not want a game module, or may want changes | Follow OpenSpace's `AGENTS.md` style and module rules from day one; talk to maintainers before the PR; the game doesn't depend on it being merged |
| Engine weight | OpenSpace needs OpenGL 4.6, pulls in CEF, SGCT and many vcpkg packages, and builds take a long time **(guess on build time)** | Turn off unused modules with `-DOPENSPACE_MODULE_<NAME>=OFF`; ship a trimmed build and a small game profile |
| No macOS | Many indie players are on Mac | Accept Windows and Linux for now |
| Tracking upstream | OpenSpace master moves fast (C++23, CMake 4); our module breaks when internal APIs change | Pin OpenSpace to a release tag or commit; upgrade on purpose |
| Module placement | Master appears to scan only its own `modules/` folder **(guess)** | Link `module/gameengine` into the OpenSpace submodule's `modules/` at configure time, or carry a small patch that adds an external module path |
| CEF overlay cost and input routing | Every frame composites a browser texture; keys must go to the page in menus and to the ship in flight | Input-mode switch in `GameEngine`; keep the overlay light in flight |
| Zones and jumps | Jump transitions and a ship-locked camera near a planet are untested in OpenSpace | Prototype two zones and one jump in milestone 1 |
| Scope | EV-style games need lots of content | Data-driven content and a simple editor before writing story |
| Originality | Genre and mechanics are open, but names, factions, story, ship designs and art are not | Original setting from day one; no EV Nova assets even as placeholders |

## Repository layout

The game repo, [micahnyc/OpenNova](https://github.com/micahnyc/OpenNova), pulls OpenSpace in as a git submodule pinned to a tagged release, rather than as a fork. A submodule keeps our code separate and makes upgrades a one-line change; we switch to a fork only if we end up needing engine patches that upstream won't take.

```
OpenNova/
  engine/OpenSpace/        git submodule, pinned to a release tag
  module/gameengine/       generic C++ GameEngine module, OpenSpace style, upstreamable
                           (linked into engine/OpenSpace/modules at configure time)
  shared/                  TypeScript types: game state, GameEngine protocol
  backend/                 Node backend: game rules, state, saves; replaces stock webgui backend
  ui/                      TypeScript web app for the CEF overlay
  data/                    ships, outfits, commodities, systems, missions (original content)
  assets/                  OpenSpace .asset files and the opennova.profile
  config/opennova.cfg      OpenSpace config: our profile, GuiUrl, server locked to localhost
  scripts/                 build and run helpers
```

Keeping `module/gameengine/` self-contained, with its own tests and no imports from the rest of the repo, makes it easy to split into its own repo or PR later.


## First milestone and next steps

Milestone 1 is "one ship, one system, one trade": the smallest slice that touches every layer.

1. Build a pinned OpenSpace release on Linux or Windows with unused modules turned off.
2. Add a `GameEngine` module with runtime entities, one body type, input actions, a chase camera, and the `game` WebSocket topic.
3. Replace the stock backend with our Node backend: serve the UI, connect to the `game` topic, and run a 10 Hz rules tick.
4. Make a game profile with two local zones: one around a planet with a station, one around a second planet.
5. Fly one ship top-down; the backend sets its thrust and turn rate from ship data.
6. Land at the station (a proximity event), open a docking screen, buy and sell one commodity, and see credits change.
7. Jump to the second planet's zone and back using a `GameEngine` transition.
8. Save and load that state from the backend.

Done means a fresh clone builds with one script and a player can do steps 4 to 8 without seeing any stock OpenSpace UI.

Decisions needed from Micah:

- [ ] Real stars and planets, or an invented cluster placed in real space?
- [ ] Windows first, Linux first, or both from the start?
- [ ] License for the game code and for the game's content (they can differ).

## Sources

- [OpenSpace source on GitHub](https://github.com/OpenSpace/OpenSpace), master at commit 6f79909 (10 Dec 2026): `README.md`, `LICENSE.md`, `AGENTS.md`, `openspace.cfg`, `include/openspace/engine/globalscallbacks.h`, `include/openspace/topic/`, `modules/cefwebgui`, `modules/webgui`, `data/assets/util/webgui.asset`, `modules/CMakeLists.txt`
- [OpenSpace API docs](https://docs.openspaceproject.com/latest/building-content/api/index.html)
- [openspace-api-js](https://github.com/OpenSpace/openspace-api-js)
- [OpenSpace Wormhole relay server](https://github.com/OpenSpace/Wormhole)
