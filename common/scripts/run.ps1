# Starts OpenSpace with one of the games.
#
# Usage: ./common/scripts/run.ps1 [-Game freelunarbase] [-Config RelWithDebInfo|Debug|Release]
#                                 [-OpenSpace <folder>] [-SkipWebBuild] [-Windows <layout>]
#
# -OpenSpace runs another OpenSpace install, such as a nightly, instead of our build.
# That install won't have the GameEngine module.
#
# -Windows picks a window layout: the name of one in common/config/windows (fullscreen,
# window, two-monitors, two-windows), or the path of any SGCT configuration file, such
# as a cluster's. Without it, the game starts with the layout picked in its Options
# (windows in %APPDATA%\<game>\display.json), or full screen. In a cluster, run this on
# every computer with the same layout file; the game runs on the master.

param(
    [string]$Game = 'freelunarbase',
    [ValidateSet('Debug', 'RelWithDebInfo', 'Release')]
    [string]$Config = 'RelWithDebInfo',
    [string]$OpenSpace,
    [switch]$SkipWebBuild,
    [string]$Windows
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
# --profile as well as the cfg, so a profile remembered in the user's settings can't win.
$Arguments = @('--file', $Cfg, '--profile', $Profile, '--bypassLauncher')

# The window layout: as asked, or as picked in the game's Options, or full screen (the
# default is also in common/backend/src/windows.ts).
$WindowsDir = Join-Path $Root 'common/config/windows'
if (-not $Windows) {
    $Windows = 'fullscreen'
    $Saved = Join-Path $env:APPDATA "$Game/display.json"
    if (Test-Path $Saved) {
        try {
            $Picked = (Get-Content $Saved -Raw | ConvertFrom-Json).windows
            if ($Picked -and (Test-Path (Join-Path $WindowsDir "$Picked.json"))) { $Windows = $Picked }
        }
        catch { Write-Warning "Could not read $Saved; starting full screen." }
    }
}
$Layout = if (Test-Path $Windows -PathType Leaf) { (Resolve-Path $Windows).Path }
    else { Join-Path $WindowsDir "$Windows.json" }
if (-not (Test-Path $Layout -PathType Leaf)) {
    $Names = (Get-ChildItem $WindowsDir -Filter *.json).BaseName -join ', '
    throw "No window layout '$Windows'. Use one of: $Names, or the path of a layout file."
}
if ($Windows -eq 'two-monitors') {
    Add-Type -AssemblyName System.Windows.Forms
    if ([System.Windows.Forms.Screen]::AllScreens.Count -lt 2) {
        Write-Warning 'Only one monitor found: both windows will open on it. Try -Windows two-windows.'
    }
}
# The game's backend reads the layout too: OpenSpace starts it, and it inherits this.
$env:GAMES_WINDOWS = $Layout
$Arguments += @('--config', $Layout)
Write-Host "Window layout: $Layout"

Write-Host "Starting $Game with $Exe"
& $Exe @Arguments
