#!/bin/bash
# Starts OpenSpace on a Mac with one of the games, like common/scripts/run.ps1 on Windows.
# Build first with common/scripts/build-mac.sh.
#
# Usage: common/scripts/run-mac.sh [game] [--skip-web-build] [--windows <layout>]
#        (default game: freelunarbase)
#
# --windows picks a window layout, as -Windows does for run.ps1: a name in
# common/config/windows or a file's path. Without it, the game starts with the layout
# picked in its Options (windows in ~/.local/share/<game>/display.json), or, unlike on
# Windows, OpenSpace's own window: full screen hasn't been tried on a Mac yet.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
GAME=freelunarbase
SKIP_WEB=0
WINDOWS=""
while [ $# -gt 0 ]; do
    case "$1" in
        --skip-web-build) SKIP_WEB=1 ;;
        --windows) WINDOWS="${2:?--windows needs a layout}"; shift ;;
        *) GAME="$1" ;;
    esac
    shift
done

PROFILE="$ROOT/$GAME/assets/$GAME.profile"
[ -f "$PROFILE" ] || { echo "No game '$GAME': expected $PROFILE" >&2; exit 1; }
INSTALL="$ROOT/engine/openspace-mac-port/work/src/OpenSpace"
EXE="$INSTALL/bin/OpenSpace"
[ -x "$EXE" ] || { echo "No $EXE. Build with common/scripts/build-mac.sh." >&2; exit 1; }

if [ $SKIP_WEB = 0 ]; then
    cd "$ROOT"
    [ -d node_modules ] || npm install
    npm run build -w "$GAME/ui"
    npm run build -w "$GAME/backend"
fi

# common/config/games.cfg reads these: which game, and which install's openspace.cfg.
export GAMES_GAME="$GAME" GAMES_OPENSPACE_DIR="$INSTALL"
ARGS=(--file "$ROOT/common/config/games.cfg" --profile "$PROFILE" --bypassLauncher)

# The window layout: as asked, or as picked in the game's Options.
WINDOWS_DIR="$ROOT/common/config/windows"
SAVED="$HOME/.local/share/$GAME/display.json"
if [ -z "$WINDOWS" ] && [ -f "$SAVED" ]; then
    WINDOWS="$(node -e 'try { process.stdout.write(require(process.argv[1]).windows ?? "") } catch {}' "$SAVED")"
    [ -f "$WINDOWS_DIR/$WINDOWS.json" ] || WINDOWS=""
fi
unset GAMES_WINDOWS
if [ -n "$WINDOWS" ]; then
    if [ -f "$WINDOWS" ]; then LAYOUT="$(cd "$(dirname "$WINDOWS")" && pwd)/$(basename "$WINDOWS")"
    else LAYOUT="$WINDOWS_DIR/$WINDOWS.json"; fi
    [ -f "$LAYOUT" ] || { echo "No window layout '$WINDOWS' in $WINDOWS_DIR" >&2; exit 1; }
    # The game's backend reads the layout too: OpenSpace starts it, and it inherits this.
    export GAMES_WINDOWS="$LAYOUT"
    ARGS+=(--config "$LAYOUT")
    echo "Window layout: $LAYOUT"
fi

echo "Starting $GAME with $EXE"
cd "$INSTALL"
exec "$EXE" "${ARGS[@]}"
