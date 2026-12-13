#!/bin/bash
# Moves the mac port (engine/openspace-mac-port) to a new commit, and OpenSpace
# (engine/OpenSpace) to the OpenSpace commit that port pins, so Windows, macOS and Linux
# all build the same OpenSpace. Then stages both for a commit; it doesn't commit.
#
# Usage: common/scripts/repin-mac-port.sh [commit or tag]   (default: the port's latest main)
# Runs on Windows (Git Bash), macOS and Linux.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
PORT="$ROOT/engine/openspace-mac-port"
ENGINE="$ROOT/engine/OpenSpace"
REF="${1:-origin/main}"

git -C "$ROOT" submodule update --init engine/openspace-mac-port
before_port=$(git -C "$PORT" rev-parse --short HEAD)
before_os=$(git -C "$ENGINE" rev-parse --short HEAD)

git -C "$PORT" fetch -q --tags origin
git -C "$PORT" -c advice.detachedHead=false checkout -q "$REF"

os_ref=$(sed -n 's/^OPENSPACE_REF=\([0-9a-f]*\).*/\1/p' "$PORT/pins.env")
[ -n "$os_ref" ] || { echo "No OPENSPACE_REF in the mac port's pins.env" >&2; exit 1; }

git -C "$ENGINE" cat-file -e "$os_ref^{commit}" 2>/dev/null || git -C "$ENGINE" fetch -q origin
git -C "$ENGINE" -c advice.detachedHead=false checkout -q "$os_ref"
git -C "$ENGINE" submodule update -q --init --recursive

git -C "$ROOT" add engine/openspace-mac-port
# .gitmodules has git ignore engine/OpenSpace (its opennova branch carries our patches,
# which must never be pinned), so `git add` skips it: record the new pin directly.
git -C "$ROOT" update-index --cacheinfo "160000,$(git -C "$ENGINE" rev-parse HEAD),engine/OpenSpace"

echo "Mac port:  $before_port -> $(git -C "$PORT" rev-parse --short HEAD)  $(git -C "$PORT" log -1 --format=%s | cut -c1-70)"
echo "OpenSpace: $before_os -> $(git -C "$ENGINE" rev-parse --short HEAD)  $(git -C "$ENGINE" log -1 --format='%ad %s' --date=short | cut -c1-70)"
echo
echo "Both are staged. Next: rebuild (common/scripts/build.ps1 on Windows,"
echo "common/scripts/build-mac.sh --refetch on a Mac), check the games run, then commit."
echo "The build puts our patches (engine/patches) back on the new OpenSpace. If one no"
echo "longer applies, see notes/openspace-patches.md."
