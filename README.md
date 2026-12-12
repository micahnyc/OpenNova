# Free games on OpenSpace

Open-source games built on [OpenSpace](https://github.com/OpenSpace/OpenSpace), the
astrovisualization engine, using its real star map and real planets.

| Game | Status |
| --- | --- |
| [Free Lunar Base](freelunarbase/) | Scaffold of a prototype: build and run a base on the real Moon |
| [Free Star Trader](freestartrader/) | Milestone 1 in progress: space trading and combat among the real stars |

See [notes/architecture-proposal.md](notes/architecture-proposal.md) for the design.

## Layout

| Folder | Contents |
| --- | --- |
| `engine/OpenSpace/` | OpenSpace, as a git submodule (tracking master for now) |
| `module/gameengine/` | Generic C++ `GameEngine` OpenSpace module, free of game concepts |
| `common/` | Shared by the games: backend library (`@common/backend`), blank base and Kepler solar system assets, OpenSpace config, build and run scripts |
| `freelunarbase/` | Free Lunar Base: `shared/`, `backend/`, `ui/`, `data/`, `assets/`, `scripts/` |
| `freestartrader/` | Free Star Trader (not started) |
| `notes/` | Design notes |
| `docs/` | The project website, published with GitHub Pages |
| `LICENSES/` | Full texts of every license used ([REUSE](https://reuse.software/) layout) |

## Getting started (Windows)

Requirements: Visual Studio 2026 with the C++ workload (OpenSpace's presets use the "Visual Studio 18 2026" generator), CMake 4, Git, Node 20, and a git clone of [vcpkg](https://github.com/microsoft/vcpkg) with `VCPKG_ROOT` pointing at it. Setting `VCPKG_DEFAULT_BINARY_CACHE` to a shared folder lets every build reuse compiled dependencies.

```powershell
git clone --recurse-submodules git@github.com:micahnyc/OpenNova.git
cd OpenNova
./common/scripts/build.ps1
```

The script links `module/gameengine` into `engine/OpenSpace/modules/`, configures with the `windows-msvc` preset and builds `RelWithDebInfo` (use `-Config Debug` or `-Config Release` to change it). The first configure builds all vcpkg dependencies and takes a long time.

## Running

```powershell
./common/scripts/run.ps1 -Game freelunarbase
```

This builds the game's backend and UI, then starts OpenSpace with [common/config/games.cfg](common/config/games.cfg) and the game's profile. OpenSpace's WebGui module launches the game's backend in place of its stock one, and the browser overlay shows the game's UI. Add `-OpenSpace <folder>` to use another OpenSpace install, such as a nightly build.

After changing engine code, `./common/scripts/restart.ps1 -Game freestartrader` closes our OpenSpace if it's running, rebuilds what changed, and starts the game again.

For UI, rules and story work without the engine, on Windows, macOS or Linux:

```powershell
npm install
npm run dev:lunarbase    # Free Lunar Base on http://localhost:7720/freelunarbase/
npm run dev:startrader   # Free Star Trader: prints the story editor and browser preview links
npm test
```

## License

Code is MIT (see [LICENSE](LICENSE)). Content files carry their own licenses, recorded per file or per folder.
