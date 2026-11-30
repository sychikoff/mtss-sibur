param([switch]$NoBrowser, [switch]$Stop)
$ErrorActionPreference = 'Stop'
$runtimePath = Join-Path $env:LOCALAPPDATA 'MTS-Dispatch-Live'
$settingsFile = Join-Path $runtimePath 'demo.env'
$settingsParent = New-Item -ItemType Directory -Force -Path $runtimePath
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    throw 'Install Docker Desktop with Linux containers, then run this launcher again.'
}
function Test-Engine {
    try {
        $engineType = & docker info --format '{{.OSType}}' 2>$null
        return ($LASTEXITCODE -eq 0 -and $engineType -eq 'linux')
    } catch { return $false }
}
if (-not (Test-Engine)) {
    $application = Join-Path $env:ProgramFiles 'Docker/Docker/Docker Desktop.exe'
    if (-not (Test-Path -LiteralPath $application)) { throw 'Start Docker Desktop with Linux containers.' }
    Write-Host 'Waiting for Docker Desktop...'
    Start-Process -FilePath $application -WindowStyle Hidden
    for ($i=0; $i -lt 60 -and -not (Test-Engine); $i++) { Start-Sleep -Seconds 2 }
    if (-not (Test-Engine)) { throw 'Docker Desktop did not respond.' }
}
if (-not (Test-Path -LiteralPath $settingsFile)) {
    if ($Stop) { return }
    $generator = [Security.Cryptography.RandomNumberGenerator]::Create()
    $tmpPath = Join-Path $runtimePath ([guid]::NewGuid().ToString() + '.tmp')
    try {
        $entries = foreach ($key in @('DB_PASSWORD','TSD_PASSWORD','QUALITY_PASSWORD','GATEWAY_PASSWORD','ADMIN_PASSWORD')) {
            $bytes = New-Object byte[] 32
            $generator.GetBytes($bytes)
            $key + '=' + [BitConverter]::ToString($bytes).Replace('-','')
        }
        [IO.File]::WriteAllLines($tmpPath, [string[]]$entries, (New-Object Text.UTF8Encoding($false)))
        try { [IO.File]::Move($tmpPath,$settingsFile) }
        catch [IO.IOException] { if (-not (Test-Path -LiteralPath $settingsFile)) { throw } }
    } finally {
        $generator.Dispose()
        if (Test-Path -LiteralPath $tmpPath) { Remove-Item -LiteralPath $tmpPath }
    }
}
$composeArgs = @('compose','--project-name','mts-dispatch-live','--env-file',$settingsFile,'-f',(Join-Path $PSScriptRoot 'compose.yaml'))
if ($Stop) {
    & docker @composeArgs stop
    exit $LASTEXITCODE
}
Write-Host 'Starting Odoo, MQTT and the dispatcher...'
& docker @composeArgs up -d
if ($LASTEXITCODE -ne 0) { throw 'Startup failed. See the Docker message above.' }
$origin = 'http://127.0.0.1:18185'
$deadline = [DateTime]::UtcNow.AddMinutes(5)
$available = $false
while ([DateTime]::UtcNow -lt $deadline) {
    try {
        $health = Invoke-RestMethod -TimeoutSec 4 -Uri ($origin + '/api/live/health')
        if ($health.healthy) { $available = $true; break }
    } catch { Start-Sleep -Seconds 2 }
}
if (-not $available) { throw 'The demo did not become ready at 127.0.0.1:18185. Inspect Docker Desktop > mts-dispatch-live.' }
Write-Host ("Dispatcher: " + $origin + "/#simulation")
if (-not $NoBrowser) { Start-Process ($origin + '/#simulation') }
