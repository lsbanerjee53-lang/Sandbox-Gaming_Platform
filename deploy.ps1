<#
.SYNOPSIS
    Deployment script for VoxelRealms (Voxel Sandbox Gaming Platform) on Windows / Laragon.

.DESCRIPTION
    Prepares the Laravel application for production or local Laragon deployment:
      1. Verifies required tools (php, composer; optional npm/git).
      2. Ensures .env exists (copies from .env.example if missing) without overwriting secrets.
      3. Installs PHP dependencies via Composer.
      4. Generates APP_KEY if empty.
      5. Ensures SQLite database file exists when DB_CONNECTION=sqlite and runs migrations.
      6. Builds frontend assets with Vite if package.json & node/npm are available.
      7. Creates the public/storage symlink and caches Laravel config, routes, and views.

.EXAMPLE
    .\deploy.ps1
    .\deploy.ps1 -Environment local
    .\deploy.ps1 -SkipMigrate -SkipAssets
#>

[CmdletBinding()]
param(
    [ValidateSet('production', 'local', 'staging')]
    [string]$Environment = 'production',
    [switch]$SkipAssets,
    [switch]$SkipMigrate,
    [switch]$SkipCache
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot

function Write-Step([string]$Message) {
    Write-Host "`n==> $Message" -ForegroundColor Green
}

function Invoke-Checked([string]$Command, [string[]]$Arguments) {
    & $Command @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "Command failed ($LASTEXITCODE): $Command $($Arguments -join ' ')"
    }
}

Write-Step "Checking required tools"
foreach ($tool in @('php', 'composer')) {
    if (-not (Get-Command $tool -ErrorAction SilentlyContinue)) {
        throw "Required tool '$tool' was not found in PATH. Open this script inside Laragon Terminal or install PHP 8.2+ and Composer."
    }
}

Write-Step "Ensuring required Laravel directories exist"
$runtimeDirs = @(
    'bootstrap/cache',
    'database',
    'storage/app/private',
    'storage/app/public',
    'storage/framework/cache/data',
    'storage/framework/sessions',
    'storage/framework/testing',
    'storage/framework/views',
    'storage/logs'
)
foreach ($dir in $runtimeDirs) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
    }
}

Write-Step "Checking environment file (.env)"
if (-not (Test-Path '.env')) {
    if (-not (Test-Path '.env.example')) {
        throw ".env.example is missing. Cannot initialize .env."
    }
    Copy-Item '.env.example' '.env'
    Write-Host "Created .env from .env.example." -ForegroundColor Yellow
}

$envContent = Get-Content -Raw '.env'
$needsKey = ($envContent -match '(?m)^APP_KEY=\s*$') -or ($envContent -notmatch '(?m)^APP_KEY=')

Write-Step "Installing PHP dependencies (Composer)"
if ($Environment -eq 'production') {
    Invoke-Checked 'composer' @('install', '--no-dev', '--optimize-autoloader', '--no-interaction', '--prefer-dist')
} else {
    Invoke-Checked 'composer' @('install', '--optimize-autoloader', '--no-interaction', '--prefer-dist')
}

if ($needsKey) {
    Write-Step "Generating Laravel APP_KEY"
    Invoke-Checked 'php' @('artisan', 'key:generate', '--force')
}

if (-not $SkipMigrate) {
    Write-Step "Preparing database and running migrations"
    if ($envContent -match '(?m)^DB_CONNECTION=sqlite\s*$') {
        $sqlitePath = Join-Path $ProjectRoot 'database\database.sqlite'
        if (-not (Test-Path $sqlitePath)) {
            New-Item -ItemType File -Path $sqlitePath | Out-Null
            Write-Host "Created SQLite database: $sqlitePath" -ForegroundColor Yellow
        }
    }
    Invoke-Checked 'php' @('artisan', 'migrate', '--force')
}

if (-not $SkipAssets -and (Test-Path 'package.json')) {
    if (Get-Command 'npm' -ErrorAction SilentlyContinue) {
        Write-Step "Building frontend assets (Vite)"
        if (Test-Path 'package-lock.json') {
            Invoke-Checked 'npm' @('ci')
        } else {
            Invoke-Checked 'npm' @('install')
        }
        Invoke-Checked 'npm' @('run', 'build')
    } else {
        Write-Host "`n[Skip] npm not found in PATH — skipping Vite build." -ForegroundColor Yellow
    }
}

Write-Step "Linking public storage"
if (-not (Test-Path 'public/storage')) {
    Invoke-Checked 'php' @('artisan', 'storage:link')
} else {
    Write-Host "public/storage already exists."
}

if (-not $SkipCache) {
    Write-Step "Refreshing Laravel caches"
    Invoke-Checked 'php' @('artisan', 'optimize:clear')
    if ($Environment -eq 'production' -or $Environment -eq 'staging') {
        Invoke-Checked 'php' @('artisan', 'config:cache')
        Invoke-Checked 'php' @('artisan', 'route:cache')
        Invoke-Checked 'php' @('artisan', 'view:cache')
    }
}

Write-Step "Deployment complete ($Environment)"
Write-Host "Verify .env settings (APP_ENV, APP_DEBUG, APP_URL, CLOUDFLARE_TUNNEL_TOKEN) before exposing publicly." -ForegroundColor Cyan
