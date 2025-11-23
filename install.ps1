# adno Agent Installer for Windows
# Downloads and installs the latest adno agent as a Windows service
#
# Usage:
#   powershell -ExecutionPolicy Bypass -File install.ps1 -ApiUrl "http://localhost:3000"
#
# Parameters:
#   -ApiKey       (Optional) Your adno agent API key (will prompt if not provided)
#   -ApiUrl       (Optional) adno server URL (default: https://app.adno.dev)
#   -Version      (Optional) Specific version to install (default: latest)
#   -InstallDir   (Optional) Installation directory (default: C:\Program Files\adno Agent)

param(
    [Parameter(Mandatory=$false)]
    [string]$ApiKey,

    [Parameter(Mandatory=$false)]
    [string]$ApiUrl = "https://app.adno.dev",

    [Parameter(Mandatory=$false)]
    [string]$Version = "latest",

    [Parameter(Mandatory=$false)]
    [string]$InstallDir = "$env:ProgramFiles\adno Agent"
)

$ErrorActionPreference = "Stop"

# Helper function: Download with retry and progress
function Download-WithRetry {
    param([string]$Url, [string]$OutFile, [string]$Activity, [int]$MaxRetries = 3)
    $retryCount = 0
    while ($retryCount -lt $MaxRetries) {
        try {
            [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

            $webClient = New-Object System.Net.WebClient
            $webClient.Headers.Add("User-Agent", "Adno-Installer/1.0")

            Register-ObjectEvent -InputObject $webClient -EventName DownloadProgressChanged -SourceIdentifier WebClient.DownloadProgressChanged -Action {
                $percent = $EventArgs.ProgressPercentage
                $received = $EventArgs.BytesReceived / 1MB
                $total = $EventArgs.TotalBytesToReceive / 1MB
                Write-Progress -Activity $Activity -Status ("$([math]::Round($received, 1)) MB / $([math]::Round($total, 1)) MB") -PercentComplete $percent
            } | Out-Null

            $webClient.DownloadFileTaskAsync($Url, $OutFile).Wait()
            Write-Progress -Activity $Activity -Completed
            Unregister-Event -SourceIdentifier WebClient.DownloadProgressChanged -ErrorAction SilentlyContinue
            $webClient.Dispose()
            return
        } catch {
            Write-Progress -Activity $Activity -Completed
            Unregister-Event -SourceIdentifier WebClient.DownloadProgressChanged -ErrorAction SilentlyContinue
            $retryCount++
            if ($retryCount -lt $MaxRetries) {
                $waitTime = [math]::Pow(2, $retryCount)
                Write-Host "  ✗ Download failed. Retrying in $waitTime seconds..." -ForegroundColor Yellow
                Start-Sleep -Seconds $waitTime
            } else {
                throw "Failed to download after $MaxRetries attempts"
            }
        }
    }
}

# Helper function: Prompt for API key with validation
function Get-ValidatedApiKey {
    param([string]$ApiUrl)
    $maxAttempts = 3
    $attempt = 0

    while ($attempt -lt $maxAttempts) {
        Write-Host ""
        Write-Host "API Key" -ForegroundColor Cyan
        Write-Host "━━━━━━━" -ForegroundColor DarkGray
        if ($attempt -eq 0) {
            Write-Host "Generate one at: $ApiUrl/settings/api-keys" -ForegroundColor Gray
            Write-Host "Format: agnt_ followed by 40 hex characters" -ForegroundColor Gray
            Write-Host ""
        }

        $key = Read-Host "Enter your API key"

        if ($key -match '^agnt_[a-f0-9]{40}$') {
            Write-Host "  ✓ API key validated" -ForegroundColor Green
            return $key
        }

        $attempt++
        Write-Host ""
        Write-Host "  ✗ Invalid format" -ForegroundColor Red

        if ($attempt -lt $maxAttempts) {
            Write-Host "    Expected: agnt_ followed by 40 hex characters (0-9, a-f)" -ForegroundColor Yellow
            Write-Host "    Please try again ($attempt/$maxAttempts)" -ForegroundColor Yellow
        } else {
            Write-Host "    Too many failed attempts. Please check your API key and try again." -ForegroundColor Red
            exit 1
        }
    }
}

# Check if running as administrator
$isAdmin = ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host ""
    Write-Host "  ✗ Administrator rights required" -ForegroundColor Red
    Write-Host "    Right-click PowerShell and select 'Run as Administrator'" -ForegroundColor Yellow
    Write-Host ""
    exit 1
}

# Welcome
Clear-Host
Write-Host ""
Write-Host "Adno Agent Installer v$Version" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host ""
Write-Host "This will install the workspace agent as a Windows service." -ForegroundColor White
Write-Host "Estimated time: ~1 minute" -ForegroundColor Gray
Write-Host ""
Write-Host "Press Enter to begin..." -ForegroundColor Gray -NoNewline
Read-Host
Write-Host ""

# Determine download URLs
$binaryName = "adno-agent-windows-x64.exe"
if ($Version -eq "latest") {
    $downloadUrl = "https://github.com/r-wa/adno-agent/releases/latest/download/$binaryName"
    $checksumUrl = "https://github.com/r-wa/adno-agent/releases/latest/download/$binaryName.sha256"
} else {
    $downloadUrl = "https://github.com/r-wa/adno-agent/releases/download/$Version/$binaryName"
    $checksumUrl = "https://github.com/r-wa/adno-agent/releases/download/$Version/$binaryName.sha256"
}

# NSSM (Non-Sucking Service Manager) for Windows service wrapper
$nssmVersion = "2.24"
$nssmUrl = "https://nssm.cc/release/nssm-$nssmVersion.zip"

# Create installation directory
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null
$logDir = Join-Path $InstallDir "logs"
New-Item -ItemType Directory -Force -Path $logDir | Out-Null

# Remove existing service if it exists
$serviceName = "AdnoAgent"
$nssmPath = Join-Path $InstallDir "nssm.exe"
$existingService = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Host "Preparing installation..." -ForegroundColor Cyan
    if (Test-Path $nssmPath) {
        & $nssmPath stop $serviceName 2>$null | Out-Null
        Start-Sleep -Seconds 5
        & $nssmPath remove $serviceName confirm 2>$null | Out-Null
    }
    Write-Host "  ✓ Removed existing installation" -ForegroundColor Green
    Write-Host ""
}

# Download agent binary with progress
$binaryPath = Join-Path $InstallDir "adno-agent.exe"
Write-Host "Downloading agent binary..." -ForegroundColor Cyan
try {
    Download-WithRetry -Url $downloadUrl -OutFile $binaryPath -Activity "Downloading agent binary"
    Write-Host "  ✓ Agent binary downloaded" -ForegroundColor Green
} catch {
    Write-Host ""
    Write-Host "  ✗ Download failed: $_" -ForegroundColor Red
    exit 1
}

# Verify checksum
Write-Host ""
Write-Host "Verifying download integrity..." -ForegroundColor Cyan
try {
    $checksumResponse = Invoke-WebRequest -Uri $checksumUrl -UseBasicParsing
    $expectedHash = [System.Text.Encoding]::UTF8.GetString($checksumResponse.Content).Trim().Split()[0].ToLower()
    $actualHash = (Get-FileHash -Path $binaryPath -Algorithm SHA256).Hash.ToLower()

    if ($actualHash -eq $expectedHash) {
        Write-Host "  ✓ SHA256 checksum verified" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Checksum verification failed" -ForegroundColor Red
        Write-Host "    Expected: $expectedHash" -ForegroundColor Yellow
        Write-Host "    Actual: $actualHash" -ForegroundColor Yellow
        Remove-Item $binaryPath -Force
        exit 1
    }
} catch {
    Write-Host "  ⚠ Could not verify checksum" -ForegroundColor Yellow
    $continue = Read-Host "    Continue anyway? (Y/N)"
    if ($continue -ne 'Y') {
        Remove-Item $binaryPath -Force
        exit 0
    }
}

# Download and extract NSSM
Write-Host ""
Write-Host "Downloading service wrapper..." -ForegroundColor Cyan
$nssmZip = Join-Path $env:TEMP "nssm.zip"
$nssmExtract = Join-Path $env:TEMP "nssm"
try {
    Download-WithRetry -Url $nssmUrl -OutFile $nssmZip -Activity "Downloading NSSM"

    Expand-Archive -Path $nssmZip -DestinationPath $nssmExtract -Force
    $nssmExe = Join-Path $nssmExtract "nssm-$nssmVersion\win64\nssm.exe"
    Copy-Item $nssmExe $nssmPath -Force

    Remove-Item $nssmZip -Force -ErrorAction SilentlyContinue
    Remove-Item $nssmExtract -Recurse -Force -ErrorAction SilentlyContinue

    Write-Host "  ✓ Service wrapper installed" -ForegroundColor Green
} catch {
    Write-Host ""
    Write-Host "  ✗ Failed to download service wrapper: $_" -ForegroundColor Red
    exit 1
}

# Prompt for API key with validation (if not provided)
Write-Host ""
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
Write-Host "Configuration" -ForegroundColor Cyan
Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray

if ([string]::IsNullOrEmpty($ApiKey)) {
    $ApiKey = Get-ValidatedApiKey -ApiUrl $ApiUrl
} elseif ($ApiKey -notmatch '^agnt_[a-f0-9]{40}$') {
    Write-Host ""
    Write-Host "  ✗ Invalid API key format provided" -ForegroundColor Red
    Write-Host "    Expected: agnt_ followed by 40 hex characters" -ForegroundColor Yellow
    exit 1
} else {
    Write-Host ""
    Write-Host "API Key" -ForegroundColor Cyan
    Write-Host "━━━━━━━" -ForegroundColor DarkGray
    Write-Host "  ✓ Using provided API key" -ForegroundColor Green
}

# Create Windows service using NSSM
Write-Host ""
Write-Host "Installing service..." -ForegroundColor Cyan
& $nssmPath install $serviceName $binaryPath 2>&1 | Out-Null
& $nssmPath set $serviceName DisplayName "Adno Agent" 2>&1 | Out-Null
& $nssmPath set $serviceName Description "Background agent for Adno workspace tasks" 2>&1 | Out-Null
& $nssmPath set $serviceName Start SERVICE_AUTO_START 2>&1 | Out-Null
& $nssmPath set $serviceName AppDirectory $InstallDir 2>&1 | Out-Null
& $nssmPath set $serviceName AppEnvironmentExtra "ADNO_API_KEY=$ApiKey" "ADNO_API_URL=$ApiUrl" 2>&1 | Out-Null
& $nssmPath set $serviceName AppStdout (Join-Path $logDir "agent.log") 2>&1 | Out-Null
& $nssmPath set $serviceName AppStderr (Join-Path $logDir "agent-error.log") 2>&1 | Out-Null
& $nssmPath set $serviceName AppStdoutCreationDisposition 4 2>&1 | Out-Null
& $nssmPath set $serviceName AppStderrCreationDisposition 4 2>&1 | Out-Null
& $nssmPath set $serviceName AppExit Default Restart 2>&1 | Out-Null
& $nssmPath set $serviceName AppRestartDelay 5000 2>&1 | Out-Null
Write-Host "  ✓ Service configured" -ForegroundColor Green

# Start service
Write-Host ""
Write-Host "Starting agent..." -ForegroundColor Cyan
& $nssmPath start $serviceName 2>&1 | Out-Null
Write-Host "  Waiting for service to start (this may take up to 30 seconds)..." -ForegroundColor Gray
Start-Sleep -Seconds 5

# Verify service status
$service = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($service -and $service.Status -eq 'Running') {
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
    Write-Host "✓ Installation Complete!" -ForegroundColor Green
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Green
    Write-Host ""
    Write-Host "Your agent is now running as a Windows service." -ForegroundColor White
    Write-Host ""
    Write-Host "Next: Verify agent status" -ForegroundColor Cyan
    Write-Host "  → Open: $ApiUrl/settings/agents" -ForegroundColor Gray
    Write-Host "  → You should see your agent listed as 'Online'" -ForegroundColor Gray
    Write-Host "  → Pending tasks will begin processing automatically" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Logs: $logDir" -ForegroundColor DarkGray
} else {
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Red
    Write-Host "✗ Installation Failed" -ForegroundColor Red
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor Red
    Write-Host ""
    Write-Host "Service status: $($service.Status)" -ForegroundColor Yellow
    Write-Host "Check logs: $logDir\agent-error.log" -ForegroundColor Yellow
    exit 1
}

Write-Host ""
