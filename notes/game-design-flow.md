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
- **Races peak at different times.** Some are strongest early, some mid-game, and some late. See the race pacing table. A late race's minuses fade over time.
- **Custom races are an option** on top of the 15 presets. Every preset race has two pluses and two minuses, and no two share the same combination. An industrialist race (better at building ships) is part of the roster.
- **You cannot do everything on the first turn.** The player spends a small starting pool on one main thing (one of the options offered from a pool of 35: a base, a scout ship, industry and so on), and can always do things in orbit. One nearby system is open for expansion at the start; after that, expansion is unlocked through the skill tree, missions, trade, or a pirated ship. Each planet has a unique set of atmosphere traits that decide what tech you need to settle it. See the storyboard section.
- **Background pick is in.** On top of race, the player picks a background (three options per race). Race and background decide which starting options are open to them.
- **Society is part of the skill tree.** Politics and religion keep outpost populations growing and happy. **Population is also the ground force:** the people of an outpost are its troops, and happiness decides how well they fight.
- **A skill tree is part of the game** (Micah, 11 Dec 2026). Details not decided; see the open questions.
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

**Rule (Micah, 11 Dec 2026): every race has two pluses and two minuses, and no two races share the same combination.** This replaces the earlier one-plus-one-minus rule and the two-plus-one-minus version before it. No race is best at everything. Races cluster into seven playstyles: trade, research and exploring, colonization, industry, combat, outlaw and survival.

| # | Working title | Playstyle | Plus 1 | Plus 2 | Minus 1 | Minus 2 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Ledgerfolk | Trade | Best sell prices everywhere | More trade contracts offered | Thin hull | Weapons cost more |
| 2 | Caravan Kin | Trade | Largest cargo hold | Cheap fuel | One fewer weapon slot | Slow top speed |
| 3 | Tollwrights | Trade | No tolls or bribes at ports | Start with a trade license | Small cargo hold | Poor research |
| 4 | Lumen Scholars | Research | Research finishes fastest | Skills are learned faster | Low starting credits | Weak weapons |
| 5 | Deep Cartographers | Exploring | Longest jump range | Reveal more of the map | Fragile ship | Poor trade prices |
| 6 | Archivists | Research | Salvage turns up rare tech | Pirated ships teach more skills | Slow ship | Low starting credits |
| 7 | Hearthwrights | Colonization | Bases are cheapest to build and run | Bases repair themselves slowly | Poor trade prices | Short jump range |
| 8 | Seedborn | Colonization | Outposts grow fastest | Outposts produce more | Weak weapons | Slow top speed |
| 9 | Stonemasons | Colonization | Can build bases and outposts on hostile worlds others can't *(from the Silicoids)* | Base turrets hit much harder | Outposts grow slowly | Poor research |
| 10 | Ironhands | Combat | Strongest hull | Extra missile damage | Slow turning | Poor trade prices |
| 11 | Skyhawk Clans | Combat | Widest starting targeting cone | Fastest top speed | Small cargo hold | Thin hull |
| 12 | Forgewrights | Industrialist | Ships cost less to build and buy | Ships finish faster at shipyards | Poor research | Few contacts and missions |
| 13 | Veilrunners | Outlaw | Master spies: espionage and sabotage missions *(from the Darloks)* | Far fewer pirate intercepts | Wanted in order-keeping systems | Small cargo hold |
| 14 | Reaver Kin | Outlaw | Pirates start friendly and are cheap to bribe | Boarding and plunder yield more | Order-keepers start hostile | Faction standing is harder to raise |
| 15 | Drifters | Survival | Free slow self-repair | Best fuel efficiency | Few contacts and missions | Weak weapons |

Changes in this version: every race gained a second minus, so each race now has the same number of pluses and minuses and the gains cost something. Some minuses are strong on purpose (a Reaver Kin starting hostile with law-keepers, a Veilrunner being wanted), so a few starts are harder than others. That is part of the choice, but it needs balancing in playtests.

**Pacing: early, mid and late races** *(Micah's direction, 11 Dec 2026; the assignments below are my ideas)*

Races are not all strong at the same time. Some are best for the early game, some for the middle, and some come into their own late. That gives each race a different arc across a whole game and makes the race choice a choice about *when* you want to be strong. Five races for each phase:

| Peak | Race | Early game | Late game |
| --- | --- | --- | --- |
| Early | Caravan Kin | Cheap fuel and a big hold mean easy first profits | Gains level off; slow ship and fewer weapons hold them back |
| Early | Tollwrights | No tolls and a free license make the first routes smooth | Little room to grow; poor research falls behind |
| Early | Skyhawk Clans | Wide targeting cone and speed make early fights survivable | Small hold and thin hull fall behind bigger ships |
| Early | Ironhands | Strong hull gets through early pirates | Slow turning and poor trade hold them back |
| Early | Drifters | Free self-repair and fuel savings keep a weak shuttle alive | Few contacts limit later missions |
| Mid | Ledgerfolk | Thin hull and costly weapons make early fights risky | Trade contracts and best prices peak once you have routes |
| Mid | Deep Cartographers | Fragile and cash-poor at first | Range and map reveal shine once you have a few systems to link |
| Mid | Hearthwrights | Cheap bases pay off after the first outpost | Short jump range limits wide expansion |
| Mid | Veilrunners | Wanted status hurts at the start | Spy skills and fewer intercepts peak once you have contacts |
| Mid | Reaver Kin | Law-keepers hostile from the start | Friendly pirates and plunder pay off in lawless space |
| Late | Lumen Scholars | Low credits and weak weapons make the opening slow | Fast research and skill learning snowball |
| Late | Archivists | Slow ship and little cash | Rare tech and pirated-ship skills compound over time |
| Late | Seedborn | Weak weapons and slow ship | Outposts grow and produce more the longer you hold them |
| Late | Stonemasons | Slow outpost growth at first | Hostile-world builds and heavy turrets dominate late |
| Late | Forgewrights | Poor research and few contacts at first | Cheap, fast ships scale into a fleet later |

*How the phases are defined (idea):* game progress is measured in ticks and milestones, such as the first outpost, the tenth system visited, or joining a faction. Early is before the first expansion, mid runs through the expansion phase, and late starts at the faction choice.

*Decided (Micah, 11 Dec 2026): a late race's minuses fade over time.* They are strongest at the start and soften at each milestone (first outpost, tenth system visited, faction choice), until they are small or gone. Fading is easier to explain to the player than minuses that stay and are outweighed. **The fade happens in sharp steps at milestones (decided), not as a smooth ramp.** Each milestone visibly drops a minus, so the player can see and feel it. Open: whether early races' pluses fade in the same way, and how many milestone steps there are.

*Making the arc real (idea):* early races have strong pluses from the start that stop growing, and their minuses bite harder later. Late races have strong minuses at the start that soften at milestones, and their pluses grow with time or skill. That way a late race isn't punished for ever, and an early race can't coast to the end. Mid races peak in the middle, so they are the safest all-rounders.

*Risks:* a late race has to survive the early game, so its first few hours need a gentler start than the others. The weak shuttle opening and the escape tools help here, and the pacing needs playtesting.

**Industrialist** *(idea)*: "building ships" first means buying hulls cheaper and faster at shipyards. It could also grow later into building escort fleets or selling ships to other factions. Any more than that is not decided.

**Custom race (decided):** after the 15 presets the player can build their own race with a point-buy screen, as Master of Orion II does. Strengths cost points, and weaknesses give points back. The same two-pluses-two-minuses balance can be a starting rule, or the screen can allow other mixes so long as the points balance *(open)*.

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

### Opening turn: you can't do everything *(Micah's direction, 11 Dec 2026)*

**You start in a small shuttle at a spaceport.** The spaceport has a lot on offer, but what it lets you do depends on your race, background, home planet and shuttle. You start with a small pool of resources and have to choose what to spend them on. One thing is available right away, and the rest has to be earned. This is the first "choose your own adventure" decision, before any story starts.

**A pool of 35 starting options** *(Micah, 11 Dec 2026: 35 different things; the names below are my ideas to react to)*

The game has 35 possible things to spend your starting resources on. You never see all 35. Which ones you are offered depends on your race, your background, and your home ship and planet, and some of them come with randomized details.

| Group | Options |
| --- | --- |
| Build and base | 1 Defense base, 2 Mining rig, 3 Shipyard head start, 4 Refinery, 5 Atmosphere processor, 6 Orbital station, 7 Power array |
| Ships and outfits | 8 Scout ship, 9 Hire escorts, 10 Ship upgrade (targeting computer, armor or a weapon), 11 Cargo hauler, 12 Salvage tug, 13 Escape pod and panic-jump upgrade, 14 Repair drones |
| Trade | 15 Trade cargo, 16 Contraband stash, 17 Trade license, 18 Trading post at a port, 19 Futures contract (buy now, sell later) |
| Research and knowledge | 20 Fund research, 21 Buy a blueprint, 22 Survey probe, 23 Atmospheric analysis lab, 24 Hire a scholar |
| Factions and people | 25 Buy faction standing, 26 Spy network, 27 Hire a crew member, 28 Bounty hunter license, 29 Smuggler contacts, 30 Pay pirate protection, 31 Safe house |
| Survival and travel | 32 Fuel cache, 33 Jump beacon (cheaper jumps on a route), 34 Life-support kit (survive one hostile atmosphere), 35 Hidden stash (recover cargo if you lose a ship) |

**What decides which ones you see** *(idea for how it works)*:
- **Race and background.** Each option carries tags. A Veilrunner offers the spy network; a Forgewright offers the shipyard head start; some options are closed to some starts. Only some options are open to each race and background.
- **Home planet and its atmosphere.** The planet you start on has atmosphere traits. They decide what is possible there: a mining rig needs rock to dig into, an atmosphere processor needs an air to work on, and the life-support kit only matters near a hostile atmosphere. Things the planet can't support simply aren't offered.
- **Home ship.** Everyone starts in the same small shuttle, so the ship is mostly a limit rather than a filter: the shuttle's small hold and few slots close off things that need more room, like the cargo hauler. Races may still tweak the shuttle a little *(idea)*.
- **Randomized details.** The option stays the same but its contents are rolled from where you started. A mining rig might produce a metal, a gas or ice depending on the planet. A blueprint might be one of several. A trade cargo might be a different good each time. This is what makes two games with the same race feel different.
- **Selection (decided):** each player sees exactly **9 options** from the pool of 35, chosen by all the factors above. The game always makes sure a few of the 9 are safe, useful starts so nobody begins with nothing good *(idea)*.

**Orbit actions are free.** Besides spending resources, you can always do things in orbit from the ship view: scan the planet, talk to the port, take a job, trade, and mine or salvage. These cost time (ticks) but not the starting pool.

**One nearby system is open to expand into at the start.** Everything beyond it has to be unlocked.

```mermaid
flowchart TD
    A0([Start: small shuttle at a spaceport]) --> A1[Starting resource pool]
    A1 --> P[Pool of 35 options]
    P --> F1[Filter by race and background]
    F1 --> F2[Filter by home planet atmosphere and ship]
    F2 --> F3[Roll random details, such as what a rig produces]
    F3 --> N9[Spaceport shows 9 options]
    N9 --> A2{Spend on one of the options shown}
    A2 --> C[Orbit actions: scan, trade, take jobs, mine]
    C --> D[Earn resources and learn things]
    D --> E{How do you unlock more systems?}
    E --> F4[Skill tree]
    E --> F5[Missions]
    E --> F6[Trade: buy knowledge or tech]
    E --> F7[Pirated ship: salvage its tech]
    F4 --> G[Expand into a new system]
    F5 --> G
    F6 --> G
    F7 --> G
```

**Planets and atmospheres** *(idea)*

Each planet has its own unique set of atmosphere traits. A planet can be breathable, thin, thick, toxic, corrosive, methane-rich, hot, cold, and so on, in its own combination. To build a base or outpost on a planet you need the tech to cope with that planet's traits:

| Atmosphere trait | Needs |
| --- | --- |
| Breathable | Nothing special |
| Thin or none | Sealed habitats |
| Thick or crushing | Pressure-hardened structures |
| Toxic | Filtered life support |
| Corrosive | Resistant materials |
| Extreme hot or cold | Climate shielding |

So the skill tree, missions, trade and pirated ships don't only give raw power. They give *knowledge of how to live somewhere*, and each new piece of knowledge opens up a new set of planets to expand to. The Stonemasons (hostile-world builder) start with a head start on this.

Real planets (decided earlier) already have real atmosphere data in OpenSpace for the Solar System, but exoplanets only have measured values like mass, size and temperature. We would generate their atmosphere traits from those values, the same way we generate their textures *(see the architecture notes)*.

**The starting spaceport** *(sketch, my ideas to react to)*

The spaceport is where the game opens. It follows the ship-view rule: no walking around, no first-person scenes. You are in the shuttle, in 3D, parked in the port's bay with the planet behind it.

*What you see.* The shuttle sits in a docking bay or on a pad. Around it are the port's structures, other ships coming and going, and the planet in the background. A small prompt reads "Hail the port." Pressing it opens the offer board as a panel over the ship view, as we already decided for all menus.

*What the offer board looks like.* Nine cards in a three-by-three grid:

```text
+-------------------+-------------------+-------------------+
| Mining rig        | Scout ship        | Trade cargo       |
| Cost: 40          | Cost: 55          | Cost: 30          |
| Yields: iron ore  | Reveals: 3 stars  | Goods: spices     |
| Why: rocky world, | Why: shuttle      | Why: Ledgerfolk   |
| your background   | has the slot      | race bonus        |
+-------------------+-------------------+-------------------+
| Buy a blueprint   | Spy network       | Fuel cache        |
| ...               | ...               | ...               |
+-------------------+-------------------+-------------------+
| ...               | ...               | ...               |
+-------------------+-------------------+-------------------+
Pool left: 100        [ Orbit actions ]        [ Confirm ]
```

Each card shows its name, its cost from your pool, what it gives (with any random details already rolled, so the player knows what they are buying), and a short "why" line that says which race, background, planet or ship factor opened it. The "why" line teaches the player how the filters work.

*Locked options (idea).* A few greyed-out cards from the other 26 could show why they are closed ("needs life support for thin air"). That hints at what the skill tree and later expansion will unlock, and it makes the choice feel bigger than nine. These would not count toward the nine.

*Orbit actions before you choose.* The "Orbit actions" button lets the player scan the planet, read the news, talk to the port or take a small job before committing. Time cost in ticks is still to be decided.

*How the spaceport changes by planet.* The atmosphere sets what kind of port it is, so each start looks and feels different:

| Planet type | Spaceport look |
| --- | --- |
| Breathable | Open pads and a town beyond the bay |
| Thin or none | Sealed domes and pressurized hangars |
| Thick or crushing | A floating or high-altitude platform |
| Toxic or corrosive | A tough, armoured port with filtered air locks |
| Extreme hot or cold | A port built into rock or ice, with shielding |

The port also decides a little of the offer: a floating platform sells different goods and services than a mining dome.

*After the choice.* The player confirms one card, the resources are spent, the port's panel closes, and the shuttle is free to fly. The spaceport remains as the home port: the same panel later becomes the trade, missions and outfitting screen from the pilot loop, so the opening is the first use of a menu the player will see again and again.

```mermaid
flowchart TD
    P0([Shuttle parked in the spaceport bay]) --> P1[Prompt: hail the port]
    P1 --> P2[Offer board opens over the ship view]
    P2 --> P3[Nine option cards, with cost, rolled details and a why line]
    P3 --> P4{What now?}
    P4 -->|Look around first| P5[Orbit actions: scan, news, small job]
    P5 --> P3
    P4 -->|Pick a card| P6[Confirm the choice]
    P6 --> P7[Resources spent, option starts]
    P7 --> P8[Board closes, shuttle is free to fly]
    P8 --> P9([Spaceport becomes the home port: trade, missions, outfitting])
```

**Backgrounds** *(sketch, my ideas to react to)*

A background is who you were before the game starts. You pick one of three that your race offers. It does three small things: it opens a set of starting options, it gives one small perk, and it adds a line of origin text. It never closes the safe starts, and it is not a second race.

To keep 15 races times 3 backgrounds manageable, there are **nine background templates**, each tied to certain options from the pool of 35 (numbers refer to the list above). Every race gets three of them, dressed in its own names.

| Template | Opens these options | Small perk |
| --- | --- | --- |
| A. Dockhand | 3 Shipyard head start, 12 Salvage tug, 14 Repair drones | Cheaper repairs early on |
| B. Scholar | 20 Fund research, 21 Blueprint, 22 Survey probe, 23 Analysis lab, 24 Hire a scholar | First skill point comes sooner |
| C. Smuggler | 16 Contraband, 26 Spy network, 29 Smuggler contacts, 30 Pirate protection | Fewer early pirate intercepts |
| D. Colonist | 1 Defense base, 2 Mining rig, 5 Atmosphere processor, 7 Power array | Cheaper first base |
| E. Soldier | 9 Escorts, 13 Escape pod, 28 Bounty hunter license, 31 Safe house | Starts with a better targeting assist |
| F. Merchant heir | 15 Trade cargo, 17 Trade license, 18 Trading post, 19 Futures contract | Better early sell prices |
| G. Prospector | 2 Mining rig, 4 Refinery, 11 Cargo hauler, 6 Orbital station | Rolled rig output is better |
| H. Diplomat's aide | 25 Faction standing, 27 Crew member, 17 Trade license, 31 Safe house | Starts with a little standing with one faction |
| I. Wanderer | 8 Scout ship, 33 Jump beacon, 34 Life-support kit, 35 Hidden stash | Slightly longer jump range |

**Always open to everyone (the safe starts):** 10 Ship upgrade, 15 Trade cargo and 32 Fuel cache. These are what guarantees nobody opens with nothing useful.

**Backgrounds by race** (letter is the template; names are working titles):

| Race | Background 1 | Background 2 | Background 3 |
| --- | --- | --- | --- |
| Ledgerfolk | Counting-house heir (F) | Guild envoy's aide (H) | Back-alley bookkeeper (C) |
| Caravan Kin | Convoy brat (F) | Route scout (I) | Ore hauler (G) |
| Tollwrights | Gatekeeper's child (F) | Customs clerk (H) | Gate mechanic (A) |
| Lumen Scholars | Apprentice (B) | Lab tech (A) | Academy liaison (H) |
| Deep Cartographers | Survey pilot (I) | Star-chart scribe (B) | Probe wrangler (G) |
| Archivists | Record keeper (B) | Wreck picker (G) | Vault mechanic (A) |
| Hearthwrights | Settlement kid (D) | Builder's apprentice (A) | Market steward (F) |
| Seedborn | Greenhouse hand (D) | Seed-bank scholar (B) | Pilgrim (I) |
| Stonemasons | Dome builder (D) | Quarry foreman (G) | Wall guard (E) |
| Ironhands | Fleet cadet (E) | Forge hand (A) | Mine escort (G) |
| Skyhawk Clans | Clan pilot (E) | Racer (I) | Pass runner (C) |
| Forgewrights | Yard apprentice (A) | Hull broker (F) | Design student (B) |
| Veilrunners | Informant (C) | Quiet envoy (H) | Shadow courier (I) |
| Reaver Kin | Raider cub (C) | Boarding hand (E) | Chop-shop kid (A) |
| Drifters | Long-haul wanderer (I) | Scrap prospector (G) | Border runner (C) |

**How it combines.** The 9 options you are offered come from the pool of 35 like this: the three safe starts, the options your background opens, the options your race's bonus opens (a Veilrunner's spy network, a Forgewright's shipyard head start), then everything is cut by what the planet and shuttle allow, and the game fills the nine slots from what is left. A background opens roughly four to five options, so with the race and safe ones there is always plenty to fill nine.

**Why it works for the story.** The same race can start as three kinds of person, and the same background appears in several races with different flavor. A Dockhand Forgewright and a Dockhand Tollwright share the options but not the home, the neighbours or the intro text.

### Skill tree *(sketch, my ideas to react to)*

The skill tree is the player's personal knowledge and abilities. It is not the same as ship outfits (things bolted onto the ship) or research (new ship tech for the galaxy). A skill is something the *pilot* knows how to do.

**How you learn skills.** You don't just spend points. From your direction, expansion and new abilities are *learned*, and there are three ways to learn them:

| Source | How it works | Example |
| --- | --- | --- |
| Missions | A job teaches you something as its reward | A rescue mission teaches you how to fly in a debris field |
| Trade | You buy knowledge, a manual or a trainer's time | Buy a manual on sealed habitats at a port |
| Pirated ships | Capture or salvage a ship and you learn from its systems | Salvaging a pirate cruiser reveals how its shields cope with corrosive air |

Learning a skill makes it *available*. Then a skill point or credits finish the job *(idea; the exact cost is open)*. That way a player can't just grind points to get everything, and the sources you pick shape your path. It also means the way you play decides what you can become, which is the "choose your own adventure" idea again.

**Balance fix (Micah, 11 Dec 2026): the tree leaned too hard on the ship.** Before, 8 of the 16 categories were about the ship itself (Piloting, Gunnery, Missiles, Defense and Armor, Targeting and Sensors, Engineering, Navigation, Shipbuilding), so a player who wanted to be good at anything else would still feel pulled into spending on ship skills. The fix has three parts.

1. **Fewer ship categories.** Gunnery and Missiles are merged into one *Weapons* category, and Navigation moves out of the ship group into a new *Exploration* category. That brings ship-focused categories down from 8 of 16 to 6 of 18 (after Society is added): Piloting, Targeting and Sensors, Weapons, Defense and Armor, Engineering, and Industry and Shipbuilding. A new *Logistics* category (hauling, depots, supply chains) fills the freed slot on the non-ship side.
2. **Every family has headline skills** that are as tempting as a ship upgrade (the table after the diagram).
3. **Different kinds of reward.** Ship skills mostly make numbers better. Skills in other families *open new things to do*: new spaceport offers, new missions, new places to settle, new ways to earn. A player choosing between a faster ship and a first spy network or a first outpost should feel a real choice. *(idea, to tune in playtests)*

**18 categories, 9 to 10 skills each (Micah, 11 Dec 2026; it was 16 until Society was added).** 170 skills in all. They sit in **nine families with two categories each**, so no family has fewer than two. Every category is built from **branches**.

```mermaid
flowchart TD
    R((Skill tree)) --> F1[Flying]
    R --> F2[War]
    R --> F3[Industry]
    R --> F4[Commerce]
    R --> F5[Shadow]
    R --> F6[People]
    R --> F7[Discovery]
    R --> F8[Settling]
    R --> F9[Society]

    F1 --> C1[1 Piloting]
    F1 --> C2[2 Targeting and Sensors]
    F2 --> C3[3 Weapons]
    F2 --> C4[4 Defense and Armor]
    F3 --> C5[5 Engineering]
    F3 --> C6[6 Industry and Shipbuilding]
    F4 --> C7[7 Trading]
    F4 --> C8[8 Logistics]
    F5 --> C9[9 Smuggling and Stealth]
    F5 --> C10[10 Espionage and Sabotage]
    F6 --> C11[11 Diplomacy]
    F6 --> C12[12 Leadership and Crew]
    F7 --> C13[13 Exploration]
    F7 --> C14[14 Science and Research]
    F8 --> C15[15 Environment]
    F8 --> C16[16 Bases and Outposts]
    F9 --> C17[17 Politics]
    F9 --> C18[18 Religion]
```

Each category has two or three branches (tracks of related skills), and each skill can have levels of its own. The lists below are working names and ideas to react to.

| # | Category | Shape | Skills |
| --- | --- | --- | --- |
| 1 | Piloting | 2 branches, 9 skills | **Handling:** Thrust control, Tight turns, Drift control, Braking, Afterburn. **Evasion:** Evasive maneuvers, Debris flying, Emergency boost, Precision docking |
| 2 | Targeting and Sensors | 2 branches, 9 skills | **Assist:** Assist training I, Assist training II, Assist training III, Lead markers, Multi-target tracking. **Sensors:** Sensor reading, Long-range scan, Threat sorting, Cargo scan |
| 3 | Weapons | 3 branches, 10 skills | **Guns:** Gun handling, Rapid fire, Armor piercing. **Lasers:** Laser focus, Laser cooling, Overcharge. **Missiles:** Missile handling, Fast reload, Lock-on training, Fire and forget |
| 4 | Defense and Armor | 3 branches, 9 skills | **Armor:** Plating, Reactive plating, Hardened bays, Brace for impact. **Shields:** Shield tuning, Shield recharge. **Repair:** Damage control, Hull patching, Emergency repairs |
| 5 | Engineering | 3 branches, 9 skills | **Repairs:** Field repairs, Jury-rigging, Salvage handling. **Power:** Power routing, Efficient engines, Overclocking, Cold starts. **Outfits:** Outfit installation, Modular upgrades |
| 6 | Industry and Shipbuilding | 2 branches, 10 skills | **Shipbuilding:** Shipyard basics, Hull design, Fast assembly, Fleet building, Outfit manufacturing. **Production:** Production lines, Cheaper materials, Refining, Mining operations, Salvage conversion |
| 7 | Trading | 3 branches, 10 skills | **Selling:** Haggling, Market reading, Price forecasting, Futures. **Cargo:** Bulk loading, Cargo insurance. **Business:** Contract negotiation, Trade licenses, Trade routes, Port connections |
| 8 | Logistics | 3 branches, 10 skills | **Depots:** Depot building, Stockpiling, Supply routes, Depot networks. **Hauling:** Bulk freight, Rapid resupply, Convoy forming, Blockade running. **Management:** Route insurance, Demand forecasting |
| 9 | Smuggling and Stealth | 3 branches, 10 skills | **Stealth:** Quiet running, Sensor jamming, Lie low, Evading patrols. **Smuggling:** Cargo concealment, Contraband handling, Hidden compartments, Black market access. **Cover:** Fake papers, Bribery |
| 10 | Espionage and Sabotage | 2 branches, 9 skills | **Intelligence:** Informants, Eavesdropping, Deep cover, Counter-espionage. **Action:** Infiltration, Forged orders, Sabotage basics, Outpost sabotage, Shipment sabotage |
| 11 | Diplomacy | 3 branches, 9 skills | **Talk:** Negotiation, Faction etiquette, Gift giving, Mediation. **Standing:** Reputation repair, Standing gains, Diplomatic immunity. **Power:** Treaty talks, Alliance building |
| 12 | Leadership and Crew | 3 branches, 9 skills | **Crew:** Crew management, Crew training, Morale. **Fleet:** Hire escorts, Escort tactics, Fleet orders, Fleet command. **Boarding:** Boarding parties, Captured ship crews |
| 13 | Exploration | 3 branches, 10 skills | **Routes:** Route planning, Star charting, Safe stops, Beacon use. **Survey:** Survey scans, Discovery bonuses, Anomaly hunting. **Jumping:** Long jumps, Jump efficiency, Panic jump mastery |
| 14 | Science and Research | 2 branches, 9 skills | **Research:** Research focus, Lab methods, Experiment design, Peer networks, Breakthroughs. **Analysis:** Blueprint decoding, Salvage analysis, Data mining, Tech reverse-engineering |
| 15 | Environment | 3 branches, 10 skills | **Atmosphere:** Atmosphere science, Atmosphere processing, Terraforming basics. **Settling:** Sealed habitats, Pressure hardening, Filtered life support, Resistant materials, Climate shielding. **Frontier:** Hazard suits, Hostile world outposts |
| 16 | Bases and Outposts | 2 branches, 10 skills | **Bases:** Base building, Turret placement, Defense grids, Base upkeep, Self-repair systems. **Outposts:** Outpost management, Resource output, Supply chains, Outpost expansion, Evacuation plans |
| 17 | Politics | 3 branches, 9 skills | **Governance:** Local councils, Laws and edicts, Taxation, Public order. **Influence:** Campaigning, Propaganda, Coalition building. **Crisis:** Emergency powers, Reform |
| 18 | Religion | 3 branches, 9 skills | **Faith:** Founding a faith, Shrines and temples, Festivals, Pilgrimages. **Community:** Chaplains, Charity, Moral authority. **Harmony:** Doctrine, Interfaith talks |

That is 170 skills in total (counted from the table). All eighteen categories are built from branches. The assist branch in category 2 is the targeting-computer ladder from the targeting section: its levels are skills inside the branch.

**Headline skills per family** *(ideas; each should feel as good to take as a ship upgrade)*

| Family | What it is about | Headline skills |
| --- | --- | --- |
| Flying | Handling and sensing | Emergency boost, Assist training III, Multi-target tracking |
| War | Hitting and surviving | Fire and forget, Overcharge, Emergency repairs |
| Industry | Making things | Fleet building, Outfit manufacturing, Overclocking |
| Commerce | Making money by moving goods | Futures, Port connections, Depot networks, Convoy forming |
| Shadow | Working outside the law | Black market access, Deep cover, Sabotage basics |
| People | Allies, crews and standing | Alliance building, Fleet command, Diplomatic immunity |
| Discovery | Finding and understanding | Anomaly hunting, Breakthroughs, Panic jump mastery |
| Settling | Building a place of your own | Hostile world outposts, Supply chains, Self-repair systems |
| Society | Keeping people growing and happy | Public order, Founding a faith, Festivals, Reform |

**Society: politics and religion for population (decided, Micah, 11 Dec 2026)**

Outposts have people, and people can be growing and content, or shrinking and unhappy. Politics and religion are two ways to keep them so, and they give the non-ship side of the tree even more to offer. Society is the ninth family, with two categories: Politics (17) and Religion (18).

What it does to the game: each outpost gets two simple numbers, *population growth* and *happiness*. Happy outposts grow and produce more. Unhappy ones produce less, then slide into unrest, and unrest can feed a rebel faction like the Free Reach. It stays in the ship view: you manage it through a panel and short text reports, with no city-building and no walking around.

| # | Category | Branches and skills *(working names)* |
| --- | --- | --- |
| 17 | Politics | **Governance:** Local councils, Laws and edicts, Taxation, Public order. **Influence:** Campaigning, Propaganda, Coalition building. **Crisis:** Emergency powers, Reform |
| 18 | Religion | **Faith:** Founding a faith, Shrines and temples, Festivals, Pilgrimages. **Community:** Chaplains, Charity, Moral authority. **Harmony:** Doctrine, Interfaith talks |

How it ties in:
- **Politics** keeps order and raises output at the cost of freedom or happiness. A Concord outpost leans on law. A Free Reach outpost leans on consent.
- **Religion** raises happiness and growth, and can spread between outposts and bring in visitors and pilgrims. Used badly it can split a community (schisms) or clash with other races.
- **Races:** Seedborn and Hearthwrights would take to it naturally. Reaver Kin and Veilrunners would struggle.
- **Factions:** the Concord rewards order, the Free Reach rewards unrest or freedom, and the Merchant League wants stable, happy markets.
- **Choice:** the same outpost can be run by order, by faith, or by a bit of both, which makes the skills a real decision, not a stat boost.

**Population is the ground force (Micah, 11 Dec 2026)**

An outpost's population is also its army: the number of people is the number of ground troops it can field, and happiness (morale, or whatever we call it) decides how well they fight. This ties the Society skills straight to defending what you build, like the ground combat in Master of Orion.

How it works *(ideas, to tune)*:
- **Strength = people x effectiveness.** A big, unhappy population can lose to a small, happy one. Happiness sets how much of the population's strength counts, so politics and religion are not only about growth and output, they decide whether a base holds.
- **Where it matters.** Pirates, rival factions or an unhappy population itself can try to take an outpost. A raid has two parts: first the fight in orbit and around the base (flown in the ship view, with the base's turrets), then the landing, which is **resolved as numbers and short text** on a panel, never as a first-person scene. The troops decide the landing.
- **Defending and attacking.** Your own boarding parties (from Leadership and Crew) and captured-ship crews can land to take an enemy outpost or a pirate base. Troops in orbit can be carried by transports.
- **Growth and losses.** Population grows when the outpost is happy and supplied. Losing a fight costs population, which means fewer troops, less output and slower growth afterwards.
- **What raises effectiveness.** Happiness from politics (public order, reform) and religion (festivals, chaplains, moral authority), plus training, supplies and tech. What lowers it: unrest, hunger, neglect, and conflict with another race or faith on the same world.
- **Races and factions.** A race with strong ground troops would be a natural pick (Ironhands or Stonemasons are the obvious fits). The Concord rewards disciplined, orderly troops; the Free Reach gets fierce, motivated ones when it is free.

**How a landing plays out** *(formula plus choices, decided; the numbers and choices below are ideas)*

```mermaid
flowchart TD
    L0([Orbit fight won or base shields down]) --> L1[Landing panel opens]
    L1 --> L2[Show both sides: people, effectiveness, supplies]
    L2 --> L3{Player choices}
    L3 --> L4[Where to land: weak spot or main force]
    L3 --> L5[Commit reserves or hold them back]
    L3 --> L6[Offer terms or press the attack]
    L4 --> L7[Formula: strength compared with modifiers]
    L5 --> L7
    L6 --> L7
    L7 --> L8{Result}
    L8 -->|Attacker wins| L9[Outpost taken, losses on both sides]
    L8 -->|Defender wins| L10[Landing repelled, attackers lost]
    L8 -->|Terms accepted| L11[No fight, outpost changes hands or pays tribute]
```

The result is shown as a few lines of text, with losses and what happened to the outpost.

**Sample skills that touch the army** *(from the existing lists)*: Public order, Emergency powers, Festivals, Chaplains, Moral authority, Boarding parties, Crew training, Morale, Defense grids and Turret placement.

**The expansion link.** The key tie to the planets and atmospheres design: category 15, *Environment*, is what unlocks new kinds of planets, with help from *Science and Research*. Each atmosphere trait has a skill that lets you settle it:

| Atmosphere trait | Skill that unlocks it |
| --- | --- |
| Thin or none | Sealed habitats |
| Thick or crushing | Pressure hardening |
| Toxic | Filtered life support |
| Corrosive | Resistant materials |
| Extreme hot or cold | Climate shielding |

Learning these through missions, trade or a pirated ship is how a player gets beyond the first nearby system. This is where the three learning sources matter most.

**Races and the tree.** A race can make some branches cheaper or faster to learn (Forgewrights in Industry and Shipbuilding, Lumen Scholars in Science and Research, Veilrunners in Espionage and Sabotage). Races keep their two pluses and two minuses; the tree is where they become specialists.

**Factions and the tree.** Joining a faction late in the game unlocks that faction's top skill, one per faction, at the end of a branch *(idea)*:

| Faction | Top skill *(working names)* | Branch |
| --- | --- | --- |
| The Concord | Fleet command | Leadership and Crew |
| The Free Reach | Hidden networks | Espionage and Sabotage |
| The Corsair Syndicate | Raider tactics | Weapons or Smuggling and Stealth |
| The Merchant League | Market mastery | Trading |
| The Survey Order | Deep survey | Science and Research |

**Scope warning.** 15 races is a lot of content. Keeping races as data (a few stats plus short text) and making the story depend mostly on the faction choice keeps the work reasonable. Starting with about 6 races and growing to 15 later is a fair plan.

Questions to answer before writing scenes: who is the player, what do they want in the first ten minutes, and what is the thing in the galaxy that changes?

## 6. Ideas from the reference games *(suggestions, not decisions)*

Added 11 Dec 2026. Mechanics drawn from Maelstrom, Escape Velocity Nova, Masters of Orion and Starfield. We take how things work, not names, art or lore, so the setting stays original. **Suggested first four** are marked with a star.

| Idea | Drawn from | What it is | Fits with |
| --- | --- | --- | --- |
| ★ Panic jump | Maelstrom | One emergency escape per zone visit. Instant, but risky: you may land in a random neighbouring system or take hull damage. | Weak start, pirate intercepts on go-to routes |
| Pickups | Maelstrom | Destroyed ships and asteroids drop shield, ammo and repair pickups. | Weak start, arcade feel |
| Standing and wanted status | Nova | Each faction tracks how it feels about you. Kills and contraband lower it; fines and bribes repair it. | Faction rivalries, outlaw races, intercept tolls |
| ★ Hired escorts | Nova | Pay for wingmen on a go-to route to lower the intercept chance. | Weak start, go-to routes |
| Disable and plunder | Nova | Knock out an enemy's engines, then loot its cargo instead of destroying it. | Weak ships, combat rewards that aren't only kills |
| Mission chains with carry-over | Nova | Results of early jobs unlock or lock later missions. Each race has a hidden thread only it can start. | Race choice, faction choice |
| Research as a choice | Masters of Orion | Finishing research offers a few options, so two players end up with different ships. Scholar races get more options or finish faster. | Research races, ship outfits |
| Diplomacy between factions | Masters of Orion | Faction relations shift each galaxy tick: treaties, wars, trade deals. These create missions and change which zones are dangerous. | Galaxy ticks, faction missions |
| Custom race (decided) | Masters of Orion II | After the 15 presets, a point-buy screen: take strengths, pay for them with weaknesses. | Races kept as data |
| Espionage and sabotage | Masters of Orion (Darloks) | Spy and sabotage missions against rival factions, outposts and shipments. | Veilrunners, the Free Reach and the Corsair Syndicate |
| Hostile-world colonizing | Masters of Orion (Silicoids) | A race that builds bases and outposts on worlds others can't. | Stonemasons, outposts |
| ★ Outposts as supply chains | Starfield | Each outpost extracts one resource that you haul to other outposts or sell. Pirates raid the lanes between them. | Colonization, trade, go-to routes, defense bases |
| ★ Background pick | Starfield | A short extra choice at the start, three options, on top of your race. 15 races times 3 backgrounds gives 45 starts. | Race choice, cheap variety |
| Crew as outfits | Starfield | Crew members fill ship slots, give bonuses and speak through short text comms. No on-foot scenes. | Ship-view-only rule, outfitting |

Why the supply-chain idea matters most: it joins four things we have been designing separately. Outposts feed trading, go-to routes carry the goods, pirates attack the lanes, and defense bases protect them. If we keep only one idea from this list, that should be it.

## 7. Open questions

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
5a. **Races:** do they differ only by their pluses and minuses, or also by looks, ships and story? How does the custom race screen balance points, and can it break the two-pluses-two-minuses rule? Can a race change how other races treat you? Which bonuses are too strong or too weak? How is the game split into early, mid and late, and how many milestone steps does the fade have?
5b. **Factions:** what does joining cost, can you leave, and how do the five rivals relate? Is staying independent a sixth path?
5c. **Colonization:** a base can grow into an outpost that earns income (decided). Open: how many jumps of upkeep before it grows, what it produces and how much, what it needs (supplies, protection), what happens if pirates or a rival faction take it, and how many outposts you can hold.
5d. **Weak start:** how weak, and for how long? What is the first escape tool when a pirate shows up, and is there a safe starting zone?
5f. **Opening turn and atmospheres:** 35 starting options, filtered by race, background, home planet and ship, with random details (decided). Open: how big is the pool of resources and what does each option cost? Are locked cards shown, and do they count outside the nine? Do orbit actions before choosing cost ticks? Do ports differ in what they sell as well as how they look? Are the nine background templates right, and are some races missing a natural fit? How much origin text does each background need? How many atmosphere traits exist and how do they combine per planet? For real planets, do we use real data or invent traits for balance? What exactly counts as an orbit action, and does it cost ticks?
5g. **Ground troops:** population is the army and happiness sets its effectiveness (decided). **Landings are resolved by a formula plus choices (decided, Micah, 11 Dec 2026).** The formula compares each side's strength (people times effectiveness), and the player makes one or two choices on a panel that shift it, such as where to land, whether to commit reserves, or whether to offer terms. No dice, so preparation decides the result. Open: which exact choices appear, whether troops can move between outposts or be carried by ships, whether defenders can be reinforced during a raid, and what the player sees when an outpost falls.
5e. **Skill tree:** wanted (decided), learned through missions, trade or pirated ships (decided, sketched in section 5). Open: after you learn a skill, does it cost points, credits or both? How many skills per branch and how many tiers? Are the 18 categories and nine families right after the balance fix, and is a 6-of-18 ship share about right? Do skills inside a branch have levels of their own? How exactly does a pirated ship teach a skill (random, or tied to its type)? How much does a race make a branch cheaper?
6. **Single player first?** The architecture notes assume yes, with spectator mode later.
7. **Platform:** still unresolved from the architecture notes. OpenSpace does not run on macOS, so builds need Windows or Linux.
