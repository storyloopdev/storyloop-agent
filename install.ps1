# adno agent installer for Windows
param(
    [Parameter(Mandatory=$true)]
    [string]$ApiKey,

    [string]$ApiUrl = "https://app.adno.dev",
    [string]$InstallDir = "C:\Program Files\Adno Agent",
    [string]$Version = "latest"
)

$ErrorActionPreference = "Stop"

# Colors
function Write-Success { param([string]$Message) Write-Host $Message -ForegroundColor Green }
function Write-Info { param([string]$Message) Write-Host $Message -ForegroundColor Cyan }
function Write-Warning { param([string]$Message) Write-Host $Message -ForegroundColor Yellow }
function Write-Error { param([string]$Message) Write-Host $Message -ForegroundColor Red }

# Validate API key
if (-not $ApiKey.StartsWith("agnt_")) {
    Write-Error "Invalid API key format (must start with 'agnt_')"
    exit 1
}

# Detect architecture
$arch = if ([Environment]::Is64BitOperatingSystem) { "amd64" } else { "386" }
$binaryName = "adno-agent-windows-$arch.exe"

Write-Success "Installing adno agent..."
Write-Info "Platform: Windows $arch"
Write-Info "Version: $Version"
Write-Info "Install directory: $InstallDir"

# Create install directory
New-Item -ItemType Directory -Force -Path $InstallDir | Out-Null

# Download binary
$downloadUrl = if ($Version -eq "latest") {
    "https://github.com/adno/agent/releases/latest/download/$binaryName"
} else {
    "https://github.com/adno/agent/releases/$Version/download/$binaryName"
}

$binaryPath = Join-Path $InstallDir "adno-agent.exe"
Write-Warning "Downloading agent binary..."
try {
    Invoke-WebRequest -Uri $downloadUrl -OutFile $binaryPath -UseBasicParsing
} catch {
    Write-Error "Failed to download agent binary from $downloadUrl"
    Write-Error $_.Exception.Message
    exit 1
}

Write-Success "Downloaded agent binary"

# Set environment variables (machine-level)
Write-Warning "Setting environment variables..."
[Environment]::SetEnvironmentVariable("ADNO_API_KEY", $ApiKey, "Machine")
[Environment]::SetEnvironmentVariable("ADNO_API_URL", $ApiUrl, "Machine")

# Create .env file for reference
$envFile = Join-Path $InstallDir ".env"
@"
# adno Agent Configuration
ADNO_API_KEY=$ApiKey
ADNO_API_URL=$ApiUrl

# Azure DevOps Configuration (optional)
# ADO_ORGANIZATION=
# ADO_PROJECT=
# ADO_PAT_TOKEN=

# Azure OpenAI Configuration (optional)
# AZURE_OPENAI_ENDPOINT=
# AZURE_OPENAI_API_KEY=
# AZURE_OPENAI_DEPLOYMENT=gpt-4

# Agent Settings
POLL_INTERVAL_MS=30000
HEARTBEAT_INTERVAL_MS=60000
MAX_CONCURRENT_TASKS=3
LOG_LEVEL=info
"@ | Out-File -FilePath $envFile -Encoding UTF8

Write-Info "Created configuration file: $envFile"

# Create Windows service
Write-Warning "Creating Windows service..."
$serviceName = "AdnoAgent"
$serviceDisplayName = "adno Agent"
$serviceDescription = "Background agent for adno workspace tasks"

# Remove existing service if it exists
$existingService = Get-Service -Name $serviceName -ErrorAction SilentlyContinue
if ($existingService) {
    Write-Info "Removing existing service..."
    Stop-Service -Name $serviceName -Force -ErrorAction SilentlyContinue
    sc.exe delete $serviceName | Out-Null
    Start-Sleep -Seconds 2
}

# Create new service using sc.exe (more reliable than New-Service for this use case)
$serviceParams = @(
    "create",
    $serviceName,
    "binPath= `"$binaryPath`"",
    "DisplayName= `"$serviceDisplayName`"",
    "start= auto"
)

$scResult = sc.exe @serviceParams
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to create Windows service"
    Write-Error $scResult
    exit 1
}

# Set service description
sc.exe description $serviceName $serviceDescription | Out-Null

# Set service to restart on failure
sc.exe failure $serviceName reset= 86400 actions= restart/10000/restart/10000/restart/10000 | Out-Null

# Start service
Write-Warning "Starting service..."
Start-Service -Name $serviceName

Write-Success "`n✓ adno agent installed and started"
Write-Info "`nService Management:"
Write-Host "  Status:  Get-Service -Name $serviceName"
Write-Host "  Logs:    Get-EventLog -LogName Application -Source $serviceName -Newest 50"
Write-Host "  Stop:    Stop-Service -Name $serviceName"
Write-Host "  Start:   Start-Service -Name $serviceName"
Write-Host "  Restart: Restart-Service -Name $serviceName"

Write-Info "`nNext steps:"
Write-Host "1. Configure Azure DevOps credentials:"
Write-Host "   [Environment]::SetEnvironmentVariable('ADO_ORGANIZATION', 'your-org', 'Machine')"
Write-Host "   [Environment]::SetEnvironmentVariable('ADO_PROJECT', 'your-project', 'Machine')"
Write-Host "   [Environment]::SetEnvironmentVariable('ADO_PAT_TOKEN', 'your-pat', 'Machine')"
Write-Host ""
Write-Host "2. Configure Azure OpenAI credentials:"
Write-Host "   [Environment]::SetEnvironmentVariable('AZURE_OPENAI_ENDPOINT', 'https://your-resource.openai.azure.com/', 'Machine')"
Write-Host "   [Environment]::SetEnvironmentVariable('AZURE_OPENAI_API_KEY', 'your-key', 'Machine')"
Write-Host ""
Write-Host "3. Restart the service:"
Write-Host "   Restart-Service -Name $serviceName"

Write-Success "`nInstallation complete!"