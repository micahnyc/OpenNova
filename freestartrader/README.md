# Free Star Trader

An original space trading and combat game on OpenSpace, set among the real stars: fly
your ship around a planet or station, trade, take missions, and jump between real star
systems. Milestone 1 ("one ship, one system, one trade") is done, and milestone 2
(travel between the stars) is in progress. The roadmap and its tasks are in
[../notes/roadmap.md](../notes/roadmap.md), with a summary on the
[project website](https://micahnyc.github.io/OpenNova/); the design is in
[../notes/architecture-proposal.md](../notes/architecture-proposal.md).

| Folder | Contents |
| --- | --- |
| `shared/` | Types and the rules the backend and browser both run: flight, races, stories |
| `backend/` | Node backend: game state, trading, saves and the story editor's API |
| `ui/` | The game's interface, the browser preview and the story editor |
| `data/` | `game.json`, `races.json`, `factions.json` and one file per story in `stories/` |
| `assets/` | OpenSpace `.asset` files, the profile and the models |

## Writing missions and events

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 20 or newer. You
don't need OpenSpace, so this works on a Mac.

```sh
git clone https://github.com/micahnyc/OpenNova.git    # once; skip the submodules
cd OpenNova
npm install                                           # once, and after pulling changes
npm run dev:startrader
```

Then open two pages and leave the command running:

- **Story editor:** http://localhost:7720/freestartrader/editor.html
- **The game in your browser:** http://localhost:7720/freestartrader/preview.html

A **mission** is usually offered on a station's mission board. An **event** happens by
itself when the player docks, jumps or starts a game. Both are made of steps:

| Step | What it does |
| --- | --- |
| Message | Someone talks to the player, who picks an answer. Each answer leads to another step and can need or change things. |
| Goal | Waits until the player docks somewhere, delivers cargo or reaches a zone, with an optional limit on jumps. |
| Ending | Success, failure, or turned down, which lets the story be offered again. |

Answers and goals can change credits, cargo and standing with a faction. They can also
set a **flag**: a named fact, such as `helped highland`, that any later story can check.

The editor lists problems as you write. **Play-test** runs the story right there.
**Try in the game** saves it and starts it in the open game, even if it's a draft. A
saved story joins the game straight away unless it's a draft or still has problems.

Each story is a file in `data/stories/`. Share your work by committing those files.

## Adding a race

Races are entries in `data/races.json`. `modifiers` can change starting credits, cargo
space, buying and selling prices, acceleration, turning, top speed and starting standing.
`bonus` and `weakness` are what the player reads, so keep them in step with the numbers.
