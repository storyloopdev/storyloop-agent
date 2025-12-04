'use client'

import { useState, useTransition } from 'react'
import { Check, Copy, Key, Loader2 } from 'lucide-react'
import { Button } from '@/components/button'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/dialog'
import { createApiKeyAction } from '@/app/(app)/settings/api-keys/actions'
import { COPY_FEEDBACK_DURATION_MS } from '@/lib/constants'

interface ApiKeyGeneratorProps {
  workspaceId: string
  /**
   * Callback when a key is successfully generated.
   * The full API key is passed (only available during this callback).
   */
  onKeyGenerated: (key: { apiKey: string; keyPrefix: string; agentId: string }) => void
  /**
   * Variant determines the UI presentation:
   * - 'inline': Shows form inline with key display below (for setup flows)
   * - 'dialog': Uses dialogs for form and key display (for dedicated pages)
   */
  variant?: 'inline' | 'dialog'
  /**
   * Default name for the key (optional)
   */
  defaultName?: string
  /**
   * Hide the name field and use the default name
   */
  hideNameField?: boolean
  /**
   * Hide the expiration field and use default (never expires)
   */
  hideExpirationField?: boolean
  /**
   * Custom button label
   */
  buttonLabel?: string
  /**
   * Custom description text
   */
  description?: string
}

export function ApiKeyGenerator({
  workspaceId,
  onKeyGenerated,
  variant = 'inline',
  defaultName = 'Agent key',
  hideNameField = false,
  hideExpirationField = false,
  buttonLabel = 'Generate API Key',
  description,
}: ApiKeyGeneratorProps) {
  const [isCreating, startTransition] = useTransition()

  // Form state
  const [keyName, setKeyName] = useState(defaultName)
  const [expiryOption, setExpiryOption] = useState<string>('never')

  // Generated key state (inline variant)
  const [generatedKey, setGeneratedKey] = useState<{
    apiKey: string
    keyPrefix: string
    agentId: string
  } | null>(null)
  const [copied, setCopied] = useState(false)

  // Dialog state (dialog variant)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showKeyDialog, setShowKeyDialog] = useState(false)

  const handleCreate = async (e?: React.FormEvent) => {
    e?.preventDefault()

    const name = hideNameField ? defaultName : keyName.trim()
    if (!name) {
      alert('Please provide a name for the API key')
      return
    }

    const expiresInDays = expiryOption !== 'never' ? parseInt(expiryOption) : undefined

    startTransition(async () => {
      const result = await createApiKeyAction({
        workspaceId,
        name,
        expiresInDays,
      })

      if (result?.serverError) {
        alert(`Failed to create API key: ${result.serverError}`)
        return
      }

      if (result?.data) {
        const keyData = {
          apiKey: result.data.apiKey,
          keyPrefix: result.data.keyPrefix,
          agentId: result.data.agentId,
        }

        setGeneratedKey(keyData)

        if (variant === 'dialog') {
          setShowCreateDialog(false)
          setShowKeyDialog(true)
        }
      }
    })
  }

  const handleCopy = () => {
    if (generatedKey) {
      navigator.clipboard.writeText(generatedKey.apiKey)
      setCopied(true)
      setTimeout(() => setCopied(false), COPY_FEEDBACK_DURATION_MS)
    }
  }

  const handleDone = () => {
    if (generatedKey) {
      onKeyGenerated(generatedKey)
    }
    if (variant === 'dialog') {
      setShowKeyDialog(false)
    }
    setGeneratedKey(null)
    setCopied(false)
    setKeyName(defaultName)
  }

  // Inline variant
  if (variant === 'inline') {
    // Show generated key
    if (generatedKey) {
      return (
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0">
              <Key className="h-4 w-4 text-green-600" />
            </div>
            <div className="flex-1 min-w-0 space-y-2">
              <div className="text-sm font-medium text-green-800">
                API key generated
              </div>
              <div className="text-xs text-green-600">
                Save this key now. You won&apos;t be able to see it again.
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Your API key</Label>
            <div className="flex gap-2">
              <div className="flex-1 bg-neutral-100 border border-neutral-200 rounded-md px-3 py-2.5 font-mono text-sm select-all break-all">
                {generatedKey.apiKey}
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={handleCopy}
                className="shrink-0"
                aria-label={copied ? 'Copied' : 'Copy API key'}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-neutral-500">
              After continuing, you&apos;ll only see the prefix{' '}
              <span className="font-mono">{generatedKey.keyPrefix}...</span>
            </p>
          </div>

          <Button onClick={handleDone} className="w-full">
            {copied ? 'Continue' : 'I\'ve saved the key - Continue'}
          </Button>
        </div>
      )
    }

    // Show form
    return (
      <form onSubmit={handleCreate} className="space-y-4">
        {description && (
          <p className="text-sm text-neutral-600">{description}</p>
        )}

        {!hideNameField && (
          <div className="space-y-2">
            <Label htmlFor="key-name">
              Key name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="key-name"
              placeholder="e.g., Production agent"
              value={keyName}
              onChange={(e) => setKeyName(e.target.value)}
              autoFocus
              required
            />
          </div>
        )}

        {!hideExpirationField && (
          <div className="space-y-2">
            <Label htmlFor="expiration">Expiration</Label>
            <Select value={expiryOption} onValueChange={setExpiryOption}>
              <SelectTrigger id="expiration">
                <SelectValue placeholder="Never" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="never">Never</SelectItem>
                <SelectItem value="7">7 days</SelectItem>
                <SelectItem value="30">30 days</SelectItem>
                <SelectItem value="90">90 days</SelectItem>
                <SelectItem value="365">1 year</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}

        <Button
          type="submit"
          disabled={isCreating || (!hideNameField && !keyName.trim())}
          className="w-full"
        >
          {isCreating ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Key className="h-4 w-4 mr-2" />
              {buttonLabel}
            </>
          )}
        </Button>
      </form>
    )
  }

  // Dialog variant
  return (
    <>
      <Button onClick={() => setShowCreateDialog(true)} disabled={isCreating}>
        <Key className="h-4 w-4 mr-2" />
        {buttonLabel}
      </Button>

      {/* Create Key Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <form onSubmit={handleCreate}>
            <DialogHeader>
              <DialogTitle>Generate API key</DialogTitle>
              <DialogDescription>
                {description || 'Create a new API key for authenticating agents'}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              {!hideNameField && (
                <div className="space-y-2">
                  <Label htmlFor="dialog-key-name">
                    Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="dialog-key-name"
                    placeholder="e.g., Production agent"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    autoFocus
                    required
                  />
                </div>
              )}
              {!hideExpirationField && (
                <div className="space-y-2">
                  <Label htmlFor="dialog-expiration">Expiration</Label>
                  <Select value={expiryOption} onValueChange={setExpiryOption}>
                    <SelectTrigger id="dialog-expiration">
                      <SelectValue placeholder="Never" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="never">Never</SelectItem>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                      <SelectItem value="365">1 year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || (!hideNameField && !keyName.trim())}>
                {isCreating ? 'Generating...' : 'Generate key'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Show Generated Key Dialog */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent>
          <DialogHeader variant="success">
            <DialogTitle>API key generated</DialogTitle>
            <DialogDescription>
              Save this key now. You won&apos;t be able to see it again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>API key</Label>
              <div className="flex gap-2">
                <div className="flex-1 bg-neutral-100 border border-neutral-200 rounded-md px-3 py-2.5 font-mono text-sm select-all break-all">
                  {generatedKey?.apiKey}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                  aria-label={copied ? 'Copied' : 'Copy API key'}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              After closing, you&apos;ll only see the prefix{' '}
              <span className="font-mono">{generatedKey?.keyPrefix}...</span>
            </p>
          </div>
          <DialogFooter>
            <Button onClick={handleDone}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
