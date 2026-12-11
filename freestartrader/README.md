# Free Star Trader

An original space trading and combat game on OpenSpace, set among the real stars:
fly your ship around a planet or station, trade, take missions, and jump between real
star systems.

Nothing is built here yet. Milestone 1 ("one ship, one system, one trade") is the first
step; see [../notes/architecture-proposal.md](../notes/architecture-proposal.md).

Planned layout, matching [../freelunarbase](../freelunarbase):

| Folder | Contents |
| --- | --- |
| `shared/` | TypeScript types shared by this game's backend and UI |
| `backend/` | Node backend: game rules, state and saves, on `@common/backend` |
| `ui/` | TypeScript web app shown in OpenSpace's browser overlay |
| `data/` | Ships, outfits, commodities, systems, missions (original content) |
| `assets/` | OpenSpace `.asset` files and `freestartrader.profile` |
