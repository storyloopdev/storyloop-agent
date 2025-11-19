'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
      const data = await response.json()

      setLogs(data.logs || [])
      setTotalPages(Math.ceil((data.total || 0) / 20))
    } catch (error) {
      console.error('Error fetching logs:', error)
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
    <Card>
      <CardHeader>
        <CardTitle>Agent Logs</CardTitle>
        <CardDescription>View logs and signals from your agent</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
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
        <div className="space-y-2 font-mono text-xs">
          {logs.length === 0 ? (
            <p className="text-muted-foreground">No logs found</p>
          ) : (
            logs.map((log) => (
              <div
                key={log.id}
                className="flex items-start gap-2 rounded-lg border bg-muted/50 p-2"
              >
                <span className="text-muted-foreground">
                  {formatDistanceToNow(new Date(log.received_at), { addSuffix: true })}
                </span>
                {getSeverityBadge(log.severity)}
                <span className="text-primary">{log.signal_type}</span>
                {log.message && <span className="flex-1">{log.message}</span>}
                {log.payload && Object.keys(log.payload).length > 0 && (
                  <details className="cursor-pointer">
                    <summary className="text-muted-foreground">payload</summary>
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
            <span className="text-sm text-muted-foreground">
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
      </CardContent>
    </Card>
  )
}