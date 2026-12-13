# OpenNova development log

Notable progress, decisions and findings that will help contributors later. Git history
has the details; this is not a list of commits. Newest first.

For the roadmap and tasks, see [`roadmap.md`](roadmap.md). For how AI tools and people
work together here, see [`../AGENTS.md`](../AGENTS.md).

## 2026-12-13: Slow shutdown at the Moon

- Closing OpenSpace can hang for minutes after "Finished deinitializing: Moon". A thread
  snapshot (cdb, attached non-invasively) showed the main thread joining a globebrowsing
  tile thread that was still downloading a Kaguya tile through its `.vrt` wrapper.
  Shutdown waits only for the tile in progress, so one tile is taking that long.
  Likely cause, not yet proven: the `.vrt` turns one tile into many small server
  requests.
- All Moon `.wms` layer files now have a 5-second `<Timeout>`, which did not cure it,
  and Free Star Trader turns on OpenSpace's MRF tile cache in `common/config/games.cfg`,
  which makes it rarer. Next step: try Kaguya without the `.vrt` wrapper.

## 2026-12-12: Contributor guidance, roadmap and decision records

- `AGENTS.md` is the shared guide for AI tools and contributors; `CLAUDE.md` imports it
  and keeps the project rules. Work now happens on feature branches.
- Changes to OpenSpace follow OpenSpace's own contributor rules and AI code of conduct
  (no AI co-author lines in patch commits), as well as our one-commit-per-patch workflow.
- `notes/roadmap.md` is the main roadmap, with detailed tasks; the status page shows a
  summary of it.
- Architecture decision records begin in `notes/decisions/`: 0001 hybrid architecture,
  0002 real astronomical geography. Both restate decisions already in the architecture
  proposal.
- GitHub issue forms for bugs, feature requests and engineering tasks.
- At this point Free Star Trader's Milestone 1 is done and Milestone 2 (travel between
  the stars) is in progress: maps, jumps between stars and other systems' zones work in
  OpenSpace but aren't finished. Free Lunar Base is a prototype scaffold.
