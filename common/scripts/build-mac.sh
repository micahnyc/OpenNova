#!/bin/bash
# Builds OpenSpace for macOS (Apple silicon) with the GameEngine module linked in, using the
# unofficial mac port in engine/openspace-mac-port. The port fetches the OpenSpace commit it
# pins (the same one engine/OpenSpace is on), applies its patches, and builds Mesa, the
# Vulkan loader, libmpv and OpenSpace. Everything it makes goes in engine/openspace-mac-port/work
# (about 60 GB; git ignores it).
#
# Usage: common/scripts/build-mac.sh [--refetch]
#   --refetch  after the port's pin moved (common/scripts/repin-mac-port.sh): delete the
#              port's fetched sources so they are fetched and patched again at the new pins
# Environment: BUILD_TYPE (RelWithDebInfo, Debug or Release; default RelWithDebInfo)
#
# Needs: macOS 26.4 or later on Apple silicon, the Xcode command-line tools, Homebrew in
# /opt/homebrew and the tools listed at the top of engine/openspace-mac-port/scripts/build-all.sh.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PORT="$ROOT/engine/openspace-mac-port"
MODULE="$ROOT/module/gameengine"
export BUILD_TYPE="${BUILD_TYPE:-RelWithDebInfo}"
export WORK="$PORT/work"
# The panels in the OpenSpace window (OpenSpace's CefWebGui module): our games draw their UI
# that way. The port leaves it off unless asked (its build-gui.sh does the same).
export EXTRA_ON="${EXTRA_ON:-CEFWEBGUI}"
SRC="$WORK/src/OpenSpace"
BDIR="$WORK/build/openspace-$BUILD_TYPE"
STAMP="$WORK/opennova-port-commit"
REFETCH=0
[ "${1:-}" = "--refetch" ] && REFETCH=1

[ "$(uname -s)" = Darwin ] && [ "$(uname -m)" = arm64 ] ||
    { echo "build-mac.sh is for Apple silicon Macs. On Windows use common/scripts/build.ps1." >&2; exit 1; }

git -C "$ROOT" submodule update --init engine/openspace-mac-port
pin=$(git -C "$PORT" rev-parse HEAD)

# The port fetches each source once and never updates it, so a moved pin needs a refetch.
if [ -d "$WORK/src" ] && [ "$(cat "$STAMP" 2>/dev/null)" != "$pin" ]; then
    if [ $REFETCH = 1 ]; then
        echo "Deleting the sources fetched for the old pin in $WORK/src"
        rm -rf "$WORK/src"
    else
        echo "The mac port's pin has moved since the last build. Run again with --refetch." >&2
        exit 1
    fi
fi

build_all() { "$PORT/scripts/build-all.sh" "$@"; }

# Sources, patches and the libraries OpenSpace needs. Slow the first time only.
if [ ! -f "$STAMP" ]; then
    build_all fetch mesa vkloader mpv
    echo "$pin" > "$STAMP"
fi

# Our changes to OpenSpace (engine/patches), on top of the port's own patches.
node "$ROOT/common/scripts/engine-patches.mjs" apply "$SRC"

link="$SRC/modules/gameengine"
codegen() { find "$SRC/bin" "$BDIR" -type f -perm -u+x -name codegen-tool 2>/dev/null | head -n 1; }

# OpenSpace's code generator skips linked modules, so our module needs it run by hand, and
# the generator is only built with OpenSpace. On the very first build, build OpenSpace once
# without our module to get it.
if [ -z "$(codegen)" ]; then
    rm -f "$link"
    build_all openspace
fi

# OpenSpace only finds modules inside its own modules/ folder, so link ours in, and keep
# the link out of that clone's git status.
[ -L "$link" ] || ln -s "$MODULE" "$link"
exclude="$(git -C "$SRC" rev-parse --git-path info/exclude)"
case "$exclude" in /*) ;; *) exclude="$SRC/$exclude" ;; esac
grep -qx '/modules/gameengine' "$exclude" 2>/dev/null || echo '/modules/gameengine' >> "$exclude"

"$(codegen)" "$MODULE"

# The key for packed models is kept with the shared assets, never in git. CMake remembers
# it, so the port's own configure step below keeps it.
key=""
[ -n "${OPENNOVA_ASSET_DIR:-}" ] && [ -f "$OPENNOVA_ASSET_DIR/keys/pack.key" ] && key="$OPENNOVA_ASSET_DIR/keys/pack.key"
[ -n "$key" ] && echo "Packed models enabled with the key in $key"
/opt/homebrew/bin/cmake -S "$SRC" -B "$BDIR" -DGAMEENGINE_PACK_KEY_FILE="$key" > /dev/null

build_all openspace
echo "Built $SRC/bin/OpenSpace. Start a game with common/scripts/run-mac.sh"
