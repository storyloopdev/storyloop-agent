'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { CheckCircle, Copy, Loader2, Terminal, AlertCircle, ExternalLink } from 'lucide-react'
import { registerAgentAction } from './actions'

interface AddAgentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type InstallMethod = 'docker' | 'shell' | 'powershell' | 'manual'

export default function AddAgentDialog({ open, onOpenChange }: AddAgentDialogProps) {
  const router = useRouter()
  const [step, setStep] = useState<'name' | 'install' | 'complete'>('name')
  const [agentName, setAgentName] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [keyPrefix, setKeyPrefix] = useState('')
  const [installMethod, setInstallMethod] = useState<InstallMethod>('manual')
  const [installCommands, setInstallCommands] = useState<Record<string, string>>({})
  const [copiedField, setCopiedField] = useState<string | null>(null)

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const result = await registerAgentAction({
        name: agentName || undefined,
      })

      if (result?.data) {
        setApiKey(result.data.api_key)
        setKeyPrefix(result.data.key_prefix)
        setInstallCommands(result.data.installation)
        setStep('install')
      } else if (result?.serverError) {
        alert(`Failed to register agent: ${result.serverError}`)
      }
    } catch (error) {
      console.error('Error registering agent:', error)
      alert('Failed to register agent')
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async (text: string, field: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField(null), 2000)
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const handleComplete = () => {
    setStep('complete')
    setTimeout(() => {
      onOpenChange(false)
      router.refresh()
      // Reset state
      setStep('name')
      setAgentName('')
      setApiKey('')
      setKeyPrefix('')
      setInstallCommands({})
    }, 3000)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {step === 'name' && (
          <>
            <DialogHeader>
              <DialogTitle>Add Workspace Agent</DialogTitle>
              <DialogDescription>
                Create an API key for your agent. The agent runs in your infrastructure and polls this backend for tasks.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Development Setup</AlertTitle>
                <AlertDescription className="text-xs">
                  Agent binaries are not yet published. You'll need to build and run the agent manually from the <code>agent/</code> directory.
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <Label htmlFor="name">Agent Name (optional)</Label>
                <Input
                  id="name"
                  placeholder="e.g., Production Agent, Dev Agent"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !isGenerating) {
                      handleGenerate()
                    }
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  A friendly name to identify this agent in the dashboard
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleGenerate} disabled={isGenerating}>
                {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Generate API Key
              </Button>
            </DialogFooter>
          </>
        )}

        {step === 'install' && (
          <>
            <DialogHeader>
              <DialogTitle>Agent Setup Instructions</DialogTitle>
              <DialogDescription>
                Save your API key securely and follow the setup instructions below.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {/* API Key Section */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">1. Save Your API Key</Label>
                <Alert className="border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950">
                  <Terminal className="h-4 w-4" />
                  <AlertTitle className="text-amber-900 dark:text-amber-100">
                    API Key Generated
                  </AlertTitle>
                  <AlertDescription className="space-y-2">
                    <div className="flex items-center gap-2">
                      <code className="relative flex-1 rounded bg-amber-100 dark:bg-amber-900 px-3 py-2 font-mono text-sm">
                        {apiKey}
                      </code>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copyToClipboard(apiKey, 'apikey')}
                        className="shrink-0"
                      >
                        {copiedField === 'apikey' ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                      ⚠️ Store this key securely. It will not be shown again.
                    </p>
                  </AlertDescription>
                </Alert>
              </div>

              {/* Installation Method */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">2. Choose Installation Method</Label>

                <Tabs value={installMethod} onValueChange={(v) => setInstallMethod(v as InstallMethod)}>
                  <TabsList className="grid w-full grid-cols-4">
                    <TabsTrigger value="manual">Manual</TabsTrigger>
                    <TabsTrigger value="docker">Docker</TabsTrigger>
                    <TabsTrigger value="shell">Linux/Mac</TabsTrigger>
                    <TabsTrigger value="powershell">Windows</TabsTrigger>
                  </TabsList>

                  <TabsContent value="manual" className="space-y-3 mt-4">
                    <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Complete Setup Guide</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(installCommands.manual, 'manual')}
                        >
                          {copiedField === 'manual' ? (
                            <CheckCircle className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy All
                        </Button>
                      </div>
                      <pre className="overflow-x-auto text-xs leading-relaxed bg-background rounded p-3 border">
                        <code>{installCommands.manual}</code>
                      </pre>
                    </div>
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        <strong>Required:</strong> Azure DevOps PAT token and Azure OpenAI API key must be configured in the .env file.
                      </AlertDescription>
                    </Alert>
                  </TabsContent>

                  <TabsContent value="docker" className="space-y-3 mt-4">
                    <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Docker Build & Run</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(installCommands.docker, 'docker')}
                        >
                          {copiedField === 'docker' ? (
                            <CheckCircle className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy
                        </Button>
                      </div>
                      <pre className="overflow-x-auto text-xs leading-relaxed bg-background rounded p-3 border">
                        <code>{installCommands.docker}</code>
                      </pre>
                    </div>
                  </TabsContent>

                  <TabsContent value="shell" className="space-y-3 mt-4">
                    <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Linux/Mac Setup</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(installCommands.shell, 'shell')}
                        >
                          {copiedField === 'shell' ? (
                            <CheckCircle className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy
                        </Button>
                      </div>
                      <pre className="overflow-x-auto text-xs leading-relaxed bg-background rounded p-3 border">
                        <code>{installCommands.shell}</code>
                      </pre>
                    </div>
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        Pre-built installers coming soon. For now, use the Manual tab for complete setup instructions.
                      </AlertDescription>
                    </Alert>
                  </TabsContent>

                  <TabsContent value="powershell" className="space-y-3 mt-4">
                    <div className="rounded-lg border bg-muted/50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">Windows Setup</p>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(installCommands.powershell, 'powershell')}
                        >
                          {copiedField === 'powershell' ? (
                            <CheckCircle className="mr-2 h-4 w-4" />
                          ) : (
                            <Copy className="mr-2 h-4 w-4" />
                          )}
                          Copy
                        </Button>
                      </div>
                      <pre className="overflow-x-auto text-xs leading-relaxed bg-background rounded p-3 border">
                        <code>{installCommands.powershell}</code>
                      </pre>
                    </div>
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        Pre-built installers coming soon. For now, use the Manual tab for complete setup instructions.
                      </AlertDescription>
                    </Alert>
                  </TabsContent>
                </Tabs>
              </div>

              {/* Documentation Link */}
              <Alert>
                <Terminal className="h-4 w-4" />
                <AlertTitle>Need Help?</AlertTitle>
                <AlertDescription className="flex items-center gap-2">
                  <span className="text-xs">See the complete deployment guide in</span>
                  <code className="text-xs bg-muted px-2 py-1 rounded">AGENT_DEPLOYMENT.md</code>
                </AlertDescription>
              </Alert>
            </div>

            <DialogFooter className="flex items-center justify-between">
              <Button
                variant="link"
                size="sm"
                onClick={() => setStep('name')}
                className="text-muted-foreground"
              >
                ← Back
              </Button>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Close
                </Button>
                <Button onClick={handleComplete}>
                  I've Started the Agent
                </Button>
              </div>
            </DialogFooter>
          </>
        )}

        {step === 'complete' && (
          <>
            <DialogHeader>
              <DialogTitle>Agent Setup Complete</DialogTitle>
            </DialogHeader>

            <div className="py-8 text-center space-y-4">
              <CheckCircle className="mx-auto h-12 w-12 text-green-500" />
              <div className="space-y-2">
                <p className="font-medium">Agent registered successfully!</p>
                <p className="text-sm text-muted-foreground">
                  Once your agent starts running, it will appear as "Online" in the dashboard.
                </p>
                <p className="text-xs text-muted-foreground">
                  This may take up to 60 seconds for the first heartbeat...
                </p>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
