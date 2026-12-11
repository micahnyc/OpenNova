# Starts OpenSpace with one of the games.
#
# Usage: ./common/scripts/run.ps1 [-Game freelunarbase] [-Config RelWithDebInfo|Debug|Release]
#                                 [-OpenSpace <folder>] [-SkipWebBuild]
#
# -OpenSpace runs another OpenSpace install, such as a nightly, instead of our build.
# That install won't have the GameEngine module.

param(
    [string]$Game = 'freelunarbase',
    [ValidateSet('Debug', 'RelWithDebInfo', 'Release')]
    [string]$Config = 'RelWithDebInfo',
    [string]$OpenSpace,
    [switch]$SkipWebBuild
)

$ErrorActionPreference = 'Stop'

# The repository root, two levels up from common/scripts.
$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$GameDir = Join-Path $Root $Game
$Profile = Join-Path $GameDir "assets/$Game.profile"
if (-not (Test-Path $Profile)) {
    throw "No game '$Game': expected $Profile"
}

$Install = if ($OpenSpace) { (Resolve-Path $OpenSpace).Path } else { Join-Path $Root 'engine/OpenSpace' }
$Bin = Join-Path $Install 'bin'
$Exe = @((Join-Path $Bin "$Config/OpenSpace.exe"), (Join-Path $Bin 'OpenSpace.exe')) |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $Exe) {
    throw "OpenSpace.exe not found under $Bin. Build with ./common/scripts/build.ps1 or pass -OpenSpace."
}
if (-not (Test-Path (Join-Path $Install 'openspace.cfg'))) {
    throw "No openspace.cfg in $Install"
}

if (-not $SkipWebBuild) {
    Push-Location $Root
    try {
        if (-not (Test-Path 'node_modules')) { npm install; if ($LASTEXITCODE) { throw 'npm install failed' } }
        npm run build -w "$Game/ui"
        if ($LASTEXITCODE) { throw 'UI build failed' }
        npm run build -w "$Game/backend"
        if ($LASTEXITCODE) { throw 'Backend build failed' }
    }
    finally {
        Pop-Location
    }
}

# common/config/games.cfg reads these: which game, and which install's openspace.cfg.
$env:GAMES_GAME = $Game
$env:GAMES_OPENSPACE_DIR = $Install
$Cfg = Join-Path $Root 'common/config/games.cfg'
Write-Host "Starting $Game with $Exe"
# --profile as well as the cfg, so a profile remembered in the user's settings can't win.
& $Exe --file $Cfg --profile $Profile --bypassLauncher
