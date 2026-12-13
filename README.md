# Free games on OpenSpace

Open-source games built on [OpenSpace](https://github.com/OpenSpace/OpenSpace), the
astrovisualization engine, using its real star map and real planets.

Website and project status: https://micahnyc.github.io/OpenNova/

| Game | Status |
| --- | --- |
| [Free Lunar Base](freelunarbase/) | Scaffold of a prototype: build and run a base on the real Moon |
| [Free Star Trader](freestartrader/) | Milestone 2 in progress (travel between the stars): space trading and combat among the real stars |

See [notes/roadmap.md](notes/roadmap.md) for current priorities, [notes/dev-log.md](notes/dev-log.md) for meaningful progress, [notes/decisions/](notes/decisions/) for architecture decision records, and [notes/architecture-proposal.md](notes/architecture-proposal.md) for the design.

## Layout

| Folder | Contents |
| --- | --- |
| `engine/OpenSpace/` | OpenSpace, as a git submodule, pinned to the commit the mac port pins |
| `engine/patches/` | Our changes to OpenSpace, one patch each, that the build scripts apply: see [`notes/openspace-patches.md`](notes/openspace-patches.md) |
| `engine/openspace-mac-port/` | Dave Pentecost's unofficial [macOS port of OpenSpace](https://github.com/dpentecost/openspace-mac-port), as a git submodule: the scripts and patches that build OpenSpace for Apple silicon |
| `module/gameengine/` | Generic C++ `GameEngine` OpenSpace module, free of game concepts |
| `common/` | Shared by the games: backend library (`@common/backend`), blank base and Kepler solar system assets, OpenSpace config, build and run scripts |
| `freelunarbase/` | Free Lunar Base: `shared/`, `backend/`, `ui/`, `data/`, `assets/`, `scripts/` |
| `freestartrader/` | Free Star Trader: space trading and combat among the real stars |
| `notes/` | Roadmap, development log and design notes |
| `docs/` | The [project website](https://micahnyc.github.io/OpenNova/), published with GitHub Pages |
| `LICENSES/` | Full texts of every license used ([REUSE](https://reuse.software/) layout) |

## Getting started (Windows)

Requirements: Visual Studio 2026 with the C++ workload (OpenSpace's presets use the "Visual Studio 18 2026" generator), CMake 4, Git, Node 20, and a git clone of [vcpkg](https://github.com/microsoft/vcpkg) with `VCPKG_ROOT` pointing at it. Setting `VCPKG_DEFAULT_BINARY_CACHE` to a shared folder lets every build reuse compiled dependencies.

```powershell
git clone --recurse-submodules git@github.com:micahnyc/OpenNova.git
cd OpenNova
./common/scripts/build.ps1
```

The script applies our engine patches (`engine/patches`) as commits on an `opennova` branch in `engine/OpenSpace`, links `module/gameengine` into `engine/OpenSpace/modules/`, configures with the `windows-msvc` preset and builds `RelWithDebInfo` (use `-Config Debug` or `-Config Release` to change it). The first configure builds all vcpkg dependencies and takes a long time.

## Getting started (macOS)

Requirements: macOS 26.4 or later on an Apple silicon Mac, the Xcode command-line tools
(`xcode-select --install`), [Homebrew](https://brew.sh) with the build tools named at the
top of `engine/openspace-mac-port/scripts/build-all.sh`, Node 20, and about 60 GB of free
disk.

```sh
git clone --recurse-submodules git@github.com:micahnyc/OpenNova.git
cd OpenNova
common/scripts/build-mac.sh
common/scripts/run-mac.sh freestartrader
```

The build script uses the mac port's own build, which fetches OpenSpace at its pinned
commit, applies the port's patches and builds the graphics libraries OpenSpace needs on a
Mac. It applies our own engine patches (`engine/patches`) on top, and adds our
`module/gameengine` to that build. Everything it makes goes in
`engine/openspace-mac-port/work/`. The first build takes a long time.

The mac port is unofficial and still changing. The build turns on OpenSpace's in-window
web panels (the CefWebGui module), which the port leaves off unless asked and which our
games need for their UI; the port draws them since `v0.7.1.384`.

## Moving the engine to a new version

`engine/OpenSpace` is pinned to the same OpenSpace commit the mac port pins, so every
platform builds the same engine. To move both, on any computer (Git Bash on Windows):

```sh
common/scripts/repin-mac-port.sh            # the port's latest version
common/scripts/repin-mac-port.sh v0.8.0.400 # or a particular tag or commit
```

It moves the mac port, moves OpenSpace to the commit the port now pins, and stages both.
Rebuild (on a Mac with `common/scripts/build-mac.sh --refetch`), check that the games run,
then commit. If a new OpenSpace breaks `module/gameengine`, fix the module in the same
commit, or stay on the old version. The build puts our engine patches back on the new
version; if one no longer applies, see [`notes/openspace-patches.md`](notes/openspace-patches.md).

On Windows, the first build after a move rebuilds most vcpkg libraries. If linking then
fails with `cannot open file` for a `.lib` that has a slightly different name in
`engine/OpenSpace/build/windows-msvc/vcpkg_installed/`, the build folder still remembers
the old OpenSpace's library names: delete `engine/OpenSpace/build/windows-msvc/CMakeCache.txt`
and build again. If the compiler runs out of memory (`C1060`, `C3859`), build with fewer
jobs: `cmake --build --preset windows-msvc-relwithdebinfo --target OpenSpace --parallel 4`
in `engine/OpenSpace`.

## Running

```powershell
./common/scripts/run.ps1 -Game freelunarbase
```

This builds the game's backend and UI, then starts OpenSpace with [common/config/games.cfg](common/config/games.cfg) and the game's profile. OpenSpace's WebGui module launches the game's backend in place of its stock one, and the browser overlay shows the game's UI. Add `-OpenSpace <folder>` to use another OpenSpace install, such as a nightly build.

After changing engine code, `./common/scripts/restart.ps1 -Game freestartrader` closes our OpenSpace if it's running, rebuilds what changed, and starts the game again.

### Windows, monitors and clusters

The game starts full screen on the main monitor. `-Windows` picks another window layout from [common/config/windows](common/config/windows):

| Layout | What it opens |
|---|---|
| `fullscreen` | The game full screen on the main monitor, its panels over the view (the default) |
| `window` | The same in a 1280×720 window |
| `two-monitors` | The view full screen on the main monitor, and the ship's computer (the game's UI) on the second |
| `two-windows` | The view and the ship's computer side by side on one screen |

Free Star Trader's Options also pick the layout. Players restart the game to use it; `run.ps1` reads it from `%APPDATA%\freestartrader\display.json`. With the ship's computer in a window of its own, a "HUD" button on each panel shows that panel over the view as well.

`-Windows` also takes the path of any SGCT configuration file, such as a cluster's. In a cluster, run `run.ps1` with the same file on every computer. The game runs on the master, the computer named by the file's `serveraddress`. The other computers load the HUD panels from the master, so its firewall must allow the game's port (4680). Anyone on that network can then send the game commands. See [ADR 0003](notes/decisions/0003-separate-computer-and-hud.md).

`run-mac.sh` takes `--windows <layout>` the same way. On a Mac it keeps OpenSpace's own window unless a layout is picked, because full screen hasn't been tried there yet.

For UI, rules and story work without the engine, on Windows, macOS or Linux:

```powershell
npm install
npm run dev:lunarbase    # Free Lunar Base on http://localhost:7720/freelunarbase/
npm run dev:startrader   # Free Star Trader: prints the story editor and browser preview links
npm test
```

These servers leave a running OpenSpace alone, so the two can run side by side. To have a
standalone server drive OpenSpace's scene, close any other copy of the game that does,
then build the UI and add `--engine`:

```sh
npm run dev -w freestartrader/backend -- --engine
```

## Models and other art

Art we didn't make ourselves (downloaded models, textures, images) stays out of git, in a
shared folder, both to keep the repository small and so that we never publish files we
don't have the rights to. Set `OPENNOVA_ASSET_DIR` to that folder, then restart your
terminal or editor:

On Windows:

```powershell
setx OPENNOVA_ASSET_DIR "C:\path\to\opennova"
```

On macOS, add a line to `~/.zshrc` (the Terminal's start-up file), then open a new
terminal window, or quit and reopen VS Code. Dropbox keeps its folder under
`~/Library/CloudStorage/`; in Finder, right-click the `opennova` folder and hold Option
to "Copy as Pathname".

```sh
echo 'export OPENNOVA_ASSET_DIR="$HOME/Library/CloudStorage/<your Dropbox folder>/opennova"' >> ~/.zshrc
```

Check it with `echo $OPENNOVA_ASSET_DIR` in a new terminal. Without it the games still
run, with our own stand-in models.

Each model has its own folder there, with the download as it came, an `info/` folder
with its licence and source URL, and a `converted/` folder made by the converter.
**A model without its licence info is never used:** the converter won't convert it, and
the games won't load it. Put these in `info/` when you add a model:

- `licence.txt` (or `credits.txt`): the licence as the site gives it. Sketchfab's credit
  line, CGTrader's Royalty Free text, or a Creative Commons link are understood.
- `url.txt`: the page the model came from.
- For CGTrader, `credits.txt` can hold the designer's page, which names the author.

```
opennova/
  shipmodels/
    coolbaseship/
      <the download: FBX, OBJ, glTF, ... and its textures>
      info/         licence.txt, url.txt
      converted/    coolbaseship.glb
```

The games only use `.glb`. To convert models, with [Blender](https://www.blender.org/)
4.2 or newer installed:

```powershell
npm run convert-models                                 # every new or changed model
npm run convert-models -- shipmodels/coolbaseship      # one model
```

Free Star Trader's models have Z up and the nose along +X; Free Lunar Base's have Y up,
glTF's usual direction. Save a model's settings in its `info/convert.json`, such as
`{ "zUp": true, "turn": 180, "jpeg": true }` for a ship whose nose points along -X, and
every later conversion uses them; `--z-up`, `--turn`, `--jpeg` and `--max-texture` on the
command line override them. Textures are scaled down to 2048 pixels unless
`--max-texture` says otherwise; `--jpeg` stores them as JPEG, often five times smaller.
The converter finds textures anywhere in the model folder, by the name the model gives
them or by material name (`pist_albedo.jpg` for the material "pist").

Animation stays in the `.glb`, as long as it is keyframe animation (parts that move, turn
or scale), which is all OpenSpace can play; a model with a skeleton gets a warning. Mark
an animated model `"animated": true` in the game's data to play it, looping. See
[common/scripts/models/convert_to_glb.py](common/scripts/models/convert_to_glb.py).

In the game's data, a `model` is a path relative to `OPENNOVA_ASSET_DIR`, such as
`shipmodels/coolbaseship/converted/coolbaseship.glb`, or the name of a placeholder in the
game's own `assets/models/` folder. Those are ours, made by the scripts in the game's
`scripts/models/`. Give a model from the shared folder a `placeholder` of our own, so the
game still looks right without the shared folder:

```json
"model": "shipmodels/coolbaseship/converted/coolbaseship.glb",
"modelScale": 10,
"placeholder": { "model": "courier.glb", "modelScale": 1.5 }
```

A model that isn't found at all is drawn as a set of axes and logged by the backend.

### Credits

Every model from the shared folder needs a credit. After using a new one, run
`npm run credits`: it reads the model folder's `info/licence.txt` and `url.txt` and
writes the game's `data/credits.json`, which the game's Credits screen shows. Commit
that file with the data change. `npm test` fails if a model has no credit, or if its
licence doesn't let us share it in an open-source game (non-commercial, no-derivatives
and store licences such as CGTrader's Royalty Free). Creative Commons Attribution and
CC0 are fine. If a credit needs correcting by hand, for instance after the artist gives
permission, edit it in `credits.json` and add `"edited": true` so the script keeps it.
`npm run credits` also lists every model folder in the shared folder whose licence info
is missing or not understood. The game reads `credits.json` when it starts, and won't
use a model from the shared folder that has no credit there.

### Packed models

Some licences, such as CGTrader's Royalty Free, allow a model only built into the game,
where players can't take it out. Those credits say `"packed": true`. The game may use
such a model, with a `placeholder` of our own, but releases ship it encrypted:
`npm run pack-models` writes `<game>/assets/packed/<model>pack` (never committed), which
only an OpenSpace built with the same key can open. The key is in the shared folder,
`keys/pack.key`; `common/scripts/build.ps1` builds it in when it's there. It was made once
with `npm run pack-models -- --new-key`. Never commit it or share it outside the team.
Builds without the key show the placeholders.

## License

Code is MIT (see [LICENSE](LICENSE)). Content files carry their own licenses, recorded per file or per folder.
