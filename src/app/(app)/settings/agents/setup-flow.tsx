'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/collapsible'
import { ChevronDown, ChevronUp, Download } from 'lucide-react'
import { CodeBlock } from './_components/code-block'
import { InfoBox } from '@/components/info-box'
import { ApiKeyGenerator } from './_components/api-key-generator'
import { SettingsCard } from '@/app/(app)/settings/_components/settings-card'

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
      <SettingsCard
        title="1. Generate an API Key"
        description={existingKeyPrefix
          ? `You have an existing key (${existingKeyPrefix}...). Generate a new one if needed.`
          : 'Create a key to authenticate the agent with your workspace.'}
      >
        <div className="flex items-center justify-end py-4">
          <ApiKeyGenerator
            workspaceId={workspaceId}
            variant="dialog"
            buttonLabel="Generate Key"
            defaultName="Agent key"
            hideExpirationField
            onKeyGenerated={(key) => setGeneratedKey(key.apiKey)}
          />
        </div>
      </SettingsCard>

      {/* Step 2: Install Agent */}
      <SettingsCard
        title="2. Run the install command"
        description="Run this command in PowerShell (as Administrator) on your server."
      >
        <div className="py-4 space-y-4">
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
            <InfoBox variant="muted" showIcon>
              Generate an API key above, then run the command. The key will be automatically inserted.
            </InfoBox>
          )}

          {/* Advanced Installation (Collapsible) */}
          <Collapsible open={showAdvanced} onOpenChange={setShowAdvanced}>
            <CollapsibleTrigger asChild>
              <button className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
                {showAdvanced ? (
                  <ChevronUp className="h-4 w-4" />
                ) : (
                  <ChevronDown className="h-4 w-4" />
                )}
                <span>Manual installation options</span>
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-4">
              <div className="border border-border/50 rounded-lg p-4 space-y-4 bg-muted/30">
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p>
                    1. Download:{' '}
                    <a
                      href={downloadUrl}
                      className="text-primary hover:underline inline-flex items-center gap-1"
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
                      className="text-primary hover:underline"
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
        </div>
      </SettingsCard>

      {/* Step 3: Verify */}
      <SettingsCard
        title="3. Verify connection"
        description="Once the agent starts, the Dashboard will update automatically within 30 seconds."
      >
        <div className="py-4">
          <Link
            href="/settings/agents/dashboard"
            className="text-sm text-primary hover:underline"
          >
            Go to Dashboard
          </Link>
        </div>
      </SettingsCard>
    </div>
  )
}
