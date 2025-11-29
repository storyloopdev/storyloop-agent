'use client'

import { useState } from 'react'
import { ChevronRight, Copy, Check } from 'lucide-react'
import { cn } from '@/lib/utils'

interface JsonPayloadProps {
  data: Record<string, unknown> | null
  className?: string
}

/**
 * Render a JSON value with syntax highlighting
 * Uses CSS classes for colors - no external dependencies
 */
function renderValue(value: unknown, depth: number = 0): React.ReactNode {
  if (value === null) {
    return <span className="text-neutral-400">null</span>
  }

  if (value === undefined) {
    return <span className="text-neutral-400">undefined</span>
  }

  if (typeof value === 'boolean') {
    return <span className="text-amber-600">{value.toString()}</span>
  }

  if (typeof value === 'number') {
    return <span className="text-amber-600">{value}</span>
  }

  if (typeof value === 'string') {
    // Truncate very long strings
    const displayValue = value.length > 200 ? value.slice(0, 200) + '...' : value
    return <span className="text-green-600">"{displayValue}"</span>
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-neutral-400">[]</span>
    }

    return (
      <span>
        <span className="text-neutral-400">[</span>
        {value.map((item, i) => (
          <span key={i}>
            {i > 0 && <span className="text-neutral-400">, </span>}
            {renderValue(item, depth + 1)}
          </span>
        ))}
        <span className="text-neutral-400">]</span>
      </span>
    )
  }

  if (typeof value === 'object') {
    const entries = Object.entries(value)
    if (entries.length === 0) {
      return <span className="text-neutral-400">{'{}'}</span>
    }

    const indent = '  '.repeat(depth + 1)
    const closingIndent = '  '.repeat(depth)

    return (
      <span>
        <span className="text-neutral-400">{'{'}</span>
        {entries.map(([key, val], i) => (
          <span key={key}>
            {'\n' + indent}
            <span className="text-blue-600">"{key}"</span>
            <span className="text-neutral-400">: </span>
            {renderValue(val, depth + 1)}
            {i < entries.length - 1 && <span className="text-neutral-400">,</span>}
          </span>
        ))}
        {'\n' + closingIndent}
        <span className="text-neutral-400">{'}'}</span>
      </span>
    )
  }

  return <span className="text-neutral-400">{String(value)}</span>
}

/**
 * JSON Payload viewer with collapsible display and syntax highlighting
 * Designed for log entries - compact by default, expandable on click
 */
export function JsonPayload({ data, className }: JsonPayloadProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [copied, setCopied] = useState(false)

  if (!data || Object.keys(data).length === 0) {
    return null
  }

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await navigator.clipboard.writeText(JSON.stringify(data, null, 2))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard API not available
    }
  }

  return (
    <div className={cn('relative', className)}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-1 text-neutral-500 hover:text-neutral-700 transition-colors"
      >
        <ChevronRight
          className={cn(
            'h-3 w-3 transition-transform',
            isExpanded && 'rotate-90'
          )}
        />
        <span className="text-xs">payload</span>
      </button>

      {isExpanded && (
        <div className="mt-1 relative group">
          <pre className="text-xs bg-neutral-100 border rounded p-2 overflow-x-auto max-h-64 whitespace-pre-wrap">
            {renderValue(data)}
          </pre>
          <button
            onClick={handleCopy}
            className="absolute top-1 right-1 p-1 rounded bg-white border shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
            title="Copy to clipboard"
          >
            {copied ? (
              <Check className="h-3 w-3 text-green-600" />
            ) : (
              <Copy className="h-3 w-3 text-neutral-500" />
            )}
          </button>
        </div>
      )}
    </div>
  )
}
