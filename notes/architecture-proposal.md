# OpenNova architecture proposal

Drafted 10–11 Dec 2026 with Micah. Status: proposal, open for review.

## Summary and recommendation

OpenNova is a hybrid (confirmed by Micah on 11 Dec 2026). All game rules (ships, economy, missions, AI decisions, saves) live in TypeScript, in our Node backend and web frontend. OpenSpace gains one new C++ module, `GameEngine`, that is game-agnostic: it adds the real-time features any game on OpenSpace would need, with no ships, credits or missions in it. We keep that module clean enough to offer upstream to OpenSpace as a pull request later.

- **`GameEngine` C++ module (generic):** runtime entities, per-frame movement, input actions, game cameras, data-driven AI behaviours, collision and proximity events, projectiles, a game clock, scene transitions, and a fast state-and-event channel over OpenSpace's WebSocket server. Only OpenSpace concepts, no game nouns, and built on existing OpenSpace systems wherever they exist.
- **Node backend (OpenNova rules):** replaces the stock `webgui` backend. It holds the authoritative game state, runs the rules tick, loads game data, saves games, and later hosts multiplayer.
- **Web frontend (OpenNova UI):** a TypeScript app in OpenSpace's browser overlay, replacing the stock GUI. It shows state and sends player intents.
- **Travel:** you fly freely only in the space around one planet or station. Going to another planet is a jump, and so is going to another star.
  - **Map:** the real star map (decided by Micah, 11 Dec 2026). Systems are real stars and real planets from OpenSpace's data.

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
| Node backend (TypeScript) | Authoritative game state: player, cargo, credits, economy, missions, factions, which behaviour each AI runs, jumps, saves; later the multiplayer host | Per-frame motion or rendering |
| Web frontend (TypeScript, CEF overlay) | Docking screens, trading, outfitting, shipyard, mission board, galaxy map, menus, HUD panels | Rules. It sends intents to the backend and renders state. |
| `GameEngine` C++ module (generic) | Runtime entities, per-frame motion, input actions, game cameras, AI behaviour runtime, collisions, projectiles, game clock, transitions, HUD markers | Any game noun: no ships, credits, factions or missions |
| OpenSpace core and scene graph | Rendering, real star and planet data, camera, windowing, WebSocket server | Game anything |

Shared TypeScript types for game state and for the `GameEngine` protocol live in one package used by both the backend and the frontend. The frontend talks only to the backend for game actions, so there is one place that validates them.

Game data uses only original names, ships, factions and story. Nothing from Escape Velocity Nova's data files or art is imported, even as placeholders.

### What the GameEngine module provides

Most of what a game needs already exists in OpenSpace in some form, so `GameEngine` should reuse or extend it and only add what is missing. Each row below says what OpenSpace already has (checked in the source at `6f79909`) and what the module adds. The rule: register new types in OpenSpace's existing factories (Translation, Rotation, Renderable, ScreenSpaceRenderable, topics, actions) rather than building parallel systems.

| Capability | OpenSpace already has | Plan | What `GameEngine` adds |
| --- | --- | --- | --- |
| Runtime entities | `openspace.addSceneGraphNode` and `removeSceneGraphNode` at runtime; `RenderableModel`, `RenderablePlaneImageLocal` for sprites, `RenderablePointCloud` | Reuse | A spawn-from-template helper and batching, only if adding nodes one by one proves too slow **(guess; measure first)** |
| Bodies and motion | Translation and Rotation types (`StaticTranslation`, `LuaTranslation`, `TimelineTranslation`, `StaticRotation`, and others) driven by simulation time | Extend | A `BodyTranslation` and `BodyRotation` pair registered in the existing factories, integrating velocity, thrust, turn rate and drag each frame, optionally locked to a plane |
| Input actions | `ActionManager` (named actions running Lua), `KeybindingManager`, `KeyboardInputState.isKeyPressed`, joystick input with ready-made controller assets (PS4, PS5, SpaceMouse) | Reuse and extend | Held-key and analog-axis actions that feed a body directly each frame (existing keybinds fire once per press) and an input-mode switch between UI and game |
| Game cameras | `NavigationHandler` with anchor and aim nodes, `OrbitalNavigator`, follow-anchor rotation, navigation states | Extend | Chase and top-down camera modes that follow a body, built on the existing navigator; turning free navigation off in play |
| AI control | Nothing game-like | New | Data-driven AI behaviours (next section) |
| Collisions and triggers | Interaction, approach and reach spheres around the camera's focus node, with `CameraFocusTransition` events | New | Entity-to-entity overlap tests (spheres first), proximity radii, enter and exit events |
| Events | `EventEngine` with a `CustomEvent` type (subtype plus payload), `registerEventAction`, and the existing event WebSocket topic | Reuse | Collision, trigger and behaviour events sent as `CustomEvent`s, so existing listeners and the topic carry them |
| Projectiles | `RenderablePointCloud` draws many points | Extend | Short-lived moving points with lifetime and hit tests, drawn through point clouds |
| Game clock | `TimeManager` with pause, delta time and interpolation, tied to astronomical time | Extend | A separate game-time scale and pause for bodies and AI, so astronomy can stay still while play runs, or both pause together |
| Transitions | `PathNavigator` camera paths (`CameraPathStarted` and `CameraPathFinished` events), asset add and remove, property interpolation for fades | Reuse | A thin helper that sequences them: fade, unload entities, fly path, load, fade in |
| HUD markers | `ScreenSpaceRenderable` types, `RenderableLabel`, `RenderableNodeArrow`, `RenderableNodeLine`, dashboards | Extend | Screen-space brackets and off-screen arrows that track a node, plus a radar, as new `ScreenSpaceRenderable` types |
| State channel | Server topics for `subscribe` (per property), `event`, `luascript`, `get`, `set` | Extend | One `game` topic that batches snapshots of many bodies per message; per-property subscriptions would be too chatty for dozens of ships |

Only AI control and collisions are genuinely new systems. Everything else is a new type in an existing factory, a thin helper, or a new topic.

### AI behaviours: C++ runtime, behaviour defined in data

AI ships are flown by a generic behaviour runtime in `GameEngine`, and what each kind of pilot does is described in JSON files, not code. The engine runs behaviours every frame; the Node backend only chooses which behaviour a ship runs and feeds it facts.

- **Building blocks (C++, generic):** steering behaviours that output thrust and turn for a body: seek, arrive, pursue, evade, flee, orbit, wander, keep distance, separation and align. Plus conditions (distance to an entity, health-like values on a blackboard, timers) and actions (fire a named emitter, raise a `CustomEvent`).
- **Composition (data):** behaviour trees made of sequence, selector, parallel and decorator nodes over those blocks, defined in JSON and loaded from game data. A small state machine format may be enough at first **(guess; decide in milestone 2)**.
- **Blackboard:** each AI body has a key-value store. The backend writes facts such as `target`, `homeEntity` or `hullFraction`; the tree reads them. This is how game meaning ("pirate", "escort") stays in Node while the engine stays generic.
- **Assignment:** the backend sends `setBehaviour(entity, "patrol-and-engage", params)` over the `game` topic. Behaviours raise events (target lost, arrived, low health) that the backend reacts to on its next tick.
- **Existing library option:** [BehaviorTree.CPP](https://github.com/BehaviorTree/BehaviorTree.CPP) is a mature MIT library, but it uses XML trees and would be a new dependency for OpenSpace. A small JSON runtime of our own is likely easier to upstream **(guess)**.

Example of a behaviour file (illustrative only):

```json
{
  "id": "patrol-and-engage",
  "root": { "selector": [
    { "sequence": [
      { "condition": "blackboardSet", "key": "target" },
      { "condition": "distanceBelow", "to": "$target", "value": 5000 },
      { "parallel": [
        { "steer": "pursue", "to": "$target" },
        { "action": "fireEmitter", "emitter": "primary", "when": "aligned" }
      ]}
    ]},
    { "steer": "orbit", "around": "$homeEntity", "radius": 20000 }
  ]}
}
```

### Simulation timing

Two loops run at different rates, and each owns different state.

- **Engine loop (every frame, fixed 60 Hz step inside it, guess):** `GameEngine` integrates motion, applies the player's input, runs AI behaviour trees and steering, moves projectiles, tests collisions and draws HUD markers. It owns positions, velocities and moment-to-moment AI.
- **Rules loop (Node, about 10 Hz, guess):** the backend reads snapshots and events, then decides: which behaviour each AI runs and what is on its blackboard, damage, cargo, missions, the economy. It sends commands that change parameters, not positions every frame.
- **Consequence:** a hit is detected in the engine within a frame, but its effect (shields drop, ship explodes) shows up one rules tick later, about 100 ms. That's fine for this genre **(guess; to test in milestone 1)**, and the engine can play immediate generic feedback, such as a flash, on the hit event itself. AI reactions in a fight don't wait on Node, because the trees run in the engine.
- **Saving:** the backend saves its own state plus the latest entity snapshot and each AI's behaviour and blackboard, so a load can restore positions and AI too.

## Travel model: local flight plus jumps

You fly freely only in a local zone around one planet or station; going to another planet is a jump, and going to another star is a longer jump. This avoids the real-scale problem entirely: no ship ever crosses interplanetary distances in real time, so OpenSpace can render planets, moons and stars at their true sizes and positions.

- **Local zones:** each zone is a flat play area around one body, roughly from low orbit out to a few planet radii **(guess, to be tuned in play)**. Stations, traffic, pirates and mission targets live here. Ships move in 2D (x, y, heading) on a plane through the zone, using GameEngine bodies locked to a plane around the zone's anchor node.
- **Camera:** a top-down or slightly tilted chase camera locked to the player's ship, provided by a GameEngine camera rig. OpenSpace's free orbit navigation is off in play. The planet fills part of the view below the flight plane, which gives each zone its own look.
- **In-system jump:** pick another planet, spool up, then a short camera flight across the system using OpenSpace's camera paths, possibly sped up or cut with an effect. The departure zone unloads and the arrival zone loads.
- **Interstellar jump:** the same mechanism over a longer path, along the real star-to-star vector, with the star field streaming past. Jump range, fuel and travel time are game rules in the backend; the transition itself is a generic GameEngine feature.
- **Galaxy map:** systems are real stars, shown with OpenSpace's star and galaxy renderers. Jump lanes and ranges are game data on top of real positions.
- **Time:** game time is ours. OpenSpace's clock is held or slowed so planets don't visibly move during a fight.
- **Combat and AI:** fights stay inside one zone. NPCs that "travel" between zones are simulated abstractly in the backend and are spawned in the engine when they arrive.

**Decision: real star map** (Micah, 11 Dec 2026). The game uses real stars and real planets. This pairs well with the travel model: zones sit around real bodies at true scale, and OpenSpace's existing planet, moon and star data provide the scenery for free.

What it means in practice:

- **Real planets too** (Micah, 11 Dec 2026). Zones use real planets: the Solar System's detailed planets and moons, and real exoplanets from the data OpenSpace's `exoplanets` module loads (prepared from the NASA Exoplanet Archive). No invented planets.
- **Up-close detail:** Solar System bodies have real surface imagery. Exoplanets have only measured values such as size, mass, orbit and temperature, so we generate their surface textures from those values and store them as equirectangular JPGs (decided by Micah, 11 Dec 2026). That is the format OpenSpace already uses for planet maps: a globe takes one as a SingleImageProvider layer, and RenderableSphereImageLocal takes one directly, so no engine work is needed to show them. Generation is therefore an offline bake: a tool writes the JPGs into game data, and the game loads them like any other texture **(guess: how good the exoplanets module looks at zone distance is untested)**.
- **Stars without known planets:** zones around the star itself, or stations in orbit around it.
- **Factions and story** are original and are laid over real geography.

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

- [ ] Which tool generates the exoplanet JPGs (a Node script in our repo, or an existing procedural planet generator), and do we ship all of them or generate on first run?
- [ ] Windows first, Linux first, or both from the start?
- [ ] License for the game code and for the game's content (they can differ).

## Sources

- [OpenSpace source on GitHub](https://github.com/OpenSpace/OpenSpace), master at commit 6f79909 (10 Dec 2026): `README.md`, `LICENSE.md`, `AGENTS.md`, `openspace.cfg`, `include/openspace/engine/globalscallbacks.h`, `include/openspace/topic/`, `modules/cefwebgui`, `modules/webgui`, `data/assets/util/webgui.asset`, `modules/CMakeLists.txt`
- [OpenSpace API docs](https://docs.openspaceproject.com/latest/building-content/api/index.html)
- [openspace-api-js](https://github.com/OpenSpace/openspace-api-js)
- [OpenSpace Wormhole relay server](https://github.com/OpenSpace/Wormhole)
