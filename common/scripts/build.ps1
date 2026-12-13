# Configures and builds OpenSpace with the GameEngine module linked in.
#
# Usage: ./common/scripts/build.ps1 [-Config RelWithDebInfo|Debug|Release] [-ConfigureOnly]

param(
    [ValidateSet('Debug', 'RelWithDebInfo', 'Release')]
    [string]$Config = 'RelWithDebInfo',
    [switch]$ConfigureOnly
)

$ErrorActionPreference = 'Stop'

# The repository root, two levels up from common/scripts.
$Root = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$Engine = Join-Path $Root 'engine/OpenSpace'
$ModuleSource = Join-Path $Root 'module/gameengine'
$ModuleLink = Join-Path $Engine 'modules/gameengine'
$Preset = 'windows-msvc'

function Invoke-Checked {
    param([string]$Exe, [string[]]$Arguments)
    & $Exe @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Exe $($Arguments -join ' ') failed with exit code $LASTEXITCODE"
    }
}

# vcpkg: use the user's shared install and binary cache. Fall back to the user-level
# values when this shell was started before they were set.
foreach ($name in 'VCPKG_ROOT', 'VCPKG_DEFAULT_BINARY_CACHE', 'VCPKG_DOWNLOADS') {
    if (-not [Environment]::GetEnvironmentVariable($name, 'Process')) {
        $value = [Environment]::GetEnvironmentVariable($name, 'User')
        if ($value) { [Environment]::SetEnvironmentVariable($name, $value, 'Process') }
    }
}
if (-not $env:VCPKG_ROOT -or -not (Test-Path (Join-Path $env:VCPKG_ROOT 'scripts/buildsystems/vcpkg.cmake'))) {
    throw 'VCPKG_ROOT is not set to a vcpkg clone. See README.md.'
}
foreach ($dir in $env:VCPKG_DEFAULT_BINARY_CACHE, $env:VCPKG_DOWNLOADS) {
    if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
}

# OpenSpace and its own submodules.
if (-not (Test-Path (Join-Path $Engine 'CMakeLists.txt'))) {
    Write-Host 'Fetching the OpenSpace submodule...'
    Invoke-Checked git @('-C', $Root, 'submodule', 'update', '--init', '--recursive')
}
# The mac port, for its kubazip recipe (below). Clones made before it was added lack it.
if (-not (Test-Path (Join-Path $Root 'engine/openspace-mac-port/pins.env'))) {
    Invoke-Checked git @('-C', $Root, 'submodule', 'update', '--init', 'engine/openspace-mac-port')
}

# Our changes to OpenSpace (engine/patches), as commits on its opennova branch.
Invoke-Checked node @((Join-Path $Root 'common/scripts/engine-patches.mjs'), 'apply')

# OpenSpace only finds modules inside its own modules/ folder, so link ours in.
if (-not (Test-Path $ModuleLink)) {
    Write-Host "Linking $ModuleLink -> $ModuleSource"
    New-Item -ItemType Junction -Path $ModuleLink -Target $ModuleSource | Out-Null
}
# Keep the link out of the submodule's git status.
$exclude = (& git -C $Engine rev-parse --git-path info/exclude).Trim()
if (-not [System.IO.Path]::IsPathRooted($exclude)) { $exclude = Join-Path $Engine $exclude }
$excludeDir = Split-Path -Parent $exclude
if (-not (Test-Path $excludeDir)) { New-Item -ItemType Directory -Path $excludeDir | Out-Null }
if (-not (Test-Path $exclude) -or -not (Select-String -Path $exclude -Pattern '^/modules/gameengine$' -Quiet)) {
    Add-Content -Path $exclude -Value '/modules/gameengine'
}

# The key for packed models (see module/gameengine/io/modelreaderpacked.h) is kept with
# the shared assets, never in git. Builds without it show placeholders instead.
$AssetDir = $env:OPENNOVA_ASSET_DIR
if (-not $AssetDir) { $AssetDir = [Environment]::GetEnvironmentVariable('OPENNOVA_ASSET_DIR', 'User') }
$PackKey = if ($AssetDir) { Join-Path $AssetDir 'keys/pack.key' } else { '' }
if ($PackKey -and -not (Test-Path $PackKey)) { $PackKey = '' }
if ($PackKey) { Write-Host "Packed models enabled with the key in $PackKey" }

$configureArgs = @('--preset', $Preset, "-DGAMEENGINE_PACK_KEY_FILE=$PackKey")

# engine/OpenSpace is on the commit the mac port pins. GitHub now serves a different
# download for kubazip than that commit's vcpkg expects; the port carries a corrected
# recipe for it that works on every platform, so use that one (only that one: its other
# recipes are for macOS).
$Kubazip = Join-Path $Root 'engine/openspace-mac-port/ports/kubazip'
if (Test-Path (Join-Path $Kubazip 'portfile.cmake')) {
    $configureArgs += "-DVCPKG_OVERLAY_PORTS=$($Kubazip -replace '\\', '/')"
}

Push-Location $Engine
try {
    Invoke-Checked cmake $configureArgs
    if (-not $ConfigureOnly) {
        $buildPreset = if ($Config -eq 'Debug') { "$Preset-debug" } else { "$Preset-$($Config.ToLower())" }

        # OpenSpace's codegen step walks modules/ without following directory links, so
        # it skips our linked module. Build the codegen tool and run it on the module
        # ourselves before the main build.
        Invoke-Checked cmake @('--build', '--preset', $buildPreset, '--target', 'codegen-tool', '--parallel')
        $codegen = Get-ChildItem (Join-Path $Engine 'bin') -Recurse -Filter 'codegen-tool.exe' |
            Sort-Object LastWriteTime -Descending | Select-Object -First 1
        if (-not $codegen) { throw 'codegen-tool.exe was not built' }
        Invoke-Checked $codegen.FullName @($ModuleSource)

        Invoke-Checked cmake @('--build', '--preset', $buildPreset, '--target', 'OpenSpace', '--parallel')
    }
}
finally {
    Pop-Location
}
