param(
    [Parameter(Mandatory)][string]$Version,
    [Parameter(Mandatory)][string]$Output
)

$ErrorActionPreference = 'Stop'
$package = Resolve-Path 'dist/package'
$work = Resolve-Path 'dist'
$wix = Join-Path $env:WIX 'bin'
$license = Join-Path $work 'cli-license.rtf'
$object = Join-Path $work 'cli.wixobj'
$licenseText = (Get-Content -LiteralPath (Join-Path $package 'LICENSE')) -join '\par '
Set-Content -LiteralPath $license -Encoding ASCII -Value ('{\rtf1\ansi ' + $licenseText + '}')

& (Join-Path $wix 'candle.exe') -arch x64 "-dVersion=$Version" "-dPackageDir=$package" "-dLicenseRtf=$license" -out $object (Join-Path $PSScriptRoot 'cli.wxs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
& (Join-Path $wix 'light.exe') -ext WixUIExtension -spdb -out $Output $object
exit $LASTEXITCODE
