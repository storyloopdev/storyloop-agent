'use client'

import { useMemo, useState, useTransition } from 'react'
import { RefreshCwIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'

import { manualSync } from '../actions'

type SyncStatus = 'RUNNING' | 'SUCCESS' | 'FAILED'

type SyncRun = {
  id: string
  status: SyncStatus
  fetched: number
  imported: number
  updated: number
  skipped: number
  error: string | null
  startedAt: string
  finishedAt: string | null
  durationMs: number | null
}

interface SyncTabProps {
  lastSyncAt: string | null
  lastSyncItemCount: number
  lastStatus: SyncStatus | null
  scope: string
  runs: SyncRun[]
  isConfigured: boolean
}

const formatDateTime = (iso: string | null): string => {
  if (!iso) return 'Never'
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(iso))
}

const formatCount = (count: number): string => count.toLocaleString()

const formatDuration = (ms: number | null): string => {
  if (ms === null || Number.isNaN(ms)) return '—'
  if (ms < 0) return '—' // Handle negative durations (invalid data)
  if (ms < 1000) return `${ms} ms`
  const totalSeconds = Math.round(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${seconds.toString().padStart(2, '0')}s`
}

const statusLabel = (status: SyncStatus | null): string => {
  if (!status) return 'No history'
  switch (status) {
    case 'RUNNING':
      return 'Running'
    case 'SUCCESS':
      return 'Success'
    case 'FAILED':
      return 'Failed'
    default:
      return status
  }
}

const statusTone = (status: SyncStatus | null): string => {
  switch (status) {
    case 'RUNNING':
      return 'text-blue-600'
    case 'SUCCESS':
      return 'text-green-600'
    case 'FAILED':
      return 'text-red-600'
    default:
      return 'text-neutral-500'
  }
}

export default function SyncTab({
  lastSyncAt,
  lastSyncItemCount,
  lastStatus,
  scope,
  runs,
  isConfigured,
}: SyncTabProps) {
  const [isPending, startTransition] = useTransition()
  const [syncResult, setSyncResult] = useState<{
    imported: number
    updated: number
    skipped: number
    fetched: number
    scope: string
  } | null>(null)
  const [error, setError] = useState<string | null>(null)

  const latestRun = useMemo(() => runs[0] ?? null, [runs])
  const processedCount = latestRun?.fetched ?? lastSyncItemCount

  const handleSync = () => {
    setError(null)
    setSyncResult(null)

    startTransition(async () => {
      try {
        const result = await manualSync()

        if (!result.data?.success) {
          setError(result.serverError || 'Sync failed.')
          return
        }

        setSyncResult({
          imported: result.data.imported || 0,
          updated: result.data.updated || 0,
          skipped: result.data.skipped || 0,
          fetched: result.data.fetched || 0,
          scope: result.data.scope || scope,
        })

        setTimeout(() => {
          window.location.reload()
        }, 1500)
      } catch (err) {
        console.error('Sync error:', err)
        setError('An unexpected error occurred.')
      }
    })
  }

  if (!isConfigured) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Azure DevOps not connected</CardTitle>
          <CardDescription>Connect your workspace in the Azure DevOps tab before running manual syncs.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Sync status</CardTitle>
          <CardDescription>Overview of the most recent manual or automatic sync.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-neutral-500">Last sync</p>
                <p className="mt-1 text-lg font-semibold text-neutral-900">
                  {formatDateTime(latestRun?.finishedAt ?? lastSyncAt)}
                </p>
                <p className="mt-1 text-sm text-neutral-500">{scope}</p>
              </div>
              <div>
                <p className={`text-sm font-medium ${statusTone(latestRun?.status ?? lastStatus)}`}>
                  {statusLabel(latestRun?.status ?? lastStatus)}
                </p>
                <p className="mt-2 text-3xl font-semibold text-neutral-900">{formatCount(processedCount)}</p>
                <p className="text-sm text-neutral-500">Items processed</p>
              </div>
            </div>

            {syncResult && (
              <div className="rounded-md border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                Sync complete. Imported {formatCount(syncResult.imported)}, updated {formatCount(syncResult.updated)}, skipped {formatCount(syncResult.skipped)}.
              </div>
            )}

            {error && (
              <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div>
            )}
          </div>
        </CardContent>
        <CardFooter>
          <Button onClick={handleSync} disabled={isPending} className="gap-2">
            <RefreshCwIcon className={isPending ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            {isPending ? 'Syncing…' : 'Sync now'}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Recent runs</CardTitle>
          <CardDescription>History of the last manual sync executions.</CardDescription>
        </CardHeader>
        <CardContent>
          {runs.length === 0 ? (
            <p className="text-sm text-neutral-500">No manual syncs have been recorded yet.</p>
          ) : (
            <ul className="space-y-3">
              {runs.map((run) => (
                <li key={run.id} className="rounded-lg border border-neutral-200 bg-neutral-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className={`text-xs font-medium uppercase tracking-[0.18em] ${statusTone(run.status)}`}>
                        {statusLabel(run.status)}
                      </p>
                      <p className="mt-1 text-sm text-neutral-600">
                        {formatDateTime(run.finishedAt ?? run.startedAt)} · {formatDuration(run.durationMs)}
                      </p>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm text-neutral-700">
                      <span>
                        <strong className="block text-neutral-900">{formatCount(run.imported)}</strong>
                        Imported
                      </span>
                      <span>
                        <strong className="block text-neutral-900">{formatCount(run.updated)}</strong>
                        Updated
                      </span>
                      <span>
                        <strong className="block text-neutral-900">{formatCount(run.skipped)}</strong>
                        Skipped
                      </span>
                    </div>
                  </div>
                  {run.error && (
                    <p className="mt-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      {run.error}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
