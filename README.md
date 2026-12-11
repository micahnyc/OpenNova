# OpenNova

An original space trading and combat game built on [OpenSpace](https://github.com/OpenSpace/OpenSpace), set in the real star map.

See [notes/architecture-proposal.md](notes/architecture-proposal.md) for the design.

## Layout

| Folder | Contents |
| --- | --- |
| `engine/OpenSpace/` | OpenSpace, as a git submodule (tracking master for now) |
| `module/gameengine/` | Generic C++ `GameEngine` OpenSpace module, kept free of game concepts |
| `shared/` | TypeScript types shared by the backend and UI |
| `backend/` | Node backend: game rules, state and saves |
| `ui/` | TypeScript web app shown in OpenSpace's browser overlay |
| `data/` | Game data: ships, outfits, commodities, systems, missions |
| `assets/` | OpenSpace `.asset` files and the game profile |
| `config/` | OpenSpace configuration for the game |
| `scripts/` | Build and run helpers |
| `LICENSES/` | Full texts of every license used ([REUSE](https://reuse.software/) layout) |

## Getting started (Windows)

Requirements: Visual Studio 2026 with the C++ workload (OpenSpace's presets use the "Visual Studio 18 2026" generator), CMake 4, Git, Node 20, and a git clone of [vcpkg](https://github.com/microsoft/vcpkg) with `VCPKG_ROOT` pointing at it. Setting `VCPKG_DEFAULT_BINARY_CACHE` to a shared folder lets every build reuse compiled dependencies.

```powershell
git clone --recurse-submodules git@github.com:micahnyc/OpenNova.git
cd OpenNova
./scripts/build.ps1
```

The script links `module/gameengine` into `engine/OpenSpace/modules/`, configures with the `windows-msvc` preset and builds `RelWithDebInfo` (use `-Config Debug` or `-Config Release` to change it). The first configure builds all vcpkg dependencies and takes a long time.

## Running

```powershell
./scripts/run.ps1
```

This builds the backend and UI (`npm run build`), then starts OpenSpace with [config/opennova.cfg](config/opennova.cfg) and the lunar base profile. OpenSpace's WebGui module launches our backend in place of its stock one, and the browser overlay shows our UI.

For UI and rules work without the engine:

```powershell
npm install
npm run dev        # backend on http://localhost:4680/opennova/
npm run dev:ui     # optional: Vite hot reload on http://localhost:5173, talking to that backend
npm test           # rules tests
```

## License

Code is MIT (see [LICENSE](LICENSE)). Content files carry their own licenses, recorded per file or per folder.
