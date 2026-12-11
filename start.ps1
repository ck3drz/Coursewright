<#
.SYNOPSIS
    Запускает Coursewright локально.

.DESCRIPTION
    Проверяет Node.js, при необходимости ставит зависимости, собирает проект
    и поднимает статический сервер. По умолчанию открывает браузер.
    С флагом -Dev запускает Vite dev-сервер вместо production-сборки.

.PARAMETER Port
    Порт для приложения. По умолчанию 4173.

.PARAMETER Dev
    Запустить Vite dev-сервер с горячей перезагрузкой.

.PARAMETER NoBrowser
    Не открывать браузер.

.PARAMETER Help
    Показать эту справку.

.EXAMPLE
    pwsh -ExecutionPolicy Bypass -File .\start.ps1

.EXAMPLE
    pwsh -ExecutionPolicy Bypass -File .\start.ps1 -Dev -Port 5173

.EXAMPLE
    pwsh -ExecutionPolicy Bypass -File .\start.ps1 -NoBrowser
#>
[CmdletBinding()]
param(
    [int]$Port = 4173,
    [switch]$Dev,
    [switch]$NoBrowser,
    [switch]$Help
)

$ErrorActionPreference = 'Stop'

if ($Help) {
    Get-Help $PSCommandPath -Detailed
    exit 0
}

function Write-Step([string]$Message) {
    Write-Host "==> $Message" -ForegroundColor Cyan
}

function Fail([string]$Message) {
    Write-Host "Ошибка: $Message" -ForegroundColor Red
    exit 1
}

function Test-PortBusy([int]$CandidatePort) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect('127.0.0.1', $CandidatePort)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

$root = $PSScriptRoot
if (-not $root) {
    $root = Split-Path -Parent $MyInvocation.MyCommand.Path
}
Set-Location $root

if (-not (Test-Path (Join-Path $root 'package.json'))) {
    Fail 'package.json не найден — запускайте скрипт из папки проекта.'
}

# Ищем Node.js: сначала в PATH, затем в окружении DSH.
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
$dependencies = Join-Path $env:USERPROFILE '.dsh\dsh-runtimes\dsh-primary-runtime\dependencies'
if (-not $node) {
    $candidate = Join-Path $dependencies 'node\bin\node.exe'
    if (Test-Path $candidate) { $node = $candidate }
}
if (-not $node) {
    Fail 'Node.js не найден. Установите Node.js 20+ или добавьте его в PATH.'
}

$nodeVersion = (& $node -v).Trim()
$nodeMajor = [int]($nodeVersion.TrimStart('v').Split('.')[0])
if ($nodeMajor -lt 20) {
    Fail "Нужен Node.js 20+, найден $nodeVersion."
}
Write-Step "Node.js $nodeVersion"

$pnpmMjs = Join-Path $dependencies 'pnpm\bin\pnpm.mjs'
$vite = Join-Path $root 'node_modules\vite\bin\vite.js'
$serveScript = Join-Path $root 'scripts\serve.mjs'

if (-not (Test-Path $vite)) {
    Write-Step 'Устанавливаю зависимости (это может занять минуту)'
    if (Get-Command pnpm -ErrorAction SilentlyContinue) {
        & pnpm install
    } elseif (Test-Path $pnpmMjs) {
        & $node $pnpmMjs install
    } elseif (Get-Command npm -ErrorAction SilentlyContinue) {
        & npm install
    } else {
        Fail 'Не найден pnpm/npm. Установите pnpm или npm и повторите запуск.'
    }
    if ($LASTEXITCODE -ne 0) { Fail "Установка зависимостей завершилась с кодом $LASTEXITCODE." }
}

# Если порт занят, проверяем, не запущен ли уже Coursewright.
if (Test-PortBusy $Port) {
    $alreadyRunning = $false
    try {
        $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port" -TimeoutSec 3
        if ($response.Content -match 'Coursewright') { $alreadyRunning = $true }
    } catch {
        $alreadyRunning = $false
    }

    if ($alreadyRunning) {
        Write-Host "Coursewright уже запущен на http://127.0.0.1:$Port" -ForegroundColor Green
        if (-not $NoBrowser) { Start-Process "http://127.0.0.1:$Port" }
        exit 0
    }

    $freePort = $Port
    while ($freePort -lt $Port + 20 -and (Test-PortBusy $freePort)) {
        $freePort++
    }
    if ($freePort -ge $Port + 20) {
        Fail "Порты $Port–$($Port + 19) заняты. Укажите свободный через -Port."
    }
    Write-Warning "Порт $Port занят, использую $freePort."
    $Port = $freePort
}

function Open-BrowserLater([string]$Url, [int]$DelaySeconds = 2) {
    if ($NoBrowser) { return }
    $null = Start-Job -ScriptBlock {
        param($TargetUrl, $Delay)
        Start-Sleep -Seconds $Delay
        Start-Process $TargetUrl
    } -ArgumentList $Url, $DelaySeconds
}

if ($Dev) {
    $url = "http://127.0.0.1:$Port"
    Write-Step "Запускаю dev-сервер: $url"
    Write-Host 'Остановить: Ctrl+C' -ForegroundColor DarkGray
    Open-BrowserLater $url 3
    & $node $vite --host 127.0.0.1 --port $Port
    exit $LASTEXITCODE
}

Write-Step 'Собираю production-сборку'
& $node $vite build
if ($LASTEXITCODE -ne 0) { Fail "Сборка завершилась с кодом $LASTEXITCODE." }

$env:PORT = "$Port"
$url = "http://127.0.0.1:$Port"
Write-Step "Сервер запущен: $url"
Write-Host 'Остановить: Ctrl+C' -ForegroundColor DarkGray
Open-BrowserLater $url 2
& $node $serveScript
exit $LASTEXITCODE
