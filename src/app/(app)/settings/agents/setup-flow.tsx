'use client'

import { useState } from 'react'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/collapsible'
import { Card, CardContent } from '@/components/card'
import { ChevronDown, ChevronUp, Download, Key } from 'lucide-react'
import { CodeBlock } from '@/components/code-block'
import { InfoBox } from '@/components/info-box'
import { ApiKeyGenerator } from '@/components/api-key-generator'
import { StepHeader } from '@/components/step-header'

interface SetupFlowProps {
  apiUrl: string
  version: string
  downloadUrl: string
  checksumUrl: string
  workspaceId: string
  /** If an API key already exists, show it */
  existingKeyPrefix?: string | null
}

export function SetupFlow({
  apiUrl,
  downloadUrl,
  checksumUrl,
  workspaceId,
  existingKeyPrefix,
}: SetupFlowProps) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [generatedKey, setGeneratedKey] = useState<string | null>(null)

  // The API key to use in commands
  const apiKeyForCommands = generatedKey || '<YOUR_API_KEY>'
  const hasApiKey = !!generatedKey

  // Install command with API key pre-populated if available
  const installCommand = hasApiKey
    ? `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiUrl "${apiUrl}" -ApiKey "${apiKeyForCommands}"`
    : `iwr -useb https://raw.githubusercontent.com/r-wa/adno-agent/main/install.ps1 -OutFile install.ps1; .\\install.ps1 -ApiUrl "${apiUrl}"`

  // Manual install command
  const manualCommand = `# Download the agent
Invoke-WebRequest -Uri "${downloadUrl}" -OutFile "storyloop-agent.exe"

# Create .env configuration
@"
STORYLOOP_API_KEY=${apiKeyForCommands}
STORYLOOP_API_URL=${apiUrl}
"@ | Out-File -FilePath .env -Encoding UTF8

# Install as Windows service
New-Service -Name "StoryloopAgent" \`
  -BinaryPathName "$PWD\\storyloop-agent.exe" \`
  -DisplayName "Storyloop Agent" \`
  -Description "Storyloop background processing agent" \`
  -StartupType Automatic

# Start the service
Start-Service -Name "StoryloopAgent"`

  return (
    <div className="space-y-6">
      {/* Step 1: Generate API Key */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-start justify-between gap-4">
            <StepHeader
              step={1}
              title="Generate an API Key"
              description={existingKeyPrefix
                ? `You have an existing key (${existingKeyPrefix}...). Generate a new one if needed.`
                : 'Create a key to authenticate the agent with your workspace.'}
            />
            <ApiKeyGenerator
              workspaceId={workspaceId}
              variant="dialog"
              buttonLabel="Generate Key"
              defaultName="Agent key"
              hideExpirationField
              onKeyGenerated={(key) => setGeneratedKey(key.apiKey)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Install Agent */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <StepHeader
            step={2}
            title="Run the install command"
            description="Run this command in PowerShell (as Administrator) on your server:"
          />

          {hasApiKey && (
            <InfoBox variant="success" showIcon>
              API key pre-populated in the command below
            </InfoBox>
          )}

          <CodeBlock
            code={installCommand}
            title="PowerShell"
            variant="dark"
          />

          {!hasApiKey && (
            <InfoBox variant="muted">
              <Key className="h-4 w-4 inline mr-2" />
              Replace <code className="font-mono text-xs">&lt;YOUR_API_KEY&gt;</code> with your generated key, or generate one above.
            </InfoBox>
          )}

          {/* Advanced Installation (Collapsible) */}
          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <button className="flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 transition-colors">
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                <span>Manual installation options</span>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="border border-neutral-200 rounded-lg p-4 space-y-4 bg-neutral-50">
                <div className="space-y-2 text-sm text-neutral-700">
                  <p>
                    1. Download:{' '}
                    <a
                      href={downloadUrl}
                      className="text-blue-600 hover:underline inline-flex items-center gap-1"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      storyloop-agent.exe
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
                  <p>3. Run PowerShell installation:</p>
                </div>
                <CodeBlock
                  code={manualCommand}
                  variant="light"
                  size="compact"
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </CardContent>
      </Card>

      {/* Step 3: Verify */}
      <Card>
        <CardContent className="pt-6">
          <StepHeader
            step={3}
            title="Verify connection"
            description="Return to the Agents page. Once the agent starts, it will appear automatically within 30 seconds."
          />
        </CardContent>
      </Card>
    </div>
  )
}
