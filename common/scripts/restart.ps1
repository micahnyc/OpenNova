# Closes this repository's OpenSpace if it is running, rebuilds the engine (only what
# changed), and starts a game again. For trying engine changes: one command instead of
# three.
#
# Usage: ./common/scripts/restart.ps1 [-Game freestartrader] [-Config RelWithDebInfo|Debug|Release]
#                                     [-Windows <layout>]   (see run.ps1)
#
# Only an OpenSpace started from this repository's engine/OpenSpace/bin is closed; other
# installs, such as a nightly, are left alone.

param(
    [string]$Game = 'freestartrader',
    [ValidateSet('Debug', 'RelWithDebInfo', 'Release')]
    [string]$Config = 'RelWithDebInfo',
    [string]$Windows
)

$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$Bin = (Resolve-Path (Join-Path $Root 'engine/OpenSpace/bin')).Path

$running = Get-Process OpenSpace -ErrorAction SilentlyContinue |
    Where-Object { $_.Path -and $_.Path.StartsWith($Bin, [StringComparison]::OrdinalIgnoreCase) }
if ($running) {
    Write-Host "Closing OpenSpace ($($running.Id -join ', '))"
    $running | Stop-Process -Confirm:$false
    # The executable stays locked, and its ports taken, until the process has gone.
    $running | Wait-Process -Timeout 30 -ErrorAction SilentlyContinue
}

& (Join-Path $PSScriptRoot 'build.ps1') -Config $Config
& (Join-Path $PSScriptRoot 'run.ps1') -Game $Game -Config $Config -Windows $Windows
