# Starts OpenSpace with the OpenNova configuration and the lunar base profile.
#
# Usage: ./scripts/run.ps1 [-Config RelWithDebInfo|Debug|Release] [-OpenSpace <folder>]
#                          [-SkipWebBuild]
#
# -OpenSpace runs another OpenSpace install, such as a nightly, instead of our build.
# That install won't have the GameEngine module.

param(
    [ValidateSet('Debug', 'RelWithDebInfo', 'Release')]
    [string]$Config = 'RelWithDebInfo',
    [string]$OpenSpace,
    [switch]$SkipWebBuild
)

$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$Install = if ($OpenSpace) { (Resolve-Path $OpenSpace).Path } else { Join-Path $Root 'engine/OpenSpace' }
$Bin = Join-Path $Install 'bin'
$Exe = @((Join-Path $Bin "$Config/OpenSpace.exe"), (Join-Path $Bin 'OpenSpace.exe')) |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $Exe) {
    throw "OpenSpace.exe not found under $Bin. Build with ./scripts/build.ps1 or pass -OpenSpace."
}
if (-not (Test-Path (Join-Path $Install 'openspace.cfg'))) {
    throw "No openspace.cfg in $Install"
}

if (-not $SkipWebBuild) {
    Push-Location $Root
    try {
        if (-not (Test-Path 'node_modules')) { npm install; if ($LASTEXITCODE) { throw 'npm install failed' } }
        npm run build
        if ($LASTEXITCODE) { throw 'npm run build failed' }
    }
    finally {
        Pop-Location
    }
}

# config/opennova.cfg loads this install's openspace.cfg before applying our settings.
$env:OPENNOVA_OPENSPACE_DIR = $Install
$Cfg = Join-Path $Root 'config/opennova.cfg'
$Profile = Join-Path $Root 'assets/lunarbase.profile'
Write-Host "Starting $Exe"
# --profile as well as the cfg, so a profile remembered in the user's settings can't win.
& $Exe --file $Cfg --profile $Profile --bypassLauncher
