'use client'

import { useState, useEffect, useCallback } from 'react'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { JsonPayload } from '@/components/json-payload'
import { SegmentedControl } from './segmented-control'
import { Search, RefreshCw } from 'lucide-react'
import { formatCompactTime, formatFullDate } from '@/lib/utils/date-formatting'
import { cn } from '@/lib/utils'
import type { SignalCategory, SignalSeverity } from '@/lib/db/types/agent.types'

interface AgentLogsViewerProps {
  workspaceId: string
}

interface LogEntry {
  id: string
  category: SignalCategory | null
  signal_type: string
  severity: SignalSeverity | null
  message: string | null
  payload: Record<string, unknown> | null
  received_at: string
}

// Filter options
const CATEGORY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'event', label: 'Events' },
  { value: 'log', label: 'Logs' },
]

const SEVERITY_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'debug', label: 'Debug' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

/**
 * Get severity indicator styles (left border + text color)
 * Subtle visual hierarchy - not loud badges
 */
function getSeverityStyles(severity: SignalSeverity | null): string {
  switch (severity) {
    case 'error':
      return 'border-l-red-400 text-red-600'
    case 'warn':
      return 'border-l-amber-400 text-amber-600'
    case 'info':
      return 'border-l-blue-400 text-blue-600'
    case 'debug':
      return 'border-l-neutral-300 text-neutral-500'
    default:
      return 'border-l-neutral-200 text-neutral-400'
  }
}

/**
 * Format event type for display (humanize signal_type)
 */
function formatEventType(signalType: string): string {
  // Convert snake_case to Title Case
  return signalType
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

export default function AgentLogsViewer({ workspaceId }: AgentLogsViewerProps) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [severity, setSeverity] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchLogs = useCallback(async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        limit: '20',
        offset: ((page - 1) * 20).toString(),
      })

      if (searchQuery) {
        params.append('search', searchQuery)
      }

      if (category !== 'all') {
        params.append('category', category)
      }

      if (severity !== 'all') {
        params.append('severity', severity)
      }

      const response = await fetch(`/api/admin/agents/${workspaceId}/logs?${params}`)

      if (!response.ok) {
        if (response.status === 404) {
          setLogs([])
          setTotalPages(1)
          return
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setLogs(data.logs || [])
      setTotalPages(Math.ceil((data.total || 0) / 20))
    } catch (error) {
      console.error('Error fetching logs:', error)
      setLogs([])
      setTotalPages(1)
    } finally {
      setIsLoading(false)
    }
  }, [workspaceId, page, searchQuery, category, severity])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchQuery(searchInput)
    setPage(1)
  }

  const handleCategoryChange = (value: string) => {
    setCategory(value)
    setPage(1)
  }

  const handleSeverityChange = (value: string) => {
    setSeverity(value)
    setPage(1)
  }

  // Check if severity filter should be disabled (only relevant for logs)
  const isSeverityDisabled = category === 'event'

  return (
    <div className="space-y-3">
      {/* Unified Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search input with icon */}
        <form onSubmit={handleSearch} className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
          <Input
            placeholder="Search logs..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
        </form>

        {/* Category filter */}
        <SegmentedControl
          options={CATEGORY_OPTIONS}
          value={category}
          onChange={handleCategoryChange}
          disabled={isLoading}
        />

        {/* Severity filter */}
        <SegmentedControl
          options={SEVERITY_OPTIONS}
          value={severity}
          onChange={handleSeverityChange}
          disabled={isLoading || isSeverityDisabled}
          className={cn(isSeverityDisabled && 'opacity-50')}
        />

        {/* Refresh button */}
        <Button
          size="sm"
          variant="outline"
          onClick={fetchLogs}
          disabled={isLoading}
          className="h-8 w-8 p-0"
        >
          <RefreshCw className={cn('h-4 w-4', isLoading && 'animate-spin')} />
        </Button>
      </div>

      {/* Log entries - dense monospace layout */}
      <div className="font-mono text-xs min-h-[100px] border rounded-md bg-white overflow-hidden">
        {logs.length === 0 ? (
          <div className="flex items-center justify-center py-8 text-neutral-400">
            {isLoading ? 'Loading...' : 'No logs found'}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100">
            {logs.map((log) => (
              <LogEntryRow key={log.id} log={log} />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1 || isLoading}
          >
            Previous
          </Button>
          <span className="text-neutral-500">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages || isLoading}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}

/**
 * Individual log entry row
 * Dense single-line format with expansion for payload
 */
function LogEntryRow({ log }: { log: LogEntry }) {
  const severityStyles = getSeverityStyles(log.severity)

  return (
    <div
      className={cn(
        'px-2 py-1.5 border-l-2 hover:bg-neutral-50 transition-colors',
        severityStyles.split(' ')[0] // Only the border color
      )}
    >
      <div className="flex items-start gap-3">
        {/* Timestamp with tooltip */}
        <span
          className="text-neutral-400 w-8 shrink-0 text-right tabular-nums"
          title={formatFullDate(log.received_at)}
        >
          {formatCompactTime(log.received_at)}
        </span>

        {/* Severity (if present) */}
        {log.severity && (
          <span
            className={cn(
              'w-10 shrink-0 uppercase font-medium tabular-nums',
              severityStyles.split(' ')[1] // Text color
            )}
          >
            {log.severity}
          </span>
        )}

        {/* Event type */}
        <span className="text-neutral-600 shrink-0">
          {formatEventType(log.signal_type)}
        </span>

        {/* Message (if present) */}
        {log.message && (
          <span className="text-neutral-800 flex-1 truncate" title={log.message}>
            {log.message}
          </span>
        )}

        {/* Payload toggle */}
        {log.payload && Object.keys(log.payload).length > 0 && (
          <JsonPayload data={log.payload} className="shrink-0" />
        )}
      </div>
    </div>
  )
}
