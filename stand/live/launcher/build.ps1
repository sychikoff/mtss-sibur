param([Parameter(Mandatory=$true)][string]$OutputDir)
$ErrorActionPreference = 'Stop'
$directory = (Resolve-Path -LiteralPath $OutputDir).Path
$archive = Join-Path $directory 'MTS-Dispatch-Kit.zip'
if (-not (Test-Path -LiteralPath $archive)) { throw 'Build the portable kit with pack.py first.' }
$compiler = Join-Path $env:SystemRoot 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    $compiler = Join-Path $env:SystemRoot 'Microsoft.NET/Framework/v4.0.30319/csc.exe'
}
$binary = Join-Path $directory 'MTS-Dispatch-Live.exe'
& $compiler /nologo /target:exe /platform:anycpu /optimize+ /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll "/resource:$archive,stand.zip" "/out:$binary" (Join-Path $PSScriptRoot 'Program.cs')
if ($LASTEXITCODE -ne 0) { throw 'Building the launcher failed.' }
