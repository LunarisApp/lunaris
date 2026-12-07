param([Parameter(Mandatory)][string]$Version)

$ErrorActionPreference = 'Stop'
$package = Resolve-Path "dist/lunaris-cli-$Version-x86_64-pc-windows-msvc.msi"
$directory = Join-Path $env:ProgramFiles 'Lunaris CLI'
$binary = Join-Path $directory 'lunaris.exe'

function Invoke-Installer($Action) {
    $log = Join-Path $env:RUNNER_TEMP "lunaris-msi-$Action.log"
    $process = Start-Process msiexec.exe -ArgumentList "/$Action `"$package`" /qn /norestart /l*v `"$log`"" -Wait -PassThru
    if ($process.ExitCode -ne 0) {
        Get-Content -LiteralPath $log -Tail 100
        throw "Windows Installer returned $($process.ExitCode)"
    }
}

function Get-LunarisPathEntries {
    [Environment]::GetEnvironmentVariable('Path', 'Machine') -split ';' |
        Where-Object { $_.TrimEnd('\') -eq $directory }
}

Invoke-Installer 'i'
try {
    $installedVersion = & $binary --version
    if ($LASTEXITCODE -ne 0 -or $installedVersion -notlike "lunaris $Version*" -or
        @(Get-LunarisPathEntries).Count -ne 1 -or
        -not (Test-Path (Join-Path $directory 'THIRD-PARTY-LICENSES.txt'))) {
        throw 'CLI MSI installed an unexpected payload or PATH entry.'
    }
} finally {
    Invoke-Installer 'x'
}
if ((Test-Path $binary) -or @(Get-LunarisPathEntries).Count -ne 0) {
    throw 'CLI MSI left its executable or PATH entry after uninstall.'
}
