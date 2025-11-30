'use client'

import type { AgentStatus } from '@/lib/db/types/agent.types'

interface StatusHeaderProps {
  status: AgentStatus
  lastHeartbeat: string | null
  agentVersion?: string | null
  recommendedVersion?: string | null
  downloadUrl?: string | null
}

const statusConfig: Record<AgentStatus, {
  bg: string
  text: string
  dotColor: string
  label: string
}> = {
  online: {
    bg: 'bg-card',
    text: 'text-card-foreground',
    dotColor: 'bg-green-500',
    label: 'Agent online',
  },
  offline: {
    bg: 'bg-card',
    text: 'text-destructive',
    dotColor: 'bg-destructive',
    label: 'Agent offline',
  },
  not_configured: {
    bg: 'bg-card',
    text: 'text-muted-foreground',
    dotColor: 'bg-muted-foreground',
    label: 'No agent',
  },
  awaiting_connection: {
    bg: 'bg-card',
    text: 'text-amber-600',
    dotColor: 'bg-amber-500',
    label: 'Awaiting connection',
  },
}

export function StatusHeader({ status, lastHeartbeat, agentVersion, recommendedVersion, downloadUrl }: StatusHeaderProps) {
  const config = statusConfig[status]

  const formatHeartbeat = (heartbeat: string | null) => {
    if (!heartbeat) return null
    const date = new Date(heartbeat)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const minutes = Math.floor(diff / 60000)
    const hours = Math.floor(minutes / 60)
    const days = Math.floor(hours / 24)

    if (days > 0) return `${days}d ago`
    if (hours > 0) return `${hours}h ago`
    if (minutes > 0) return `${minutes}m ago`
    return 'Just now'
  }

  const hasVersionInfo = agentVersion || (recommendedVersion && recommendedVersion !== agentVersion)

  return (
    <div className="border rounded-md px-4 py-3 bg-white">
      {/* Header */}
      <div className="text-sm font-medium text-neutral-600 mb-2">Status</div>

      {/* Status */}
      <div className="flex items-center justify-between">
        <span className={`text-sm font-medium ${config.text}`}>{config.label}</span>
        <span className={`text-sm ${lastHeartbeat ? 'text-neutral-500' : 'text-neutral-600 font-medium'}`}>
          {lastHeartbeat ? formatHeartbeat(lastHeartbeat) : 'No heartbeat'}
        </span>
      </div>

      {/* Divider (only show if version info exists) */}
      {hasVersionInfo && <div className="h-px bg-border my-2" />}

      {/* Version (if exists) */}
      {hasVersionInfo && (
        <div className="flex items-center gap-2 text-xs text-neutral-600">
          {agentVersion && recommendedVersion && recommendedVersion !== agentVersion ? (
            // Update available
            <>
              <span>v{agentVersion}</span>
              <span className="text-neutral-400">•</span>
              {downloadUrl ? (
                <button
                  onClick={() => window.open(downloadUrl, '_blank')}
                  className="text-blue-600 hover:text-blue-700 font-medium"
                >
                  Update to v{recommendedVersion}
                </button>
              ) : (
                <span className="text-blue-600">v{recommendedVersion} available</span>
              )}
            </>
          ) : agentVersion ? (
            // Current version only
            <span>v{agentVersion}</span>
          ) : null}
        </div>
      )}
    </div>
  )
}