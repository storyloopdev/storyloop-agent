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
import { CheckCircle, Copy, Loader2, Terminal } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AddAgentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type InstallMethod = 'docker' | 'shell' | 'powershell' | 'manual'

export default function AddAgentDialog({ open, onOpenChange }: AddAgentDialogProps) {
  const router = useRouter()
  const [step, setStep] = useState<'name' | 'generate' | 'install' | 'verify'>('name')
  const [agentName, setAgentName] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [keyPrefix, setKeyPrefix] = useState('')
  const [installMethod, setInstallMethod] = useState<InstallMethod>('docker')
  const [installCommands, setInstallCommands] = useState<Record<string, string>>({})
  const [isPolling, setIsPolling] = useState(false)
  const [pollAttempts, setPollAttempts] = useState(0)

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const response = await fetch('/api/admin/agents/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: agentName || undefined }),
      })

      if (!response.ok) {
        throw new Error('Failed to register agent')
      }

      const data = await response.json()
      setApiKey(data.api_key)
      setKeyPrefix(data.key_prefix)
      setInstallCommands(data.installation)
      setStep('install')
    } catch (error) {
      console.error('Error registering agent:', error)
      alert('Failed to register agent')
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      // Could add a toast notification here
    } catch (err) {
      console.error('Failed to copy:', err)
    }
  }

  const startPolling = async () => {
    setIsPolling(true)
    setPollAttempts(0)
    setStep('verify')

    // Poll for 60 seconds (12 attempts, 5 seconds each)
    const maxAttempts = 12
    let attempts = 0

    const pollInterval = setInterval(async () => {
      attempts++
      setPollAttempts(attempts)

      try {
        const response = await fetch('/api/admin/agents')
        const data = await response.json()

        if (data.status === 'online') {
          clearInterval(pollInterval)
          setIsPolling(false)
          // Success!
          setTimeout(() => {
            onOpenChange(false)
            router.refresh()
          }, 2000)
        } else if (attempts >= maxAttempts) {
          clearInterval(pollInterval)
          setIsPolling(false)
        }
      } catch (error) {
        console.error('Polling error:', error)
      }
    }, 5000)
  }

  const getInstallCommand = () => {
    return installCommands[installMethod] || ''
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        {step === 'name' && (
          <>
            <DialogHeader>
              <DialogTitle>Add Workspace Agent</DialogTitle>
              <DialogDescription>
                Give your agent a friendly name to identify it in the dashboard.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Agent Name (optional)</Label>
                <Input
                  id="name"
                  placeholder="e.g., Production Agent, Dev Agent"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                />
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
              <DialogTitle>Install Agent</DialogTitle>
              <DialogDescription>
                Choose your installation method and follow the instructions.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <Alert>
                <Terminal className="h-4 w-4" />
                <AlertTitle>API Key Generated</AlertTitle>
                <AlertDescription>
                  <code className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm">
                    {apiKey}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-2"
                    onClick={() => copyToClipboard(apiKey)}
                  >
                    <Copy className="h-3 w-3" />
                  </Button>
                  <p className="mt-2 text-xs">
                    Store this API key securely. It will not be shown again.
                  </p>
                </AlertDescription>
              </Alert>

              <Tabs value={installMethod} onValueChange={(v) => setInstallMethod(v as InstallMethod)}>
                <TabsList className="grid w-full grid-cols-4">
                  <TabsTrigger value="docker">Docker</TabsTrigger>
                  <TabsTrigger value="shell">Linux/Mac</TabsTrigger>
                  <TabsTrigger value="powershell">Windows</TabsTrigger>
                  <TabsTrigger value="manual">Manual</TabsTrigger>
                </TabsList>

                <TabsContent value="docker" className="space-y-4">
                  <div className="rounded-lg bg-muted p-4">
                    <p className="mb-2 text-sm text-muted-foreground">Run this command:</p>
                    <pre className="overflow-x-auto text-sm">
                      <code>{installCommands.docker}</code>
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => copyToClipboard(installCommands.docker)}
                    >
                      <Copy className="mr-2 h-3 w-3" />
                      Copy Command
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="shell" className="space-y-4">
                  <div className="rounded-lg bg-muted p-4">
                    <p className="mb-2 text-sm text-muted-foreground">Run this command:</p>
                    <pre className="overflow-x-auto text-sm">
                      <code>{installCommands.shell}</code>
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => copyToClipboard(installCommands.shell)}
                    >
                      <Copy className="mr-2 h-3 w-3" />
                      Copy Command
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="powershell" className="space-y-4">
                  <div className="rounded-lg bg-muted p-4">
                    <p className="mb-2 text-sm text-muted-foreground">Run this command:</p>
                    <pre className="overflow-x-auto text-sm">
                      <code>{installCommands.powershell}</code>
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => copyToClipboard(installCommands.powershell)}
                    >
                      <Copy className="mr-2 h-3 w-3" />
                      Copy Command
                    </Button>
                  </div>
                </TabsContent>

                <TabsContent value="manual" className="space-y-4">
                  <div className="rounded-lg bg-muted p-4">
                    <p className="mb-2 text-sm text-muted-foreground">Manual installation:</p>
                    <pre className="overflow-x-auto text-sm">
                      <code>{installCommands.manual}</code>
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-2"
                      onClick={() => copyToClipboard(installCommands.manual)}
                    >
                      <Copy className="mr-2 h-3 w-3" />
                      Copy Instructions
                    </Button>
                  </div>
                </TabsContent>
              </Tabs>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setStep('name')}>
                Back
              </Button>
              <Button onClick={startPolling}>
                Next: Verify Connection
              </Button>
            </DialogFooter>
          </>
        )}

        {step === 'verify' && (
          <>
            <DialogHeader>
              <DialogTitle>Verify Connection</DialogTitle>
              <DialogDescription>
                Waiting for the agent to connect...
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-8">
              {isPolling ? (
                <div className="text-center">
                  <Loader2 className="mx-auto h-8 w-8 animate-spin text-primary" />
                  <p className="mt-4 text-sm text-muted-foreground">
                    Waiting for agent heartbeat... ({pollAttempts * 5}/60 seconds)
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Make sure you&apos;ve run the installation command on your server.
                  </p>
                </div>
              ) : pollAttempts >= 12 ? (
                <div className="text-center">
                  <p className="text-sm text-muted-foreground">
                    Timeout waiting for agent. Please check your installation and try again.
                  </p>
                  <Button className="mt-4" onClick={startPolling}>
                    Retry
                  </Button>
                </div>
              ) : (
                <div className="text-center">
                  <CheckCircle className="mx-auto h-8 w-8 text-green-500" />
                  <p className="mt-4 text-sm font-medium">Agent connected successfully!</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Redirecting to dashboard...
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}