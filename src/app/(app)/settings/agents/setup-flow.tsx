'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Button } from '@/components/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/collapsible'
import {
  CheckCircle,
  Copy,
  ChevronDown,
  ChevronUp,
  Download,
  Terminal,
} from 'lucide-react'

interface SetupFlowProps {
  apiUrl: string
  version: string
  downloadUrl: string
  checksumUrl: string
}

export function SetupFlow({
  apiUrl,
  version,
  downloadUrl,
  checksumUrl,
}: SetupFlowProps) {
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleCopyCommand = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCommand(type)
    setTimeout(() => setCopiedCommand(null), 2000)
  }

  // Simple one-line install command using install.ps1
  const installCommand = `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiUrl "${apiUrl}"`

  // Advanced self-elevating installer with NSSM
  const advancedInstallCommand = `# Adno Agent Installer
# Configuration
$serviceName = "AdnoAgent"
$installDir = "C:\\Program Files\\Adno Agent"
$nssmPath = "$installDir\\nssm.exe"
$agentPath = "$installDir\\adno-agent.exe"
$logDir = "$installDir\\logs"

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
                Write-Progress -Activity $Activity -Status ("\$([math]::Round(\$received, 1)) MB / \$([math]::Round(\$total, 1)) MB") -PercentComplete $percent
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
    $maxAttempts = 3
    $attempt = 0

    while ($attempt -lt $maxAttempts) {
        Write-Host ""
        Write-Host "API Key" -ForegroundColor Cyan
        Write-Host "━━━━━━━" -ForegroundColor DarkGray
        if ($attempt -eq 0) {
            Write-Host "Generate one at: ${apiUrl}/settings/api-keys" -ForegroundColor Gray
            Write-Host "Format: agnt_ followed by 40 hex characters" -ForegroundColor Gray
            Write-Host ""
        }

        $apiKey = Read-Host "Enter your API key"

        if ($apiKey -match '^agnt_[a-f0-9]{40}$') {
            Write-Host "  ✓ API key validated" -ForegroundColor Green
            return $apiKey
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

if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command \`"cd '\$(PWD.Path)'; . { $serviceName = 'AdnoAgent'; $installDir = 'C:\\Program Files\\Adno Agent'; $nssmPath = \\\`"\\$installDir\\nssm.exe\\\`"; $agentPath = \\\`"\\$installDir\\adno-agent.exe\\\`"; $logDir = \\\`"\\$installDir\\logs\\\`"; if (!(Test-Path \\$installDir)) { New-Item -ItemType Directory -Path \\$installDir -Force | Out-Null }; if (!(Test-Path \\$logDir)) { New-Item -ItemType Directory -Path \\$logDir -Force | Out-Null }; Start-Transcript -Path \\\`"\\$logDir\\install-\\\$(Get-Date -Format 'yyyyMMdd-HHmmss').log\\\`" -Append; Write-Host 'Adno Agent Installer' -ForegroundColor Cyan; Write-Host ''; if (Test-Path \\$nssmPath) { Write-Host 'Stopping existing service...' -ForegroundColor Cyan; & \\$nssmPath stop \\$serviceName 2>\\$null; Start-Sleep -Seconds 5; \\$agentProcess = Get-Process -Name 'adno-agent' -ErrorAction SilentlyContinue; if (\\$agentProcess) { \\$agentProcess | Stop-Process -Force; Start-Sleep -Seconds 3 }; & \\$nssmPath remove \\$serviceName confirm 2>\\$null }; Write-Host 'Downloading agent binary...' -ForegroundColor Cyan; \\$tempBinary = \\\`"\\$env:TEMP\\adno-agent-\\\$(Get-Date -Format 'yyyyMMddHHmmss').exe\\\`"; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '${downloadUrl}' -OutFile \\$tempBinary -UseBasicParsing -ErrorAction Stop; Write-Host 'Verifying checksum...' -ForegroundColor Cyan; try { \\$checksumContent = (Invoke-WebRequest -Uri '${checksumUrl}' -UseBasicParsing).Content; \\$expectedHash = \\$checksumContent.Trim().Split()[0].ToLower(); \\$actualHash = (Get-FileHash \\$tempBinary -Algorithm SHA256).Hash.ToLower(); if (\\$actualHash -ne \\$expectedHash) { Remove-Item \\$tempBinary -Force; Write-Error 'Checksum verification failed!'; pause; exit 1 }; Write-Host '✓ Checksum verified' -ForegroundColor Green } catch { Write-Warning 'Could not verify checksum'; \\$continue = Read-Host 'Continue? (Y/N)'; if (\\$continue -ne 'Y') { Remove-Item \\$tempBinary -Force; exit 0 } }; Move-Item \\$tempBinary \\$agentPath -Force; if (!(Test-Path \\$nssmPath)) { Write-Host 'Downloading NSSM...' -ForegroundColor Cyan; \\$nssmZip = \\\`"\\$env:TEMP\\nssm.zip\\\`"; Invoke-WebRequest -Uri 'https://nssm.cc/release/nssm-2.24.zip' -OutFile \\$nssmZip -UseBasicParsing; \\$arch = if ([Environment]::Is64BitOperatingSystem) { 'win64' } else { 'win32' }; Expand-Archive -Path \\$nssmZip -DestinationPath \\\`"\\$env:TEMP\\nssm-extract\\\`" -Force; Copy-Item \\\`"\\$env:TEMP\\nssm-extract\\nssm-2.24\\$arch\\nssm.exe\\\`" \\$nssmPath -Force; Remove-Item \\$nssmZip -Force -ErrorAction SilentlyContinue; Remove-Item \\\`"\\$env:TEMP\\nssm-extract\\\`" -Recurse -Force -ErrorAction SilentlyContinue; Write-Host '✓ NSSM installed' -ForegroundColor Green }; Write-Host ''; Write-Host 'Agent downloaded successfully!' -ForegroundColor Green; Write-Host 'Now let\\'s configure it...' -ForegroundColor Cyan; Write-Host ''; \\$ApiKey = Read-Host 'Enter your API key'; if (\\$ApiKey -notmatch '^agnt_[a-f0-9]{40}\\\$') { Write-Error 'Invalid API key format'; pause; exit 1 }; Write-Host ''; Write-Host 'Configuring service...' -ForegroundColor Cyan; & \\$nssmPath install \\$serviceName \\$agentPath; & \\$nssmPath set \\$serviceName DisplayName 'Adno Agent'; & \\$nssmPath set \\$serviceName Description 'Background agent for Adno workspace tasks'; & \\$nssmPath set \\$serviceName Start SERVICE_AUTO_START; & \\$nssmPath set \\$serviceName AppEnvironmentExtra \\\`"ADNO_API_KEY=\\$ApiKey\\\`" \\\`"ADNO_API_URL=${apiUrl}\\\`"; & \\$nssmPath set \\$serviceName AppStdout \\\`"\\$logDir\\agent.log\\\`"; & \\$nssmPath set \\$serviceName AppStderr \\\`"\\$logDir\\agent-error.log\\\`"; & \\$nssmPath set \\$serviceName AppStdoutCreationDisposition 4; & \\$nssmPath set \\$serviceName AppStderrCreationDisposition 4; & \\$nssmPath set \\$serviceName AppExit Default Restart; & \\$nssmPath set \\$serviceName AppRestartDelay 5000; Write-Host '✓ Service configured' -ForegroundColor Green; Write-Host 'Starting service...' -ForegroundColor Cyan; & \\$nssmPath start \\$serviceName; Start-Sleep -Seconds 3; \\$service = Get-Service -Name \\$serviceName -ErrorAction SilentlyContinue; if (\\$service -and \\$service.Status -eq 'Running') { Write-Host ''; Write-Host '========================================' -ForegroundColor Green; Write-Host '  ✓ Installation Successful!' -ForegroundColor Green; Write-Host '========================================' -ForegroundColor Green; Write-Host ''; Write-Host 'Your agent is now running.' -ForegroundColor White; Write-Host 'Visit the Agents dashboard to verify status.' -ForegroundColor White } else { Write-Host ''; Write-Host '========================================' -ForegroundColor Red; Write-Host '  ✗ Installation Failed' -ForegroundColor Red; Write-Host '========================================' -ForegroundColor Red; Write-Host ''; Write-Host 'Service Status:' \\$service.Status -ForegroundColor Yellow }; Stop-Transcript; pause }\`"" -Verb RunAs
} else {
    # Create directories
    if (!(Test-Path $installDir)) {
        New-Item -ItemType Directory -Path $installDir -Force | Out-Null
    }
    if (!(Test-Path $logDir)) {
        New-Item -ItemType Directory -Path $logDir -Force | Out-Null
    }

    # Start logging
    $logFile = "$logDir\\install-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"
    Start-Transcript -Path $logFile -Append

    # Welcome
    Clear-Host
    Write-Host ""
    Write-Host "Adno Agent Installer v${version}" -ForegroundColor Cyan
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
    Write-Host ""
    Write-Host "This will install the workspace agent as a Windows service." -ForegroundColor White
    Write-Host "Estimated time: ~1 minute" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Press Enter to begin..." -ForegroundColor Gray -NoNewline
    Read-Host
    Write-Host ""

    # Stop existing service
    if (Test-Path $nssmPath) {
        Write-Host "Preparing installation..." -ForegroundColor Cyan
        & $nssmPath stop $serviceName 2>$null | Out-Null
        Start-Sleep -Seconds 5

        $agentProcess = Get-Process -Name "adno-agent" -ErrorAction SilentlyContinue
        if ($agentProcess) {
            $agentProcess | Stop-Process -Force
            Start-Sleep -Seconds 3
        }

        & $nssmPath remove $serviceName confirm 2>$null | Out-Null
        Write-Host "  ✓ Removed existing installation" -ForegroundColor Green
        Write-Host ""
    }

    # Download agent binary with progress
    Write-Host "Downloading agent binary..." -ForegroundColor Cyan
    $tempBinary = "$env:TEMP\\adno-agent-$(Get-Date -Format 'yyyyMMddHHmmss').exe"
    try {
        Download-WithRetry -Url "${downloadUrl}" -OutFile $tempBinary -Activity "Downloading agent binary"
        Write-Host "  ✓ Agent binary downloaded" -ForegroundColor Green
    } catch {
        Write-Host ""
        Write-Host "  ✗ Download failed: $_" -ForegroundColor Red
        pause
        exit 1
    }

    # Verify checksum
    Write-Host ""
    Write-Host "Verifying download integrity..." -ForegroundColor Cyan
    try {
        $checksumContent = (Invoke-WebRequest -Uri "${checksumUrl}" -UseBasicParsing).Content
        $expectedHash = $checksumContent.Trim().Split()[0].ToLower()
        $actualHash = (Get-FileHash $tempBinary -Algorithm SHA256).Hash.ToLower()

        if ($actualHash -ne $expectedHash) {
            Remove-Item $tempBinary -Force
            Write-Host "  ✗ Checksum verification failed" -ForegroundColor Red
            pause
            exit 1
        }

        Write-Host "  ✓ SHA256 checksum verified" -ForegroundColor Green
    } catch {
        Write-Host "  ⚠ Could not verify checksum" -ForegroundColor Yellow
        $continue = Read-Host "    Continue anyway? (Y/N)"
        if ($continue -ne 'Y') {
            Remove-Item $tempBinary -Force
            exit 0
        }
    }

    # Move verified binary to install location
    Move-Item $tempBinary $agentPath -Force

    # Download NSSM if not present
    if (!(Test-Path $nssmPath)) {
        Write-Host ""
        Write-Host "Downloading service wrapper..." -ForegroundColor Cyan
        $nssmZip = "$env:TEMP\\nssm.zip"
        try {
            Download-WithRetry -Url "https://nssm.cc/release/nssm-2.24.zip" -OutFile $nssmZip -Activity "Downloading NSSM"

            $arch = if ([Environment]::Is64BitOperatingSystem) { "win64" } else { "win32" }
            Expand-Archive -Path $nssmZip -DestinationPath "$env:TEMP\\nssm-extract" -Force
            Copy-Item "$env:TEMP\\nssm-extract\\nssm-2.24\\$arch\\nssm.exe" $nssmPath -Force

            Remove-Item $nssmZip -Force -ErrorAction SilentlyContinue
            Remove-Item "$env:TEMP\\nssm-extract" -Recurse -Force -ErrorAction SilentlyContinue

            Write-Host "  ✓ Service wrapper installed" -ForegroundColor Green
        } catch {
            Write-Host ""
            Write-Host "  ✗ Failed to download service wrapper: $_" -ForegroundColor Red
            pause
            exit 1
        }
    }

    # Prompt for API key with validation
    Write-Host ""
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
    Write-Host "Configuration" -ForegroundColor Cyan
    Write-Host "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━" -ForegroundColor DarkGray
    $ApiKey = Get-ValidatedApiKey

    # Configure service
    Write-Host ""
    Write-Host "Installing service..." -ForegroundColor Cyan
    & $nssmPath install $serviceName $agentPath 2>&1 | Out-Null
    & $nssmPath set $serviceName DisplayName "Adno Agent" 2>&1 | Out-Null
    & $nssmPath set $serviceName Description "Background agent for Adno workspace tasks" 2>&1 | Out-Null
    & $nssmPath set $serviceName Start SERVICE_AUTO_START 2>&1 | Out-Null
    & $nssmPath set $serviceName AppEnvironmentExtra "ADNO_API_KEY=$ApiKey" "ADNO_API_URL=${apiUrl}" 2>&1 | Out-Null
    & $nssmPath set $serviceName AppStdout "$logDir\\agent.log" 2>&1 | Out-Null
    & $nssmPath set $serviceName AppStderr "$logDir\\agent-error.log" 2>&1 | Out-Null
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
        Write-Host "  → Open: ${apiUrl}/settings/agents" -ForegroundColor Gray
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
        Write-Host "Check logs: $logDir\\agent-error.log" -ForegroundColor Yellow
    }

    Write-Host ""
    Stop-Transcript
    pause
}`

  // Manual installation command
  const manualCommand = `# Download the agent
Invoke-WebRequest -Uri "${downloadUrl}" -OutFile "adno-agent.exe"

# Prompt for API key and create configuration
$ApiKey = Read-Host "Enter your API key"
@"
ADNO_API_KEY=$ApiKey
ADNO_API_URL=${apiUrl}
"@ | Out-File -FilePath .env -Encoding UTF8

# Install as Windows service
New-Service -Name "AdnoAgent" \`
  -BinaryPathName "$PWD\\adno-agent.exe" \`
  -DisplayName "Adno Agent" \`
  -Description "Adno background processing agent" \`
  -StartupType Automatic

# Start the service
Start-Service -Name "AdnoAgent"`

  return (
    <div className="space-y-6">
      {/* Installation Instructions */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-medium text-neutral-900">Install Agent</h2>
          <p className="text-sm text-neutral-600 mt-1">
            You'll need an API key.{' '}
            <Link href="/settings/api-keys" className="underline hover:text-neutral-900">
              Generate one
            </Link>
            {' '}if you don't have one yet.
          </p>
        </div>

        {/* Primary Installation Command */}
        <div className="bg-neutral-900 rounded-lg overflow-hidden shadow-sm">
          <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 border-b border-neutral-700">
            <div className="flex items-center gap-2">
              <Terminal className="h-4 w-4 text-neutral-400" />
              <span className="text-sm font-medium text-neutral-300">PowerShell</span>
            </div>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 px-3 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-700"
              onClick={() => handleCopyCommand(installCommand, 'install')}
            >
              {copiedCommand === 'install' ? (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  <span className="text-sm">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 mr-2" />
                  <span className="text-sm">Copy</span>
                </>
              )}
            </Button>
          </div>
          <pre className="p-4 text-sm text-neutral-100 overflow-x-auto">
            <code>{installCommand}</code>
          </pre>
        </div>

        {/* Advanced Installation (Collapsible) */}
        <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
          <CollapsibleTrigger asChild>
            <button
              className="flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
            >
              {showAdvanced ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
              <span>Advanced Installation Options</span>
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-4">
            <div className="border border-neutral-200 rounded-lg p-6 space-y-6 bg-neutral-50">
              {/* Option 1: Inline PowerShell script */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-neutral-900">
                  Option 1: Self-contained PowerShell script
                </h3>
                <p className="text-xs text-neutral-600">
                  Complete installation script (no external files required)
                </p>
                <div className="bg-neutral-900 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 border-b border-neutral-700">
                    <span className="text-xs font-medium text-neutral-300">PowerShell</span>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-neutral-400 hover:text-neutral-100 hover:bg-neutral-700"
                      onClick={() => handleCopyCommand(advancedInstallCommand, 'advanced')}
                    >
                      {copiedCommand === 'advanced' ? (
                        <CheckCircle className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                  <pre className="p-4 text-xs text-neutral-100 overflow-x-auto max-h-96 overflow-y-auto">
                    <code>{advancedInstallCommand}</code>
                  </pre>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-neutral-300" />

              {/* Option 2: Manual download and configuration */}
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-neutral-900">
                  Option 2: Manual download and configuration
                </h3>
                <div className="space-y-2 text-sm text-neutral-700">
                  <p>
                    1. Download:{' '}
                    <a
                      href={downloadUrl}
                      className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      adno-agent.exe
                      <Download className="h-3.5 w-3.5" />
                    </a>
                  </p>
                  <p>
                    2. Verify checksum:{' '}
                    <a
                      href={checksumUrl}
                      className="text-blue-600 hover:underline"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {checksumUrl.split('/').pop()}
                    </a>
                  </p>
                  <p>3. Run PowerShell installation (will prompt for API key):</p>
                  <div className="relative mt-2">
                    <pre className="bg-white border border-neutral-300 rounded-lg p-4 text-xs font-mono overflow-x-auto">
                      <code>{manualCommand}</code>
                    </pre>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="absolute top-2 right-2 h-7 px-2"
                      onClick={() => handleCopyCommand(manualCommand, 'manual')}
                    >
                      {copiedCommand === 'manual' ? (
                        <CheckCircle className="h-3.5 w-3.5" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </CollapsibleContent>
        </Collapsible>

        {/* Next Steps Section */}
        <div className="border rounded-lg p-6 bg-blue-50 border-blue-200">
          <h3 className="text-sm font-medium text-blue-900 mb-2">
            What happens next?
          </h3>
          <div className="space-y-3 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>
                The installation script will download the agent, configure it with your API key,
                and install it as a Windows service using NSSM.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>
                Once installed, the agent will automatically start and send a heartbeat within 30 seconds.
              </p>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <p>
                Return to the Agents dashboard to verify your agent appears online.
              </p>
            </div>
            <Button
              asChild
              variant="default"
              size="sm"
              className="mt-4"
            >
              <Link href="/settings/agents">
                Go to Agents Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
