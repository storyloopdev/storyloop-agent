'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/collapsible'
import {
  CheckCircle,
  Copy,
  Key,
  Loader2,
  ChevronDown,
  ChevronUp,
  Download,
  Terminal,
  RotateCw
} from 'lucide-react'
import { registerAgentAction, rotateAgentKeyAction } from './actions'

interface SetupFlowProps {
  apiUrl: string
  version: string
  downloadUrl: string
  checksumUrl: string
  existingApiKey?: string | null
  showKeyRotationNotice?: boolean
  hasExistingKey?: boolean
  keyPrefix?: string | null
  workspaceId: string
}

export function SetupFlow({
  apiUrl,
  version,
  downloadUrl,
  checksumUrl,
  existingApiKey,
  showKeyRotationNotice,
  hasExistingKey = false,
  keyPrefix,
  workspaceId
}: SetupFlowProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [generatedApiKey, setGeneratedApiKey] = useState<string | null>(existingApiKey || null)
  const [copiedCommand, setCopiedCommand] = useState<string | null>(null)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // If we have an existing key from server state, show that it's already generated
  const showKeyAlreadyGenerated = hasExistingKey && !generatedApiKey

  // Determine if we should show the API key generation step
  const showApiKeyStep = !showKeyRotationNotice

  const handleGenerateKey = async () => {
    startTransition(async () => {
      const result = await registerAgentAction({})

      if (result?.data) {
        setGeneratedApiKey(result.data.api_key)
      } else if (result?.serverError) {
        alert(`Failed to generate API key: ${result.serverError}`)
      }
    })
  }

  const handleRotateKey = async () => {
    startTransition(async () => {
      const result = await rotateAgentKeyAction({ workspaceId })

      if (result?.data) {
        setGeneratedApiKey(result.data.apiKey)
      } else if (result?.serverError) {
        alert(`Failed to rotate API key: ${result.serverError}`)
      }
    })
  }

  const handleCopyCommand = (text: string, type: string) => {
    navigator.clipboard.writeText(text)
    setCopiedCommand(type)
    setTimeout(() => setCopiedCommand(null), 2000)
  }

  // Simple one-line install command using install.ps1
  const installCommand = generatedApiKey
    ? `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiKey "${generatedApiKey}" -ApiUrl "${apiUrl}"`
    : `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiKey "ROTATE_KEY_FIRST" -ApiUrl "${apiUrl}"`

  // Advanced self-elevating installer (for those who want to see what it does)
  const advancedInstallCommand = generatedApiKey
    ? `# Adno Agent Installer
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command \`"Write-Host 'Downloading agent...' -ForegroundColor Cyan; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; try { iwr -Uri '${downloadUrl}' -OutFile '$env:TEMP\\adno-agent.exe' -UseBasicParsing -ErrorAction Stop } catch { Write-Host 'Download failed (check network/URL)' -ForegroundColor Red; pause; exit }; if (!(Test-Path '$env:TEMP\\adno-agent.exe')) { Write-Host 'Download failed (file not found)' -ForegroundColor Red; pause; exit }; Write-Host 'Configuring...' -ForegroundColor Cyan; try { [Environment]::SetEnvironmentVariable('ADNO_API_KEY','${generatedApiKey}','Machine'); [Environment]::SetEnvironmentVariable('ADNO_API_URL','${apiUrl}','Machine') } catch { Write-Host 'Failed to set environment variables (check permissions)' -ForegroundColor Red; pause; exit }; sc.exe delete AdnoAgent 2>\\$null; try { sc.exe create AdnoAgent binPath=\\\`"$env:TEMP\\adno-agent.exe\\\`" DisplayName='Adno Agent' start=auto; if (\\$LASTEXITCODE -ne 0) { throw 'Service creation failed' } } catch { Write-Host 'Failed to create service' -ForegroundColor Red; pause; exit }; try { Start-Service AdnoAgent -ErrorAction Stop } catch { Write-Host 'Failed to start service (check binary path)' -ForegroundColor Red; pause; exit }; Write-Host '✓ Installed and started!' -ForegroundColor Green; pause\`"" -Verb RunAs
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
        [Environment]::SetEnvironmentVariable('ADNO_API_KEY','${generatedApiKey}','Machine')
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
    : `# Adno Agent Installer
if (-not ([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) {
    Start-Process powershell -ArgumentList "-NoProfile -ExecutionPolicy Bypass -Command \`"Write-Host 'Downloading agent...' -ForegroundColor Cyan; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; try { iwr -Uri '${downloadUrl}' -OutFile '$env:TEMP\\adno-agent.exe' -UseBasicParsing -ErrorAction Stop } catch { Write-Host 'Download failed (check network/URL)' -ForegroundColor Red; pause; exit }; if (!(Test-Path '$env:TEMP\\adno-agent.exe')) { Write-Host 'Download failed (file not found)' -ForegroundColor Red; pause; exit }; Write-Host 'Configuring...' -ForegroundColor Cyan; try { [Environment]::SetEnvironmentVariable('ADNO_API_KEY','ROTATE_KEY_FIRST','Machine'); [Environment]::SetEnvironmentVariable('ADNO_API_URL','${apiUrl}','Machine') } catch { Write-Host 'Failed to set environment variables (check permissions)' -ForegroundColor Red; pause; exit }; sc.exe delete AdnoAgent 2>\\$null; try { sc.exe create AdnoAgent binPath=\\\`"$env:TEMP\\adno-agent.exe\\\`" DisplayName='Adno Agent' start=auto; if (\\$LASTEXITCODE -ne 0) { throw 'Service creation failed' } } catch { Write-Host 'Failed to create service' -ForegroundColor Red; pause; exit }; try { Start-Service AdnoAgent -ErrorAction Stop } catch { Write-Host 'Failed to start service (check binary path)' -ForegroundColor Red; pause; exit }; Write-Host '✓ Installed! (Rotate API key)' -ForegroundColor Yellow; pause\`"" -Verb RunAs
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
        [Environment]::SetEnvironmentVariable('ADNO_API_KEY','ROTATE_KEY_FIRST','Machine')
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
        Write-Host "✓ Installed! (Rotate API key)" -ForegroundColor Yellow
    } catch {
        Write-Host "Failed to start service: $_" -ForegroundColor Red
        Write-Host "The service was created but could not start. Check the binary path." -ForegroundColor Yellow
    }
}`

  // Manual installation command (for advanced users)
  const apiKeyForManual = generatedApiKey || 'ROTATE_KEY_FIRST'
  const manualCommand = apiKeyForManual
    ? `# Download the agent
Invoke-WebRequest -Uri "${downloadUrl}" -OutFile "adno-agent.exe"

# Create configuration
@"
ADNO_API_KEY=${apiKeyForManual}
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
    : ''

  return (
    <div className="space-y-8">
      {/* API Key Generation Step */}
      {showApiKeyStep && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-medium text-neutral-900">Generate API Key</h2>
            <p className="text-sm text-neutral-600 mt-1">
              Create a secure API key for your agent to authenticate with the server
            </p>
          </div>

          {showKeyAlreadyGenerated ? (
            // Show that key was already generated (after refresh)
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-green-900">
                  API key generated ({keyPrefix || 'agnt_****'}...)
                </span>
              </div>
              <p className="text-sm text-green-700 mt-2">
                Your API key was created. Use the installation command below.
              </p>
            </div>
          ) : !generatedApiKey ? (
            <Button
              onClick={handleGenerateKey}
              disabled={isPending}
              size="lg"
            >
              {isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Key className="mr-2 h-4 w-4" />
                  Generate API Key
                </>
              )}
            </Button>
          ) : (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-green-900">API key generated</span>
              </div>
              <p className="text-sm text-green-700 mt-2">
                Your API key has been created. Use the installation command below.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Install Agent Step */}
      {(generatedApiKey || showKeyRotationNotice || showKeyAlreadyGenerated) && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-medium text-neutral-900">Install Agent</h2>
            <p className="text-sm text-neutral-600 mt-1">
              Copy and paste this command into PowerShell (downloads install.ps1 and runs automatically)
            </p>
          </div>

          {/* Warning when no API key is available */}
          {!generatedApiKey && showKeyRotationNotice && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <p className="text-sm text-amber-900 mb-3">
                <strong>To install on additional machines:</strong> Generate a new API key for this installation.
              </p>
              <Button
                onClick={handleRotateKey}
                disabled={isPending}
                size="sm"
                className="gap-2"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCw className="h-4 w-4" />
                )}
                {isPending ? 'Rotating...' : 'Rotate API Key'}
              </Button>
            </div>
          )}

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
                {/* Option 1: Inline PowerShell script (no external file) */}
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

                {/* Option 2: Download and configure manually */}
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
                        <code className="bg-neutral-200 px-1.5 py-0.5 rounded">ADNO_API_KEY</code> = {generatedApiKey || 'ROTATE_KEY_FIRST'}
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
      )}

      {/* Verify Connection (show when key generated or already exists, and not coming from rotation flow) */}
      {(generatedApiKey || showKeyAlreadyGenerated) && !showKeyRotationNotice && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-5 flex gap-4">
          <Loader2 className="h-6 w-6 text-blue-600 animate-spin flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-base font-medium text-blue-900">
              Waiting for agent connection...
            </p>
            <p className="text-sm text-blue-700 mt-1">
              Run the installation command above to connect your agent
            </p>
            <p className="text-sm text-blue-600 mt-2">
              Checking in real-time via WebSocket
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
