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
  AlertCircle,
  ExternalLink,
} from 'lucide-react'

interface SetupFlowProps {
  apiUrl: string
  version: string
  downloadUrl: string
  checksumUrl: string
  existingApiKey?: string | null
  hasExistingKey?: boolean
  keyPrefix?: string | null
  showKeyRotationNotice?: boolean
  workspaceId?: string
}

export function SetupFlow({
  apiUrl,
  version,
  downloadUrl,
  checksumUrl,
  existingApiKey,
  hasExistingKey = false,
  keyPrefix,
  showKeyRotationNotice = false,
  workspaceId,
}: SetupFlowProps) {
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  const handleCopyCommand = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCommand(type)
    setTimeout(() => setCopiedCommand(null), 2000)
  }

  // Use the provided API key or show placeholder
  const apiKeyPlaceholder = existingApiKey || 'YOUR_API_KEY'
  const showApiKeyNotice = !existingApiKey && !hasExistingKey

  // Simple one-line install command using install.ps1
  const installCommand = `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiKey "${apiKeyPlaceholder}" -ApiUrl "${apiUrl}"`

  // Advanced self-elevating installer
  const advancedInstallCommand = `# Adno Agent Installer
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command \`"Write-Host 'Downloading agent...' -ForegroundColor Cyan; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; try { iwr -Uri '${downloadUrl}' -OutFile '$env:TEMP\\adno-agent.exe' -UseBasicParsing -ErrorAction Stop } catch { Write-Host 'Download failed (check network/URL)' -ForegroundColor Red; pause; exit }; if (!(Test-Path '$env:TEMP\\adno-agent.exe')) { Write-Host 'Download failed (file not found)' -ForegroundColor Red; pause; exit }; Write-Host 'Configuring...' -ForegroundColor Cyan; try { [Environment]::SetEnvironmentVariable('ADNO_API_KEY','${apiKeyPlaceholder}','Machine'); [Environment]::SetEnvironmentVariable('ADNO_API_URL','${apiUrl}','Machine') } catch { Write-Host 'Failed to set environment variables (check permissions)' -ForegroundColor Red; pause; exit }; sc.exe delete AdnoAgent 2>\\$null; try { sc.exe create AdnoAgent binPath=\\\`"$env:TEMP\\adno-agent.exe\\\`" DisplayName='Adno Agent' start=auto; if (\\$LASTEXITCODE -ne 0) { throw 'Service creation failed' } } catch { Write-Host 'Failed to create service' -ForegroundColor Red; pause; exit }; try { Start-Service AdnoAgent -ErrorAction Stop } catch { Write-Host 'Failed to start service (check binary path)' -ForegroundColor Red; pause; exit }; Write-Host '✓ Installed and started!' -ForegroundColor Green; pause\`"" -Verb RunAs
} else {
    Write-Host "Downloading agent..." -ForegroundColor Cyan
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    try {
        iwr -Uri '${downloadUrl}' -OutFile "$env:TEMP\\adno-agent.exe" -UseBasicParsing -ErrorAction Stop
    } catch {
        Write-Host "Download failed: $_" -ForegroundColor Red
        Write-Host "URL: ${downloadUrl}" -ForegroundColor Yellow
        exit
    }
    if (!(Test-Path "$env:TEMP\\adno-agent.exe")) {
        Write-Host "Download failed: File not found at $env:TEMP\\adno-agent.exe" -ForegroundColor Red
        exit
    }
    Write-Host "Configuring..." -ForegroundColor Cyan
    try {
        [Environment]::SetEnvironmentVariable('ADNO_API_KEY','${apiKeyPlaceholder}','Machine')
        [Environment]::SetEnvironmentVariable('ADNO_API_URL','${apiUrl}','Machine')
    } catch {
        Write-Host "Failed to set environment variables: $_" -ForegroundColor Red
        exit
    }
    sc.exe delete AdnoAgent 2>$null
    sc.exe create AdnoAgent binPath="\`"$env:TEMP\\adno-agent.exe\`"" DisplayName="Adno Agent" start=auto
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Failed to create service (exit code: $LASTEXITCODE)" -ForegroundColor Red
        exit
    }
    try {
        Start-Service AdnoAgent -ErrorAction Stop
        Write-Host "✓ Installed and started!" -ForegroundColor Green
    } catch {
        Write-Host "Failed to start service: $_" -ForegroundColor Red
        Write-Host "The service was created but could not start. Check the binary path." -ForegroundColor Yellow
    }
}`

  // Manual installation command
  const manualCommand = `# Download the agent
Invoke-WebRequest -Uri "${downloadUrl}" -OutFile "adno-agent.exe"

# Create configuration
@"
ADNO_API_KEY=${apiKeyPlaceholder}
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
      {/* API Key Notice */}
      {showApiKeyNotice ? (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-5">
          <div className="flex gap-3">
            <AlertCircle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-amber-900">
                Generate an API Key First
              </h3>
              <p className="text-sm text-amber-800 mt-1">
                Before installing the agent, you need to generate an API key for authentication.
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3 gap-2">
                <Link href="/settings/api-keys">
                  Go to API Keys
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      ) : existingApiKey ? (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <span className="text-sm font-medium text-green-900">
              API key ready
            </span>
          </div>
          <p className="text-sm text-green-700 mt-2">
            Use the installation commands below with your new API key.
          </p>
        </div>
      ) : (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            <span className="text-sm font-medium text-blue-900">
              API key exists ({keyPrefix}...)
            </span>
          </div>
          <p className="text-sm text-blue-700 mt-2">
            Replace <code className="bg-blue-100 px-1.5 py-0.5 rounded">YOUR_API_KEY</code> in the commands below with your actual API key from the{' '}
            <Link href="/settings/api-keys" className="underline hover:text-blue-900">
              API Keys tab
            </Link>
            .
          </p>
        </div>
      )}

      {/* Installation Instructions */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-medium text-neutral-900">Install Agent</h2>
          <p className="text-sm text-neutral-600 mt-1">
            Copy and paste this command into PowerShell (downloads install.ps1 and runs automatically)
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
                  <p>3. Set environment variables (Machine-level):</p>
                  <div className="ml-4 space-y-1">
                    <p className="font-mono text-xs">
                      <code className="bg-neutral-200 px-1.5 py-0.5 rounded">ADNO_API_KEY</code> = {apiKeyPlaceholder}
                    </p>
                    <p className="font-mono text-xs">
                      <code className="bg-neutral-200 px-1.5 py-0.5 rounded">ADNO_API_URL</code> = {apiUrl}
                    </p>
                  </div>
                  <p>4. Install as Windows service using PowerShell:</p>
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
      </div>
    </div>
  )
}
