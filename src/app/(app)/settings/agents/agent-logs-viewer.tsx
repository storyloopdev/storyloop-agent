'use client'

import { useState, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Badge } from '@/components/ui/badge'
import { Search, RefreshCw } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

interface AgentLogsViewerProps {
  workspaceId: string
}

interface LogEntry {
  id: string
  signal_type: string
  severity: string | null
  message: string | null
  payload: any
  received_at: string
}

export default function AgentLogsViewer({ workspaceId }: AgentLogsViewerProps) {
  const [logs, setLogs] = useState<LogEntry[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [severity, setSeverity] = useState<string>('all')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const fetchLogs = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        limit: '20',
        offset: ((page - 1) * 20).toString(),
      })

      if (searchQuery) {
        params.append('search', searchQuery)
      }

      if (severity !== 'all') {
        params.append('severity', severity)
      }

      const response = await fetch(`/api/admin/agents/${workspaceId}/logs?${params}`)

      if (!response.ok) {
        if (response.status === 404) {
          // API endpoint not implemented yet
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
  }

  useEffect(() => {
    fetchLogs()
  }, [page, severity])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setPage(1)
    fetchLogs()
  }

  const getSeverityBadge = (severity: string | null) => {
    if (!severity) return null

    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      debug: 'outline',
      info: 'default',
      warn: 'secondary',
      error: 'destructive',
    }

    return (
      <Badge variant={variants[severity] || 'outline'} className="text-xs">
        {severity.toUpperCase()}
      </Badge>
    )
  }

  return (
    <div className="space-y-4">
        {/* Filters */}
        <div className="flex gap-2">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <Input
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1"
            />
            <Button type="submit" size="sm">
              <Search className="h-4 w-4" />
            </Button>
          </form>

          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="debug">Debug</SelectItem>
              <SelectItem value="info">Info</SelectItem>
              <SelectItem value="warn">Warning</SelectItem>
              <SelectItem value="error">Error</SelectItem>
            </SelectContent>
          </Select>

          <Button
            size="sm"
            variant="outline"
            onClick={fetchLogs}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>

      {/* Log entries */}
      <div className="space-y-2 font-mono text-xs min-h-[60px]">
        {logs.length === 0 ? (
          <div className="flex items-center justify-center py-4 text-neutral-400 text-xs">
            No logs found
          </div>
        ) : (
          logs.map((log) => (
            <div
              key={log.id}
              className="flex items-start gap-2 rounded-md border bg-neutral-50 p-2"
            >
              <span className="text-neutral-500">
                {formatDistanceToNow(new Date(log.received_at), { addSuffix: true })}
              </span>
              {getSeverityBadge(log.severity)}
              <span className="text-neutral-900">{log.signal_type}</span>
              {log.message && <span className="flex-1">{log.message}</span>}
              {log.payload && Object.keys(log.payload).length > 0 && (
                <details className="cursor-pointer">
                  <summary className="text-neutral-500">payload</summary>
                  <pre className="mt-1 text-xs">
                    {JSON.stringify(log.payload, null, 2)}
                  </pre>
                </details>
              )}
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            Previous
          </Button>
          <span className="text-sm text-neutral-600">
            Page {page} of {totalPages}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  )
}