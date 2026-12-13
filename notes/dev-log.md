# OpenNova development log

A concise record of meaningful project progress, decisions and findings that help future
contributors. Git commits are the detailed change history; this log is not a duplicate
commit list.

For current priorities, see [`roadmap.md`](roadmap.md). For shared AI and human
contributor rules, see [`../AGENTS.md`](../AGENTS.md).

## 2026-12-12 — Shared contributor guidance and project tracking

- Added the repository-level `AGENTS.md` as shared guidance for AI coding tools and
  human contributors.
- Added instructions for changes to upstream OpenSpace: inspect the pinned checkout's
  own agent/contributor guidance and coding tools, follow its AI code of conduct, and
  preserve OpenNova's one-commit-per-patch workflow.
- Added a shared collaboration protocol: inspect current Git state and relevant code,
  consult plans as context rather than proof, avoid overwriting work in progress, and
  update shared tracking documents only when meaningful.
- Created this roadmap and development log to give contributors a shared place for
  priorities and durable progress notes.

## Baseline noted while creating the roadmap

- The Free Star Trader README reports Milestone 1 ("one ship, one system, one trade")
  complete and Milestone 2 (travel between the stars) next.
- Free Star Trader already has separate shared TypeScript, backend, UI, data, asset and
  script areas. This is a structural observation, not a fresh feature audit or test run.
- Corrected the root README's layout table, which had incorrectly labelled Free Star
  Trader "not started" despite the game's Milestone 2 status. Added links to the roadmap
  and development log from the repository overview.
- The root README describes Free Lunar Base as a prototype scaffold. Its detailed
  implementation status has not been audited for this entry.
- `notes/openspace-patches.md` lists two existing OpenSpace patches: a configurable
  loading-screen logo and a configurable window icon. It also records additional ideas
  that have not been written as patches.

No code tests or builds were run for these documentation-only tracking files.
