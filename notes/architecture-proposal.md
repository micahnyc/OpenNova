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
- **Platforms:** officially Windows and Linux. Metal lacks double precision, so OpenSpace has no official macOS build, but Dave Pentecost's unofficial [mac port](https://github.com/dpentecost/openspace-mac-port) runs it on Apple silicon through Vulkan on Metal, with emulated double precision. We use it for our macOS build (Micah, 12 Dec 2026).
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
| Ship steering and motion | Translation types (`StaticTranslation`, `LuaTranslation`, `TimelineTranslation` and others) driven by simulation time; nothing for player- or AI-steered motion | New, in existing factory | Our own steering: a `BodyTranslation` registered in the Translation factory that integrates thrust, turn, velocity and drag each frame, optionally locked to a plane |
| Ship orientation | Rotation types (`StaticRotation`, `ConstantRotation`, `FixedRotation`, `LuaRotation`, `TimelineRotation`, `SpiceRotation`); `FixedRotation` can aim an axis at another node or a fixed vector, but nothing follows a node's own velocity | New, in existing factory | A `VelocityRotation` type that orients a node to its velocity, plus a heading-driven mode (camera below) |
| Input actions | `ActionManager` (named actions running Lua), `KeybindingManager`, `KeyboardInputState.isKeyPressed`, joystick input with ready-made controller assets (PS4, PS5, SpaceMouse) | Reuse and extend | Held-key and analog-axis actions that feed a body directly each frame (existing keybinds fire once per press) and an input-mode switch between UI and game |
| Game cameras | `NavigationHandler`, which picks one of three built-in navigators (orbital, camera path, keyframe); the `OrbitalNavigator` is built for orbiting and zooming around a focus node | New | Our own camera controllers (chase, top-down) that drive the camera directly; see below for how they coexist with the navigators |
| AI control | Nothing game-like | New | Data-driven AI behaviours (below) |
| Collisions and triggers | Interaction, approach and reach spheres around the camera's focus node, with `CameraFocusTransition` events | New | Entity-to-entity overlap tests (spheres first), proximity radii, enter and exit events |
| Events | `EventEngine` with a `CustomEvent` type (subtype plus payload), `registerEventAction`, and the existing event WebSocket topic | Reuse | Collision, trigger and behaviour events sent as `CustomEvent`s, so existing listeners and the topic carry them |
| Projectiles | `RenderablePointCloud` draws many points. RenderableTravelSpeed (space module) draws a line pulse with a fading tail that travels from its node toward a target node at a set speed; each instance is one scene graph node and one draw call, runs on simulation time, needs a target node, has no hit test, and restarts on arrival | Extend | A batched projectile renderer that borrows RenderableTravelSpeed's pulse-and-tail look: many shots in one buffer and one draw call, fired in a direction rather than at a node, on the game clock, with lifetime and hit tests. RenderableTravelSpeed as is can prototype beam weapons between two ships with no code |
| Game clock | `TimeManager` with pause, delta time and interpolation, tied to astronomical time | Extend | A separate game-time scale and pause for bodies and AI, so astronomy can stay still while play runs |
| Transitions | `PathNavigator` camera paths (`CameraPathStarted` and `CameraPathFinished` events), asset add and remove, property interpolation for fades | Reuse | A thin helper that sequences them: fade, unload entities, fly path, load, fade in |
| HUD markers | `ScreenSpaceRenderable` types, `RenderableLabel`, `RenderableNodeArrow`, `RenderableNodeLine`, dashboards | Extend | Screen-space brackets and off-screen arrows that track a node, plus a radar, as new `ScreenSpaceRenderable` types |
| State channel | Server topics for `subscribe` (per property), `event`, `luascript`, `get`, `set` | Extend | One `game` topic that batches snapshots of many bodies per message; per-property subscriptions would be too chatty for dozens of ships |

The genuinely new systems are steering, ship orientation, game cameras, AI and collisions. Everything else is a new type in an existing factory, a thin helper, or a new topic.

### Camera controls and ship steering

`GameEngine` gets its own camera controls and ship steering, because the `OrbitalNavigator` is built for orbiting and zooming around a focus node, not for following a ship (Micah, 11 Dec 2026). The catch is that OpenSpace has no plug-in point for a new navigator.

How the camera fits with OpenSpace today (from `src/navigation/navigationhandler.cpp` and `src/engine/openspaceengine.cpp`):

- Each frame, `NavigationHandler::updateCamera` runs exactly one of three built-in navigators: keyframe (`UseKeyFrameInteraction`), camera path (camera-path mode), or orbital (everything else). The choice is hard-coded in core.
- The frame order is: scene update, then `updateCamera`, then module `preSync` callbacks. Later, `postSyncPreDraw` updates the scene again and then calls module callbacks, before rendering.
- The interaction handler has `DisableKeybindings` and `DisableMouseInputs` properties, so OpenSpace's own camera input can be switched off.

The `PathNavigator` is the model to copy. It doesn't use the orbital navigator's motion at all: while a path plays, `NavigationHandler` skips the orbital navigator and `PathNavigator::updateCamera` computes each pose itself and calls `camera()->setPose()`. It only uses the orbital navigator as the shared record of the focus (anchor) and aim nodes, setting them as the path moves and at the end so normal navigation can take over. It also pauses simulation time while a path plays and restarts it at the end, which our jump transitions must account for. A `GameEngine` camera controller would work the same way, which makes the navigator-slot hook below a natural generalisation of what camera paths already do.

Plan in two steps:

1. **No core change (milestone 1):** switch OpenSpace's camera input off in play, and have a `GameEngine` camera controller write the camera pose in a `postSyncPreDraw` callback, after the scene update, so it uses this frame's ship position. The orbital navigator still runs first but has no input, and our pose overrides it **(guess: this needs a test for jitter and for clustered SGCT setups)**.
2. **Small core hook (upstream candidate):** add a fourth navigator slot in `NavigationHandler` that a module can register, used when a mode is set, just like camera paths. That is a small, generic change OpenSpace could accept on its own, and it removes the override trick.

Ship steering and orientation:

- **`BodyTranslation`:** our steering and motion model. Player input actions and AI behaviours both set its thrust and turn, so player and AI ships move the same way.
- **`VelocityRotation` (new Rotation type):** orients a node so its forward axis follows its velocity, with optional bank into turns and smoothing. It reads velocity from the node's own position over time, so it works with any Translation, including OpenSpace's spacecraft trajectories. That makes it a good, game-agnostic upstream candidate.
- **Heading-driven mode:** for EV-style flight, a ship's nose follows the turn input while it drifts, so facing and velocity differ. `BodyTranslation` exposes heading, and the rotation can follow heading instead of velocity. Missiles and some AI may use pure velocity alignment.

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
- **Lunar base clock: OpenSpace's own time** (Micah, 10 Dec 2026). The lunar base uses OpenSpace's simulation time as its game clock. The backend subscribes to the `time` topic and advances the rules by the simulated time that passed, in steps of at most one simulated hour; rates in game data are per simulated day. Pause and speed buttons call `openspace.time.setPause` and `interpolateDeltaTime`, so the Sun crosses the base at game speed and lunar day and night become gameplay. Saves record the simulated time and loading moves OpenSpace's clock back to it. OpenNova's flight game still needs the separate `GameEngine` game clock, so planets hold still during a fight.
- **Saving:** the backend saves its own state plus the latest entity snapshot and each AI's behaviour and blackboard, so a load can restore positions and AI too.

## Travel model: local flight plus jumps

You fly freely only in a local zone around one planet or station; going to another planet is a jump, and going to another star is a longer jump. This avoids the real-scale problem entirely: no ship ever crosses interplanetary distances in real time, so OpenSpace can render planets, moons and stars at their true sizes and positions.

- **Local zones:** each zone is a flat play area around one body, roughly from low orbit out to a few planet radii **(guess, to be tuned in play)**. Stations, traffic, pirates and mission targets live here. Ships move in 2D (x, y, heading) on a plane through the zone, using GameEngine bodies locked to a plane around the zone's anchor node.
- **Camera:** a top-down or slightly tilted chase camera locked to the player's ship, provided by a GameEngine camera rig. OpenSpace's free orbit navigation is off in play. The planet fills part of the view below the flight plane, which gives each zone its own look.
- **In-system jump:** pick another planet, spool up, then a short camera flight across the system using OpenSpace's camera paths, possibly sped up or cut with an effect. The departure zone unloads and the arrival zone loads.
- **Interstellar jump:** the same mechanism over a longer path, along the real star-to-star vector, with the star field streaming past. Jump range, fuel and travel time are game rules in the backend; the transition itself is a generic GameEngine feature.
- **Galaxy map:** systems are real stars, shown with OpenSpace's star and galaxy renderers. Jump ranges are game data on top of real positions. Details, open questions and later layers (such as faction regions) are in `notes/galaxy-map.md`.
  - **Which systems** (Micah, 12 Dec 2026): known exoplanet systems within 500 light years, from the NASA Exoplanet Archive, kept in `freestartrader/data/exoplanets.csv` and fetched again with `freestartrader/scripts/exoplanets/fetch-exoplanets.mjs`. That is 1,461 systems.
  - **Free jumping** (Micah, 12 Dec 2026): no lanes. A ship can jump to any system within range, at most 25 light years for now (to be tuned; 15 and then 20 were tried the same day).
  - **Reach** (measured 12 Dec 2026): with 25 ly jumps, chains of jumps from Sol reach 414 systems, out to 170 ly (at 15 ly: 131 out to 79 ly; at 20 ly: 220 out to 132 ly). 691 systems have no other known exoplanet system within 25 ly. The median distance to the nearest system is 24 ly. Stars without known planets as stepping stones, or a longer range, would widen this. Undecided.
  - **Map on the ship** (Micah, 12 Dec 2026): the galaxy map is a small 3D map in the scene, a scene graph node attached to the player's ship. A `RenderableStars` node shows only the systems the ship can travel to, from a star file we generate from `exoplanets.csv`. Selecting a star puts a marker node on it. Nodes for the systems already visited, joined by `RenderableNodeLine`s, draw the ship's route on the map.
- **Time:** game time is ours. OpenSpace's clock is held or slowed so planets don't visibly move during a fight.
- **Combat and AI:** fights stay inside one zone. NPCs that "travel" between zones are simulated abstractly in the backend and are spawned in the engine when they arrive.

**Decision: real star map** (Micah, 11 Dec 2026). The game uses real stars and real planets. This pairs well with the travel model: zones sit around real bodies at true scale, and OpenSpace's existing planet, moon and star data provide the scenery for free.

What it means in practice:

- **Real planets too** (Micah, 11 Dec 2026). Zones use real planets: the Solar System's detailed planets and moons, and real exoplanets from the data OpenSpace's `exoplanets` module loads (prepared from the NASA Exoplanet Archive). No invented planets.
- **Up-close detail:** Solar System bodies have real surface imagery. Exoplanets have only measured values such as size, mass, orbit and temperature, so a script of our own generates their surface textures from those values (Micah, 12 Dec 2026) and store them as equirectangular JPGs (decided by Micah, 11 Dec 2026). That is the format OpenSpace already uses for planet maps: a globe takes one as a SingleImageProvider layer, and RenderableSphereImageLocal takes one directly, so no engine work is needed to show them. Generation is an offline bake: a tool writes the JPGs, and they ship as ordinary assets in a content pack, with license metadata, just like ship models (Micah, 11 Dec 2026). Nothing is generated on the player's machine **(guess: how good the exoplanets module looks at zone distance is untested)**.
- **Kepler orbits, not SPICE** (Micah, 11 Dec 2026). Our own Solar System assets place bodies with `KeplerTranslation` instead of OpenSpace's SPICE-based ones, which makes planet trails cheaper. Exoplanets already use Kepler orbits, so every system works the same way, and Kepler works at any date while SPICE kernels cover fixed ranges. Rotations need replacing too: a constant rotation for planets, and the Moon aimed at Earth to stay tidally locked. OpenSpace's stock surface layer assets require its SPICE-based globe assets, so we copy their layer definitions onto our own nodes.
- **Our own blank profile** (Micah, 11 Dec 2026). OpenNova scenes start from `assets/base.asset`, which loads only the OpenNova UI, and require none of OpenSpace's stock scene, keybinding or GUI assets. OpenSpace's clock needs no SPICE asset, since the engine has the leap-second kernel built in.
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

## Platform and licensing

**Decisions (Micah, 11 Dec 2026):** Windows first. All code is MIT, matching OpenSpace. Assets and story content carry their own per-item licenses, because some will come from other people; content shipped with the game will be a mix of MIT, Creative Commons and NASA material.

How per-item licenses would work:

- **Follow the [REUSE](https://reuse.software/) convention.** Every content file gets its license and copyright either in a sidecar file (`ship.glb.license`) or in one `REUSE.toml` per folder that covers many files. License IDs use SPDX names (`MIT`, `CC-BY-4.0`, `CC-BY-SA-4.0`, `CC0-1.0`), and full texts live in a top-level `LICENSES/` folder. The `reuse lint` tool checks that nothing is missing.
- **Content-pack manifests.** Each pack in `data/` (a ship set, a storyline, a planet texture set) has a manifest listing its author, source URL, license and required attribution text. Mods use the same format, so third-party packs bring their own licenses.
- **NASA material:** most NASA imagery isn't copyrighted, but NASA's media usage guidelines still apply, such as no implied endorsement and restrictions on logos. Record it under a custom ID like `LicenseRef-NASA-Media` that points to those guidelines **(guess at the exact wording; check NASA's current guidelines before release)**.
- **Credits screen generated from metadata.** The backend reads every loaded pack's manifest and builds the attribution list the UI shows, so CC-BY attribution is never forgotten.
- **Guardrails:** CI fails a build if any shipped file lacks license data. Non-commercial (NC) or no-derivatives (ND) Creative Commons content is kept out of shipped content (Micah, 12 Dec 2026), since it limits who can redistribute or remix the game.
- **OpenSpace data:** star catalogues, planet imagery and other data downloaded by OpenSpace keep their own sources' terms. Our credits screen lists the ones the game uses.

## Key risks

| Risk | Why it matters | Mitigation |
| --- | --- | --- |
| Rules and engine split | Game rules in Node and motion in C++ means some effects land one rules tick after the event, and two places hold parts of the state | Clear ownership (engine: positions; backend: everything else); immediate generic feedback on engine events; measure in milestone 1 |
| Keeping `GameEngine` generic | Game-specific shortcuts creep in under deadline pressure and block an upstream PR | Review rule: no game nouns in the module; a tiny second demo (for example an asteroid toy) that uses it too |
| Upstream acceptance | OpenSpace maintainers may not want a game module, or may want changes | Follow OpenSpace's `AGENTS.md` style and module rules from day one; talk to maintainers before the PR; the game doesn't depend on it being merged |
| Engine weight | OpenSpace needs OpenGL 4.6, pulls in CEF, SGCT and many vcpkg packages, and builds take a long time **(guess on build time)** | Turn off unused modules with `-DOPENSPACE_MODULE_<NAME>=OFF`; ship a trimmed build and a small game profile |
| macOS through an unofficial port | The mac port is one person's work, still changing, and pins its own OpenSpace commit | Pin engine/OpenSpace to the commit the port pins and move both together with `common/scripts/repin-mac-port.sh`; check the games on a Mac after each move |
| Tracking upstream | OpenSpace master moves fast (C++23, CMake 4); our module breaks when internal APIs change | Track master during early development, then pin a commit and upgrade on purpose |
| Module placement | Master scans only its own `modules/` folder (confirmed in `modules/CMakeLists.txt`) | `common/scripts/build.ps1` links `module/gameengine` into the submodule's `modules/` with a directory junction; a patch adding an external module path is the fallback |
| CEF overlay cost and input routing | Every frame composites a browser texture; keys must go to the page in menus and to the ship in flight | Input-mode switch in `GameEngine`; keep the overlay light in flight |
| Zones and jumps | Jump transitions and a ship-locked camera near a planet are untested in OpenSpace | Prototype two zones and one jump in milestone 1 |
| Scope | EV-style games need lots of content | Data-driven content and a simple editor before writing story |
| Originality | Genre and mechanics are open, but names, factions, story, ship designs and art are not | Original setting from day one; no EV Nova assets even as placeholders |

## Races and stories

**Races, missions and events are data** (Micah, 10 Dec 2026, from ideas in Jamie's design notes).

- **Races** are sets of modifiers on dials the game already has (`freestartrader/data/races.json`), chosen on the start screen. Six of the proposed 15 are in, limited to bonuses that work today; the ones about weapons, hulls, research and fuel wait for those systems.
- **Stories** are missions and events in one branching format: messages with choices, goals and endings, one JSON file each in `freestartrader/data/stories/`. Factions keep a standing with the player, and named flags let later stories remember earlier ones. Deadlines count jumps, which fits a galaxy that ticks once per jump.
- **The story rules are pure functions in the shared package**, so the backend and the editor's play-test run the same code.
- **The story editor** is a page served by the game backend, for writers who don't work with JSON. Its API writes files in the repository, so it only answers the same computer and refuses requests from other websites.
- **The browser preview** (`preview.html`) is the normal game interface with a three.js view in place of OpenSpace, and the backend flying the ship. It exists so stories can be written and played on computers that can't run OpenSpace, such as Macs. It is a stand-in, not a second renderer to keep up to date.

## Naming

**Working names: Free Star Trader and Free Lunar Base** (Micah, 10 Dec 2026). "Open" + a game's title is the usual name for a fan reimplementation (OpenTTD, OpenRA), so "OpenNova" and "OpenMoonbase" would suggest remakes of Escape Velocity Nova and Moonbase, which these games are not. "Free" signals open source without that. Names that contain another game's title, such as "FreeSpace", are avoided. Final titles get a trademark search before release; the GitHub repository keeps its current name until then.

## Repository layout

The game repo, [micahnyc/OpenNova](https://github.com/micahnyc/OpenNova), pulls OpenSpace in as a git submodule rather than as a fork. The submodule is pinned to the OpenSpace commit that the mac port (`engine/openspace-mac-port`, also a submodule) pins, so all platforms build the same engine, and both move together on purpose (Micah, 12 Dec 2026; until then it tracked master). A submodule keeps our code separate and makes upgrades a one-line change; we switch to a fork only if we end up needing engine patches that upstream won't take.

Each game has its own folder with its own backend, UI, data and assets; pieces both games use live in `common/` (Micah, 10 Dec 2026).

```
engine/OpenSpace/          git submodule, pinned to the commit the mac port pins
engine/openspace-mac-port/ git submodule: the unofficial macOS port's build scripts and patches
module/gameengine/         generic C++ GameEngine module, OpenSpace style, upstreamable
                           (linked into engine/OpenSpace/modules at configure time)
common/
  backend/                 @common/backend: OpenSpace connection, game clock, static
                           server, save store, the stock backend's command line
  assets/                  blank base (hides OpenSpace overlays), game UI helper,
                           Kepler solar system (Sun, Earth, Moon, orbit trails)
  config/games.cfg         OpenSpace config: picks the game, its profile, localhost only
  scripts/                 build.ps1, run.ps1 -Game <game>, orbital-elements.mjs
freelunarbase/             Free Lunar Base (milestone 0)
  shared/ backend/ ui/     the game's TypeScript packages
  data/ assets/ scripts/   game data, OpenSpace assets and profile, model builder
freestartrader/            Free Star Trader (milestone 1 onwards)
notes/                     design notes
LICENSES/  LICENSE         license texts (REUSE layout); MIT for all code
```

Keeping `module/gameengine/` self-contained, with its own tests and no imports from the rest of the repo, makes it easy to split into its own repo or PR later.


## Test game: lunar base builder

A small lunar-base management game makes a good first user of `GameEngine` (Micah's idea, 11 Dec 2026). It's an original game in the colony-builder genre that the 1990 game Moonbase belongs to: place modules on the real Moon, balance air, power and money, and keep the base running. It borrows no names, art or specifics from that game.

It is to grow from a test into a real base-building game, in the spirit of that game and SimCity (Micah, 12 Dec 2026). The RPG rules for Free Star Trader, including no settlements, do not apply to it.

It uses OpenSpace's stock `OrbitalNavigator` as is, so it can start before our camera work, and it proves the module is generic because two different games use it. The camera always anchors to the Moon, never to a base module (Micah, 10 Dec 2026): a small node riding a fast-moving, heightmap-adjusted globe makes the camera jitter, especially at sped-up game time.

| Capability | Lunar base | OpenNova |
| --- | --- | --- |
| Node backend, custom UI, `game` topic, saves | Yes | Yes |
| Runtime entities | Yes: base modules, rovers | Yes: ships |
| Placing things on a globe | Yes, using the existing `GlobeTranslation` and `GlobeRotation` | No |
| Clicking a spot on the surface | Yes, new: mouse-to-globe picking **(building blocks exist; see below)** | No |
| Game clock, events, HUD markers | Yes | Yes |
| Camera | Stock `OrbitalNavigator` | New chase camera |
| Steering, `BodyTranslation`, `VelocityRotation` | Barely (rovers at most) | Yes |
| AI behaviours, collisions, projectiles | No | Yes |
| Jumps and transitions | No | Yes |
| Content licensing pipeline | Yes | Yes |

**Recommendation: build the lunar base slice first, as milestone 0.** It proves the whole non-flight stack (Windows build, Node backend replacing the stock one, custom UI in the overlay, the `game` topic, entity spawning, game clock, saves, licensed content packs) with less new C++ and no camera override. Milestone 1 (OpenNova flight, below) then adds steering, the camera, rotation, AI and collisions on a pipeline that already works.

A lunar base milestone 0 could be: place three module types on the Moon near a real landing site, run a resource tick in Node, show air and power in the UI, and save and load the base.

**Surface picking.** Yes, a click on the Moon can be computed from the camera's state, and OpenSpace already has every piece except a public "pick" call:

1. **Mouse to ray:** `DirectManipulation::computeSurfacePoint` (in `src/navigation/orbitalnavigator/directmanipulation.cpp`, used for touch) turns a normalised screen position into a world ray. It uses the inverse projection matrix and the camera's rotation and position, then intersects the ray with the node's interaction sphere (`glm::intersectRaySphere`) and returns the hit in the node's model space. It's private to the touch code, so we copy the pattern.
2. **To latitude and longitude:** the core `Ellipsoid` class (`include/openspace/util/ellipsoid.h`) has `cartesianToGeodetic2`, `geodeticSurfaceProjection` and `cartesianPosition(Geodetic3)`.
3. **Terrain:** `RenderableGlobe::getHeight(position)` returns the height-map value above the ellipsoid for a model-space point. Intersecting a sphere first, then refining a few steps along the ray with `getHeight`, gives the point on the terrain **(guess: a few iterations should be enough at base-building zoom)**.

The `GameEngine` addition is one generic call, `pickSurface(screenX, screenY, node)`, that returns latitude, longitude and height plus a `CustomEvent` on click. Any globe in OpenSpace could use it, so it's another good upstream candidate. The existing `openspace.globebrowsing.geoPositionForCamera` gives only the camera's own position, not the point under the cursor.

## First milestone and next steps

Milestone 1 is "one ship, one system, one trade": the smallest slice that touches every layer.

1. Build a pinned OpenSpace release on Windows with unused modules turned off.
2. Add a `GameEngine` module with runtime entities, one body type, input actions, a chase camera, and the `game` WebSocket topic.
3. Replace the stock backend with our Node backend: serve the UI, connect to the `game` topic, and run a 10 Hz rules tick.
4. Make a game profile with two local zones: one around a planet with a station, one around a second planet.
5. Fly one ship top-down; the backend sets its thrust and turn rate from ship data.
6. Land at the station (a proximity event), open a docking screen, buy and sell one commodity, and see credits change.
7. Jump to the second planet's zone and back using a `GameEngine` transition.
8. Save and load that state from the backend.

Done means a fresh clone builds with one script and a player can do steps 4 to 8 without seeing any stock OpenSpace UI.

## Sources

- [OpenSpace source on GitHub](https://github.com/OpenSpace/OpenSpace), master at commit 6f79909 (10 Dec 2026): `README.md`, `LICENSE.md`, `AGENTS.md`, `openspace.cfg`, `include/openspace/engine/globalscallbacks.h`, `include/openspace/topic/`, `modules/cefwebgui`, `modules/webgui`, `data/assets/util/webgui.asset`, `modules/CMakeLists.txt`
- [OpenSpace API docs](https://docs.openspaceproject.com/latest/building-content/api/index.html)
- [openspace-api-js](https://github.com/OpenSpace/openspace-api-js)
- [OpenSpace Wormhole relay server](https://github.com/OpenSpace/Wormhole)
