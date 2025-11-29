'use client'

import { useState, useEffect, useCallback } from 'react'
import { Input } from '@/components/input'
import { Button } from '@/components/button'
import { SegmentedControl } from '../segmented-control'
import { Search, RefreshCw } from 'lucide-react'
import { formatLogTimestamp, formatFullDate } from '@/lib/utils/date-formatting'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SignalCategory, SignalSeverity } from '@/lib/db/types/agent.types'

interface LogsTabProps {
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

interface SignalTypeFacet {
  type: string
  count: number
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

export default function LogsTab({ workspaceId }: LogsTabProps) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [category, setCategory] = useState<string>('all')
  const [severity, setSeverity] = useState<string>('all')
  const [signalType, setSignalType] = useState<string | null>(null)  // Active chip filter
  const [signalTypeFacets, setSignalTypeFacets] = useState<SignalTypeFacet[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)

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

      // Include signal type filter from chip click
      if (signalType) {
        params.append('signalType', signalType)
      }

      const response = await fetch(`/api/admin/agents/${workspaceId}/logs?${params}`)

      if (!response.ok) {
        if (response.status === 404) {
          setLogs([])
          setTotalPages(1)
          setSignalTypeFacets([])
          return
        }
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      setLogs(data.logs || [])
      setTotalCount(data.total || 0)
      setTotalPages(Math.ceil((data.total || 0) / 20))
      setSignalTypeFacets(data.signalTypeFacets || [])
    } catch (error) {
      console.error('Error fetching logs:', error)
      setLogs([])
      setTotalCount(0)
      setTotalPages(1)
      setSignalTypeFacets([])
    } finally {
      setIsLoading(false)
    }
  }, [workspaceId, page, searchQuery, category, severity, signalType])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setSearchQuery(searchInput)
    setSignalType(null)  // Clear chip filter on new search
    setPage(1)
  }

  const handleCategoryChange = (value: string) => {
    setCategory(value)
    setSignalType(null)  // Clear chip filter when category changes
    setPage(1)
  }

  const handleSeverityChange = (value: string) => {
    setSeverity(value)
    setSignalType(null)  // Clear chip filter when severity changes
    setPage(1)
  }

  const handleSignalTypeToggle = (type: string) => {
    // Toggle: click same chip removes filter, click different applies it
    setSignalType(current => current === type ? null : type)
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

      {/* Result count and signal type chips - show when searching or filtering */}
      {(searchQuery || category !== 'all' || severity !== 'all') && !isLoading && (
        <div className="space-y-2">
          <div className="text-xs text-neutral-500">
            {totalCount === 0 ? (
              'No matches'
            ) : totalCount === 1 ? (
              '1 result'
            ) : (
              `${totalCount.toLocaleString()} results`
            )}
            {searchQuery && (
              <span className="text-neutral-400"> for "{searchQuery}"</span>
            )}
            {signalType && (
              <span className="text-neutral-400"> in {formatEventType(signalType)}</span>
            )}
          </div>

          {/* Gmail-style signal type chips - only show when searching */}
          {searchQuery && signalTypeFacets.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {signalTypeFacets.map(({ type, count }) => (
                <button
                  key={type}
                  onClick={() => handleSignalTypeToggle(type)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs',
                    'border transition-colors',
                    signalType === type
                      ? 'bg-blue-100 border-blue-300 text-blue-700'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-600 hover:bg-neutral-100'
                  )}
                >
                  {formatEventType(type)}
                  <span className={cn(
                    'tabular-nums',
                    signalType === type ? 'text-blue-500' : 'text-neutral-400'
                  )}>
                    {count}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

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
 * Flatten a nested object into dot-notation key=value pairs
 * e.g. { memory: { heapUsed: 123 } } -> [{ key: 'memory.heapUsed', value: '123' }]
 */
function flattenPayload(
  obj: Record<string, unknown>,
  prefix = ''
): Array<{ key: string; value: string }> {
  const result: Array<{ key: string; value: string }> = []

  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key

    if (value === null || value === undefined) {
      result.push({ key: fullKey, value: 'null' })
    } else if (typeof value === 'boolean' || typeof value === 'number') {
      result.push({ key: fullKey, value: String(value) })
    } else if (typeof value === 'string') {
      // Truncate long strings for inline display
      const display = value.length > 60 ? `${value.slice(0, 60)}…` : value
      result.push({ key: fullKey, value: `"${display}"` })
    } else if (Array.isArray(value)) {
      // Show array length, don't expand
      result.push({ key: fullKey, value: `[${value.length} items]` })
    } else if (typeof value === 'object') {
      // Recursively flatten nested objects (but limit depth)
      if (prefix.split('.').length < 2) {
        result.push(...flattenPayload(value as Record<string, unknown>, fullKey))
      } else {
        result.push({ key: fullKey, value: `{${Object.keys(value).length} keys}` })
      }
    }
  }

  return result
}

/**
 * Format bytes to human readable
 */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

/**
 * Smart format a value - special handling for known types
 */
function smartFormatValue(key: string, value: string): string {
  // Format memory values as human-readable bytes
  if (key.includes('memory.') || key.includes('Memory')) {
    const numValue = parseInt(value, 10)
    if (!isNaN(numValue) && numValue > 1000) {
      return formatBytes(numValue)
    }
  }
  // Format uptime as duration
  if (key === 'uptime') {
    const secs = parseFloat(value)
    if (!isNaN(secs)) {
      const hours = Math.floor(secs / 3600)
      const mins = Math.floor((secs % 3600) / 60)
      if (hours > 0) return `${hours}h${mins}m`
      return `${mins}m`
    }
  }
  return value
}

/**
 * Individual log entry row with expandable details
 * Splunk-style: absolute timestamp, flattened key=value pairs
 */
function LogEntryRow({ log }: { log: LogEntry }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const severityStyles = getSeverityStyles(log.severity)

  // Flatten payload with dot notation
  const payloadPairs = log.payload ? flattenPayload(log.payload) : []

  // Check if this log has expandable content
  const hasExpandableContent =
    (log.message && log.message.length > 80) ||
    (log.payload && JSON.stringify(log.payload).length > 200)

  return (
    <div
      className={cn(
        'border-l-2 hover:bg-neutral-50 transition-colors',
        severityStyles.split(' ')[0]
      )}
    >
      {/* Main row - always visible */}
      <div
        className={cn(
          'px-2 py-1.5 flex items-start gap-2',
          hasExpandableContent && 'cursor-pointer'
        )}
        onClick={() => hasExpandableContent && setIsExpanded(!isExpanded)}
      >
        {/* Expand indicator */}
        {hasExpandableContent ? (
          <ChevronRight
            className={cn(
              'h-3 w-3 mt-0.5 shrink-0 text-neutral-400 transition-transform',
              isExpanded && 'rotate-90'
            )}
          />
        ) : (
          <span className="w-3 shrink-0" />
        )}

        {/* Timestamp - absolute time */}
        <span
          className="text-neutral-400 shrink-0 tabular-nums"
          title={formatFullDate(log.received_at)}
        >
          {formatLogTimestamp(log.received_at)}
        </span>

        {/* Severity (if present) */}
        {log.severity && (
          <span
            className={cn(
              'w-10 shrink-0 uppercase font-medium',
              severityStyles.split(' ')[1]
            )}
          >
            {log.severity}
          </span>
        )}

        {/* Event type */}
        <span className="text-neutral-600 shrink-0 font-medium">
          {formatEventType(log.signal_type)}
        </span>

        {/* Message (truncated if long) */}
        {log.message && (
          <span
            className={cn(
              'text-neutral-800',
              !isExpanded && 'truncate max-w-xs'
            )}
          >
            {isExpanded ? log.message : log.message.slice(0, 80)}
            {!isExpanded && log.message.length > 80 && '…'}
          </span>
        )}

        {/* Inline payload - flattened key=value */}
        {!isExpanded && payloadPairs.length > 0 && (
          <span className="text-neutral-500 flex-1 truncate">
            {payloadPairs.slice(0, 6).map(({ key, value }, i) => (
              <span key={key}>
                {i > 0 && ' '}
                <span className="text-neutral-400">{key}</span>
                <span className="text-neutral-300">=</span>
                <span className="text-neutral-600">{smartFormatValue(key, value)}</span>
              </span>
            ))}
            {payloadPairs.length > 6 && (
              <span className="text-neutral-400"> +{payloadPairs.length - 6} more</span>
            )}
          </span>
        )}
      </div>

      {/* Expanded details */}
      {isExpanded && (
        <div className="px-2 pb-2 pl-7 space-y-1">
          {/* Full message if long */}
          {log.message && log.message.length > 80 && (
            <div className="text-neutral-700 whitespace-pre-wrap break-all">
              {log.message}
            </div>
          )}

          {/* Full payload as formatted key=value list */}
          {payloadPairs.length > 0 && (
            <div className="bg-neutral-50 rounded p-2 space-y-0.5">
              {payloadPairs.map(({ key, value }) => (
                <div key={key} className="flex gap-2">
                  <span className="text-neutral-500 shrink-0">{key}</span>
                  <span className="text-neutral-300">=</span>
                  <span className="text-neutral-700 break-all">{smartFormatValue(key, value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
