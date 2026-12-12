#!/bin/bash
# Starts OpenSpace on a Mac with one of the games, like common/scripts/run.ps1 on Windows.
# Build first with common/scripts/build-mac.sh.
#
# Usage: common/scripts/run-mac.sh [game] [--skip-web-build]   (default game: freelunarbase)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
GAME=freelunarbase
SKIP_WEB=0
for a in "$@"; do
    case "$a" in
        --skip-web-build) SKIP_WEB=1 ;;
        *) GAME="$a" ;;
    esac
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
echo "Starting $GAME with $EXE"
cd "$INSTALL"
exec "$EXE" --file "$ROOT/common/config/games.cfg" --profile "$PROFILE" --bypassLauncher
