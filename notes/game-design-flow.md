# OpenNova game design flow

Draft, 11 Dec 2026. Status: **ideas for discussion, nothing decided here.** Anything marked *(idea)* is a proposal to react to. The technical side lives in [architecture-proposal.md](architecture-proposal.md); this page is about what the game is and how it plays.

The diagrams are Mermaid, so GitHub draws them. Edit the text blocks to change them.

## The pitch in one line

You are a pilot in a real-star galaxy. Up close you fly, trade and fight around one planet at a time (the Escape Velocity Nova side). Zoomed out, the galaxy is a map of rival powers, colonies, research and fleets (the Masters of Orion side). What you do in the cockpit moves the map, and the map changes what is waiting in the cockpit.

## Decisions so far (Micah, 11 Dec 2026)

- **Galaxy ticks once per jump.** Long jumps cost several ticks, so distance matters.
- **Everything is played from the ship view.** Trading, fighting, missions and pirates all happen with the ship on screen. No first-person narrative scenes: no walking around stations, no on-foot dialogue.
- **Feel:** Maelstrom-style arena flight, but in 3D graphics.
- **Flight plane:** ships fly on one flat plane. The camera is free to move around (tilt, orbit, pull back) when needed, but steering stays 2D.
- **Controls:** keyboard only, built so right-handed and left-handed players each get one hand on flight and the other on weapons.

  | Action | Right-handed | Left-handed |
  | --- | --- | --- |
  | Thrust forward / reverse or brake | W / S | Up / Down arrows |
  | Turn left / right | A / D | Left / Right arrows |
  | Basic guns | J | Z |
  | Secondary lasers | K | X |
  | Missiles | L | C |
  | Navigation map | N | N |
  | Missions, goals and side quests | M | M |
  | Go to (plot a multi-jump route) | G | G |

  Both sets work at the same time, so nobody has to pick a mode. Space bar, Command and Option were the first idea for weapons; the letter keys replace them because Command and Option clash with Mac system shortcuts. Space bar could stay as an extra key for the basic guns *(idea)*. Which weapon sits on which letter, and thrust versus brake on W/S, are my guesses to confirm.

- **Go to (G) plots a route of several jumps.** It preloads the sequence of jumps, and each jump costs ticks as usual. The ship must stop in every system along the way, which gives pirates a chance to intercept. So a long trip is never one uninterrupted skip; it is a string of arrivals, each of which can turn into a fight. See the go-to diagram in section 1.
- **Loose auto-targeting.** Weapons get a forgiving aim assist, so the player does not have to point perfectly. It starts loose and improves as the player upgrades the ship (better sensors and targeting outfits make it tighter, longer ranged, or faster to lock). It also gives missiles something to home on without a manual lock key.
  - **One leveled outfit (decided):** the assist is a single "targeting computer" outfit that takes one slot and is bought in levels, not a set of separate upgrades.
  - **The assist never steers the ship.** It bends shots and sets lock-ons; the player still flies. It only picks hostile targets.
  - **Level table (numbers are ideas to tune in playtests):**

    | Level | Cone each side | Range | Lock time | Tracking | Extras |
    | --- | --- | --- | --- | --- | --- |
    | Stock | about 10° | short | slow | 1 target | none |
    | 1 | about 15° | medium | slow | 1 target | on-screen lead marker |
    | 2 | about 25° | long | fast | 1 target | missiles lock faster |
    | 3 | about 30° | most of the zone | near instant | several | priority order, fire-and-forget missiles |

  - **How each weapon uses it:** guns get a small bullet bend, lasers snap to the best target in the cone, and missiles need a lock before they home.
- **Two identity choices.** A race at the start (15 of them, each with a unique bonus) and a faction late in the game (one of 5: government, rebels, pirates, traders and researchers). Everyone starts in a weak ship so early fighting is discouraged. See the storyboard section.
- **Bases can grow into outposts.** Colonization is a race strength, not a separate management game: a well-kept base can become an outpost that earns credits or research each jump.
- **Colonies become defense bases.** The player can build and hold defense bases; there is no colony management. **Bases need maintenance and can be destroyed.** Upkeep and loss give pirates a reason to raid and the player a reason to keep coming back.

Our reading of "all playable in ship view": menus for trade, missions and outfitting appear as panels over the ship view, and story is delivered as text and comms, never as a character you walk around as. See the open questions if that is not what you meant.

## 1. Moment to moment: the pilot loop

This is the layer from the architecture proposal: free flight inside one local zone, comms panels over the ship view, and jumps between zones. It replaces the proposal's "docking screen" idea with a panel that opens while you are parked at or hailing a planet or station.

```mermaid
flowchart TD
    A([Start: ship in a zone around a planet]) --> B{What now?}
    B -->|Fly| C[Fly the zone: traffic, stations, hazards]
    C --> D{Encounter?}
    D -->|Hostile ship| E[Combat]
    D -->|Friendly or neutral| F[Hail: trade, news, mission offer]
    D -->|Nothing| B
    E --> G{Outcome}
    G -->|Win| H[Loot, bounty, reputation change]
    G -->|Flee| B
    G -->|Lose| I[Ship lost: respawn at last dock, penalty]
    H --> B
    I --> B
    F --> B
    B -->|Park at or hail a planet or station| J[Comms panel over the ship view]
    J --> K[Trade commodities]
    J --> L[Mission board]
    J --> M[Outfit and repair ship]
    J --> N[Rumours and contacts, as text]
    J --> O[Save]
    K --> B
    L --> B
    M --> B
    N --> B
    O --> B
    B -->|Build or supply a defense base| DB[Place base in the zone, stock it with turrets and ammo]
    DB --> B
    B -->|Jump| P[Pick destination on galaxy map]
    P --> Q{Range and fuel OK?}
    Q -->|No| B
    Q -->|Yes| R[Spool up, jump transition]
    R --> A
```

### Go to: multi-jump routes

```mermaid
flowchart TD
    G0([Press G, pick a destination]) --> G1[Plan route: list of systems and total ticks]
    G1 --> G2{Fuel and range OK for every leg?}
    G2 -->|No| G3[Show the problem, player changes the plan]
    G2 -->|Yes| G4[Jump to next system on the route]
    G4 --> G5[Galaxy advances the ticks for that leg]
    G5 --> G6[Arrive and stop in the system]
    G6 --> G7{Pirates or others intercept?}
    G7 -->|Yes| G8[Encounter in the zone: fight, flee or pay off]
    G7 -->|No| G9{More legs left?}
    G8 --> G10{Survived and still able to continue?}
    G10 -->|No| G11[Route cancelled]
    G10 -->|Yes| G9
    G9 -->|Yes| G4
    G9 -->|No| G12([Arrived at destination])
```

The intercept chance could depend on the system's danger, how much cargo you carry, and your reputation with local factions *(idea)*. Defense bases in a system could lower it, which gives bases a job on the routes you use most *(idea)*.

## 2. The big picture: the strategic layer *(idea)*

The Masters of Orion half. It runs in the Node backend as game rules and the player sees it on the galaxy map, so it does not need real-time engine work.

```mermaid
flowchart TD
    S([Galaxy turn tick, on each player jump]) --> T[Empires act: expand, research, build fleets]
    T --> U[Economy update: production, trade routes, prices]
    U --> V[Fleets move between stars]
    V --> W{Contact with player or contested system?}
    W -->|Yes| X[Spawn encounter in that zone]
    W -->|No| Y[Resolve abstractly in backend]
    X --> Z[Player flies it: combat, blockade, rescue]
    Z --> AA[Result feeds back: control, supply, reputation]
    Y --> AB[News feed for the player]
    AA --> AB
    AB --> S
```

**Leaning (Micah, 11 Dec 2026): the galaxy ticks once per jump.** Each jump advances the galaxy one turn, so flying around a zone is free but travel has a cost. Still an open discussion, not a decision. Alternatives were real time (the clock runs while you fly) and a player-chosen "end turn".

Things to talk through with per-jump ticking:
- **Jump cost is the pacing dial.** Longer jumps could advance more than one tick, which makes distance matter.
- **Staying put is safe.** Trading or fighting inside one zone never moves the galaxy, so we may need a reason not to sit and grind *(idea: docking or time-limited missions also cost a tick)*.
- **Missions get natural deadlines** counted in jumps, which is easy to explain to the player.
- **It fits the architecture.** The backend runs one galaxy update per jump event, with no timer to keep in sync with the engine.

## 3. How the two layers connect

```mermaid
flowchart LR
    subgraph Pilot["Pilot layer (EV Nova side)"]
        P1[Flying and combat]
        P2[Trading]
        P3[Missions]
        P4[Ship and outfits]
    end
    subgraph Galaxy["Galaxy layer (MoO side)"]
        G1[Empires and factions]
        G2[Defense bases and outposts]
        G3[Research]
        G4[Fleets and borders]
    end
    P3 -->|Mission results shift power| G1
    P2 -->|Trade volume moves prices and supply| G2
    P1 -->|Battles change who holds a system| G4
    G1 -->|Wars and treaties create missions| P3
    G3 -->|New tech unlocks outfits and hulls| P4
    G2 -->|Bases give safe places to resupply and trade| P2
    P1 -->|Pirate raids test your bases| G2
    G4 -->|Borders decide who is hostile where| P1
```

## 4. Feature map and rough order

Tags: **M0** lunar-base test game, **M1** one ship / one system / one trade, **M2** and later are suggestions.

```mermaid
flowchart TD
    ROOT((OpenNova))
    ROOT --> F1[Flight]
    ROOT --> F2[Economy]
    ROOT --> F3[Missions and story]
    ROOT --> F4[Galaxy]
    ROOT --> F5[Ships]
    ROOT --> F6[Platform]

    F1 --> F1a[3D chase camera, Maelstrom-style arena feel - M1]
    F1 --> F1b[WASD thrust, turn, drift steering - M1]
    F1 --> F1c[Weapons and projectiles - M2]
    F1 --> F1d[AI behaviours - M2]
    F1 --> F1e[Jump transitions - M1]

    F2 --> F2a[One commodity buy and sell - M1]
    F2 --> F2b[Many commodities, regional prices - M2]
    F2 --> F2c[Trade routes shift prices - M3]

    F3 --> F3a[Mission board - M2]
    F3 --> F3b[Branching storyline - M3]
    F3 --> F3c[Faction reputation - M2]

    F4 --> F4a[Real star map - M1]
    F4 --> F4b[Empires, borders, turns - M3]
    F4 --> F4c[Defense bases you build and hold - M3]
    F4 --> F4d[Research tree - M3]

    F5 --> F5a[Hulls and outfits as data - M1]
    F5 --> F5b[Shipyard and outfitter screens - M2]
    F5 --> F5c[Capturing and escorting - M3]

    F6 --> F6a[Lunar base test game - M0]
    F6 --> F6b[Saves - M1]
    F6 --> F6c[Spectator mode - later]
    F6 --> F6d[Multiplayer - later]
```

## 5. Storyboard skeleton *(idea)*

Placeholders so we can fill in the real story together. Names, factions and plot stay original; nothing comes from Escape Velocity Nova.

```mermaid
flowchart LR
    ACT1["Act 1: Small start<br/>One ship, one planet, a debt or a debt-like reason to earn"] --> ACT2["Act 2: The wider map<br/>Learn the factions, pick sides or stay independent"]
    ACT2 --> ACT3["Act 3: The turn<br/>A galaxy-scale event the player's choices shaped"]
    ACT3 --> END{Endings}
    END --> E1[Ending: one power rises]
    END --> E2[Ending: balance holds]
    END --> E3[Ending: you leave it behind]
```

### Two choices: a race at the start, a faction late in the game *(Micah's direction, 11 Dec 2026)*

The player makes two separate choices at different points:

1. **Race, at the start.** Pick from **15 races**. Each race gives different starting bonuses and a different home region. Everyone starts in the same **weak ship**, so fighting is a bad idea early. That nudges the player toward trading, hauling, exploring or sneaking, so they find their own path: a "choose your own adventure" opening.
2. **Faction, late in the game.** Pick one of **5** to join. This is the big allegiance choice that shapes the second half, and it comes after the player has seen the galaxy and earned the right to choose.

Race is who you are. Faction is what you do about the galaxy's problems. Because they are separate, any race can end up in any faction, which multiplies the variety without writing a full story per combination.

**Decided (Micah, 11 Dec 2026): 15 races and 5 factions, and every race has a unique bonus.** Inspiration comes from the *roles* in Escape Velocity Nova and Starfield: traders, scientists, warriors, settlers, government, rebels, pirates. We take the roles, not names, art or lore. Every race and faction below is an original working title, to be renamed.

**Races** *(working titles and bonuses are ideas)*

Each race has one unique bonus and one weakness, so no race is best at everything. They cluster into six playstyles, with a few races each:

| # | Working title | Playstyle | Unique bonus | Weakness |
| --- | --- | --- | --- | --- |
| 1 | Ledgerfolk | Trade | Best sell prices everywhere | Thin hull |
| 2 | Caravan Kin | Trade | Extra cargo space and cheap fuel | One fewer weapon slot |
| 3 | Tollwrights | Trade | Pay no tolls and bribes at ports | Low cargo space |
| 4 | Lumen Scholars | Research | Research finishes faster | Low starting credits |
| 5 | Deep Cartographers | Research and exploring | Reveal more of the map, longer jump range | Fragile ship |
| 6 | Archivists | Research | Salvage turns up rare tech | Slow ship |
| 7 | Hearthwrights | Colonization | Bases cost less to build and run | Slow ship |
| 8 | Seedborn | Colonization | Outposts grow fastest | Weak weapons |
| 9 | Stonemasons | Colonization and defense | Base turrets hit much harder | Poor trade prices |
| 10 | Ironhands | Combat | Strongest hull, extra missile damage | Poor trade prices |
| 11 | Skyhawk Clans | Combat | Tight turning, wide targeting cone from the start | Small cargo hold |
| 12 | Mender Collective | Support | Cheap and fast repairs for ships and bases | Low firepower |
| 13 | Veilrunners | Stealth and outlaw | Far fewer pirate intercepts, cheap contraband | Wanted in order-keeping systems |
| 14 | Reaver Kin | Outlaw | Pirates start friendly and can be bought off cheaply | Order-keepers start hostile |
| 15 | Drifters | Survival | Best fuel efficiency, free slow self-repair | Few contacts and missions |

Bonuses are built from a small set of dials (credits, cargo, hull, targeting level, jump range, base cost, prices, intercept chance, research speed), so 15 races stay data, not code. Each race also gets a home region among real stars, a few friendly and unfriendly neighbours, and a short intro text.

**Factions** *(5, described by role, working titles)*

| Faction | Role | What joining offers | Pulls the player toward |
| --- | --- | --- | --- |
| The Concord | The federation: the established government | Safe space, warship hulls, bounties on pirates | Order and combat |
| The Free Reach | The rebels: against the Concord | Hidden bases, ship upgrades, sabotage missions | Resistance |
| The Corsair Syndicate | The pirates | Raiding, black-market goods, fewer intercepts | Smuggling and piracy |
| The Merchant League | The trade combine | Best prices, trade routes, contracts | Economy |
| The Survey Order | The research and exploration order | Top targeting and sensor tech, research | Exploration and tech |

Each faction has friends and enemies among the others. Joining one costs standing with its rivals, which makes the choice matter. Staying independent could be a sixth path *(idea)*.

**Colonization.** Earlier we decided colonies would be defense bases with no colony management. Colonization is now a race strength (Hearthwrights, Seedborn, Stonemasons), so we need to settle how it fits. **Decided (Micah, 11 Dec 2026):** a defense base is where you start, and a well-kept base can grow into an outpost that produces credits or research each jump. It is still handled from the ship view with a panel, with no first-person scenes and no city management. The colonization races (Hearthwrights, Seedborn, Stonemasons) are better at this. See the open questions for the details still to settle.

```mermaid
flowchart TD
    S0([New game]) --> S1[Pick one of 15 races]
    S1 --> S2[Weak starter ship plus the race's bonuses, home region]
    S2 --> S3{First moves}
    S3 --> T1[Haul cargo for a modest profit]
    S3 --> T2[Explore nearby systems]
    S3 --> T3[Run risky contracts]
    S3 --> T4[Follow a race-specific story thread]
    T1 --> U[Earn credits, buy outfits and a better ship]
    T2 --> U
    T3 --> U
    T4 --> U
    U --> M1[Mid game: meet the factions, do jobs for any of them]
    M1 --> V{Late game: join one of 5 factions}
    V --> W1[Faction storyline and perks]
    V --> W2[Stay independent]
    W1 --> X([Act 3: the turn])
    W2 --> X
```

Why a weak ship works with go-to routes: every stop on a long route risks a pirate intercept, so a weak ship plans routes carefully, avoids dangerous systems, and values the targeting computer and escape tools (fast jump spool, decoys, paying off pirates *(idea)*).

**Scope warning.** 15 races is a lot of content. Keeping races as data (a few stats plus short text) and making the story depend mostly on the faction choice keeps the work reasonable. Starting with about 6 races and growing to 15 later is a fair plan.

Questions to answer before writing scenes: who is the player, what do they want in the first ten minutes, and what is the thing in the galaxy that changes?

## 6. Open questions

1. **Galaxy clock:** per jump, with long jumps costing several ticks (decided, section 2). Still open: how many ticks per distance, and does parking at a station cost one?
2. **Defense bases:** maintenance and destruction are decided. Open: what does maintenance cost (credits, supplies you deliver, repair visits), what happens to an unmaintained base (decays, shuts down, goes to pirates), can it be rebuilt, and how many can you hold? Does upkeep tick per jump like everything else?
2a. **Ship-view menus:** is a panel over the ship view (trade, missions, outfitting) acceptable, or should even that happen in flight, for example by hailing a station and answering by key?
3. **Does the galaxy run without you?** If yes, it can leave you behind; if no, it is a backdrop.
4. **Combat style:** Maelstrom-style arcade on one flight plane (decided). Open items:
   - **Key layout.** Settled for now: WASD or arrows to fly, JKL or ZXC to fire (see Decisions). Same keys on every platform, and no modifier keys. Open: remappable bindings, gamepad support, and what other keys we need (target lock, map, hail or park, pause, camera).
   - **Auto-targeting:** one leveled targeting-computer outfit (decided, see Decisions). Open: the real numbers per level, how many levels there should be, price and slot size, whether the player can still pick a target by hand, whether pirates use the same levels, and how the assist is shown on screen (reticle, lead marker).
   - **Go-to routes:** how is the intercept chance worked out, can the player skip an encounter by paying a toll or cargo, and can they cancel a route midway?
   - **Ammo and heat:** do the three weapon types have different limits (unlimited guns, charged lasers, finite missiles)?
   - **Free camera:** what moves it (mouse, keys), and does it snap back behind the ship?
5. **Win condition:** a story ending, a score, or open-ended play?
5a. **Races:** do they differ only by bonuses, or also by looks, ships and story? Can a race change how other races treat you? Which bonuses are too strong or too weak?
5b. **Factions:** what does joining cost, can you leave, and how do the five rivals relate? Is staying independent a sixth path?
5c. **Colonization:** a base can grow into an outpost that earns income (decided). Open: how many jumps of upkeep before it grows, what it produces and how much, what it needs (supplies, protection), what happens if pirates or a rival faction take it, and how many outposts you can hold.
5d. **Weak start:** how weak, and for how long? What is the first escape tool when a pirate shows up, and is there a safe starting zone?
6. **Single player first?** The architecture notes assume yes, with spectator mode later.
7. **Platform:** still unresolved from the architecture notes. OpenSpace does not run on macOS, so builds need Windows or Linux.
