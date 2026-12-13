# Quests and skills, in detail

Draft, 11 Dec 2026. Status: **ideas for discussion.** Part of the design notes; the overview is in [game-design-flow.md](game-design-flow.md). Anything marked *(idea)* is a proposal to react to. This page takes two parts of the main notes, the quests and the skill tree, and makes them much more detailed, in the spirit of Skyrim: a huge amount to do, many kinds of quests, and a skill system that grows through use and choices.

Everything is played in the ship view. No first-person scenes: quests are told through the nav map, comms, short text, the quest journal (M) and the arcade flight.

## Part 1. Quests

### 1.1 The layers of quests

Skyrim feels vast because it has **many different kinds of quests running side by side**, each with its own feel and reward. OpenNova gets the same by layering:

| # | Layer | What it is | Skyrim cousin | Count to aim for *(idea)* |
| --- | --- | --- | --- | --- |
| 1 | **The main thread** | The central story across the whole game, in acts. *(Not designed yet.)* | Main quest | 1 thread, about 30 missions |
| 2 | **Power questlines** | The six powers' three-chapter arcs, each chapter several missions | Guild questlines | 6 arcs, about 90 missions |
| 3 | **Side arcs** | Short chains of 3 to 5 missions belonging to no power (the twelve in the notes, grown to about 40) | Side quests with named characters | 40 arcs, about 160 missions |
| 4 | **Relic quests** | A chain for each unique **quest item**: find the clue, reach the place, earn it | Daedric artifact quests | 24 items, about 72 missions |
| 5 | **Trainer lines** | Find a master of each skill category, prove yourself, learn the capstone | Master trainers | 18 lines, about 54 missions |
| 6 | **Local life quests** | Problems and offers from settled places on planets and moons | Hold and town quests | About 40 |
| 7 | **One-offs** | A single odd event with a twist, found by exploring | Miscellaneous quests | About 150 |
| 8 | **Generated jobs** | Jobs built from templates, with variables rolled from the seed, never run out | Radiant quests | About 30 templates, endless |
| 9 | **Collections and discoveries** | Things to find across the map (anomalies, keepsakes, relic sites, derelicts, first-visit bonuses) | Collectables, word walls | About 100 targets |

Hand-written missions add up to about **600**, with endless generated jobs on top. The **first playable** should aim lower, around **60 missions** that already cover every layer in miniature.

### 1.2 How a quest is built

A quest is **data, not code**, so hundreds are practical. Every quest has:

| Part | What it holds |
| --- | --- |
| **Giver** | A person, a place, a rumour board, a wreck, a scan result or a skill trainer |
| **Tier** | Easy, medium, hard, very hard (the same scale as the powers) |
| **Stages** | A list of objectives: go to, scan, deliver, fight, board, talk, wait N ticks, choose |
| **Tags** | What it is about (*trade, salvage, stealth, diplomacy, mining, pirates, religion, science*), used to match it to skills and builds |
| **Requirements** | What opens it: a skill level, an item, standing, a flag from another quest |
| **Choices** | Branch points, each with a **visible risk**, never a hidden penalty |
| **Rewards** | Credits, items, parts, a **skill offer**, standing, a keepsake clue, a unique outfit |
| **Failure rule** | Soft: failure costs time, money or standing, not the game |
| **Seed hooks** | Which parts are rolled from the seed: location, giver, target, amounts |

**The journal (M, decided: missions, goals and side quests)** has four tabs *(idea)*: **Active**, **Leads** (rumours and hints that are not yet quests), **Done** and **Failed or missed**. A **pinned quest** puts a marker on the nav map, like Skyrim's compass.

### 1.3 How quests start

Skyrim's best quests come from **walking into things**. OpenNova can match that with many different **starts**, so no player sees them all in the same order:

- **Rumour boards** at spaceports: short hints that become leads (and later quests).
- **A scan result:** a deep scan reveals a hidden site or derelict.
- **A hail:** a stranger, a settlement or a ship calls you.
- **A wreck or a cargo item:** a strange object in your hold starts a chain.
- **An event on the map** (anomaly nodes, see section 5c).
- **A skill or an item:** having a particular skill, race or keepsake opens a quest nobody else sees.
- **Another quest's ending:** quests that open other quests.
- **Standing:** a power or a settlement invites you.
- **Time:** after a number of ticks, something happens in the galaxy (a shortage, a raid) and a job appears.
- **Your starting twist** (the debt, the contact, the rival).

### 1.4 Skill checks inside quests

Like Skyrim's speech checks and lockpicking, quests offer **extra options when you have the right skill**. The options are shown with the skill that opens them, locked and greyed if you lack it, so players see what they could become.

| Situation | Plain option | Skill option *(idea)* |
| --- | --- | --- |
| Pirates demand a toll | Pay or fight | **Negotiation** talks them down; **Quiet running** slips past; **Bluff** (a race trait) |
| A derelict with a trap | Risk it | **Sensor reading** shows the trap; **Jury-rigging** disarms it; **Salvage handling** takes the loot safely |
| A settlement short of food | Pay a lot | **Mining operations** delivers ore, **Charity** (Religion) rallies help, **Depot building** sets up a supply |
| A border patrol | Hand over cargo | **Fake papers**, **Bribery**, **Diplomatic immunity** |
| A hostile planet landing | Skip it | **Hazard suits** or **Hostile world outposts** open the surface |
| A feud between two groups | Back one | **Mediation** lets you settle it, with a reward from both |
| A rival's outpost | Attack | **Infiltration** opens the door, **Sabotage basics** turns off the shield |
| A sealed relic site | Blast it | **Blueprint decoding** or **Anomaly hunting** finds the real way in |

*Rule of thumb (idea):* every quest has **at least two ways through** (a plain one and a skill one), and the big ones have **three or four** (fight, talk, sneak, solve).

### 1.5 Quest rewards

To keep quests worth doing for every build, rewards come in **different kinds**:

| Reward kind | Examples | Who wants it |
| --- | --- | --- |
| **Credits** | Pay on delivery, bonuses | Everyone |
| **Items** | An outfit, a mod, a missile type | Fit builders |
| **Parts and ammo** | Standards you can use, rare adapters | Mechanics |
| **A skill offer** | The game offers you one of three skills (decided: skill tree as relics) | Builders |
| **Standing** | With a power or a settled place | Diplomats |
| **A keepsake clue** | A hint toward a rare easter egg | Explorers |
| **Information** | A chart, a rumour, nav data | Scouts |
| **A unique outfit** | The side-arc rewards in section 5b | Collectors |
| **A change to the world** | A route opens, a settlement is saved, a power rises | Story fans |

### 1.6 Generated jobs: the radiant layer

Hand-written quests are the heart, but a galaxy this big needs **jobs that never run out**. Each template has slots filled from the seed and the place you are:

| Template *(about 30; examples)* | Variables |
| --- | --- |
| **Delivery** | Good, amount, from, to, deadline |
| **Courier run** | Sealed item, route, danger |
| **Supply run** | What a place is short of, how much |
| **Escort** | A convoy, a route, pirates likely or not |
| **Bounty** | A wanted ship, last seen, alive or dead |
| **Cull** | Clear a pirate nest or a beast field |
| **Rescue** | A ship in trouble, a crew, a time limit |
| **Survey** | Scan a set of systems or planets |
| **Salvage run** | Retrieve parts from a wreck of a given standard |
| **Mining quota** | A quantity of ore or ice |
| **Smuggle** | A restricted cargo across a border |
| **Spy** | Plant or read something at an outpost |
| **Defend** | Protect a settlement or outpost for N ticks |
| **Tow** | A broken ship to a port |
| **Race and arena** | Trials with scores |
| **Passenger** | A person with a reason and a deadline |

Generated jobs **teach the rules and fill gaps**; the one-offs and arcs give the stories. Generated jobs should always carry a small **twist** (a change on the way) so they are not identical.

### 1.7 Worked examples *(ideas)*

**A one-off: "The Quiet Hauler."** An empty freighter drifts in a moon's space and answers no hail. A scan shows the cargo bay is sealed from inside. Plain option: tow it for scrap pay. Skill options: **Jury-rigging** opens the bay (a stowaway family, who give a **keepsake clue** and a favour), **Cargo scan** shows a hidden compartment (contraband, a **smuggler contact**), **Negotiation** talks the owners out of hiding (a delivery job). Four ways, four rewards, one scene.

**A relic quest: "The Compass That Points Home."** A rumour from a settled place says a pilot vanished near a gas giant with something special. Stage 1: **scan** the gas giant's moons for a wreck (a deep scan may find it). Stage 2: board the wreck (a trap, so **Sensor reading** or luck). Stage 3: choose between selling the pilot's log to a power or returning it to a settlement. The reward is the keepsake, plus standing with whichever you choose.

**A trainer line: "The Last Haggler" (Trading).** Rumours speak of a legendary broker living off the lanes. Find the clue in the market data of three ports (**Market reading** helps), reach the broker's hidden station (in the fog; **Route planning** gets you there), win an unusual trade contest in a single day, and learn the **Port connections** capstone.

## Part 2. Skills in detail

The tree has 18 categories and 170 skills (see the main notes). That is the *shape*. This part adds **granularity**: how skills level, what unlocks them, how they cross, and how they feel in play. The inspiration is Skyrim's skill levels and perk trees.

### 2.1 Two layers: category level and perks

| Layer | Skyrim cousin | In OpenNova *(ideas)* |
| --- | --- | --- |
| **Category level (0 to 100)** | A skill's level (Smithing 45) | Each of the 18 categories has a level that **rises with use** |
| **Perks** (what we have been calling skills) | Perks in a tree | The 170 skills. Each one has a **category level requirement** and sometimes **ranks** |

**Use raises the level; points unlock perks.** You get better at a category by doing things in it. Each time a category crosses a **new level**, you earn **perk points** (about one every 5 levels, a few more at big thresholds). You spend perk points on perks you have **learned** (decided: missions, trade, pirated ships) and **meet the level for**.

So the three older ideas combine cleanly:

| Gate | What it decides |
| --- | --- |
| **Learned** (offer) | Is this perk available to me at all? (decided: three ways to learn, and now the "pick one of three" offers) |
| **Category level** | Have I done enough in this category? (new) |
| **Perk point** | Do I spend one on it now? (cost still open) |

**Tiers.** The level bands give names, as in Skyrim:

| Tier | Category level | Feel |
| --- | --- | --- |
| Novice | 0 to 24 | Basics |
| Apprentice | 25 to 49 | Solid skills |
| Adept | 50 to 74 | Strong, and specialised |
| Expert | 75 to 99 | Rare, powerful |
| Master | 100 | Capstones (found through the trainer lines) |

**Why it is nice:** two players with the same perk list still play differently, because one has leveled Trading to 60 by hauling and the other to 20 and spent points elsewhere. And your *actions* shape your build, not just menus.

### 2.2 What raises each category *(use-based levelling, ideas)*

| # | Category | What gives experience |
| --- | --- | --- |
| 1 | Piloting | Flying near hazards, afterburn, close dodges, docking cleanly |
| 2 | Targeting and Sensors | Hits with assist, scans that find something, tracking several targets |
| 3 | Weapons | Hits and kills with each weapon type (guns, lasers, missiles each feed their branch) |
| 4 | Defense and Armor | Damage taken and absorbed, shield recharge, repairs under fire |
| 5 | Engineering | Repairs, installing outfits, jury-rigging a near match |
| 6 | Industry and Shipbuilding | Building ships, refining, running a factory |
| 7 | Trading | Profitable trades, contracts done, good sales |
| 8 | Logistics | Tonnage moved, depots stocked, convoys run |
| 9 | Smuggling and Stealth | Contraband carried, scans avoided, patrols slipped |
| 10 | Espionage and Sabotage | Intel gathered, targets sabotaged |
| 11 | Diplomacy | Deals brokered, standing earned, disputes settled |
| 12 | Leadership and Crew | Time with crew and escorts, boardings led |
| 13 | Exploration | New systems charted, scans that find things, jumps made |
| 14 | Science and Research | Blueprints decoded, data analysed, experiments finished |
| 15 | Environment | Time on hostile worlds, atmospheres studied |
| 16 | Bases and Outposts | Bases built and kept, outposts running |
| 17 | Politics | Laws passed, unrest eased, councils held |
| 18 | Religion | Festivals held, community happiness raised, faith spread |

*Guard rails (idea):* experience gets harder to earn from the same easy action (a cap per place and per tick), so players cannot farm a level by repeating one safe trick.

### 2.3 Perk ranks and prerequisites

Skyrim perks often have **several ranks** (more damage each time) and **prerequisites** (you need the first before the second). Same here:

- **Ranks.** About a third of the perks have **2 or 3 ranks**. Each rank needs a higher category level and another point, and boosts the same effect. That gives about **300 individual upgrade steps** from 170 perks.
- **Chains.** Inside a branch, perks form chains: a basic perk first, then the upgraded versions. The top of a chain often **changes the rule** instead of adding a number (the "relic" feel).
- **Crossovers.** Some perks need **two categories**: for example **Black market access** wants Trading 25 and Smuggling 25. This is how a **build** crosses families.
- **Side requirements.** A few perks need a race, a keepsake or a quest done (the trainer lines and relic quests).
- **Hidden perks.** A few perks do not show until you meet a trigger (a hint of surprise).

**Resetting (idea):** respec is **rare**. A shrine, a settlement elder or a rare item lets you **forget one perk** and get its point back, so players can fix a mistake without wiping a build.

### 2.4 Trainers and capstones

Every category has a **master trainer** somewhere in the galaxy (18 in all, placed by the seed). Finding them is a **trainer line** quest (see above). A trainer:
- **Teaches the capstone** perk of the category, available only at Expert level.
- **Trains for a fee** (a few level-ups per visit, with a cap), like Skyrim's trainers.
- **Gives a signature quest** unique to that skill.

### 2.5 Worked example: Trading (category 7, ten perks) *(ideas)*

*Category level needed, ranks, effect, prerequisite.*

| Perk | Level | Ranks | Effect per rank | Needs |
| --- | --- | --- | --- | --- |
| **Haggling** | 0 | 3 | Better sell price (about +3% each) | None |
| **Market reading** | 10 | 2 | Price data is fresher; rank 2 shows the trend arrow | None |
| **Bulk loading** | 15 | 3 | More cargo per hold slot (about +5% each) | None |
| **Cargo insurance** | 25 | 2 | A lost cargo is partly refunded | Haggling 1 |
| **Contract negotiation** | 30 | 2 | Higher pay on delivery contracts | Haggling 1 |
| **Price forecasting** | 40 | 2 | Shows next-tick prices at places you know | Market reading 2 |
| **Trade licenses** | 45 | 1 | Legal access to restricted goods in one power's zone per rank | Contract negotiation 1 |
| **Trade routes** | 55 | 2 | Saved routes run with go-to at lower cost and fewer intercepts | Bulk loading 2 |
| **Futures** | 65 | 1 | Agree a price now, deliver later | Price forecasting 1, Cargo insurance 1 |
| **Port connections** (capstone) | 85, trainer | 1 | Contacts at every spaceport: best prices, rumour of the best deals, a free locker slot | Trade licenses 1, Trade routes 1 |

Shape: a first column anyone can start on (Haggling, Market reading, Bulk loading), a middle for specialists (contracts, insurance), and a late top that needs two chains (Futures, Port connections). Rank 3 of Haggling at level 30 is an ordinary good build; the full set at 85 is a *trader prince* (see the builds in section 5c).

### 2.6 Worked example: Piloting (category 1, nine perks) *(ideas)*

| Perk | Level | Ranks | Effect per rank | Needs |
| --- | --- | --- | --- | --- |
| **Thrust control** | 0 | 3 | Faster acceleration (+4% each) | None |
| **Tight turns** | 0 | 3 | Faster turn rate | None |
| **Braking** | 10 | 2 | Stops sooner | Thrust control 1 |
| **Debris flying** | 15 | 2 | Less damage from rocks and wreckage | Tight turns 1 |
| **Afterburn** | 20 | 3 | More energy from the afterburner | Thrust control 2 |
| **Drift control** | 30 | 2 | Keep speed through a turn and shoot while drifting | Tight turns 2, Braking 1 |
| **Evasive maneuvers** | 40 | 2 | A burst that lowers hits taken | Drift control 1 |
| **Precision docking** | 50 | 1 | Docking is instant and gives a small discount on port fees | Braking 2 |
| **Emergency boost** (capstone) | 80, trainer | 1 | A once-per-fight burst that outruns everything | Afterburn 3, Evasive maneuvers 2 |

*Note:* Piloting changes how the ship **feels**, which pairs with the engine types (flame and feel) in section 5b: a Skyhawk-style vector engine and Tight turns 3 are a different ship from a barge with Braking 2.

### 2.7 Skills and quests feed each other

| From | To |
| --- | --- |
| A quest | Teaches a perk (a skill offer) |
| Using a skill | Raises its category level, which unlocks quests that want that level |
| A perk | Opens a quest option (see 1.4) or a quest nobody else sees |
| A trainer line | Gives a capstone |
| A power arc | Gives a signature skill at the end of a branch (decided) |
| A relic or keepsake | Counts as a hidden requirement for a few perks |

### 2.8 How it sits with everything else

- **Skill offers** (section 5c): when a quest rewards a skill, it shows **three perks** you could take, and you take one. The category level and perk point still apply when you spend them.
- **Races:** each race's signature starting skill is a perk that starts at rank 1 and gives its category a small **head start** (say level 10).
- **Backgrounds:** a background gives two or three levelled categories at the outset.
- **The points system:** each perk and rank has a **point value** like races and items, so offers stay balanced.
- **Soft failure:** you never lose a perk by failing a quest.

### 2.9 Perk tables for the other sixteen categories *(ideas, numbers are placeholders)*

Same columns as the Trading and Piloting tables: **Level** is the category level needed, **Ranks** is how many times you can buy it, **Needs** is a perk you must own first (the number is the rank). Perk names come from the skill lists in the main notes, so the 170 still count. Effects are given per rank unless a perk has only one. **Capstone** means the master trainer teaches it (section 2.4). *Whole-game rule of thumb:* a whole category costs about 15 to 20 perk points at full ranks, and a full game gives far fewer than 18 times that, so nobody gets everything.

#### 2. Targeting and Sensors *(Flying family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Assist training I** | 0 | 1 | Aim assist turns on: a wide cone nudges shots toward the target | None |
| **Sensor reading** | 0 | 3 | Radar range +10% per rank | None |
| **Lead markers** | 10 | 2 | Shows where to aim at a moving target; rank 2 also shows missile arcs | Assist training I |
| **Assist training II** | 20 | 1 | Narrower cone, stronger pull | Assist training I |
| **Long-range scan** | 25 | 2 | Quick scan reaches the next body out; rank 2 reaches the whole local space | Sensor reading 1 |
| **Threat sorting** | 30 | 1 | Contacts are coloured by danger and who they work for | Sensor reading 2 |
| **Cargo scan** | 35 | 1 | See what another ship carries before you decide to board or flee | Threat sorting |
| **Assist training III** | 45 | 1 | Assist tracks the lead point on its own (the full targeting computer) | Assist training II, Lead markers 1 |
| **Multi-target tracking** *(capstone)* | 80, trainer | 1 | Hold three locks at once and switch with one key | Assist training III, Threat sorting |

#### 3. Weapons *(War family; 10 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Gun handling** | 0 | 3 | Guns do +4% damage and spread tighter | None |
| **Laser focus** | 0 | 3 | Lasers do +4% damage | None |
| **Missile handling** | 0 | 2 | Carry one more missile per rank per launcher | None |
| **Rapid fire** | 20 | 2 | Guns fire faster (+6%) but run hotter | Gun handling 1 |
| **Laser cooling** | 20 | 2 | Lasers hold fire longer before overheating | Laser focus 1 |
| **Fast reload** | 25 | 2 | Missile launchers reload faster | Missile handling 1 |
| **Lock-on training** | 35 | 2 | Missile lock takes less time and holds through jamming | Missile handling 1 |
| **Armor piercing** | 40 | 2 | Guns ignore part of armour (10% per rank) | Rapid fire 1 |
| **Overcharge** | 50 | 1 | A held shot that costs lots of energy but hits very hard | Laser cooling 2 |
| **Fire and forget** *(capstone)* | 80, trainer | 1 | Missiles keep their lock after you turn away, and can hit a second target if the first dies | Lock-on training 2, Fast reload 1 |

#### 4. Defense and Armor *(War family; 9 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Plating** | 0 | 3 | +5% hull strength per rank | None |
| **Shield tuning** | 0 | 3 | +5% shield capacity per rank | None |
| **Damage control** | 15 | 2 | Slowly mends hull between fights | None |
| **Shield recharge** | 20 | 3 | Shields recharge sooner after a hit | Shield tuning 1 |
| **Reactive plating** | 30 | 2 | Armour absorbs a little more from big hits | Plating 2 |
| **Hull patching** | 30 | 2 | Repairs hull in flight at a cost of materials | Damage control 1 |
| **Hardened bays** | 35 | 1 | Cargo and fitted outfits take less damage when the hull is hit | Plating 1 |
| **Brace for impact** | 45 | 1 | A short button press halves the next hit or collision | Plating 1 |
| **Emergency repairs** *(capstone)* | 80, trainer | 1 | Once per fight, restore half the hull in a few seconds | Hull patching 2, Shield recharge 2 |

#### 5. Engineering *(Industry family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Field repairs** | 0 | 3 | Repairs cost fewer parts and take less time | None |
| **Outfit installation** | 0 | 2 | Fitting an outfit is faster and cheaper | None |
| **Salvage handling** | 10 | 2 | Parts you pull from wrecks are less likely to be damaged | None |
| **Power routing** | 15 | 2 | More usable energy from the same power plant | None |
| **Jury-rigging** | 20 | 2 | A near match part works with a smaller penalty (section 5c: parts and fit) | Field repairs 1 |
| **Efficient engines** | 25 | 2 | Less fuel burned per jump (about 5% per rank) | Power routing 1 |
| **Cold starts** | 35 | 1 | No delay when restarting after limp mode or a power cut | Power routing 1 |
| **Overclocking** | 50 | 2 | Push one outfit past its limit for a short time, then it cools off | Power routing 2 |
| **Modular upgrades** *(capstone)* | 80, trainer | 1 | One extra outfit slot on any hull | Overclocking 1, Jury-rigging 2 |

#### 6. Industry and Shipbuilding *(Industry family; 10 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Shipyard basics** | 0 | 1 | Build the smallest ships at a yard you own or rent | None |
| **Refining** | 10 | 2 | More usable material from raw ore and ice | None |
| **Cheaper materials** | 15 | 3 | Builds use 5% less material per rank | None |
| **Hull design** | 20 | 2 | Pick from more hull variants when building | Shipyard basics |
| **Mining operations** | 20 | 2 | Mining drones and outposts yield more | Refining 1 |
| **Production lines** | 25 | 2 | A yard builds a second ship at once per rank | Shipyard basics |
| **Fast assembly** | 30 | 2 | Ships are built sooner (fewer ticks) | Production lines 1 |
| **Salvage conversion** | 40 | 1 | Turn wrecks and spare parts into raw material | Refining 1 |
| **Outfit manufacturing** | 55 | 1 | Build outfits you have found a blueprint for | Cheaper materials 2, Hull design 1 |
| **Fleet building** *(capstone)* | 85, trainer | 1 | Order a whole squadron from one yard in one go | Fast assembly 2, Outfit manufacturing |

#### 8. Logistics *(Commerce family; 10 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Depot building** | 0 | 2 | Build a depot at a place you own or rent; rank 2 doubles its size | None |
| **Bulk freight** | 0 | 3 | Haul large loads with less fuel per tonne | None |
| **Stockpiling** | 10 | 3 | Depots keep goods longer before they spoil or go stale | Depot building 1 |
| **Supply routes** | 20 | 2 | A depot restocks an outpost on a schedule | Depot building 1 |
| **Rapid resupply** | 25 | 2 | Deliver to a place in need and be paid a bonus | Bulk freight 1 |
| **Route insurance** | 30 | 2 | A lost or stolen shipment on a saved route is partly refunded | Bulk freight 1 |
| **Demand forecasting** | 40 | 2 | See which places will run short in the next ticks | Stockpiling 1 |
| **Convoy forming** | 45 | 1 | Hire a few freighters to move together under one escort | Rapid resupply 1 |
| **Blockade running** | 50 | 2 | Slip through a blockade with a chance that grows with rank | Bulk freight 2 |
| **Depot networks** *(capstone)* | 85, trainer | 1 | Depots share stock: draw from any of them when you dock at one | Supply routes 2, Demand forecasting 1 |

#### 9. Smuggling and Stealth *(Shadow family; 10 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Quiet running** | 0 | 3 | Your ship shows up later on enemy sensors | None |
| **Cargo concealment** | 0 | 3 | Hide a few cargo slots from scans | None |
| **Lie low** | 15 | 2 | Waiting in a system reduces your wanted level faster | Quiet running 1 |
| **Contraband handling** | 15 | 2 | Illegal goods give a better sale price at friendly docks | Cargo concealment 1 |
| **Fake papers** | 20 | 2 | Carry a false identity; scans see the wrong name for a while | None |
| **Sensor jamming** | 25 | 2 | A short burst blinds nearby scanners | Quiet running 2 |
| **Black market access** | 25 | 1 | Open black market stalls at ports (also needs Trading 25) | Cargo concealment 1 |
| **Hidden compartments** | 30 | 2 | Extra cargo slots that no scan shows | Cargo concealment 2 |
| **Bribery** | 30 | 2 | Pay to turn a patrol or inspector away | Fake papers 1 |
| **Evading patrols** *(capstone)* | 80, trainer | 1 | Once per jump, a patrol that would catch you passes you by | Lie low 2, Sensor jamming 2 |

#### 10. Espionage and Sabotage *(Shadow family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Informants** | 0 | 3 | Rumour boards show better leads; rank 3 names a target | None |
| **Infiltration** | 10 | 2 | Enter restricted decks and docks by stealth | None |
| **Eavesdropping** | 15 | 2 | Overhear a nearby channel and learn patrol routes | Informants 1 |
| **Sabotage basics** | 25 | 2 | Disable one system on a ship or building | Infiltration 1 |
| **Forged orders** | 30 | 1 | Turn a patrol or guard away with a false command | Infiltration 1 |
| **Counter-espionage** | 35 | 2 | Spot spies near your outposts; rank 2 turns them into false leads | Eavesdropping 1 |
| **Shipment sabotage** | 40 | 1 | Spoil a rival's cargo at its depot | Sabotage basics 1 |
| **Outpost sabotage** | 45 | 1 | Cripple an outpost's defense layer for a few ticks | Sabotage basics 1 |
| **Deep cover** *(capstone)* | 80, trainer | 1 | Join a power as a hidden agent; see its secrets and take on missions from inside | Eavesdropping 1, Forged orders |

#### 11. Diplomacy *(People family; 9 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Negotiation** | 0 | 3 | Better terms in any deal that has a dialogue | None |
| **Gift giving** | 5 | 2 | Gifts gain more standing and some work as bribes | None |
| **Faction etiquette** | 10 | 2 | Know the manners of each power and race; fewer slights | None |
| **Reputation repair** | 20 | 2 | Pay or perform an act to lower a bad standing | Faction etiquette 1 |
| **Standing gains** | 25 | 3 | Standing from missions rises +10% per rank | Negotiation 1 |
| **Mediation** | 30 | 2 | Stop a fight between two parties without picking a side | Negotiation 2 |
| **Treaty talks** | 45 | 1 | Make a ceasefire or trade treaty with a power or a settled place | Mediation 1 |
| **Diplomatic immunity** | 60 | 1 | A power that likes you will not attack or arrest you in its zone | Standing gains 2, Reputation repair 1 |
| **Alliance building** *(capstone)* | 80, trainer | 1 | Bring two powers into an alliance that lasts several ticks | Treaty talks, Diplomatic immunity |

#### 12. Leadership and Crew *(People family; 9 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Crew management** | 0 | 3 | More crew slots and a lower wage bill | None |
| **Morale** | 10 | 2 | Crew work harder, quit less often | Crew management 1 |
| **Crew training** | 15 | 2 | Crew gain levels faster | Crew management 1 |
| **Hire escorts** | 20 | 2 | Hire one more escort per rank at a spaceport | None |
| **Boarding parties** | 25 | 2 | Board a disabled ship with a bigger team | Crew management 1 |
| **Escort tactics** | 35 | 2 | Escorts guard you, harass or hold a point on your order | Hire escorts 1 |
| **Fleet orders** | 40 | 1 | Give a fleet one order for the whole group | Escort tactics 1 |
| **Captured ship crews** | 50 | 1 | Take prisoners and make some join or sell them | Boarding parties 2 |
| **Fleet command** *(capstone)* | 80, trainer | 1 | Fly a flagship with up to a full fleet and share your perks with it | Fleet orders, Morale 2 |

#### 13. Exploration *(Discovery family; 10 perks, three branches)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Route planning** | 0 | 3 | Go-to picks cheaper routes; rank 3 shows the fuel total before you set off | None |
| **Star charting** | 10 | 2 | Sell charts of systems you have found | None |
| **Survey scans** | 15 | 3 | Manual scans have a better chance to give more | Star charting 1 |
| **Safe stops** | 20 | 2 | Pick a quiet place to rest; a night there gives a little fuel | Route planning 1 |
| **Long jumps** | 25 | 3 | Jump range +1 step per rank (the 3 to 4 cell jump gets cheaper) | Route planning 1 |
| **Beacon use** | 25 | 1 | Use any beacon to cut a jump's travel ticks | Route planning 2 |
| **Discovery bonuses** | 30 | 2 | Extra credits and a chance of a hint for first visits | Survey scans 1 |
| **Jump efficiency** | 35 | 2 | Less fuel per jump | Long jumps 1 |
| **Anomaly hunting** | 50 | 1 | Scans show strange signals nobody else sees | Survey scans 2, Discovery bonuses 1 |
| **Panic jump mastery** *(capstone)* | 80, trainer | 1 | Jump out of any fight with little warmup and no fuel penalty once per day | Jump efficiency 2, Beacon use |

#### 14. Science and Research *(Discovery family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Research focus** | 0 | 3 | Choose a research field and gain +10% speed there | None |
| **Blueprint decoding** | 10 | 2 | Read found blueprints that are partly damaged | None |
| **Lab methods** | 15 | 2 | Research costs fewer credits and parts | Research focus 1 |
| **Salvage analysis** | 25 | 2 | Study wreckage for a hint about the maker's tech | Blueprint decoding 1 |
| **Experiment design** | 30 | 2 | Experiments finish sooner and fail less | Lab methods 1 |
| **Data mining** | 35 | 2 | Old logs and archives give more data | Salvage analysis 1 |
| **Peer networks** | 40 | 1 | Share results with scholars; get a chance of free finished research | Experiment design 1 |
| **Tech reverse-engineering** | 50 | 1 | Learn from enemy tech you have captured | Salvage analysis 2, Blueprint decoding 2 |
| **Breakthroughs** *(capstone)* | 80, trainer | 1 | A chance for a research project to finish at once and give a bonus | Experiment design 2, Peer networks |

#### 15. Environment *(Settling family; 10 perks, three branches; each opens new kinds of world)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Atmosphere science** | 0 | 2 | Reveal more of a planet's air and weather on a scan | None |
| **Sealed habitats** | 10 | 1 | Settle worlds with thin air (opens that planet type) | None |
| **Hazard suits** | 15 | 2 | Walk on harsh worlds longer; lower damage from heat and acid | None |
| **Pressure hardening** | 20 | 2 | Settle crushing or high-pressure worlds | Sealed habitats |
| **Filtered life support** | 25 | 2 | Settle toxic worlds with filtered air | Sealed habitats |
| **Atmosphere processing** | 25 | 2 | Slowly improve a world's air near your outpost | Atmosphere science 1 |
| **Resistant materials** | 35 | 2 | Buildings last longer in corrosive or hot places | Pressure hardening 1 |
| **Climate shielding** | 45 | 2 | Settle worlds with extreme heat or cold | Filtered life support 1 |
| **Terraforming basics** | 60 | 1 | Begin a long project that shifts one world a step toward kinder air | Atmosphere processing 2 |
| **Hostile world outposts** *(capstone)* | 80, trainer | 1 | Build on worlds that no earlier perk opened, with a heavy upkeep | Climate shielding 1, Resistant materials 1 |

#### 16. Bases and Outposts *(Settling family; 10 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Base building** | 0 | 3 | Bases are cheaper and quicker; rank 3 allows a second base per system | None |
| **Outpost management** | 0 | 3 | An outpost needs less attention before it gets restless | None |
| **Base upkeep** | 10 | 2 | Bases cost fewer credits per tick | Base building 1 |
| **Turret placement** | 15 | 2 | Turrets get a wider field; one more turret slot per rank | Base building 1 |
| **Resource output** | 20 | 3 | Outposts yield +8% per rank | Outpost management 1 |
| **Evacuation plans** | 25 | 1 | When an outpost falls, most people and goods get out | Outpost management 1 |
| **Outpost expansion** | 30 | 2 | Grow an outpost to a bigger tier | Resource output 1 |
| **Defense grids** | 35 | 2 | Turrets, shields and ground forces back each other up (the four defense layers) | Turret placement 1 |
| **Supply chains** | 50 | 2 | Link outposts so surplus flows to those in need | Outpost expansion 1, Resource output 2 |
| **Self-repair systems** *(capstone)* | 80, trainer | 1 | Defense layers rebuild themselves between attacks | Defense grids 2, Base upkeep 2 |

#### 17. Politics *(Society family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Local councils** | 0 | 2 | Outposts get a council that keeps order and reports trouble | None |
| **Taxation** | 10 | 2 | Collect credits from outposts; rank 2 sets the rate | Local councils 1 |
| **Laws and edicts** | 15 | 3 | Pass a rule that helps one thing and hurts another | Local councils 1 |
| **Campaigning** | 20 | 2 | Win votes and attention at outposts you do not own | None |
| **Propaganda** | 25 | 2 | Sway opinion; lowers happiness gap between groups | Campaigning 1 |
| **Public order** | 30 | 3 | Less unrest, fewer riots, better ground troops | Laws and edicts 1 |
| **Coalition building** | 40 | 1 | Join forces with other leaders to pass a bill | Campaigning 2 |
| **Emergency powers** | 50 | 1 | In a crisis, act at once; some happiness is lost afterwards | Public order 2 |
| **Reform** *(capstone)* | 80, trainer | 1 | Rewrite a core rule of an outpost or settled place | Coalition building, Public order 3 |

#### 18. Religion *(Society family; 9 perks)*

| Perk | Level | Ranks | Effect | Needs |
| --- | --- | --- | --- | --- |
| **Founding a faith** | 0 | 1 | Start a faith of your own; choose one value | None |
| **Shrines and temples** | 10 | 3 | Build a shrine; raises happiness nearby | Founding a faith |
| **Festivals** | 15 | 3 | Hold a festival to lift happiness and attract visitors | Founding a faith |
| **Chaplains** | 20 | 2 | Station a chaplain at an outpost for steady calm | Shrines and temples 1 |
| **Charity** | 20 | 2 | Give goods to a place to gain goodwill and a smaller faith boost | Founding a faith |
| **Pilgrimages** | 25 | 2 | Visitors travel to your shrines and bring credits | Festivals 1 |
| **Doctrine** | 35 | 2 | Choose a rule of the faith that gives a bonus (peace, labour, or discovery) | Shrines and temples 2 |
| **Moral authority** | 45 | 1 | People listen to you: lowers rebellion risk and helps in disputes | Charity 1, Festivals 2 |
| **Interfaith talks** *(capstone)* | 80, trainer | 1 | Make peace between faiths; brings two groups into one blessing | Doctrine 2, Moral authority |

### 2.10 What the full set tells us

| Check | Result |
| --- | --- |
| Perks written | **170** (the 19 from sections 2.5 and 2.6, plus these 151) |
| Capstones | 18, one per category, all taught by a master trainer at level 75 or more |
| Starter perks (level 0) | about 3 or 4 per category, so every category can be tried on day one |
| Two-category perks | Black market access (Trading 25 and Smuggling 25) so far. Aim for **about 20 more** in the next pass (for example Convoy forming wants Leadership 20, Treaty talks wants Politics 15) |
| Ranks | the 151 new perks hold about 281 rank steps; with Trading and Piloting about 320 in all, close to the "about 300" target |
| Hard gates to new things | Environment (new planet types), Bases (second base), Logistics (depots), Diplomacy (treaties), Espionage (inside agent) |
| Ship-number perks | Piloting, Weapons, Defense, Engineering: **numbers get better**. The other families **open things to do** (the balance fix in the main notes) |

**Still open for the tables:** the crossover perks (names and requirements), point costs per rank for the "points system", and whether any perk should be race locked.

## Open questions

1. **The main thread.** What is the central story, in how many acts? (Not designed yet.)
2. **Numbers:** how many levels to a perk point, how many perk points in a full game, how many ranks.
3. **Level cap:** is 100 the right top, and what is a realistic "full build" (Skyrim lets you do nearly everything with time)?
4. **Quest counts:** is about 600 hand-written missions right for a first release, or aim much smaller and grow?
5. **Respec:** how rare, and what does it cost?
6. **Trainer cost and caps:** fees, and how many levels a visit can give.
7. **Failure and time limits:** which quests have deadlines in ticks?
8. **Generated jobs:** how many in the journal at once, and how to keep them from feeling the same.
9. **Crossover perks:** the perk tables are written for all 170, but only one perk needs two categories so far; pick about 20 more, and set point costs per rank.
10. **Capstone power:** are the 18 capstones too strong or too similar (many are "once per fight" or "once per jump")?
