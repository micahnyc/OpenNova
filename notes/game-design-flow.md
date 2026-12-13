# OpenNova game design flow

Draft, 11 Dec 2026. Status: **ideas for discussion, nothing decided here.** Anything marked *(idea)* is a proposal to react to. The technical side lives in [architecture-proposal.md](architecture-proposal.md); this page is about what the game is and how it plays.

The diagrams are Mermaid, so GitHub draws them. Edit the text blocks to change them.

## Change log

**Current update: 6.** This is a counter for design updates. Later it can become the build, patch and version numbers once there is something to build.

How we use it:
- Each push to GitHub is one update, and the number goes up by one.
- Newest update first. Each entry lists what was **added**, **changed** and **removed**.
- The git commit for an update is noted, so you can see the exact text at that point.
- Updates 1 to 5 were rebuilt from the git history. Dates are the commit dates.

### Update 6 (this update)
- **Added:** this change log, with the update counter and the rebuilt history below.
- **Added:** art sketches: a portrait and a top-down ship style for each of the 15 races, and a sigil for each of the six powers and the independent path (with one-colour icon versions for small map markers), in [art-sketches.md](art-sketches.md).
- **Added:** local life in section 5b: small settled communities on planets and moons that can offer a colony base, tribute (money or resources), hints toward relics, trade, shelter, crew or tasks, with first contact, standing with locals and ties to the existing colonization and tribute rules.
- **Added:** a new page, [quests-and-skills.md](quests-and-skills.md): a Skyrim-style quest structure (nine layers, how a quest is built, how quests start, skill checks, rewards, generated jobs, worked examples) and a more granular skill system (category levels that rise with use, perk points, ranks, prerequisites, crossovers, trainers, capstones, perk tables for all 18 categories).
- **Added:** scanning in section 5b: a free base read on arrival and a manual comprehensive scan on systems, planets, outposts, ships and wrecks, with four possible outcomes (nothing, a hint, a full reading, a surprise), scan modes, energy and time costs, and the risk of being noticed.
- **Added:** parts, ammo and fit in section 5c: salvaged missiles and repair parts in many variants (about 70 kinds), a standard for every part and system, near matches with a penalty, and six ways to use a part that does not fit (sell, keep, adapt, dismantle, trade, study), plus a derelict boarding loop.
- **Added:** scale: you cannot fly across a solar system; you hop between its bodies, and fly in the local space of a planet or moon (section 5c). **Changed:** "flying inside a system is free" in the fuel table now refers to local space.
- **Added:** galaxy generation in section 5c: random systems, planets, moons, resources and lane distances; a start that guarantees at least two reachable systems; progress gated by missions, skills and tech; and a truly open start (war, colonize, explore, trade, gather or story from the first minute). **Conflict flagged:** this differs from the real star map in the architecture notes (hybrid proposed).
- **Added:** keepsakes in section 5c: about 12 rare easter-egg relics with a unique bonus that take up no cargo space or slot, kept on a small shelf.
- **Added:** section 5c, hundreds of things to find: about 238 items, the skill tree as the relic layer (decided), skill offers (pick one of three), dismantle and swap, events, the nav map as a node map, a starting skill and item for each race, build identities, seeds, and the rough maths for millions of different games.
- **Added:** engine types with their own flame, feel and effects, separate from the race ship style (see "Engines" in section 5b).
- **Added:** section 5b, life outside the story: fuel (starting amounts, consumption, free ways to get it, a gentle running-dry path), trading, pirating and bounty hunting, gathering and storing, twelve side story arcs with unique rewards, what a ship can do and where upgrades come from, and a gentle first-hour opening.
- **Added:** story arcs: the six powers with new names and mission and reward tiers (easy/low, medium, hard/high, very hard/very high), including a grassroots movement, a religious guild and a hidden inner circle that is hard to find, with arcs, signature weapons, skills and betrayal for the new three. See "Story arcs: the six powers".
- **Added:** the nav map starts under fog of war, lifted by exploring, buying nav data or sending scouts.
- **Added:** spaceports are a universal sovereign state that belongs to no faction and cannot be attacked or invaded. The starting zone is a spaceport in a random faction's zone of influence, with no outpost, colony or moonbase of theirs there. Pirates are unlikely near the start, so the panic jump is a mid-game tool. Outposts can only be built later in the game.
- **Added:** four defense layers (moon missile defense, planetary defense, invasion defense and local ship defense), each with its own shield size, see "Defending a place".

### Update 5, commit `7a10e26`, 11 Dec 2026
- **Added:** base upkeep (modest at first) and who may build bases; the two ways to grow (build or conquer), with tribute types (science, military, trade, other); invasion methods that depend on skills, with one approach per landing and two for races or acquired skills that allow it; scouting (pay, explore, wingman scout); risks shown before a landing but results not guaranteed; both sides can see each other's forces.
- **Added:** the starting kit (money, fuel, shuttle) varied by race and background, with a large random variation, balanced by points per item; the same points system drives the custom race screen (at most four pluses and four minuses, no set peak).
- **Added:** the five factions' mid-game story arcs, each with a signature ship weapon and skill; a sixth path for independents (default, plus a prompt); betrayal with its own reward and repercussion; a long redemption path.
- **Changed:** factions are joined in the mid game (they were late game).

### Update 4, commit `f0f7821`, 11 Dec 2026
- **Changed:** every race now has two pluses and two minuses (it was one and one); races peak early, mid or late; a late race's minuses fade in sharp steps at milestones.
- **Changed:** the skill tree is now 18 categories in nine families of two, built from branches, and rebalanced so fewer categories are about the ship; Society (politics and religion) is added.
- **Added:** outpost population as ground troops, with happiness setting their effectiveness; landings resolved by a formula plus player choices.

### Update 3, commit `b34dd90`, 11 Dec 2026
- **Added:** the opening turn (a shuttle at a spaceport that offers 9 options from a pool of 35, filtered by race, background, planet atmosphere and ship) and the spaceport sketch; nine background templates; the first skill tree sketch (learned through missions, trade or pirated ships); ideas from the reference games; a custom race option.
- **Added:** an industrialist race (Forgewrights), a spy bonus (Veilrunners) and a hostile-world colonizing bonus (Stonemasons).

### Update 2, commit `fadcc7d`, 10 Dec 2026
- **Added:** 15 races, each with unique bonuses and weaknesses; five factions (government, rebels, pirates, traders, researchers); a race-then-faction start; a weak starting ship; bases that can grow into outposts.
- **Changed:** colonies became defense bases that can grow into outposts.

### Update 1, commit `f936ebb`, 10 Dec 2026
- **Added:** the first design flow notes: the pilot loop, go-to routes, the galaxy layer, how the layers connect, a feature map by milestone and a story skeleton.
- **Added:** decisions so far: the galaxy ticks once per jump (long jumps cost several), play is all in the ship view, one flight plane with a free camera, WASD or arrows plus JKL or ZXC controls, defense bases that need upkeep and can be destroyed, a leveled targeting-computer outfit.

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
- **Every game starts very differently.** Race, background, a large random roll and the spaceport offers all combine, so no two starts are alike. Starts are balanced by overall value (decided), not by being similar.
- **The nav map starts under fog of war.** You see your own zone and a few nearby stars; the rest is revealed by exploring, buying nav data or sending scouts.
- **Spaceports are a universal sovereign state and cannot be attacked or invaded.** Your start is a spaceport in a random faction's zone of influence, with no outpost, colony or moonbase of theirs there. Outposts can only be built later in the game.
- **Two identity choices.** A race at the start (15 of them, each with a unique bonus) and a faction late in the game (one of 5: government, rebels, pirates, traders and researchers). Everyone starts in a weak ship so early fighting is discouraged. See the storyboard section.
- **Races peak at different times.** Some are strongest early, some mid-game, and some late. See the race pacing table. A late race's minuses fade over time.
- **Custom races are an option** on top of the 15 presets. Every preset race has two pluses and two minuses, and no two share the same combination. An industrialist race (better at building ships) is part of the roster.
- **You cannot do everything on the first turn.** The player spends a small starting pool on one main thing (one of the options offered from a pool of 35: a base, a scout ship, industry and so on), and can always do things in orbit. One nearby system is open for expansion at the start; after that, expansion is unlocked through the skill tree, missions, trade, or a pirated ship. Each planet has a unique set of atmosphere traits that decide what tech you need to settle it. See the storyboard section.
- **Background pick is in.** On top of race, the player picks a background (three options per race). Race and background decide which starting options are open to them.
- **Society is part of the skill tree.** Politics and religion keep outpost populations growing and happy. **Population is also the ground force:** the people of an outpost are its troops, and happiness decides how well they fight.
- **You can betray a faction.** At set points in an arc the player can bail and betray the faction, with its own reward and its own lasting repercussion.
- **Factions are joined mid game, each with its own story arc and a unique ship weapon and skill.** Five factions, five arcs, one shared backdrop (idea), plus a sixth path for independents with its own arc and signature weapon and skill.
- **A skill tree is part of the game** (Micah, 11 Dec 2026). Details not decided; see the open questions.
- **Two ways to grow.** Building (bases and outposts, with modest upkeep at first, not available to every race and background) and conquering (take other systems and collect tribute). A player can do either or both.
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

Sketches of all 15 races and their ship styles are in [art-sketches.md](art-sketches.md).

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

*Risks:* a late race has to survive the early game, so its first few hours need a gentler start than the others. The weak shuttle opening and the calm, faction-protected start help here, and the pacing needs playtesting.

**Industrialist** *(idea)*: "building ships" first means buying hulls cheaper and faster at shipyards. It could also grow later into building escort fleets or selling ships to other factions. Any more than that is not decided.

**Custom race (decided):** after the 15 presets the player can build their own race with a point-buy screen, as Master of Orion II does. Strengths cost points, and weaknesses give points back, using the same points-per-item system as the starting kit (see below). The presets use two pluses and two minuses, but the custom screen can use other mixes as long as the points balance. **Custom races do not have a set early, mid or late peak (decided, Micah, 11 Dec 2026): the way the player plays decides it.** Presets have a built-in peak, but a custom race has no fade or growth built in; its pluses and minuses act the same all game. **A custom race can take at most four pluses and four minuses (decided, Micah, 11 Dec 2026),** and the points must still balance.

Bonuses are built from a small set of dials (credits, cargo, hull, targeting level, jump range, base cost, prices, intercept chance, research speed), so 15 races stay data, not code. Each race also gets a home region among real stars, a few friendly and unfriendly neighbours, and a short intro text.

**Factions** *(5, described by role, working titles)*

| Faction | Role | What joining offers | Pulls the player toward |
| --- | --- | --- | --- |
| The Meridian Compact | The federation: the established government | Safe space, warship hulls, bounties on pirates | Order and combat |
| The Breakaway Front | The rebels: against the Meridian Compact | Hidden bases, ship upgrades, sabotage missions | Resistance |
| The Lantern Exchange | The trade combine | Best prices, trade routes, contracts | Economy |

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
- **Home ship.** Everyone starts in a small, weak shuttle, but its exact stats vary slightly by race and background (see the starting kit below). The shuttle still limits what you can do: a small hold and few slots close off things that need more room, like the cargo hauler.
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

**Where you start: a sovereign spaceport in a faction's zone of influence (Micah, 11 Dec 2026)**

Spaceports are a **universal sovereign state**: a neutral power that belongs to no faction and exists across the galaxy. Every race and faction trades through them, and none controls them. **A spaceport cannot be attacked or invaded** by anyone, pirates and factions included.

Your starting zone sits **under the zone of influence of a random faction**, but that faction has no outpost, colony or moonbase there. The only thing in the zone is the spaceport. The planet is uncolonized.

What this means *(ideas where marked)*:
- **A calm start.** A faction's zone of influence means its patrols and rules cover the space, so pirates are unlikely to turn up near the start. That solves the early pirate emergency, so the panic jump and other escape tools become a mid-game need, for when you leave a zone of influence or enter the contested edges of the map.
- **A zone of influence is measured by distance (decided, Micah, 11 Dec 2026).** It reaches a set distance from the faction\'s spaceports and patrol centres, and pirate danger rises as you get farther from them, so a short flight past the last patrol puts you in pirate space. It is the same for every player, not based on where you have been. *(Open: the exact distances, and whether they are measured in light-years on the real star map or in jumps.)*
- **Pirates are still out there.** They exist, especially outside zones of influence, and they will be a problem as you travel.
- **The spaceport cannot be touched.** Nobody can attack or invade it, so it is always a safe place to dock, trade and take stock, even for a player who is wanted by the faction whose zone it sits in. **A spaceport is a sanctuary (decided, Micah, 11 Dec 2026): a wanted or betraying player can always dock there.** The faction's patrols can wait outside, so betrayal still hurts, but it never locks the player out of trade, repairs or missions. It is not a base the player owns, and it cannot be built on or conquered.
- **The faction is felt, not seen.** There is no outpost or moonbase, so the faction shows up through patrols, local rules (prices, tolls, laws) and the mood of the zone, not through a building you could invade. Its identity shapes the zone's look and the way traffic behaves *(idea)*.
- **The faction knows you a little.** You start with a little standing with the controlling faction, which makes it the likeliest first invitation in the mid game *(idea)*. Your race changes this: a Reaver Kin in Meridian Compact space starts under suspicion, a built-in starting twist, while a Ledgerfolk in Lantern Exchange space starts welcome.
- **The faction is random, and may be weighted by race** *(idea)*, with every faction possible for any race. Pirates are not a power any more, so no start zone belongs to them; the random start picks from the six powers.
- **The planet is uncolonized, and outposts come later.** The player can build an outpost only at a later stage in the game (mid game), not at the start. *(Open: whether any defense piece can be built before then; see the defense layers below.)*

**Fog of war on the nav map (Micah, 11 Dec 2026)**

At the start of the game the navigation map (N) is covered in fog of war. You see your own zone and little else, and the rest of the real star map is dark until you discover it. The stars are real, but you don't know what is around them yet.

*How the fog lifts (ideas):* it uses the three ways we already have for finding out about a place.

| Way | What it reveals |
| --- | --- |
| Explore it yourself | Fly or jump there and the system opens up on the map |
| Pay someone for nav data | Buy a map chunk or route data from a port or broker, which may be old or wrong |
| Send a scout | A wingman scout reveals systems along its route without risk to you |

*What the fog hides and what it shows (ideas):*
- **At the start:** your own zone, the spaceport, and the names and positions of a few nearby stars. **Faction zones of influence are visible on the map from the start (decided, Micah, 11 Dec 2026):** you can see roughly who owns what, but not what is inside each zone.
- **Under the fog:** what a system holds (planets, atmospheres, stations, who controls it), where pirates are thick, which routes are dangerous, and which systems are open for outposts.
- **Go-to routes** only work through systems you have revealed, so exploring opens up travel.
- **The galaxy ticks on without you.** Fogged systems still change, so old data goes stale and a revealed system can look different next time you check *(idea)*.
- **Races and skills help:** Deep Cartographers reveal more of the map; Exploration skills (Route planning, Star charting, Survey scans, Beacon use) lift fog faster or further; Targeting and Sensors skills (Long-range scan) help too.

*Why it helps the game:* it gives a reason to explore early, makes the first jumps feel like discoveries, supports the choose-your-own-adventure start, and makes scouting, bought nav data and the Exploration skills worth having.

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

**Starting kit: money, fuel and shuttle (Micah, 11 Dec 2026)**

Your starting money, starting fuel and starting ship all come from the combination of your race and your background, with large variations on top. Two Ledgerfolk with different backgrounds start with very different kits, and two players with the same combination can start noticeably differently.

*How it works (idea):*
- **Base kit (decided: small to medium, depending on the choices made at the outset).** The kit is a small shuttle with a small to medium amount of money and fuel. Which end of that range you get depends on your race and background choices.
- **Race changes it (decided: highly varying).** The race's pluses and minuses shape the kit, and the differences between races are big. Lumen Scholars and Archivists start with less money; Caravan Kin get a bigger hold and cheap fuel; Drifters keep their fuel longer; Deep Cartographers start with a longer jump range but a more fragile hull.
- **Background changes it (decided: highly varying).** A Merchant heir starts with more money, a Dockhand with a better-repaired shuttle, a Soldier with a sturdier hull and a small targeting assist, a Wanderer with extra fuel and range, a Prospector with a bigger hold.
- **Variation (decided: large).** A large random roll on money, fuel and shuttle stats, so two games with the same race and background can start in clearly different places. This makes every start feel different, but it also means some starts are luckier than others, which the design goal below handles by balancing the total value of a start, not by setting a floor.
- **Starting money is the opening pool.** The money you start with is the pool you spend at the spaceport, so it also sets which of the nine offers you can afford.

**Design goal (decided, Micah, 11 Dec 2026): the start of every game should be very unique.** Race, background, a large random roll and the nine spaceport offers all push in different directions, so no two games open alike. Ways to protect that uniqueness without making some starts unplayable *(ideas)*:
- **Same value, different shape (decided: starts are unique but balanced).** Instead of a hard floor, each start gets roughly the same total value, spread unevenly. A poor start in money might come with lots of fuel, a good contact or a strong shuttle. Luck changes the shape of the start, not how good it is overall.
- **A starting twist.** Each start also gets one distinctive hook, such as a debt, a rumour about a nearby system, a contact at the port, a damaged or unusual shuttle part, or a rival who already knows you. The hook is the story seed for the first hour and makes starts feel personal.
- **Keep the safe options.** The three always-offered options (ship upgrade, trade cargo, fuel cache) still guarantee a way forward even for an odd start.

**Measuring value: points per item (decided, Micah, 11 Dec 2026).** Every item in a start has a point value: a race bonus, a race penalty, a background perk, an amount of money, a tank of fuel, a shuttle part, a starting twist. Good things cost points, and bad things give points back. A start is balanced when its items add up to the same total. Because it is points, the **custom race screen uses the same system**, so the preset races, the random start roll and the custom race are all built the same way.

*Point values (made-up numbers to react to):*

| Item | Points |
| --- | --- |
| Strongest hull | +5 |
| Fastest research | +5 |
| Master spies | +5 |
| Can build on hostile worlds | +5 |
| Best sell prices | +4 |
| Largest cargo hold | +4 |
| Longest jump range | +4 |
| Extra missile damage | +4 |
| More trade contracts | +3 |
| Cheap fuel | +3 |
| Free slow self-repair | +3 |
| Thin hull | -4 |
| Poor research | -4 |
| One fewer weapon slot | -4 |
| Low starting credits | -3 |
| Slow top speed | -3 |
| Weapons cost more | -3 |
| Wanted in order-keeping systems | -5 |

*How the presets use it.* A preset race is a set of items that nets to zero. For example, Ledgerfolk: best sell prices (+4) and more trade contracts (+3) are balanced by thin hull (-4) and weapons cost more (-3). Caravan Kin: largest cargo hold (+4) and cheap fuel (+3) against one fewer weapon slot (-4) and slow top speed (-3). Backgrounds and the random starting kit use the same points, so a start with a big money roll gets less elsewhere, and a poor one gets a twist or a good contact.

*How the random start roll uses it.* The game draws random items from the pool until the value reaches the budget. This is how "same value, different shape" works: the items change every time, the total does not.

*How the custom race uses it.* The player starts at zero and builds a race by taking pluses and paying for them with minuses, until the points balance. Custom races follow the same rules as presets, so none can be better than a preset, only different. For example: strongest hull (+5) and extra missile damage (+4) paid for with slow turning (-3), poor trade prices (-3) and low starting credits (-3). That custom race has two pluses and three minuses and is balanced, and is within the limit of four of each.

*Example (made-up numbers):*

| Combination | Money | Fuel | Shuttle |
| --- | --- | --- | --- |
| Ledgerfolk, Counting-house heir | High | Normal | Thin hull, normal hold |
| Caravan Kin, Convoy brat | Normal | High | Large hold, one fewer weapon slot |
| Ironhands, Fleet cadet | Low | Normal | Strong hull, slow turning |
| Veilrunners, Informant | Low | Normal | Small hold, quiet systems |
| Drifters, Long-haul wanderer | Normal | Very high | Self-repair, few contacts |
| Lumen Scholars, Apprentice | Very low | Normal | Normal shuttle, better sensors *(idea)* |

**Why it works for the story.** The same race can start as three kinds of person, and the same background appears in several races with different flavor. A Dockhand Forgewright and a Dockhand Tollwright share the options but not the home, the neighbours or the intro text.

### Skill tree *(sketch, my ideas to react to)*

The skill tree is the player's personal knowledge and abilities. It is not the same as ship outfits (things bolted onto the ship) or research (new ship tech for the galaxy). A skill is something the *pilot* knows how to do.

**More detail (Micah, 11 Dec 2026):** quests and the skill tree are worked out in much more depth in [quests-and-skills.md](quests-and-skills.md): nine quest layers (about 600 hand-written missions plus endless generated jobs), skill checks inside quests, a category level that rises with use, perk ranks and prerequisites, trainers and capstones, and full perk tables for all 18 categories (levels, ranks, prerequisites, capstones).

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

What it does to the game: each outpost gets two simple numbers, *population growth* and *happiness*. Happy outposts grow and produce more. Unhappy ones produce less, then slide into unrest, and unrest can feed a rebel faction like the Breakaway Front. It stays in the ship view: you manage it through a panel and short text reports, with no city-building and no walking around.

| # | Category | Branches and skills *(working names)* |
| --- | --- | --- |
| 17 | Politics | **Governance:** Local councils, Laws and edicts, Taxation, Public order. **Influence:** Campaigning, Propaganda, Coalition building. **Crisis:** Emergency powers, Reform |
| 18 | Religion | **Faith:** Founding a faith, Shrines and temples, Festivals, Pilgrimages. **Community:** Chaplains, Charity, Moral authority. **Harmony:** Doctrine, Interfaith talks |

How it ties in:
- **Politics** keeps order and raises output at the cost of freedom or happiness. A Meridian Compact outpost leans on law. A Breakaway Front outpost leans on consent.
- **Religion** raises happiness and growth, and can spread between outposts and bring in visitors and pilgrims. Used badly it can split a community (schisms) or clash with other races.
- **Races:** Seedborn and Hearthwrights would take to it naturally. Reaver Kin and Veilrunners would struggle.
- **Factions:** the Meridian Compact rewards order, the Breakaway Front rewards unrest or freedom, and the Lantern Exchange wants stable, happy markets.
- **Choice:** the same outpost can be run by order, by faith, or by a bit of both, which makes the skills a real decision, not a stat boost.

**Population is the ground force (Micah, 11 Dec 2026)**

An outpost's population is also its army: the number of people is the number of ground troops it can field, and happiness (morale, or whatever we call it) decides how well they fight. This ties the Society skills straight to defending what you build, like the ground combat in Master of Orion.

How it works *(ideas, to tune)*:
- **Strength = people x effectiveness.** A big, unhappy population can lose to a small, happy one. Happiness sets how much of the population's strength counts, so politics and religion are not only about growth and output, they decide whether a base holds.
- **Where it matters.** Pirates, rival factions or an unhappy population itself can try to take an outpost. A raid has two parts: first the fight in orbit and around the base (flown in the ship view, with the base's turrets), then the landing, which is **resolved as numbers and short text** on a panel, never as a first-person scene. The troops decide the landing.
- **Defending and attacking.** Your own boarding parties (from Leadership and Crew) and captured-ship crews can land to take an enemy outpost or a pirate base. Troops in orbit can be carried by transports.
- **Growth and losses.** Population grows when the outpost is happy and supplied. Losing a fight costs population, which means fewer troops, less output and slower growth afterwards.
- **What raises effectiveness.** Happiness from politics (public order, reform) and religion (festivals, chaplains, moral authority), plus training, supplies and tech. What lowers it: unrest, hunger, neglect, and conflict with another race or faith on the same world.
- **Races and factions.** A race with strong ground troops would be a natural pick (Ironhands or Stonemasons are the obvious fits). The Meridian Compact rewards disciplined, orderly troops; the Breakaway Front gets fierce, motivated ones when it is free.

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

**Invasion methods come from your skills (Micah, 11 Dec 2026)**

How you take a planet or outpost depends on the skills you have at that moment. The choices on the landing panel are not the same for everyone: each skill you have opens an approach, and a player with few skills has only the plain assault. The same goes for defenders, whose skills open ways to defend. This makes the skill tree matter on the battlefield and gives every build its own style of conquest.

| Approach | Skills that open it *(ideas)* | What it does |
| --- | --- | --- |
| Direct assault | Basic, always available (Boarding parties improve it) | Land troops and fight it out; formula decides |
| Orbital bombardment | Weapons (Armor piercing, Overcharge), Targeting | Weaken turrets and troops first, but risks angering the population |
| Boarding and capture | Leadership and Crew (Boarding parties, Captured ship crews) | Take ships and stations in orbit, then land |
| Sabotage | Espionage and Sabotage (Sabotage basics, Outpost sabotage) | Knock out turrets, shields or supplies before the landing |
| Infiltration | Smuggling and Stealth, Espionage (Infiltration, Deep cover) | Slip troops in quietly; strong against a weak garrison |
| Blockade and starve | Logistics (Blockade running, Supply routes), Exploration (Safe stops) | Cut supply lanes until the outpost's happiness and troops drop |
| Propaganda and unrest | Politics (Propaganda), Religion (Doctrine, Moral authority) | Turn the population against its rulers, so its troops fight worse |
| Terms and diplomacy | Diplomacy (Negotiation, Treaty talks, Mediation) | Offer terms; if accepted, no fight and the system becomes a tribute system |
| Technical advantage | Science and Research, Environment (Hazard suits, Hostile world outposts) | Use the planet's atmosphere or special tech against the defenders |

*How it plays:* the landing panel lists only the approaches the player's skills allow, with the formula effect and a short risk note for each. The player picks **one**, then the formula resolves it. A player who has a race skill or an acquired skill that allows combining can pick **two**, such as sabotage plus assault. Some approaches combine well, and some fail against certain defenders (propaganda does little against a happy, devout garrison).

*Risks are shown, results are not guaranteed (decided, Micah, 11 Dec 2026).* Before you commit, the panel shows each approach's likely effect and its risks and counters. The result still has some uncertainty, so a risky plan can fail even when the numbers look good, and a long shot can sometimes land. Good scouting makes the displayed numbers more accurate.

*Visibility (decided).* Both sides can see what the other has. A defender sees the skills and forces an attacker brings, and an attacker sees the defender's, so a landing is a contest of open information and good preparation, not hidden tricks. *(Open: how they see it; see the open questions.)*

*Scouting (decided): three ways to find out about a target.*

| Way | How it works | Trade-offs *(ideas)* |
| --- | --- | --- |
| Pay someone | Buy navigation data and intel from a port, broker or faction | Quick and safe, costs credits, and the data may be old or wrong |
| Explore it yourself | Fly there and look, using sensors and orbit actions | Accurate and free, but takes ticks and exposes you to defenders and pirates |
| Wingman scout | Build and send a scout ship ahead | Reusable and keeps you safe; costs a ship and time, and scouts can be shot down |

Skills help each way: Sensor reading, Long-range scan and Cargo scan in Targeting and Sensors, Survey scans in Exploration, Informants and Eavesdropping in Espionage and Sabotage, and Hire escorts or Fleet orders in Leadership and Crew for wingmen.

*Defenders have skills too.* An outpost's owner can have counters: Public order against unrest, Counter-espionage against sabotage, Defense grids against bombardment, Diplomacy against terms. So an attack is a contest between two skill sets, and scouting a target before you strike matters.


**Sample skills that touch the army** *(from the existing lists)*: Public order, Emergency powers, Festivals, Chaplains, Moral authority, Boarding parties, Crew training, Morale, Defense grids and Turret placement.

**Defending a place: four layers (Micah, 11 Dec 2026)**

A planet, its moon, its outpost and the ships nearby each defend in their own way, and every layer has shields. (Spaceports are not part of this: they cannot be attacked or invaded.) An attacker has to deal with the layers, not just one number.

| Layer | Where it is | What it does | Ammo | Shield |
| --- | --- | --- | --- | --- |
| **Moon missile defense** | A moon | Kinetic missiles: hits hard and damages hulls | A medium ammo depot | Medium |
| **Planetary defense** | The planet | Electronic cannons that disrupt a ship's systems (engines, weapons, sensors) rather than destroy it, which makes capture easy | A massive ammo depot | Big |
| **Invasion defense** | The outpost on the surface | The population as ground troops. Its strength is based on the population and **deteriorates based on how advanced the troops are** *(my reading; see the open question)* | None (people, not ammo) | Small |
| **Local ship defense** | Ships stationed there | Their own equipped weapons, whatever they carry | Their own supplies | Whatever the ships have equipped |

*How they work together (ideas):*
- **Order of an attack.** Shields first, then the moon missiles and planetary cannons shape the orbit fight, then local ships, and finally the ground defense decides the landing. Each layer wears the attacker down before the next.
- **Ammo depots are upkeep.** A depot has to be restocked, which is part of base upkeep and ties into supply chains and Logistics. An empty depot means that layer stops firing, so sabotage and blockades go after the depots.
- **Kinetic versus electronic.** Moon missiles destroy, and planetary cannons disable. A defender with planetary cannons can capture ships and plunder them, which fits the disable-and-plunder idea. A defender with only missiles leaves wrecks.
- **Shields scale with size.** Small on the outpost, medium on the moon, big on the planet, and ships bring their own. A strong attack must break the shield before it touches what is behind.
- **Skills and races.** Defense grids, Turret placement, Base upkeep and Self-repair systems in Bases and Outposts, and Plating and Shield tuning in Defense and Armor, improve the layers. Stonemasons already have the turret bonus.
- **The landing formula.** The invasion defense, the people and their happiness, is what the landing formula plus choices works against, after the other layers have done their part.

**Two ways to grow: build or conquer (Micah, 11 Dec 2026)**

Not everyone wants to be a base-builder. The game supports two main ways to grow, and a player can mix them.

```mermaid
flowchart TD
    S([Player grows beyond the shuttle]) --> Q{Which path?}
    Q -->|Build| B1[Defense base, then outpost]
    B1 --> B2[Pay modest upkeep, keep people happy]
    B2 --> B3[Output and safe supply lanes]
    Q -->|Conquer| C1[Build up the ship and fleet]
    C1 --> C2[Take a system by force or terms]
    C2 --> C3[System pays tribute each tick]
    C3 --> C4[Garrison it, keep it content, or lose it]
    B3 --> M[Mix both if you like]
    C4 --> M
```

*Base upkeep (decided: modest at first).* A new base costs little to keep going, so early players aren't buried. Upkeep rises with size (more turrets, more people, more outposts) and is paid each tick in credits and supplies *(idea)*. An unpaid base decays in steps: turrets weaken, then it shuts down, then it is open to pirates or unrest. Your race and background change the numbers (Hearthwrights cheapest, and others pay more).

*Not everyone is allowed to build.* Some races and backgrounds don't open base-building at the start, or make it costly:
- **Locked or costly:** Reaver Kin, Veilrunners and Drifters (outlaw and wanderer starts), and the Soldier, Smuggler and Wanderer backgrounds, don't get the defense base or mining rig offered in the spaceport. They can unlock base-building later through the Bases and Outposts skills, at a higher price.
- **Natural builders:** Hearthwrights, Seedborn, Stonemasons and the Colonist background are cheapest and offered a base right away.
- **Everyone else** can build, at the normal price.

*The solo path: build the ship, take systems, collect tribute.* A player who skips bases invests in the ship and fleet, takes other systems by force or by terms, and those systems pay tribute to them. This is the conquest side, and it ties into things we already have:
- **How you take a system:** win the orbit fight, then the landing by formula plus choices. "Terms accepted" in the landing flow is the peaceful route to a tribute system.
- **What tribute is:** each conquered system helps you in a way you choose (decided, Micah, 11 Dec 2026), see the table below, not just credits. Happy, well-run systems pay more. A conquered system's happiness and troops matter, so a harsh conqueror gets less and risks revolt. Politics (Taxation, Public order), Religion and Diplomacy (Treaty talks) are the skills that make tribute reliable.

| Tribute type | What the system gives each tick *(ideas)* | Best when |
| --- | --- | --- |
| Science | Research progress, faster skill learning, blueprints and discoveries | The system has scholars or rich data |
| Military | Troops for your garrisons, escort ships, a share of new ships | The system has a large, fierce population |
| Trade | Credits, goods, better prices at its port | The system has a busy port or rich resources |
| Other *(idea)* | Supplies (fuel, ammo, food), or information about rivals | The player wants a steady base for travel or spying |

Each system has natural strengths set by its people, its planet and its atmosphere, so choosing is a real trade-off: asking a system for what it is poor at gives little, and changing the type later costs time and goodwill. The player can set a different type for each system, so an empire can be a mix of science worlds, military worlds and trade worlds. Races help here: Lumen Scholars and Archivists get more from science worlds, Ironhands from military ones, Ledgerfolk and Caravan Kin from trade ones.

- **Holding it:** you need a garrison. Troops come from your boarding parties and captured crews (Leadership and Crew). Rivals and pirates can try to take it back, and an unhappy system can rebel.
- **Who it suits:** Ironhands, Skyhawk Clans and Reaver Kin on the combat and outlaw side. The Meridian Compact and the Breakaway Front both reward conquest in different ways (order versus rebellion).
- **Skills it uses:** Weapons, Defense and Armor, Leadership and Crew (Fleet command, Boarding parties), Politics (Taxation) and Diplomacy.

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
| The Meridian Compact | Fleet command | Leadership and Crew |
| The Breakaway Front | Hidden networks | Espionage and Sabotage |
| The Lantern Exchange | Market mastery | Trading |

**Scope warning.** 15 races is a lot of content. Keeping races as data (a few stats plus short text) and making the story depend mostly on the faction choice keeps the work reasonable. Starting with about 6 races and growing to 15 later is a fair plan.

### The six powers: joining mid game, story arcs and signature rewards *(Micah's direction, 11 Dec 2026; the story ideas below are mine)*

You join a power (we now call factions "powers") in the **mid game**, not the late game. Each faction has its own story arc, and each one gives the player a **unique ship weapon and a unique skill** that nobody else can get. Names are original working titles. All of it is played in the ship view, through missions, comms and short text: no first-person scenes.

**A shared backdrop (idea).** To make five different stories feel like one galaxy, they can all be about the same event, seen from five sides: a newly found route into a far, unclaimed region of the real star map. Everyone wants something from it, and the player's faction decides what they do about it. The route is a placeholder and can be changed.

```mermaid
flowchart TD
    M0([Mid game: you have routes, contacts and some standing]) --> M1[A faction notices you and offers an invitation]
    M1 --> M2{Join, decline, or stay independent?}
    M2 -->|Join| A1[Chapter 1: prove yourself with faction missions]
    A1 --> A2[Chapter 2: the faction's plan for the new route]
    A2 --> A3[Chapter 3: a hard choice that changes the galaxy]
    A1 --> BT[Option: bail and betray the faction]
    A2 --> BT
    A3 --> BT
    BT --> BT1[Betrayal reward and lasting repercussion]
    BT1 --> A5[Ending: outcast of that faction]
    A3 --> A4[Ending: faction rank, signature weapon and skill, new missions]
    M2 -->|Stay independent| I1[Independent arc: broker between the factions]
    I1 --> A4
    M2 -->|Decline or ignore| I0[Prompt: join a power or go your own way?]
    I0 --> M2
```

**How you get in (ideas):** an invitation comes from standing with the faction (missions and reputation), plus a skill or two, plus a quiet condition the faction cares about (the Meridian Compact wants a clean record, the Breakaway Front wants an act of defiance, the Many Hands want a deed for the people, the Quorum wants everything above). Your race can open or close doors: the Reaver Kin and Veilrunners get a warmer welcome from the Breakaway Front, and a cold one from the Meridian Compact. A joined faction's rivals become harder to deal with.

*The six powers and their arcs are in "Story arcs: the six powers" below. The first-draft Corsair Syndicate and Survey Order are no longer powers (see the note there).*

**What each unlock is for (ideas):** the weapons give each faction a different style of play (disable and capture, jam and invade, board, escort, mark and focus). The skills match the earlier top-skill table, and each sits at the end of a branch in its category. Both are only available through the faction, so no other player can get them without joining.

**The sixth path: the Independents (decided, Micah, 11 Dec 2026).** A player who joins no faction gets an arc of their own, with a signature weapon and skill like the six powers. It is built around being a free agent in a galaxy of six powers. Working title: *the Unbound*.

| Path | Their view of the new route | Story arc (three chapters) | Signature weapon *(idea)* | Signature skill |
| --- | --- | --- | --- | --- |
| **The Independents** (free agents) | Keep it open. A route nobody owns can serve everyone. | 1: Take jobs from all six powers without picking a side. 2: Broker a truce between two rivals as the route crisis grows. 3: Choose whom to back, or hold the route open under a neutral charter that every power must respect. | **Adaptive array**: a weapon that switches between modes (disable, jam, mark, board), but weaker in each than the faction's own version | Free agent: take missions from any faction with no standing penalty, and keep small perks from each |

*How you enter it (decided, Micah, 11 Dec 2026): it is the default, plus a prompt.* If you decline or ignore every faction invitation, you are on the independent path. The game also asks at a clear point in the mid game ("Will you join a power, or go your own way?"), so the choice is deliberate and not an accident. The player can still change their mind at that moment before the arc starts *(open: whether they can change later)*.

*Why it works (ideas):* every other path commits you to a style. The Independents trade the strongest single weapon for flexibility and for good terms with everyone. They have no faction fleet or base to fall back on, so the path is harder, but nobody can lock them out. It suits the Tollwrights (no tolls), Drifters, Ledgerfolk and any custom race that wants to stay flexible.

**Betraying a faction (Micah, 11 Dec 2026)**

At certain points in a faction arc, the player gets a chance to bail and betray the faction. Betrayal is a real choice with **its own reward and its own repercussion**, so it is never just the "bad" option or the "free" option. The six powers and the Independents each have a different kind of betrayal.

*When it happens (ideas):* there is a window in the middle of each arc, usually near the end of chapter 2 and again near the end of chapter 3, when the chance to betray comes up. It is usually an offer: a rival, a buyer or a bounty hunter approaches the player with a deal, so betrayal feels like something that happens in the story, not a menu item. The player can also refuse.

*What changes when you betray (ideas):*
- **You lose the faction's signature weapon and skill**, or keep only a weaker, flawed version of the weapon.
- **You get a betrayal reward**, a different one for each faction (below).
- **You get a lasting repercussion** that follows you into the late game, also different for each faction.
- **The faction's arc ends** for you, with an outcast ending, and its rivals may welcome you.

| Faction | The betrayal | Reward | Repercussion |
| --- | --- | --- | --- |
| The Meridian Compact | Sell patrol routes and convoy plans to rebels or pirates | A large payment and a stolen Lawbringer prototype with limited charges | Wanted in all lawful systems, and warships hunt you. You lose Fleet command. |
| The Breakaway Front | Turn the hidden network in to the Meridian Compact | A pardon, a clean record and a bounty | Rebel hit squads, burned contacts, and sabotage of your outposts |
| The Lantern Exchange | Sell depot locations to pirates, or grab the monopoly for yourself | A rival's contracts and a stash of goods | Trade embargo: worse prices, lost contracts and no depot access |
| The Independents | Break the neutral charter, or double-cross a client | A prize from the winning side | No power trusts you as neutral, so the free-agent perks end |

*Skills that help (ideas):* Deep cover, Forged orders and Counter-espionage in Espionage and Sabotage, and Negotiation and Alliance building in Diplomacy. A race with a spy plus (Veilrunners) or a pirate plus (Reaver Kin) may find betrayal easier or cheaper.

**A redemption path (decided, Micah, 11 Dec 2026).** Betrayal is not permanent. A player who has betrayed a faction can earn redemption through a hard path, which undoes *some* of the repercussion but never all of it, and never gives back what you took. This keeps betrayal a real choice with a cost, while giving a way back for players who want one.

*How it works (ideas):*
- **A redemption chain of missions** with the betrayed faction (or an intermediary) is the way back. It is longer and harder than the original arc and starts only after a **long waiting period that spans a good part of the mid game (decided, Micah, 11 Dec 2026)**, measured in ticks and milestones, so betrayal hurts for a long time and is never an immediate undo. The late game is where redemption pays off.
- **Costs:** paying back what you took, taking dangerous jobs for the faction without reward, and sometimes a public act, such as turning on the party you sold them to.
- **What you get back:** standing with the faction, a reduction in its hunters and embargoes, and a path to the faction's lesser perks. Some repercussions fade (hunters stop), and some stay (a scar on your record, a few contacts that never trust you again).
- **What you don't get back:** the signature weapon and skill you lost stay lost, though a redeemed player might earn a different, smaller reward *(idea)*. The betrayal reward is not taken back.
- **Limits:** you can only redeem yourself once per faction *(idea)*, and betraying a second time closes the path for good.
- **Races and skills:** Diplomacy (Reputation repair, Mediation, Treaty talks) and Religion (Charity, Moral authority) help the path. Some races could find it easier, such as the Tollwrights, who deal with every side. A race known for its honour might find it harder to be forgiven *(idea)*.

**Late game after the faction arc (idea):** the arc's three chapters take place through the mid game, and the late game begins once the faction ending has played out. That makes the faction choice the end of the mid game, and the late game the aftermath, where the player sees what their choice did. The pacing notes above say "late starts at the faction choice", so we may need to adjust that.

### Story arcs: the six powers *(Micah's direction, 11 Dec 2026; names and story are mine)*

**Decided (Micah, 11 Dec 2026): these are the factions, now six, and we call them powers.** They replace the old five-faction list. Each has a **difficulty and reward tier**. Three are the old government, rebels and traders under new names; three are new (a grassroots movement, a religious guild and a hidden inner circle). The old **Corsair Syndicate** and **Survey Order** are no longer powers: pirates stay as a threat in the world (and a possible betrayal buyer), and survey and research live on in the skill tree and the Lumen Scholars, Archivists and Deep Cartographers races. The **Independents** (the Unbound) stay as the separate free-agent path, not a seventh power. All names are original working titles, with a spare in case one doesn't land.

| Power | Was | Working name (spare) | Missions | Reward |
| --- | --- | --- | --- | --- |
| Government | The Concord | **The Meridian Compact** (the Charter Worlds) | Medium | Medium |
| Rebels | The Free Reach | **The Breakaway Front** (the Unmoored) | Medium | Medium |
| Trade guild | Merchant League | **The Lantern Exchange** (the Lanewrights) | Medium | Medium |
| Grassroots movement | New | **The Many Hands** (the Commons) | Hard | High |
| Religious guild | New | **The Chorus of the Long Dawn** (the Pilgrim Choir) | Easy | Low |
| Illuminati | New | **The Silent Quorum** (the Ninth Chair) | Very hard | Very high |

**What the tiers mean (ideas):**
- **Easy, low:** short chapters, safe missions, no real risk of losing a ship. The reward is a modest weapon and a modest skill, a good pick for a gentle start to the mid game.
- **Medium, medium:** the standard arc. Real fights, real choices, a solid weapon and skill.
- **Hard, high:** long chapters, outnumbered fights and missions you can fail in ways that hurt. The reward is clearly stronger than the medium tier, and comes with perks that last.
- **Very hard, very high:** the most demanding missions in the game, a unique weapon, a unique skill and a lasting change to the galaxy. Reached by invitation only (below).

The tier decides mission count and difficulty, the strength of the weapon and skill, and how much standing the power gives you. It does not change the story's weight: the easy arc can still be a good story.

**The shared backdrop still works:** all six can be about the newly found route into an unclaimed region, seen from six sides.

| Power | Their view of the route | Story arc (three chapters) | Signature weapon *(idea)* | Signature skill |
| --- | --- | --- | --- | --- |
| **The Meridian Compact** (medium, medium) | Chart it, garrison it, make it lawful. | 1: Enforce a blockade of a lawless sector. 2: Escort a survey convoy while rebels and raiders strike. 3: Choose between a harsh crackdown and a charter that grants some freedom. | **Lawbringer array**: disables engines without destroying the ship, so you can capture and plunder safely | Fleet command |
| **The Breakaway Front** (medium, medium) | No one should own it. | 1: Sabotage a Compact toll station. 2: Smuggle a hidden fleet through the route. 3: Choose between a rising that could start a war and a quiet network that could outlast it. | **Jammer burst**: knocks out shields and turrets for a short time | Hidden networks |
| **The Lantern Exchange** (medium, medium) | Light the lanes and own the trade. | 1: Run a high-value contract through a dangerous system. 2: Build supply depots along the route. 3: Choose between a fair market that grows slowly and a monopoly that pays fast and makes enemies. | **Escort drone swarm**: drones that guard your ship and any convoy you lead | Market mastery |
| **The Many Hands** (hard, high) | A grassroots movement of miners, farmers and dockworkers who want the route to belong to the people who settle it. They are poor, outnumbered and stubborn. | 1: Smuggle medicine and tools to a besieged settlement and hold the line until relief comes. 2: Organise a walk-out at a rich port, then defend the strikers from the Compact and hired guns. 3: Choose between a people's charter that costs the movement its fighters, and a deal with a powerful backer that saves it but changes what it is. | **Flock volley**: a huge salvo of cheap rockets fired in a spread, strong against many small targets and weak against one big one | Rally the many: raises the happiness of your population and with it the strength of your ground troops, and brings volunteer ships to fights near your outposts |
| **The Chorus of the Long Dawn** (easy, low) | A pilgrim order that wants safe passage for travellers and a sanctuary on the route. Gentle, patient, and not to be underestimated. | 1: Carry pilgrims between shrines. 2: Mediate between two squabbling settlements and settle a feud. 3: Choose between a sanctuary open to everyone, which brings in danger, and a closed, safe one. | **Hymn pulse**: a calming wave that makes pirates and drones break off for a few seconds instead of being destroyed | Blessing: a small boost to happiness and population growth, and a bonus to Charity and Moral authority |
| **The Silent Quorum** (very hard, very high) | A hidden inner circle that has quietly steered the other five for generations. They want the route to stay in the right hands, which means theirs. | 1: A test posed as a plain courier job, with a catch. 2: Expose a spy in one of the other five powers without revealing who you work for. 3: Choose which of the other powers to lift and which to let fall. | **Eclipse cannon**: a rare shot that strips a target's shields and targeting, and hides you from sensors for a short time afterwards | Sight of the Quorum: lifts the fog of war in a radius around you, shows hidden systems and reveals faction secrets |

**How you meet the Silent Quorum (decided direction, Micah, 11 Dec 2026): hard to find.** They do not appear on the nav map or the invitation list. To meet them you must:
- have **completed a lot of missions** (a count across all types, set later, high enough that you must have played for a long stretch), and
- have **made certain main story decisions** that show the Quorum who you are. These are hidden choices inside the other arcs, for example refusing a bribe, keeping a secret, or sparing someone you could have destroyed. The game never labels them.

Clues appear along the way: an odd mission that pays strangely well, a symbol on a wreck, a stranger at a spaceport who asks an odd question. Follow the clues and the Quorum makes contact, usually in the middle of another arc. Miss them and the Quorum stays closed to you in that game.

```mermaid
flowchart TD
    A[Play the mid game: missions, trade, arcs] --> B{Missions completed over the threshold?}
    B -->|No| A
    B -->|Yes| C{Key story decisions made?}
    C -->|No| A
    C -->|Yes| D[Strange clue: a mission, a symbol, a stranger]
    D --> E[Quorum makes contact]
    E --> F[Chapter 1: the test]
    F -->|Fail| G[Contact cut, the Quorum stays closed]
    F -->|Pass| H[Chapters 2 and 3: very hard missions]
    H --> I[Quorum weapon, skill and a change to the galaxy]
```

*Joining and the Quorum (open):* the other five are joined **instead of** each other (decided earlier). The Quorum is likely a **second layer**: a player in any one of the other arcs, or independent, can be invited. This lets the rare path sit on top of a normal one. Whether a Quorum member can also betray (and what that costs) is open.

**Betrayal for the three new powers (ideas):**

| Power | The betrayal | Reward | Repercussion |
| --- | --- | --- | --- |
| The Many Hands | Sell the movement's plans to the Compact or a backer | A large payment and a pardon for your past deeds | The movement's settlements close to you, and volunteers turn into enemies. A heavy loss of happiness at every outpost of yours. |
| The Chorus of the Long Dawn | Steal from the shrines or sell pilgrim routes to pirates | Relics and a stash of credits | Pilgrim worlds shun you, Charity and Moral authority drop, and population growth at your outposts slows |
| The Silent Quorum | Expose the Quorum to the other powers | The gratitude of every power at once, and a large payment | The Quorum acts against you quietly: contracts fall through, allies fall away and hidden hunters appear. The harshest repercussion of any power. |

*Where the tiers meet betrayal (idea):* the harder the arc, the bigger both the betrayal reward and the repercussion. The Chorus is easy to leave and easy to return to; the Quorum is neither.

*Race fit (ideas):* Ledgerfolk, Caravan Kin and Tollwrights lean towards the Lantern Exchange; Ironhands and Skyhawk Clans towards the Compact; Reaver Kin, Veilrunners and Drifters towards the Breakaway Front; Hearthwrights and Seedborn towards the Many Hands and the Chorus; Lumen Scholars, Archivists and Deep Cartographers have the clearest path to the Quorum.

Questions to answer before writing scenes: who is the player, what do they want in the first ten minutes, and what is the thing in the galaxy that changes?

## 5b. Life outside the story: trade, pirating, gathering, side arcs, fuel and the first hour *(Micah's direction, 11 Dec 2026; the ideas below are mine, nothing here is decided yet)*

The six powers give you a story and a few signature rewards. This section is everything else: what a ship can do on a normal day with no power behind it. The goal is that a player who never joins a power, or who ignores the story for ten hours, still has **plenty to do** and **a steady stream of upgrades** to weapons and ships, including some that the power arcs do not offer. Everything is played in the ship view.

```mermaid
flowchart TD
    A([Ship at a spaceport]) --> B{What today?}
    B --> C[Trade: buy low, sell high, contracts]
    B --> D[Gather: mine, skim, salvage, scan]
    B --> E[Pirate or hunt: disable, board, bounty]
    B --> F[Side arcs: strange jobs and small stories]
    B --> G[Explore: lift the fog, find things]
    C --> H[Credits and standing]
    D --> I[Resources and parts]
    E --> J[Loot, bounties, captured ships]
    F --> K[Unique upgrades]
    G --> L[Blueprints, data and new markets]
    H --> M[Buy outfits and a better ship]
    I --> M
    J --> M
    K --> M
    L --> M
    M --> B
```

### Fuel: starting amounts and consumption *(ideas, numbers are placeholders)*

Fuel is the thing that turns the nav map into a real choice. It should feel like a small, friendly pressure, never a trap.

**The unit.** Fuel is counted in **cells**. A jump costs cells by distance, so the planning question is "how far can I go and still get home?".

| Item | Idea |
| --- | --- |
| Starting shuttle tank | **10 cells** as the middle of the range. Caravan Kin and Wanderer starts a lot more, Lumen Scholars a little less. Matches the existing "fuel" start dial. |
| Short jump (neighbouring system) | **1 cell**, 1 tick |
| Medium jump | **2 cells**, 2 ticks |
| Long jump | **3 to 4 cells**, 3 to 4 ticks |
| Heavy cargo | A hold that is more than three-quarters full adds **about 10%** to a jump's fuel cost. Small enough to ignore early, big enough that bulk haulers think about it. |
| Flying inside a planet or moon's local space | **Free.** Thrust, afterburn and the arcade combat never use jump fuel. Afterburner and shields use a separate **energy** meter that recharges, so fights never end because fuel ran out. (You cannot fly across a whole solar system, see "Scale" in the galaxy section.) |
| Hopping between bodies in a system | **No jump fuel** *(idea)*. A system hop is a menu or map choice, not a flight. It can cost a little time for far bodies. |
| Price | About **20 credits per cell** at a spaceport, cheaper in industrial zones and dearer at the edge. Spaceports always sell fuel (they are sovereign and neutral). |

**Ways to get fuel without paying for it:**
- **Skimming:** a **fuel scoop** outfit lets you skim a gas giant or a star in flight, an arcade mini-task (fly through the glow without overheating). Gives a few cells per pass, with a risk of heat damage if you push it.
- **Ice mining and refining:** ice from asteroids can be turned into fuel at a port refinery (for a fee) or in your own refinery later.
- **Fuel caches:** the existing "Fuel cache" option, a hidden tank you stash in a system for the way home. Also loot from derelicts.
- **Salvage:** wrecks often have a few cells left.

**Ways to use less:** Efficient engines (Engineering, Power), a better drive, Drifters' bonus, a **jump beacon** on a route (cheaper jumps), and routes planned with **go-to** that pick the cheaper path.

**Running low (the gentle part):**
1. **Warnings at 3 cells and 1 cell**, plus the nav map shows a "safe return" circle: how far you can go and still get back.
2. **Limp mode** at 0 cells: you can still make **short jumps at half speed (2 ticks each)** burning reserve power, so you are never stuck mid-route with no move.
3. **Out of everything:** you drift in place and can call a **tow**. A tow is never game over: a ranger ship takes you to the nearest spaceport. **The first tow of the game is free**; after that it costs credits. If you cannot pay, they keep part of your cargo and put the rest on a **debt** you pay off later, so a bad run costs money and time, not the save.

### Trading *(ideas)*

**Goods.** About 16 goods in five groups keeps the market readable. Placeholders: **Basics** (food, water, fuel), **Raw** (ore, ice, gas, scrap), **Industrial** (alloys, machine parts, ship parts), **Luxury** (spices, art, medicine, tech goods), **Restricted** (weapons, narcotics, stolen cargo, relics). Races and zones can have a signature good.

**Prices.**
- Each system has a base price per good, set by what it makes and needs. A mining world sells ore cheap and buys machine parts dear.
- On top of that, a **supply and demand swing** that moves each tick. Events push it: a shortage, a glut, a blockade, a festival, a pirate raid.
- **What you do moves the price a little.** Selling a lot of one good in one place pushes the price down for a while, and it recovers over ticks.
- **Information goes stale.** Prices you saw last time are shown with an age ("seen 14 ticks ago"). This ties into the fog of war: better scanners and bought nav data give fresher numbers.
- **Skills and races:** Haggling, Market reading, Price forecasting, Bulk loading and the Ledgerfolk and Caravan Kin pluses all change what you earn.

**Ways to trade, from easy to advanced:**

| Way | What it is | Why it is fun |
| --- | --- | --- |
| Spot trade | Buy here, sell there | The basic loop and the first hour |
| Delivery contract | Carry a set load to a place by a deadline for a fixed pay | Safe profit, light planning |
| Bulk contract | Fill a big order over several trips | A reason to upgrade the hold |
| Standing order | A trading post or port wants a steady supply on a loop | Turns into an automatic route with the go-to key |
| Passenger and mail | Small loads with deadlines | Good for tiny holds |
| Futures | Agree a price now, deliver later | A bet on the galaxy clock; skill-gated |
| Arbitrage chain | Link three or more systems in a loop | The mid-game "route master" fantasy |

**Legal and illegal.** What is restricted depends on the **zone's power**: the Meridian Compact bans weapons parts and some tech, the Breakaway Front bans nothing the Compact sells, the Lantern Exchange bans selling without a licence, the Chorus bans narcotics. The same cargo can be legal in one zone and a crime one jump away. Spaceports are neutral, so you can always dock, but **customs scans** at zone borders (not at spaceports) can find your cargo.

### Pirating, and hunting pirates *(ideas)*

**Pirates are not a power** (decided, see the six powers). They are loose crews with names and territories, which you can meet, fight, pay, join in spirit or hunt. All of this works without any power's story.

**Playing the raider:**
1. **Find a target.** Scan ships near you (the Cargo scan skill shows their hold). Hauling a rich cargo through a quiet system is the bait.
2. **Disable, do not destroy.** Knock out the engines or shields to stop a ship. A destroyed ship drops little; a disabled one can be looted (the "disable and plunder" idea from the reference games).
3. **Demand or board.** Either hail them and demand a share of the cargo (the target's answer depends on their nerve and yours) or board. A boarding is a landing like any other: **formula plus choices**, with risks shown and results not guaranteed.
4. **Take what you want:** cargo, fuel, a few crew (they join or are sold), parts, or the **ship itself**. A captured ship can be kept, sold, or stripped for its tech (this is how pirated ships teach skills, already in the skill tree).
5. **Get away.** Wanted level goes up with the zone's power and the pirate crews hear about it.
6. **Fence the goods.** Stolen cargo sells at a discount through **back-room dealers** at spaceports, and on a black market. Spaceports stay neutral, so you can always dock and trade in the back room, but you pay the discount and the dealers talk.

**Heat and fame.** Each power tracks a wanted level. Heat fades slowly with ticks, faster in places that do not care. Quiet running, Lie low and Evading patrols (Smuggling and Stealth) help. A good name among pirates opens **protection deals** (pay a crew so its ships leave you alone), safe houses and a few tricks.

**Playing the other side: the bounty hunter.** The mirror job. Scan wanted ships, disable them, take them alive for a bigger reward, collect at a port. Bounty hunting is a full career in itself and does not need the Meridian Compact.

**Being hit.** When a pirate intercepts you (go-to routes), you choose: fight, run, pay a toll in cargo or credits, bluff (a skill or a race trait), or call for help from a nearby friend. Escort ships and drone swarms can be bought without any power.

### Scanning: systems, planets and outposts *(Micah, 11 Dec 2026; details are mine)*

Scanning has two steps. When you arrive somewhere you get a **base read** for free. If you want more, you must choose to do a **comprehensive scan** by hand, and it **may or may not** turn up anything extra.

**Step 1: the base read (automatic).** The moment you arrive in a system, the ship shows a basic amount of information with no action from you. It is the same for everyone, except that better sensors and some races show a little more. It tells you enough to decide whether to stay.

**Step 2: the comprehensive scan (a manual click).** Nothing more appears until you ask. Click a system, a planet, an outpost, a wreck or a ship (or press a scan key, *idea: R*) and the ship runs a full scan. It takes **time** (a short charge in flight, plus a tick on the galaxy clock for a system-wide scan) and some **energy**. The result is not promised: the scan might reveal a lot, a little, or nothing new.

| Target | Base read (free, on arrival) | Comprehensive scan (click) *(may or may not find)* |
| --- | --- | --- |
| **System** | Star type, number of planets, who holds the zone, known ships nearby, jump lanes | Hidden planets and moons, asteroid and gas resources, derelicts and wrecks, anomalies, price data for local markets, rumours, hidden stashes |
| **Planet** | Size, type, rough atmosphere class, whether it is inhabited | Exact atmosphere traits (what you could build or land on), resource deposits, population and mood, ground defenses, hidden ruins and relic sites |
| **Outpost or base** | Owner, size class, whether it is armed | Defense layers and shield sizes, troop strength and mood, supply levels, upkeep, trade stock, weak points, who is inside |
| **Moon or station** | Name and owner | Missile depot level, shield size, docked ships |
| **Ship** | Type and power's colours | Cargo, crew, weapons, shields, wanted status (the Cargo scan skill) |
| **Wreck or derelict** | That it is there and its rough class | Who built it (the part standard), what is inside, traps, whether anyone is aboard |

**How "may or may not" works (ideas):** every scan rolls against **how hidden things are** and **how good your sensors are**. There are four outcomes, and the player sees which they got:
- **Nothing new.** You wasted a little time and energy. The game says plainly "no further readings", so the player is not left guessing.
- **A hint.** A partial result: "something large under the ice on the third moon". It points to a second scan or a visit.
- **A full reading.** Everything the scan could show, for that depth.
- **A surprise.** A rare find, such as a hidden outpost, a derelict, a keepsake clue or a side-arc start.

What changes the odds (ideas): **sensor level** (a leveled outfit like the targeting computer), **skills** (Sensor reading, Long-range scan, Survey scans, Cargo scan), **races** (Lumen Scholars, Deep Cartographers, Archivists scan better, Veilrunners scan quietly), **the system itself** (a nebula or heavy interference makes scans poor), and the **target** (a cloaked ship or a shielded outpost fights back). A second scan of the same target gives **diminishing returns** and can use a different mode (below) to try something new.

**Scan modes and depth (idea).** A small menu at the click:
1. **Quick scan:** short, cheap, quiet. Good for a ship or an outpost you are watching.
2. **Standard scan:** the usual comprehensive scan.
3. **Deep scan:** long, expensive, only with the right outfit or skill. Better odds of the rare finds.
4. **Passive listen:** cost-free, slow, and **does not give you away**. Gathers rumours and traffic, not hidden objects.

**Scanning has a cost and a risk.**
- **Energy and time:** a scan uses ship energy, takes seconds in flight and a tick for system-wide scans, so scanning every system on a long route slows a go-to route.
- **Being seen.** A strong **active scan raises your signature**. A patrol, a pirate or an outpost may notice. A **defended outpost can treat a deep scan as a hostile act**, which can lower standing with its owner. That makes the quiet mode and the stealth skills worth having.
- **Spaceports** (neutral, sovereign) never mind a scan of the port itself, but scanning a ship docked there still counts as being nosy.

**Why it is worth doing:** scans are the main way to **lift the fog of war**, spot the best node on the nav map, scout an outpost before a landing (both sides see forces, as decided), find salvage, learn what a planet's atmosphere allows and earn **data**, which you can sell or decode into blueprints. Information you gather is stamped with its age, like market prices, so old scans go stale.

```mermaid
flowchart TD
    A[Arrive in a system] --> B[Base read: free, automatic]
    B --> C{Worth a closer look?}
    C -->|No| D[Carry on or jump]
    C -->|Yes| E[Click a target: system, planet, outpost, ship, wreck]
    E --> F[Pick a scan mode: quick, standard, deep, passive]
    F --> G[Scan: uses energy and time, raises signature]
    G --> H{Result}
    H -->|Nothing new| I[Told plainly, try another mode or move on]
    H -->|A hint| J[Follow up with a closer scan or a visit]
    H -->|Full reading| K[New information and options]
    H -->|A surprise| L[A hidden find: outpost, derelict, side-arc start]
    G --> M{Noticed?}
    M -->|Yes| N[Patrol, pirate or outpost reacts]
```

*Open:* the key and the click UI, how long a scan takes and what a system-wide scan costs in ticks, the odds for each outcome, whether data from scans can be shared with a power for standing, whether scans of the same target improve with each pass, and how often an outpost treats a scan as hostile.

### Local life: first contact with settled places *(Micah, 11 Dec 2026; details are mine)*

Not every planet or moon is empty. Some already have **small communities of life** living on them. You can explore such a place, and, like colonization, it can offer you something. This is a middle path between "build your own base" and "invade": a **settled place** can become a partner.

**What these places are (ideas).** Small, local and varied, never a power. A few kinds, so each find feels different:

| Kind | What it looks like | Tends to offer |
| --- | --- | --- |
| **Frontier settlement** | A few hundred settlers in domes or caves | Trade, a base site, tribute in food or ore |
| **Wandering clans** | Nomads who follow a belt or a moon's orbit | Hints, guides, trade, hired crew |
| **Ruin dwellers** | A small group living in the remains of something much older | Hints to relics and keepsakes, old parts |
| **Hive or colony life** | A single large nest or grown colony | Resources, protection, strange exchanges |
| **Deep-sky holdouts** | A forgotten crew still living in a derelict habitat | Tech, repairs, old maps, a side-arc start |
| **Primitive worlds** | Early civilisations with little tech but rich deposits | Tribute, land for a base, a chance to help or exploit |
| **Pilgrims and monks** | A shrine community | Blessings, quiet hints, safe harbour (fits the Chorus) |

They are **placed by the seed** and **revealed by scanning**: the base read may show only "inhabited", and a comprehensive scan (or a visit) shows who and what.

**First contact.** Arriving in their local space starts an encounter in the ship view: a hail, a short exchange of text, and a choice. No first-person scenes, as with everything else.

**What they can offer** *(these are the offers; which ones appear depends on the place, your standing and your skills)*

| Offer | What it is | What you give or risk |
| --- | --- | --- |
| **Become a colony base** | They invite you to set up a base or outpost on their land, or even **become your base** as a client settlement. | You protect them and pay upkeep. They provide population (ground troops), happiness and local resources. |
| **Tribute** | They pay a regular tribute: **money, or resources** (ore, food, fuel, parts) of their choice. | Defend them, or leave them to pay in peace. If you take too much, unrest and a revolt. |
| **Hints toward relics** | A rumour, a map, a guide or a sign pointing to a **relic site or keepsake**. | A favour, a gift or a task first. |
| **Trade and goods** | Local goods you can't buy elsewhere, and a market for yours | Price and standing |
| **Shelter and repairs** | A safe place to rest, patch up, refuel and wait out a hunt | A small fee or a favour |
| **Crew and guides** | A specialist or guide who joins you | A cut or a promise |
| **Information** | Local nav data, rumours, a scout's view of a nearby fog area | Trade or a task |
| **A task or side arc** | A problem to solve (a raid, a famine, a feud), with a reward | Time, risk and sometimes a choice between two groups |

You can **combine** offers over time, and a good relationship leads to more.

**How you respond.** Each encounter gives a handful of choices, shown with risks before you commit (like landings):
- **Accept** an offer on their terms.
- **Negotiate** (Diplomacy, Negotiation) for a better or different one.
- **Help first** (carry medicine, fix their drive, drive off a raider) to earn trust and open more.
- **Decline** and move on, with no penalty. Not every place has to become anything.
- **Exploit or demand** more than they offer. It can work, and it costs standing.
- **Invade or conquer** (decided mechanics) and take tribute by force. They then pay as a conquered world, with unrest, a weaker bond and possibly a hidden reaction (the other communities and the Chorus or the Many Hands may dislike it).

**A standing with locals.** Each settled place tracks how it feels about you, separate from the powers. Kind acts and kept promises raise it; broken ones lower it and word spreads **to neighbouring places**. High standing unlocks the better offers (a base, a guide to a relic). A low standing closes doors and can bring raids.

**Ties to what is already decided:**
- **Population is ground troops and happiness is their strength.** A settled place that joins you becomes a source of troops and a defense for a base on its soil. Keeping it happy keeps it strong.
- **Tribute types** (money, science, military, trade, other) are the same types as in conquest. Here the choice is friendly, not forced, and they may choose what to give.
- **Base kinds:** a settlement can host a **defense base** (decided), grow into an **outpost** (later), and uses the **four defense layers**. Because many are small, the shield sizes are small.
- **Scanning** is how you find them and learn what they would offer. A deep scan may even show the hidden ones.
- **Skills:** Environment (to live on their land), Diplomacy (Negotiation, Treaty talks), Religion (Charity, Moral authority), Leadership, and Exploration (to find the shy ones).
- **Races:** Hearthwrights, Seedborn and Tollwrights get warm welcomes; Reaver Kin and Ironhands get a colder one; Drifters and Caravan Kin are often tolerated because they trade.
- **Powers:** a power's zone may already have claimed a place (it is then theirs), and some places are **unclaimed and fought over**. The Many Hands can have strong ties with settled places; the Meridian Compact would rather bring them under its law.
- **Seed and variety:** which places exist, what they offer and what they want come from the seed, so one game is full of friendly frontiers and another has only hard, hostile ones.

```mermaid
flowchart TD
    A[Arrive at a body with life] --> B[First contact: a hail in the ship view]
    B --> C{How do you respond?}
    C -->|Accept| D[Take an offer on their terms]
    C -->|Negotiate| E[Diplomacy: a better or different offer]
    C -->|Help first| F[A task, then more trust and better offers]
    C -->|Decline| G[Move on, no penalty]
    C -->|Exploit or invade| H[Take more, standing drops, unrest or revolt]
    D --> I{Which offer?}
    E --> I
    F --> I
    I --> J[Become a colony base]
    I --> K[Tribute: money or resources]
    I --> L[A hint toward a relic or keepsake]
    I --> M[Trade, shelter, crew or a task]
    J --> N[Population and troops, base on their land]
    K --> O[Steady income, you defend them]
    L --> P[Follow the lead on the map]
```

*Why it is worth having:* it gives exploration a **people** side, offers a gentle way to grow that is neither building nor fighting, and makes every inhabited body a small decision. It also feeds the relic and keepsake hunt, and gives the six powers something to **compete over**.

*Open:* how common settled places are, how many offer types a place can have at once, how standing with locals is worked out and how fast word spreads, whether a place can be lost (to pirates, a power, a disaster) if you do not protect it, and whether you can give a place away to a power in return for standing.

### Gathering and storing *(ideas)*

**What you can gather (all in the ship view, mostly arcade):**
| Activity | What you need | You get | Feel |
| --- | --- | --- | --- |
| Asteroid mining | Mining laser and a scoop | Ore, ice, rare metals | Shoot rocks, scoop the pieces, dodge the big ones. Pure Maelstrom. |
| Gas skimming | A scoop and heat management | Gases, fuel | A timing game: dive, grab, pull out before you overheat |
| Salvage | A tractor beam or salvage tug | Scrap, parts, cargo, sometimes a blueprint | Drift through a wreck field, grab the good bits before others do |
| Scanning | Sensors | Data (a resource you can sell or decode) | Sweep a system and mark what you find |
| Harvest | A race or outfit that allows it (Seedborn) | Organics, seeds, medicine | A calmer alternative |
| Pirating | Weapons and a boarding kit | Cargo, ships | See above |

Gathering is **time and skill**, not a grind: the better your outfits, the more you get per trip, and rare finds make a trip a gamble.

**Refining.** Raw goods sell for little. A port refinery turns ore into alloys for a fee, and a refinery of your own (built later) does it free. This is a gentle way for a player to earn without just flying between ports.

**Storing it.** Where your goods are decides how safe they are.

| Place | Safe? | Cost | Notes |
| --- | --- | --- | --- |
| Cargo hold | At risk (pirates, accidents, a lost ship) | Free, but limited | The basic place |
| **Spaceport locker** | **Safe.** Spaceports cannot be attacked or invaded. | A small rent per tick, rising with size | Always available. Good for hoarding and for waiting out a bad price. |
| Hidden stash | Mostly safe, rarely found | Free, but you must fly there | The existing "Hidden stash" idea. Can be raided if found. |
| Trading post or depot | Depends on defenses | Upkeep | Mid-game, once outposts exist |
| Outpost warehouse | Depends on its defense layers | Upkeep | Late, can be raided or taxed |

Because spaceports are safe and neutral, the **locker is the early game's bank**: you can leave valuables, go out and take risks, and come back.

### Side story arcs: small stories that belong to no power *(ideas)*

These are short chains of three to five missions, found by exploring, by rumours at spaceports, by wrecks and by random events. **Each one gives a reward that no power offers.** They are sized to be a tier below a power's arc in difficulty but there are many of them, so a player who follows them has a full path of their own. Some are linked to races or backgrounds.

| Arc | How you find it | What it is | Unique reward *(idea)* |
| --- | --- | --- | --- |
| **The Ghost Freighter** | A drifting, empty hauler on the nav map | Find out where the crew went across four systems | A hull mod that hides your ship from scans for a few seconds |
| **The Old Miner's Map** | A torn chart sold at a port | A treasure hunt through five rich claims | **Deep-core laser**, the best mining laser in the game |
| **The Lighthouse Keepers** | A broken beacon you pass | Repair a chain of old jump beacons | Your own **jump beacon** outfit, cheaper jumps on routes you set up |
| **The Salvage Queens** | A scrapyard that watches you pick wrecks | Win the trust of a scavenger clan with three salvage jobs | **Tractor grapple**: pull in loot from further away, and snag ships for boarding |
| **The Arena Circuit** | A poster at a spaceport | Arcade combat trials (waves, timed rounds, score) against rising odds | **Prize weapons**: a new gun class that can only be won here |
| **The Long Race** | A racing flyer at a port | A time trial around a loop of systems | A **racing drive** with higher top speed and thrust |
| **The Stranded Colony** | A weak distress call | Ferry food and parts in several trips, with a pirate hunt | **Efficient drive core** (the best fuel saving) and a friendly port |
| **The Beast in the Nebula** | A sailor's tale | Hunt a huge creature in a gas cloud | **Living shield**, a shield that regrows between fights |
| **The Cartographer's Wager** | A rival who bets you can't fill a blank corner of the map | Explore a set of systems in the fog | **Long-range sensor suite** and a map worth selling |
| **The Smuggler's Ladder** | A fence who tests you | A ladder of ever-riskier contraband runs | **Hidden holds** and a bigger **stealth** perk |
| **Relic Hunters** | A strange stone in a cargo pod | Chase relic sites across the map | A rare **weapon blueprint** you can build |
| **The Debt** | Your starting twist, if it is a debt | Work it off in a series of jobs | Something tied to who you owe, such as a contact or a ship part |

**Keeping side arcs different from power arcs (idea):** power arcs give a signature weapon and skill and shape the galaxy. Side arcs give **one strong, specific outfit or perk**, no change to the world, and many are repeatable in a different form later. They are the long tail of the game.

### What a ship can do, and how it grows *(ideas)*

**The verbs.** A ship, with no story, can: **trade, haul contracts, mine, skim, salvage, scan, explore, escort, raid, hunt bounties, run contraband, race, fight in arenas, rescue, tow, and build supply routes.** Outfits and skills decide which of those it is good at.

**The ship ladder.** Hulls come in classes, so the player has something to save up for: **Shuttle** (start) → **Courier or Skiff** (fast and light) → **Hauler** (big hold) → **Gunship** (weapons) → **Explorer** (range and sensors) → **Heavy hauler or Cruiser** (late) → **Flagship** (very late). Each class has a race-flavoured version (see the ship styles in the art notes). Classes change slots, hold size, jump range and fuel tank, not just numbers.

**Engines: the ship's look comes from the race, the engine's feel comes from the engine (Micah, 11 Dec 2026).** Races have different ship styles (see the art notes), but the **engine is a separate outfit**, and each engine type has its own **flame, sound and handling**. So the same Tally Skiff can fly like a dart or a barge, and you can tell what is under a ship's hood by the glow behind it. Because it is an outfit, it is also one more thing to upgrade and one more thing a side arc or a salvaged ship can hand you.

| Engine type *(idea)* | Flame and look | Feel in flight | Good for | Where from |
| --- | --- | --- | --- | --- |
| **Ion drive** (starter) | Thin, steady blue-white thread | Smooth, a bit sluggish, very forgiving | The first hour | Every shipyard |
| **Chemical burner** | Short, orange, flickering and loud | Strong push off the line, burns hot | Cheap haulers, Caravan Kin | Shipyards, salvage |
| **Plasma torch** | Long violet-white tongue with a bright core | High top speed, slow to turn | Gunships, racers | Shipyards, arena prizes |
| **Fusion core** | Wide, warm gold cone with a heat shimmer | Strong all-round, good fuel use | Mid-game ships | Shipyards, blueprints |
| **Vector thrusters** | Several small bright jets that blink as you steer | Sharp turning, snappy | Fighters, Skyhawk Clans | Skyhawk Clans' yards, race prizes |
| **Void-sail or drift engine** | A faint pale shimmer, almost no flame | Very quiet, low heat, hard to scan | Stealth, Veilrunners | Black market, side arcs |
| **Grown or organic drive** | Soft green pulsing glow | Slow response, regenerates, sips fuel | Seedborn, explorers | Seedborn and some side arcs |
| **Salvaged mismatch** | Uneven, spitting, several colours | Unreliable but cheap, and funny | Drifters, a broke start | Wrecks and scrapyards |
| **Prize racing drive** | Bright, tall, pulsing flame with sparks | Fastest, hard on fuel and heat | Racing | The Long Race |

*What an engine changes (ideas):* thrust, top speed, turn rate, **fuel per jump**, heat, **sensor signature** (how easily others see you), sound, and the colour and shape of the flame. The flame also doubles as a readable signal: a bright flare means afterburn, a flickering one means damage, and a dying one means you are nearly out of energy.

*Races and engines:* a race's ship style never locks the engine. Some races lean one way: Ironhands to chemical, Skyhawk Clans to vector thrusters, Veilrunners to drift engines, Seedborn to grown drives, Drifters to salvage. The player can swap, and the look follows.

**Outfit groups:** guns, lasers, missiles, shields, armour, engines (thrust and jump), **fuel tank and scoop**, hold, sensors and targeting computer, **mining and salvage tools**, stealth and cloaks, boarding gear, repair drones, and utility (beacons, tractors).

**Where upgrades come from, apart from the story** (so there is always another source):

| Source | What it gives |
| --- | --- |
| **Shipyards and outfitters** | Stock outfits, which vary by zone and what the system makes |
| **Black market and fences** | Illegal and military outfits at a premium |
| **Blueprints** | Decoded from salvage, data and relics (Science and Research), then built with resources |
| **Salvage and boarding** | Parts and whole ships from pirates and wrecks |
| **Side arcs** | One unique outfit each, see above |
| **Arena prizes and race prizes** | Weapons and drives that nobody sells |
| **Exploration finds** | Rare outfits in derelicts, ruins and odd systems |
| **Crafting** | Build outfits from resources with the Engineering and Industry skills |
| **Standing with a power** | Buy that power's stock (not the signature ones) |

**Balance rule (idea):** the **signature weapon and skill of each power are the best in their style**, but side sources keep the player's ship *competitive*, so a player who skips powers is not behind, only different. The design goal: *three or four good ways to improve a ship at every stage*, never only one.

### A gentle opening: the first hour *(ideas)*

The danger of the early game is a new player with a tiny ship, a map full of fog, a pocket of money and no idea what to do. The answer is **gentle pressure and quick wins**, with no tutorial lectures and no way to fail badly. Everything below builds on what is already decided: the calm start in a zone of influence, a sovereign spaceport, a weak shuttle, nine offers.

**Principles**
- **Always a next step.** At any moment the player can see at least two things they could do right now.
- **Small wins first.** The first profit comes in minutes, and the first upgrade after two or three runs.
- **Choices before skills.** The player makes real decisions (which job, which route) before they need to know any system.
- **Soft failure.** Losing money, a cargo or a fight costs time and credits, not the game (see the tow and the escape pod).
- **Show, don't tell.** Hints come from the world: a noticeboard, a rumour, a friendly pilot, a flashing marker on the map.

```mermaid
flowchart TD
    A([Docked at the spaceport]) --> B[Pick one of the nine offers]
    B --> C[Noticeboard: three safe jobs, one with a hint]
    C --> D[First jump: a short hop inside the home zone]
    D --> E[Small surprise: a distress beacon, a wreck or a friendly trader]
    E --> F[Deliver or sell: first profit]
    F --> G[Buy the first upgrade: fuel, hold, or targeting]
    G --> H{Now choose a direction}
    H --> I[Trade routes]
    H --> J[Mine or salvage]
    H --> K[Explore the fog]
    H --> L[First brush with pirates, with an out]
    I --> M[Second upgrade and the first side arc hook]
    J --> M
    K --> M
    L --> M
    M --> N[Ready for the mid game: powers start to notice you]
```

**A rough shape of the first hour** *(counted in jumps and ticks, so it is turn-based friendly)*:

| Step | What happens | Why |
| --- | --- | --- |
| 1. Dock | You choose one of the nine offers. The shuttle has full fuel and some credits. | Ownership: your choice, your shuttle. |
| 2. Noticeboard | **Three jobs** are always safe: a short delivery, a pickup, a small trade tip. One is marked "good for beginners". | The player always has a safe first move. |
| 3. First jump | A **1 to 2 jump** trip inside the home zone. No pirates are likely there (decided). | Teaches the jump, fuel and nav map in one trip. |
| 4. A small surprise | A distress beacon, a wreck to salvage, or a friendly pilot who teaches a trick. | A taste of the side activities. |
| 5. First profit | Done by about the **third jump**. Enough to buy one small upgrade. | A quick win. |
| 6. First upgrade | Hold, fuel tank, fuel scoop or targeting level 1. The player picks. | The first "my ship is getting better". |
| 7. A fork | Trade, mine, explore, or a first brush with a pirate. Nothing forces a choice. | "Choose your own adventure". |
| 8. First fog lift | A scout, a chart purchase or a lucky jump reveals a new system. | The map feels like it opens. |
| 9. The hook | A rumour board points to a **side arc** and, later, a hint about a power. | A long-term goal appears. |

**Guard rails**
- **A free first tow and a free first rescue.** The first time the player runs dry or loses a ship, the game helps for free, and says so.
- **A starter cushion on the first loss (idea):** an **escape pod** returns you to the nearest spaceport with a basic shuttle and a small debt, not a blank slate.
- **Market tips visible:** the first few systems around the start show price hints, so a new player can see profit before they understand supply and demand.
- **The first pirate is easy to leave.** In the first hour any intercept is a lone, weak raider, and "pay the toll" and "run" are both safe.
- **Money never hits zero by accident.** A minimum "job pay" and a free cheap shuttle repair keep the player moving. A player can still choose to waste money, but the game doesn't punish a mistake with a dead end.
- **Variety by start:** the race, background, starting twist and the nine offers decide which of these steps is most prominent. A Smuggler's first job leans towards the grey; a Prospector's leans towards mining.

*Tuning ideas to test later:* time to first profit (aim for a few minutes of play), time to first upgrade, and a "second visit" rule: the player should be back in the first spaceport at least once with something to show for it.

## 5c. Hundreds of things to find: items, the skill tree as relics, and every game different *(Micah's direction, 11 Dec 2026; the ideas below are mine)*

**The aim (Micah):** more than 100 unique things you can carry, and **hundreds** to gather, so no two games play out the same way. The model is **Slay the Spire**: you pick a character with an ability, start on a random map, collect things that bend the rules, choose what to keep and what to skip, and choose your path. Those four things multiply into thousands or millions of different games.

**Decided (Micah, 11 Dec 2026): the relic system is the skill tree.** The Spire's relics (passive, rule-bending perks) are our **skills**. So we do not add a separate relic list. The game has two layers that play together:

| Layer | Spire equivalent | In OpenNova | Count (idea) |
| --- | --- | --- | --- |
| **Skills** (the skill tree) | Relics | Passive and rule-bending perks, 170 so far, grouped into 18 categories | 170 |
| **Items** (what the ship carries) | Cards | Outfits, mods and quest items that fill slots and change what the ship can do | about 238 |
| **Character** | Character and starter relic | Race plus background, with a signature starting skill | 15 races, 3 backgrounds each |
| **Map** | The map and its nodes | The nav map, with a different mix of things on it every game | One per seed |

A note on the numbers: Micah said "9 races and 3 backgrounds, 45 combinations". We have **15 races with 3 backgrounds each, which is 45 combinations** (the 9 are the background templates A to I, used 3 per race). So 45 is already right.

### The seed and the real map

**Updated (Micah, 11 Dec 2026): the galaxy is randomised each game, see "Galaxy generation and the open start" below.** An earlier note assumed the real star map, which would have fixed the stars between games; that is now a conflict to settle (see below). Either way, a seed decides **what is on and around the stars**:
- which power has which zone, and where the borders sit,
- each system's economy, events, hazards and rumours,
- where derelicts, wrecks, side arcs, shops and workshops turn up,
- what the shipyards and black markets stock, and what loot tables roll,
- your start: spaceport, starting twist and the nine offers.

The same seed gives the same galaxy, so a seed can be shared, replayed or used for a challenge (see the end of this section).

### Galaxy generation and the open start *(Micah, 11 Dec 2026; the numbers are mine)*

**Decided (Micah): every game builds a random galaxy.** Systems, planets, moons, resources and the distances between systems are all rolled from the seed.

**What is random**

| Level | What is rolled *(ideas, placeholder ranges)* |
| --- | --- |
| **Galaxy** | The number of systems (aim for **about 120** at first, enough to explore, small enough to finish a map), where they sit, and the **distance between each pair of neighbours** |
| **System ("sol")** | Star type (colour, heat, size), a random number of planets (**0 to 8**, most 2 to 5), asteroid belts, gas giants, hazards, owner zone |
| **Planet** | Type, size, atmosphere traits (the existing unique set), a random number of **moons** (**0 to 4**, most 0 to 2), population if any |
| **Moon** | Size and resource mix, and whether it can hold a missile defense (the existing moon layer) |
| **Resources** | Each planet and moon gets a random set of deposits (ore, ice, gas, rare metals, organics) with rich, normal or poor amounts |
| **Distance** | Each lane gets a length. Short lanes cost 1 cell and 1 tick, long lanes cost more (section 5b: fuel), so a seed with long gaps feels different from a tight one |

**The conflict to settle: real map or random galaxy?** The architecture notes decided on the real star map (real stars and planets from OpenSpace's data). Randomised systems and random distances do not match real positions. Options *(idea)*:
1. **Fully random galaxy** (Micah's current direction): the most variety, simplest rules, but it gives up the "real sky" selling point of OpenSpace.
2. **Hybrid, recommended:** the game borrows **real star names and types** as flavour and uses them in the stories, while the **layout, planets, moons, resources and lane distances are generated**. You still fly through a believable galaxy, but each game is different. OpenSpace still draws the stars.
3. **Real map with a random layer on top:** real positions, but randomised planets, moons and resources. Distances would stay real, which conflicts with "the distance is random".

I have assumed option 2 for the rest of these notes until Micah says otherwise. The architecture notes are unchanged and will need updating once this is settled.

**Scale: you can't fly across a solar system, but you can fly around a planet or moon (Micah, 11 Dec 2026).** A solar system is far too big to fly across in real time, so the game works on three scales:

| Scale | How you move | What you do there |
| --- | --- | --- |
| **Galaxy** (the nav map, N) | **Jump** between systems (fuel, ticks, go-to routes, intercepts) | Plan routes, read the fog, pick nodes |
| **Solar system** (a "sol") | **Not flown.** You see the star and its bodies on a system map and **hop** to a planet, moon, belt or gas giant by choosing it. | Scan the system, choose where to go, see zone and traffic |
| **Planet or moon system** (local space) | **Flown**, in the arcade ship view on the single flight plane (decided) with the free camera | Dock at a spaceport, fight, mine a belt, salvage wrecks, board derelicts, visit an outpost or base, meet pirates |

*What "a planetary system" means (idea):* the space around **one planet and its moons** is one flyable area, sized like a Maelstrom arena. A planet with several moons can be one area with the moons orbiting inside it, or each moon can be its own small area if it has something to do, like a base or a missile depot. Asteroid belts and gas giants are flyable areas too.

*What this changes (ideas):*
- **Pirates, patrols and encounters** happen at **jump points and inside local space**, not in empty interplanetary flight. A go-to route stops at each system (decided) and the intercept check happens on arrival.
- **Defense layers** (moon missile, planetary, invasion, ship) all sit in a body's local space, which fits.
- **Scans** work at two sizes: a **system scan** from the system map, and a **local scan** inside a planet's space.
- **The hop between bodies** takes no jump fuel and little time, but you **arrive in the local space** of the body you chose, so the arcade view starts there.
- **A far body can cost a tick** (say, the outer gas giant), so geometry matters a little without becoming a chore.
- **Each planet's size and moon count** now decide how many flyable areas a system has, which is what the random generation above feeds.

**The guaranteed start: at least two systems to travel to**

Every start guarantees **at least two reachable systems** next to your home system, inside your starting jump range and fuel, so the player always has somewhere to go.
- The generator **checks the seed**: if fewer than two systems are in range, it moves or adds a system, or lengthens the shuttle's reach slightly, before the game begins.
- The two systems are **never the same kind**: for example one could have a market and one a derelict, so the first choice is real.
- Both sit in the **calm home zone** (the random power's zone of influence, decided), so the first trips are safe.
- Beyond those two, the rest of the map is hidden by the **fog of war**. That is the pull to explore.

**After the start: progress comes from missions, skills and tech**

Past the first two systems, how far you can go is **earned, not free**. The gates are the same three things the notes already have:

| Gate | What it controls | Examples |
| --- | --- | --- |
| **Missions** | Access, information and contacts | A mission reveals a route, a contact sells nav data, a power opens its zone |
| **Skills** | What you can use and survive | Environment skills for hostile atmospheres, Exploration for longer scans, Piloting for rougher routes |
| **Tech** | Reach and capability | Jump-drive range, fuel tank size, a better scanner, life-support for harsh planets |

A lane that is too long for your tank is a visible goal: you can see it on the map and know you need a better drive or fuel before you try.

**A truly open start: choose any way to play from the first minute**

The player is **not locked into a path**. From the first turn, any of these is open, although each plays very differently in a weak shuttle:

| Option at the outset | What it looks like early | Where it leads |
| --- | --- | --- |
| **Go to war right away** | Pick fights with raiders and hostile ships with the starting weapons, take bounties, board what you can. A weak ship makes this hard and risky, but it is allowed. | Disabling and boarding, bounty hunting, a captured ship |
| **Colonize right away** | Use the spaceport offers (a defense base, a mining rig, a refinery) on the home planet. Outposts are later (decided), so early colonizing means the small steps that grow into one. | A growing base, tribute, mining income |
| **Explore right away** | Take one of the two guaranteed systems, scan, push out into the fog. | Discoveries, nav data to sell, side-arc starts |
| **Trade right away** | Spot trades and contracts between the first systems. | Money for upgrades |
| **Gather right away** | Mine, skim or salvage near home. | Resources, parts, a refinery |
| **Take on a story right away** | A noticeboard job, a rumour, a starting twist. | A side arc or (later) a power |

*Safety (idea):* the game never *forces* a path, and never traps you in one, but it **shows the risk before you commit** (decided for landings), and the first-hour guard rails still apply (free first tow, escape pod).

*Why this works:* the map is different every game, the start guarantees two exits, and the player decides how to use them. Together with the item and skill choices in section 5c, that is the "different every game" aim.

*Open:* real map, hybrid or random (above), the number of systems, how many lanes each system has, how far a long lane can be at the outset, whether the two guaranteed systems can both be in the home power's zone, what the generator does with a bad seed, and how the galaxy grows as you travel (generated on arrival or all at once).

### Items: about 238 things *(ideas, placeholders to count and fill)*

| Group | Types | Count |
| --- | --- | --- |
| **Propulsion** | Thrust engines (flame and feel types, see section 5b), jump drives, fuel tanks, scoops and cores | 34 |
| **Weapons** | Guns, lasers, missiles, special (mines, drones, beams) | 48 |
| **Shields** | Bubble, directional, regrowing, reflective, adaptive | 12 |
| **Armour and hull** | Plating, reactive, self-repair, hull frames | 10 |
| **Sensors, targeting and comms** | Scanners, targeting computer levels, jammers, comm arrays | 12 |
| **Utility** | Mining and salvage tools, boarding kit, repair drones, cargo and hold modules, tractors | 34 |
| **Stealth and electronics** | Cloaks, signature dampers, decoys, spoofers | 10 |
| **Crew and companions** | Hired specialists, drones, a ship's cat (maybe) | 12 |
| **Mods** | Upgrades you bolt onto an item (overclock, silenced, long-range, quick-cool) | 30 |
| **Quest items** | Unique pieces from side arcs, power arcs and the main story | 24 |
| **Keepsakes** | Rare easter-egg relics that take no space (see below) | 12 |
| **Total** | | **238** |

That is more than 100 things the player can carry (a ship has many slots, plus a hold and a crew), and with the **170 skills** it comes to about **400 pieces to build from**.

**Rarity.** Common, uncommon, rare, legendary, and quest (one of a kind). Rarity sets where it appears (see below) and how strong or odd it is. Most of the fun is in **uncommon and rare**: odd items that suggest a build.

**Flaws.** Some good items have a catch, like the Spire's cursed cards: a strong gun that overheats, a cheap drive that spits sparks and gives you away. Flaws can be fixed at a workshop (a cost) or kept for the power. Good for variety and for the "salvaged mismatch" feel.

**Every item is data, not code.** An item is a name, tags, a slot, a point value and a short list of **modifiers** from a fixed set of dials (thrust, turn, fuel per jump, damage, heat, shield, signature, hold, cost, and so on). That is how 238 items stay buildable, and how the points system balances them like races and starts.

### Skills as the relic layer

Skills already work as passive perks. To make them feel like **relics you collect and choose**, not boxes you tick:
- **Offers.** When a learning chance comes up (finishing a mission, selling to a mentor, salvaging a pirate ship, an event), the game offers **three skills** drawn from branches you could reach, with the options changing each time. You take **one**, or you **defer** (keep the chance for later, with a limit). This is the Spire's "pick a relic" moment.
- **Draft, not a menu.** The 170-skill tree is the **pool**, not a shop. You can't buy any skill any time, and no two players see the same offers. Learning from missions, trade and pirated ships (decided) are now the three ways an offer arrives.
- **Tags and synergy.** Every skill and every item carries **tags** (for example *swarm, heat, stealth, cargo, disable, salvage, light hull, gravity, fuel, diplomacy*). Skills that share tags with your items make a build. That is how a skill acts like a relic.
- **Some skills break a rule.** To feel like relics, a few skills in each family should change a rule, not add a number. A few ideas: *Fuel from shots* (kills refund a fuel cell), *Quiet cargo* (full holds do not raise the scan signature), *Open hand* (the first pirate you meet each system lets you pass), *Second wind* (once per jump, a shield refills), *Black ledger* (sell stolen goods at no discount in one port per zone).
- **Starting skill.** Every race has one signature **starting skill**, the Spire's starter relic (below), so the first choice already points a direction.
- **Powers still add their own.** A power's signature skill sits at the end of its branch (decided) and a power can **add items and skills to your offers**: joining the Many Hands adds swarm and rally items to what you can find.

### Parts, ammo and fit: things you use up, repair with, or can't use yet *(Micah, 11 Dec 2026; details are mine)*

Not everything you gather is gear to bolt on. A lot of what you salvage and board is **stuff you use**: missiles to fire, engine parts to repair with, spare cells and plates. There should be **plenty of it, in many variants**, so that what you find is rarely exactly what you need. A derelict might hold engine parts that **do not fit your ship**, and that is part of the fun.

**Three kinds of salvage**

| Kind | What it is | Examples *(ideas)* |
| --- | --- | --- |
| **Ammo** | Used up when fired | Missile types (dumb, homing, heavy, cluster, EMP, boarding pods), mines, drone charges, flak |
| **Repair parts** | Used up to fix a system | Engine coils, jump-drive cores, shield emitters, gun barrels, hull plates, sensor lenses, life-support filters |
| **Gear** | Installed and kept (the 172 outfits above) | A whole engine, a gun, a shield |

Ammo and repair parts are **consumables**, listed apart from the 238 items. A rough count to aim for: about **20 ammo variants**, about **40 repair part types** (each system in a few standards), and about **8 adapters** (below), so **around 70 kinds** that you can find and carry.

**Fit: why parts don't always work**

Every part and every ship system has a **standard**: a mount type and a size. Think of it as a short code, for example *Hearth-M* (a medium Hearthwright mount) or *Skyhawk-vector-S*. A part fits if **its standard matches the system's**. Standards are usually tied to a race's ship style, an engine family or a size class, so what you find in a wreck depends on **who built it**.

- **A match:** install it, free of fuss, in the field. Good parts fix the system, and spare ammo of the right type reloads you.
- **A near match (same family, wrong size or mark):** install it with a **penalty**: weaker, hotter, noisier or less reliable. The *Jury-rigging* and *Outfit installation* skills shrink the penalty, and some races (Forgewrights, Drifters) handle it best.
- **No match:** you **cannot fit it as it is**, but you still have choices.

**What to do with a part that doesn't fit:**
1. **Sell it** to a port, a fence or a collector. Rare standards sell well to the right buyer.
2. **Keep it for a future ship.** A part from a Skyhawk hull will fit when you own a Skyhawk hull. Collecting standards is a quiet way to plan an upgrade.
3. **Convert it with an adapter**, a small outfit or a workshop job that bridges two standards, at a cost and usually a small loss of strength. Rare adapters are findable items.
4. **Dismantle it** into scrap and a few base parts you *can* use. Always available, so nothing is dead weight.
5. **Trade it** to a crew or contact who needs it. A side arc can start from a part someone is looking for.
6. **Study it.** With *Blueprint decoding* or *Salvage analysis* (Science and Research), a foreign part can teach you how to build the standard yourself.

**Space matters here.** Unlike keepsakes, parts and ammo **take cargo space** (small parts are light, missiles and hull plates are bulky). So there is always a choice about what to take from a derelict and what to leave. The spaceport locker (safe storage) is the place to park a pile you may use later.

**Boarding a derelict (a short loop)**

```mermaid
flowchart TD
    A[Find a derelict or wreck] --> B[Scan it: what type and who built it]
    B --> C{Board or skip?}
    C -->|Skip| Z[Move on]
    C -->|Board| D[Choose how: tractor, dock, cut in, send a drone]
    D --> E[Trap or hazard? risk shown, result not guaranteed]
    E --> F[Pick what to take, within hold space]
    F --> G{Does it fit your ship?}
    G -->|Yes| H[Repair now or load ammo]
    G -->|Near| I[Install with a penalty, or hold for a workshop]
    G -->|No| J[Sell, keep, adapt, dismantle, or study]
    H --> K[Back in the loop]
    I --> K
    J --> K
```

*What makes it fun (ideas):*
- **Choice under limits:** the hold is small, so every derelict asks "what is worth taking?".
- **Knowing who built it** tells you what you will find: a Hearthwright wreck has habitat and heavy engine parts, a Veilrunner wreck has dampers and cloak parts, a Reaver wreck has boarding gear.
- **Repairs in the field:** damage in a long jump or a fight is real. A part of the right standard lets you repair on the spot; without one you limp to a port. That makes the first hour's soft failures feel fair.
- **Ammo as a limiter:** guns and lasers never run out (see the earlier decision), but **missiles are finite**, so finding the right missile type is a pleasant surprise, and a good reason to scavenge.
- **Variety by seed:** which wrecks appear, who built them and what is inside is rolled from the seed.

*Skills that help (ideas):* Salvage handling and Jury-rigging (Engineering), Outfit installation, Cargo scan and Sensor reading, Blueprint decoding and Salvage analysis (Science and Research), Cargo concealment and Bulk loading (hold space), and Boarding skills for the derelict itself.

*Open:* how many standards there are (a handful keeps it readable, many makes it rich), how strong the near-match penalty is, whether adapters are a hold item or a ship outfit, whether a part can be damaged or fake, and whether the ammo mix is part of the player's seed choices.

### Keepsakes: rare easter-egg relics *(Micah, 11 Dec 2026; names and effects are mine)*

A small set of **keepsakes**, rare relics with a special or unique bonus that **take up no cargo space, no outfit slot and no weight**. They are the game's easter eggs: odd, charming and a little powerful, found by luck, curiosity or paying attention. They are separate from the skill tree (the skill tree is the main relic layer) and they sit on top of it as a lucky extra.

*Rules (ideas):*
- **Rare.** Most games turn up one or two, and some games none. About **12** exist at first.
- **No space.** They live in a **keepsake shelf** on the ship's status screen, so they never compete with cargo or slots. A small cap (say **three** at a time) stops stacking from breaking the game, with a swap allowed.
- **One bonus each, a little strange.** Each does one thing nothing else does, so none is "just more damage".
- **Found, not bought.** They come from clues, secret places, odd choices and lucky drops. They are never in a shop.
- **Seeded.** The seed decides where a game hides them, so a keepsake found in one game may sit somewhere else in the next.
- **No bragging rights needed.** The game does not announce them. A short line of flavour text is the only hint.

| Keepsake | Bonus *(idea)* | How you might find it |
| --- | --- | --- |
| **The Lucky Coin** | Once per jump, a bad roll in an event is rerolled | A bet won against a stranger at a spaceport |
| **A Child's Drawing of the Ship** | A small hull repair after each jump | A passenger leaves it behind after a long trip |
| **The Last Postcard** | Gives one free tow per game, with a friendly voice | Deliver a very old letter |
| **The Compass That Points Home** | The nav map always shows your way back to the nearest spaceport, even in fog | Salvage from a wreck with no crew |
| **Grandfather's Wrench** | Repairs in the field cost no parts | Keep a mechanic alive in a fight |
| **The Quiet Bell** | Pirates who would intercept you give you one free pass per zone | Rescue a pilgrim ship with no reward |
| **A Jar of Starlight** | A faint glow reveals one hidden thing nearby when you jump in | A scientist's gift for a useless-looking sample |
| **The Unopened Letter** | Opens a sealed rare offer once you reach the right system *(a mystery)* | Spared a courier you could have robbed |
| **Pocket Nebula** | Fuel scoops fill a little faster and never overheat | Skim the same gas giant five times |
| **The Ship's Cat** | A tiny bonus to morale and a chance to find loose items | A stowaway if you ignore the empty hold |
| **A Map With a Coffee Stain** | One fog-covered system per game is revealed as a good one | Buy a "worthless" chart at a rumour post |
| **The Gambler's Dice** | Choose which of the three offers is rerolled, once per game | Win a late-night game against a pirate captain |

*Why they are worth having:* they reward **odd behaviour** (sparing someone, reading a rumour, ignoring an easy bonus) and give every long game a few small stories to tell. They also add a little **luck** the way the Spire's rare relics do.

*Open:* how many keepsakes at the start, whether any can be missed for good in a game, and whether a keepsake can be **lost or stolen** (it would make the shelf feel risky, and the spaceport locker is the safe place) or is always safe.

### What choice looks like: the four Spire levers

1. **Pick one, skip, or swap.** After most missions, fights and finds you get **three offers** (items, mods or a skill). Take one, **skip for credits or scrap**, or (at a workshop) **swap** something you carry for a new offer.
2. **Dismantle (the discard).** At a workshop you can **dismantle** an item into scrap and parts, or **strip a flaw** from one. It lets you fix a build and gives a reason to carry junk for a while.
3. **Events and gambles.** Out on the map, odd stops ("a drifting trader offers a deal", "a wreck you could strip, but it's trapped") offer a trade-off with **no right answer**: items for credits, a flaw for a strong mod, a favour you owe for a rare part.
4. **Choose your path.** Every route on the nav map is a decision (below).

### The nav map as a Spire map *(ideas)*

The nav map is already a node map with fog. Make **each system a node type**, partly hidden until you scan or buy a chart, so choosing a route is choosing risk and reward:

| Node | What you can do there | Feel |
| --- | --- | --- |
| **Trade hub** | Buy and sell, contracts, outfitter | Safe, steady |
| **Workshop** | Dismantle, strip flaws, fit mods | A planned stop |
| **Derelict field** | Salvage with a trap or two | Reward with risk |
| **Anomaly** | An event with a choice | A gamble |
| **Pirate den** | Fight, deal or pay for protection | Hard, high return |
| **Shrine or relic site** | A rare item or a skill offer | Hard to find |
| **Rumour post** | Hints, side-arc starts, nav data | Information |
| **Border zone** | Customs, patrols, power missions | Pressure |
| **Rest stop** | Free repairs and a cheap fuel top-up | A breather |

With fog, you often see only a **rough type** ("something is on that dock"), so you commit before you know. A player on a fuel budget has to pick a path that fits their build. **Routes thin and fatten with each seed.**

### Starting relics: one signature skill and a starting item per race *(ideas, placeholders)*

| Race | Starting skill (relic) | Starting item |
| --- | --- | --- |
| Ledgerfolk | *Fine print:* the first deal each system is a little better | A ledger drive |
| Caravan Kin | *Long haul:* a big hold costs less fuel | A spare cargo pod |
| Tollwrights | *Open gate:* the first border check each zone is skipped | A toll token |
| Lumen Scholars | *Insight:* scan a system for extra data | A prism lens |
| Deep Cartographers | *Starlines:* each jump reveals a neighbouring system | A survey dish |
| Archivists | *Annotations:* salvage can reveal a blueprint | A vault shelf |
| Hearthwrights | *Warm hands:* repairs are cheaper and quicker | A repair kit |
| Seedborn | *Green thumb:* grown parts regrow | A seed drive |
| Stonemasons | *Hard to move:* hull plating is stronger | A rubble plate |
| Ironhands | *Hold the line:* shields recharge faster when hit | A riveted shield |
| Skyhawk Clans | *Eagle eye:* a wide targeting cone | A vector thruster set |
| Forgewrights | *Field forge:* build a simple outfit from scrap | A pocket forge |
| Veilrunners | *Quiet step:* a lower scan signature | A shade cloak |
| Reaver Kin | *Boarder's nerve:* better boarding odds | A grapple hook |
| Drifters | *Make do:* mismatched parts work as well as new | A patched drive |

The **background** adds a starting **kit** (money, fuel and a few items) and the **starting twist** seeds the first hour. Together the character is **race skill + background kit + twist**, and the 45 combinations each play differently from the first jump.

### Builds: why it feels different *(ideas)*

A few build identities that the tags could create, each reachable from several starts:

| Build | Tags | Sketch |
| --- | --- | --- |
| **Swarm and escort** | swarm, escort, diplomacy | Drone swarms, escort skills, a fleet of friends |
| **Ghost hauler** | stealth, cargo, smuggling | Quiet drives, hidden holds, high-value runs nobody sees |
| **Glass cannon raider** | disable, boarding, light hull | A fast ship, big guns and boarding skills; folds if caught |
| **Mining baron** | mining, salvage, refining | Lasers, tractors, a refinery and a lot of patience |
| **Pathfinder** | exploration, fuel, sensors | Long-range drives, scoops and a fog-lifting skill chain |
| **Iron wall** | armour, shields, ground troops | Slow, hard to kill, built to hold a place |
| **Trader prince** | market, contracts, futures | Fast hold, strong markets and a route network |

Items and skills **hint** at these without forcing them, and the design allows **mixed builds**: a raider with a trading side hustle is fine.

### Why this makes thousands to millions of games *(rough maths, to be taken lightly)*

- **45** race and background combinations,
- times **7** paths (six powers plus independent),
- times a run of about **12 item offers** where you pick one of three (3 to the power of 12 is about **531,000** ways to choose, ignoring which three show up),
- times about **8 skill offers** (3 to the power of 8 is about **6,500**),

which is about **315 × 531,000 × 6,500, roughly a trillion** ways to choose, before the seed changes the map. Many of those are close cousins, but even if only a tiny fraction feel distinct, it is well into the **millions**, and the **seed** adds a different galaxy on top. So the aim of "every game different" is not a stretch.

### Keeping it fair and findable *(ideas)*

- **Points on everything.** Every item and skill has a point value (the same system as races and starts), so offers stay balanced.
- **Offers are weighted** by build and rarity, with a **pity timer**: the longer without a rare, the likelier one is.
- **No dead offers:** at least one of three offers fits what you already carry.
- **Seeds and challenges.** The seed is shown and shareable. A **daily or weekly seed** and **difficulty rungs** (like the Spire's ascensions: more heat, fewer free tows, tougher pirates) come later.
- **Content plan.** Build **about 100 items and 60 skills for the first playable**, then grow to the full list. All of it is data, so adding content is mostly writing entries.

## 6. Ideas from the reference games *(suggestions, not decisions)*

Added 11 Dec 2026. Mechanics drawn from Maelstrom, Escape Velocity Nova, Masters of Orion and Starfield. We take how things work, not names, art or lore, so the setting stays original. **Suggested first four** are marked with a star.

| Idea | Drawn from | What it is | Fits with |
| --- | --- | --- | --- |
| ★ Panic jump | Maelstrom | One emergency escape per zone visit. Instant, but risky: you may land in a random neighbouring system or take hull damage. Not needed at the start, because the start is in a faction's zone of influence with few pirates; it becomes useful once you leave it. | Leaving a zone of influence, pirate intercepts on go-to routes |
| Pickups | Maelstrom | Destroyed ships and asteroids drop shield, ammo and repair pickups. | Weak start, arcade feel |
| Standing and wanted status | Nova | Each faction tracks how it feels about you. Kills and contraband lower it; fines and bribes repair it. | Faction rivalries, outlaw races, intercept tolls |
| ★ Hired escorts | Nova | Pay for wingmen on a go-to route to lower the intercept chance. | Weak start, go-to routes |
| Disable and plunder | Nova | Knock out an enemy's engines, then loot its cargo instead of destroying it. | Weak ships, combat rewards that aren't only kills |
| Mission chains with carry-over | Nova | Results of early jobs unlock or lock later missions. Each race has a hidden thread only it can start. | Race choice, faction choice |
| Research as a choice | Masters of Orion | Finishing research offers a few options, so two players end up with different ships. Scholar races get more options or finish faster. | Research races, ship outfits |
| Diplomacy between factions | Masters of Orion | Faction relations shift each galaxy tick: treaties, wars, trade deals. These create missions and change which zones are dangerous. | Galaxy ticks, faction missions |
| Custom race (decided) | Masters of Orion II | After the 15 presets, a point-buy screen: take strengths, pay for them with weaknesses. | Races kept as data |
| Espionage and sabotage | Masters of Orion (Darloks) | Spy and sabotage missions against rival factions, outposts and shipments. | Veilrunners, the Breakaway Front and the Corsair Syndicate |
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
5a. **Races:** do they differ only by their pluses and minuses, or also by looks, ships and story? The custom race screen balances points like the presets (decided), and may use other mixes than two pluses and two minuses. Custom races are limited to four pluses and four minuses (decided). Can a race change how other races treat you? Which bonuses are too strong or too weak? How is the game split into early, mid and late, and how many milestone steps does the fade have?
5b. **Factions:** what does joining cost, can you leave, and how do the six powers relate? Is staying independent a sixth path?
5c. **Colonization:** a base can grow into an outpost that earns income (decided). Open: how many jumps of upkeep before it grows, what it produces and how much, what it needs (supplies, protection), what happens if pirates or a rival faction take it, and how many outposts you can hold.
5d. **Weak start:** how weak, and for how long? The early pirate emergency is solved by the calm start in a faction's zone of influence (decided), so the panic jump and other escape tools are a mid-game need, for when you leave it. Open: when the first escape tool becomes available and what it costs.
5f. **Opening turn and atmospheres:** 35 starting options, filtered by race, background, home planet and ship, with random details (decided). Open: what are the actual numbers for the base kit, the race and background changes, and the large random variation? Starts are balanced by total value, measured as points per item (decided). Open: the actual point values, the budget, how much total value can vary between starts, and what starting twists there are and how many. What does each option cost? Are locked cards shown, and do they count outside the nine? Do orbit actions before choosing cost ticks? Do ports differ in what they sell as well as how they look? Are the nine background templates right, and are some races missing a natural fit? How much origin text does each background need? How many atmosphere traits exist and how do they combine per planet? For real planets, do we use real data or invent traits for balance? What exactly counts as an orbit action, and does it cost ticks?
5g. **Ground troops:** population is the army and happiness sets its effectiveness (decided). **Landings are resolved by a formula plus choices (decided, Micah, 11 Dec 2026).** The formula compares each side's strength (people times effectiveness), and the player makes choices on a panel that shift it, such as where to land, whether to commit reserves, or whether to offer terms. **Which choices appear depends on the skills each side has at that time** (see the invasion methods table). No dice, so preparation decides the result. Open: which exact choices appear, whether troops can move between outposts or be carried by ships, whether defenders can be reinforced during a raid, and what the player sees when an outpost falls.
5i. **Invasion methods:** which approaches are open depends on skills (decided). One approach per landing, two with a race skill or an acquired skill (decided). Risks and counters are shown before you execute, but results are not guaranteed (decided). Defenders can see what the attacker has (decided). Scouting is done by paying someone for navigation data, exploring it yourself, or building and sending out a wingman scout (decided). Open: which race and acquired skills allow two approaches, how accurate the scouting data is and how it goes stale, how much the displayed risks can be wrong, and how a defender sees an attacker's skills (by scouting, by reputation, or automatically).
5h. **Base upkeep and tribute:** modest upkeep at first, some starts can't build bases, and conquest with tribute is a full path (decided). Open: the actual upkeep numbers, what unpaid upkeep costs at each step, how much tribute a system pays and how often, how each tribute type is paid out, how much it costs to switch a system's type, whether a tribute system needs a garrison to stay yours, and whether the player can hand a system back or set it free.
5k. **Betrayal:** a chance to bail and betray a faction, with its own reward and repercussion (decided). Betrayal has a redemption path (decided): it undoes some of the repercussion but not all of it. Open: exactly when the betrayal windows are, the exact length of the waiting period in ticks (a long, mid-game span, decided), whether any part of the signature weapon or skill returns, and how many times a player can betray and redeem.
5o. **Six powers:** decided (Micah, 11 Dec 2026): Meridian Compact, Breakaway Front, Lantern Exchange, Many Hands, Chorus of the Long Dawn and Silent Quorum replace the five factions. Open: are the names right, how many missions and which story decisions open the Quorum, can a Quorum member also betray,. The sigils for all six powers are drawn (see art-sketches.md).
5p. **Life outside the story:** all of section 5b is ideas. Open: the fuel numbers (tank, cells per jump, price), how many goods, how much price swing, what customs and wanted levels cost, how the locker is priced, which side arcs to build first, how strong side-arc rewards are against the powers' signature ones, and the exact first-hour beats and guard rails. Should the escape pod and free first tow be on by default or a difficulty setting?
5q. **Items and the skill tree as relics:** decided (Micah, 11 Dec 2026): the skill tree is the relic layer. Open: how often skill and item offers come and how many choices of each, whether you can defer an offer and for how long, how big the carry limits are (slots, hold, crew), whether items can be sold for scrap, how many item flaws, what the node types on the nav map are, and whether to ship seeds and daily challenges early.
5r. **Real map or random galaxy:** Micah's direction (11 Dec 2026) is a random galaxy with random distances, which conflicts with the real star map in the architecture notes. Hybrid proposed (real names and types, generated layout). Open: which one, how many systems, lanes per system, how a bad seed is repaired, and whether the galaxy is built at the start or as you travel.
5s. **Quests and skills in detail:** see [quests-and-skills.md](quests-and-skills.md). Open: the main story thread, perk point numbers, level cap, how many hand-written missions to aim for, respec cost, trainer fees, deadlines, and the perk tables for the other sixteen categories.
5j. **Faction arcs:** six powers joined in the mid game, each with a story arc and a unique weapon and skill (decided). Open: whether the shared backdrop (a new route into an unclaimed region) works, how you get invited, whether you can switch factions or belong to two, whether a player can switch path after the prompt, and how the late game works after the faction ending.
5n. **Fog of war:** the nav map starts under fog (decided). Open: how many stars you know at the start, how long revealed data stays fresh, whether the fog returns over time, what a bought map chunk costs, and how often the visible zone borders change (decided: zones are not hidden by the fog).
5l. **Sovereign spaceports:** spaceports are a neutral sovereign state that cannot be attacked or invaded, in a random faction's zone of influence with nothing else there (decided). A wanted player can always dock (spaceports are a sanctuary, decided). Zones of influence are measured by distance (decided). Open: the exact distances and whether pirates thin out smoothly or in steps at the edge, how heavily the random faction is weighted by race, whether the Corsair Syndicate can be the start, how big the standing bonus is, and whether any defense piece can be built before the mid game.
5m. **Defense layers:** moon missile, planetary, invasion and local ship defense, each with a shield size (decided). Open: what exactly "deteriorates based on how advanced the troops are" means, whether a player can build every layer or only some, which layers come first, how big each ammo depot is in numbers, and how an attacker sees each layer when scouting.
5e. **Skill tree:** wanted (decided), learned through missions, trade or pirated ships (decided, sketched in section 5). Open: after you learn a skill, does it cost points, credits or both? How many skills per branch and how many tiers? Are the 18 categories and nine families right after the balance fix, and is a 6-of-18 ship share about right? Do skills inside a branch have levels of their own? How exactly does a pirated ship teach a skill (random, or tied to its type)? How much does a race make a branch cheaper?
6. **Single player first?** The architecture notes assume yes, with spectator mode later.
7. **Platform:** still unresolved from the architecture notes. OpenSpace does not run on macOS, so builds need Windows or Linux.
