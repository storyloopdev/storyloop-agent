'use client'

import { useState, useTransition, useOptimistic } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Plus, Copy, MoreVertical, Check, Key } from 'lucide-react'
import { Button } from '@/components/button'
import { Card, CardContent } from '@/components/card'
import { PageHeader } from '@/components/page-header'
import { EmptyState } from '@/components/empty-state'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/dropdown-menu'
import { Badge } from '@/components/badge'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/select'
import type { AgentKey } from '@/lib/db/types/agent.types'
import {
  createApiKeyAction,
  disableApiKeyAction,
  enableApiKeyAction,
  revokeApiKeyAction,
} from './actions'
import { COPY_FEEDBACK_DURATION_MS } from '@/lib/constants'

interface ApiKeysTableProps {
  initialKeys: AgentKey[]
  workspaceId: string
}

export function ApiKeysTable({ initialKeys, workspaceId }: ApiKeysTableProps) {
  const [isCreating, startCreateTransition] = useTransition()
  const [isMutating, startMutateTransition] = useTransition()
  const router = useRouter()

  // Filter out revoked keys older than 30 days
  const filteredKeys = initialKeys.filter(key => {
    if (!key.revoked_at) return true
    const revokedDate = new Date(key.revoked_at)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    return revokedDate > thirtyDaysAgo
  })

  // Optimistic updates
  const [optimisticKeys, updateOptimisticKeys] = useOptimistic(
    filteredKeys,
    (state: AgentKey[], update: { action: string; agentId?: string; newKey?: AgentKey }) => {
      if (update.action === 'add' && update.newKey) {
        return [update.newKey, ...state]
      }
      if (update.action === 'disable') {
        return state.map(key =>
          key.id === update.agentId ? { ...key, enabled: false } : key
        )
      }
      if (update.action === 'enable') {
        return state.map(key =>
          key.id === update.agentId ? { ...key, enabled: true } : key
        )
      }
      if (update.action === 'revoke') {
        return state.map(key =>
          key.id === update.agentId
            ? { ...key, revoked_at: new Date().toISOString(), enabled: false }
            : key
        )
      }
      return state
    }
  )

  // Modal states
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showKeyDialog, setShowKeyDialog] = useState(false)
  const [generatedKey, setGeneratedKey] = useState<{
    apiKey: string
    keyPrefix: string
  } | null>(null)
  const [keyName, setKeyName] = useState('')
  const [expiryOption, setExpiryOption] = useState<string>('never')
  const [copiedFull, setCopiedFull] = useState(false)

  // Revoke confirmation
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false)
  const [keyToRevoke, setKeyToRevoke] = useState<AgentKey | null>(null)

  const handleCreateKey = () => {
    setKeyName('')
    setExpiryOption('never')
    setShowCreateDialog(true)
  }

  const handleConfirmCreate = async (e?: React.FormEvent) => {
    e?.preventDefault()

    // Validate name is provided
    if (!keyName.trim()) {
      alert('Please provide a name for the API key')
      return
    }

    // Calculate expiry days from selected option
    const expiresInDays = expiryOption !== 'never' ? parseInt(expiryOption) : undefined

    startCreateTransition(async () => {
      const result = await createApiKeyAction({
        workspaceId,
        name: keyName.trim(),
        expiresInDays,
      })

      if (result?.serverError) {
        alert(`Failed to create API key: ${result.serverError}`)
        return
      }

      if (result?.data) {
        // Calculate expiration date
        const expiresInDays = expiryOption !== 'never' ? parseInt(expiryOption) : undefined
        const expiresAt = expiresInDays
          ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString()
          : null

        // Add to optimistic state immediately
        const newKey: AgentKey = {
          id: result.data.agentId,
          workspace_id: workspaceId,
          key_hash: '',
          key_prefix: result.data.keyPrefix,
          name: keyName.trim(),
          enabled: true,
          expires_at: expiresAt,
          created_at: new Date().toISOString(),
          created_by: null,
          revoked_at: null,
          revoked_by: null,
        }
        updateOptimisticKeys({ action: 'add', newKey })

        setGeneratedKey({
          apiKey: result.data.apiKey,
          keyPrefix: result.data.keyPrefix,
        })
        setShowCreateDialog(false)
        setShowKeyDialog(true)
        // Note: router.refresh() moved to dialog close to preserve optimistic state
      }
    })
  }

  const handleToggleKey = async (key: AgentKey) => {
    startMutateTransition(async () => {
      updateOptimisticKeys({
        action: key.enabled ? 'disable' : 'enable',
        agentId: key.id,
      })

      const result = key.enabled
        ? await disableApiKeyAction({ agentId: key.id, workspaceId })
        : await enableApiKeyAction({ agentId: key.id, workspaceId })

      if (result?.serverError) {
        alert(`Failed to ${key.enabled ? 'disable' : 'enable'} API key: ${result.serverError}`)
      }

      router.refresh()
    })
  }

  const handleRevokeKey = (key: AgentKey) => {
    setKeyToRevoke(key)
    setRevokeDialogOpen(true)
  }

  const confirmRevoke = async () => {
    if (!keyToRevoke) return

    startMutateTransition(async () => {
      updateOptimisticKeys({
        action: 'revoke',
        agentId: keyToRevoke.id,
      })

      const result = await revokeApiKeyAction({
        agentId: keyToRevoke.id,
        workspaceId,
      })

      if (result?.serverError) {
        alert(`Failed to revoke API key: ${result.serverError}`)
      }

      setRevokeDialogOpen(false)
      setKeyToRevoke(null)
      router.refresh()
    })
  }

  const handleCopyFullKey = (key: string) => {
    navigator.clipboard.writeText(key)
    setCopiedFull(true)
    setTimeout(() => setCopiedFull(false), COPY_FEEDBACK_DURATION_MS)
  }

  const getKeyStatus = (key: AgentKey): { label: string; variant: 'default' | 'secondary' | 'solid' | 'outline' } | null => {
    if (key.revoked_at) {
      return { label: 'Revoked', variant: 'solid' }
    }
    if (key.expires_at && new Date(key.expires_at) < new Date()) {
      return { label: 'Expired', variant: 'outline' }
    }
    if (!key.enabled) {
      return { label: 'Disabled', variant: 'secondary' }
    }
    // Enabled key - no badge needed (expected state)
    return null
  }

  const formatDate = (date: string | null) => {
    if (!date) return 'N/A'
    return format(new Date(date), 'MMM d, yyyy')
  }

  const formatRelativeDate = (date: string | null) => {
    if (!date) return 'N/A'
    const now = new Date()
    const then = new Date(date)
    const diffMs = now.getTime() - then.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

    if (diffDays === 0) return 'Today'
    if (diffDays === 1) return 'Yesterday'
    if (diffDays < 7) return `${diffDays} days ago`
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`
    return formatDate(date)
  }

  return (
    <div className="w-full space-y-8">
      <PageHeader
        title="API Keys"
        description="Manage API keys for authenticating background workers."
        level="page"
        actions={
          <Button onClick={handleCreateKey} disabled={isCreating} className="gap-2">
            <Plus className="h-4 w-4" />
            {isCreating ? 'Generating...' : 'Generate key'}
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6">
          {optimisticKeys.length === 0 ? (
            <EmptyState
              title="No API keys yet"
              description="Generate an API key to authenticate background workers with your workspace."
              icon={<Key />}
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key prefix</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {optimisticKeys.map((key) => {
                  const status = getKeyStatus(key)
                  return (
                    <TableRow key={key.id}>
                      <TableCell className="font-medium">
                        {key.name || 'Unnamed key'}
                      </TableCell>
                      <TableCell className="font-mono text-sm text-neutral-600">
                        {key.key_prefix}...
                      </TableCell>
                      <TableCell className="text-sm text-neutral-600">
                        {formatRelativeDate(key.created_at)}
                      </TableCell>
                      <TableCell className="text-sm text-neutral-600">
                        {formatDate(key.expires_at)}
                      </TableCell>
                      <TableCell>
                        {status && <Badge variant={status.variant}>{status.label}</Badge>}
                      </TableCell>
                      <TableCell>
                        {!key.revoked_at && (
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label="API key actions">
                                <MoreVertical className="h-4 w-4" />
                                <span className="sr-only">Open menu</span>
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => handleToggleKey(key)}
                                disabled={isMutating}
                              >
                                {key.enabled ? 'Disable' : 'Enable'}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => handleRevokeKey(key)}
                                disabled={isMutating}
                                className="text-red-600"
                              >
                                Revoke Permanently
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        )}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Key Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <form onSubmit={handleConfirmCreate}>
            <DialogHeader>
              <DialogTitle>Generate API key</DialogTitle>
              <DialogDescription>
                Create a new API key for authenticating agents
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="key-name">
                  Name <span className="text-red-500">*</span>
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
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating || !keyName.trim()}>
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
                  onClick={() => generatedKey && handleCopyFullKey(generatedKey.apiKey)}
                  className="shrink-0"
                  aria-label={copiedFull ? 'Copied' : 'Copy API key'}
                >
                  {copiedFull ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <p className="text-xs text-neutral-500">
              After closing, you&apos;ll only see the prefix <span className="font-mono">{generatedKey?.keyPrefix}...</span>
            </p>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              setShowKeyDialog(false)
              setGeneratedKey(null)
              setCopiedFull(false)
              router.refresh()
            }}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <DialogContent>
          <DialogHeader variant="error">
            <DialogTitle>Revoke API key?</DialogTitle>
            <DialogDescription>
              This will permanently revoke the key <strong>{keyToRevoke?.name || 'Unnamed key'}</strong>.
              Any agents using this key will no longer be able to authenticate.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setRevokeDialogOpen(false)
              setKeyToRevoke(null)
            }}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmRevoke}>
              Revoke permanently
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
