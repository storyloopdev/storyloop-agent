'use client'

import { useState, useTransition, useOptimistic } from 'react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { Plus, Copy, RotateCw, MoreVertical, Check, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/card'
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/alert-dialog'
import { Badge } from '@/components/badge'
import { Input } from '@/components/input'
import { Label } from '@/components/label'
import type { AgentKey } from '@/lib/db/types/agent.types'
import {
  createApiKeyAction,
  rotateApiKeyAction,
  disableApiKeyAction,
  enableApiKeyAction,
  revokeApiKeyAction,
} from './actions'

interface ApiKeysTableProps {
  initialKeys: AgentKey[]
  workspaceId: string
}

export function ApiKeysTable({ initialKeys, workspaceId }: ApiKeysTableProps) {
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  // Optimistic updates
  const [optimisticKeys, updateOptimisticKeys] = useOptimistic(
    initialKeys,
    (state: AgentKey[], update: { action: string; agentId?: string; updates?: Partial<AgentKey> }) => {
      if (update.action === 'disable') {
        return state.map(key =>
          key.id === update.agentId ? { ...key, enabled: false } : key
        )
      }
      if (update.action === 'enable') {
        return state.map(key =>
          key.id === update.agentId ? { ...key, enabled: true } : { ...key, enabled: false }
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
    isRotation: boolean
  } | null>(null)
  const [keyName, setKeyName] = useState('')
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(undefined)
  const [copiedPrefix, setCopiedPrefix] = useState<string | null>(null)
  const [copiedFull, setCopiedFull] = useState(false)

  // Revoke confirmation
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false)
  const [keyToRevoke, setKeyToRevoke] = useState<AgentKey | null>(null)

  const handleCreateKey = () => {
    setKeyName('')
    setExpiresInDays(undefined)
    setShowCreateDialog(true)
  }

  const handleConfirmCreate = async () => {
    startTransition(async () => {
      const result = await createApiKeyAction({
        workspaceId,
        name: keyName || undefined,
        expiresInDays,
      })

      if (result?.serverError) {
        alert(`Failed to create API key: ${result.serverError}`)
        return
      }

      if (result?.data) {
        setGeneratedKey({
          apiKey: result.data.apiKey,
          keyPrefix: result.data.keyPrefix,
          isRotation: false,
        })
        setShowCreateDialog(false)
        setShowKeyDialog(true)
        router.refresh()
      }
    })
  }

  const handleRotateKey = async (key: AgentKey) => {
    if (!confirm('Rotating this key will disable the current key. Continue?')) {
      return
    }

    startTransition(async () => {
      const result = await rotateApiKeyAction({
        agentId: key.id,
        workspaceId,
      })

      if (result?.serverError) {
        alert(`Failed to rotate API key: ${result.serverError}`)
        return
      }

      if (result?.data) {
        setGeneratedKey({
          apiKey: result.data.apiKey,
          keyPrefix: result.data.keyPrefix,
          isRotation: true,
        })
        setShowKeyDialog(true)
        router.refresh()
      }
    })
  }

  const handleToggleKey = async (key: AgentKey) => {
    startTransition(async () => {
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

    startTransition(async () => {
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

  const handleCopyPrefix = (prefix: string) => {
    navigator.clipboard.writeText(prefix)
    setCopiedPrefix(prefix)
    setTimeout(() => setCopiedPrefix(null), 2000)
  }

  const handleCopyFullKey = (key: string) => {
    navigator.clipboard.writeText(key)
    setCopiedFull(true)
    setTimeout(() => setCopiedFull(false), 2000)
  }

  const getKeyStatus = (key: AgentKey): { label: string; variant: 'default' | 'secondary' | 'solid' | 'outline' } => {
    if (key.revoked_at) {
      return { label: 'Revoked', variant: 'solid' }
    }
    if (key.expires_at && new Date(key.expires_at) < new Date()) {
      return { label: 'Expired', variant: 'outline' }
    }
    if (key.enabled) {
      return { label: 'Active', variant: 'default' }
    }
    return { label: 'Inactive', variant: 'secondary' }
  }

  const formatDate = (date: string | null) => {
    if (!date) return '—'
    return format(new Date(date), 'MMM d, yyyy')
  }

  const formatRelativeDate = (date: string | null) => {
    if (!date) return '—'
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
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-neutral-900">API Keys</h1>
        <p className="text-sm text-neutral-600 mt-1">
          Manage agent API keys for authenticating background workers
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle>Keys</CardTitle>
            <CardDescription className="mt-1.5">
              View and manage API keys for agent authentication
            </CardDescription>
          </div>
          <Button onClick={handleCreateKey} disabled={isPending} className="gap-2">
            <Plus className="h-4 w-4" />
            Generate Key
          </Button>
        </CardHeader>
        <CardContent>
          {optimisticKeys.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-sm text-neutral-600">
                No API keys yet. Generate one to get started.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Key Prefix</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Last Used</TableHead>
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
                        {key.name || 'Unnamed Key'}
                      </TableCell>
                      <TableCell>
                        <button
                          onClick={() => handleCopyPrefix(key.key_prefix)}
                          className="inline-flex items-center gap-2 font-mono text-sm hover:bg-neutral-100 px-2 py-1 rounded transition-colors"
                        >
                          <code>{key.key_prefix}...</code>
                          {copiedPrefix === key.key_prefix ? (
                            <Check className="h-3 w-3 text-green-600" />
                          ) : (
                            <Copy className="h-3 w-3 text-neutral-400" />
                          )}
                        </button>
                      </TableCell>
                      <TableCell className="text-sm text-neutral-600">
                        {formatRelativeDate(key.created_at)}
                      </TableCell>
                      <TableCell className="text-sm text-neutral-600">
                        {formatRelativeDate(key.last_used_at)}
                      </TableCell>
                      <TableCell className="text-sm text-neutral-600">
                        {formatDate(key.expires_at)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleRotateKey(key)}
                              disabled={!!key.revoked_at || isPending}
                            >
                              <RotateCw className="mr-2 h-4 w-4" />
                              Rotate Key
                            </DropdownMenuItem>
                            {!key.revoked_at && (
                              <DropdownMenuItem
                                onClick={() => handleToggleKey(key)}
                                disabled={isPending}
                              >
                                {key.enabled ? 'Disable' : 'Enable'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleRevokeKey(key)}
                              disabled={!!key.revoked_at || isPending}
                              className="text-red-600"
                            >
                              Revoke Permanently
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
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
          <DialogHeader>
            <DialogTitle>Generate API Key</DialogTitle>
            <DialogDescription>
              Create a new API key for authenticating agents
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="key-name">Name (optional)</Label>
              <Input
                id="key-name"
                placeholder="Production Agent"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expires-in">Expires in (days, optional)</Label>
              <Input
                id="expires-in"
                type="number"
                placeholder="Never"
                value={expiresInDays || ''}
                onChange={(e) => setExpiresInDays(e.target.value ? parseInt(e.target.value) : undefined)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmCreate} disabled={isPending}>
              Generate Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Show Generated Key Dialog */}
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              {generatedKey?.isRotation ? 'Key Rotated' : 'API Key Generated'}
            </DialogTitle>
            <DialogDescription>
              Save this API key now. You won&apos;t be able to see it again.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>API Key</Label>
              <div className="flex gap-2">
                <Input
                  readOnly
                  value={generatedKey?.apiKey || ''}
                  className="font-mono text-sm"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => generatedKey && handleCopyFullKey(generatedKey.apiKey)}
                >
                  {copiedFull ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
              <p className="text-sm text-amber-900">
                <strong>Important:</strong> Store this key securely. After closing this dialog,
                you&apos;ll only see the key prefix ({generatedKey?.keyPrefix}...).
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={() => {
              setShowKeyDialog(false)
              setGeneratedKey(null)
              setCopiedFull(false)
            }}>
              I&apos;ve Saved The Key
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Confirmation Dialog */}
      <AlertDialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke API Key?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently revoke the key <strong>{keyToRevoke?.name || 'Unnamed Key'}</strong>.
              Any agents using this key will no longer be able to authenticate.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setKeyToRevoke(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmRevoke}
              className="bg-red-600 hover:bg-red-700"
            >
              Revoke Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
