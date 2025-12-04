'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { AlertTriangle, ChevronDown, ChevronUp, Lightbulb, X } from 'lucide-react'
import { Button } from '@/components/button'

interface QualityPattern {
  type: string
  confidence: number
  matches: string[]
}

interface QualityHintProps {
  patterns: QualityPattern[]
  hints: string[]
  onDismiss?: () => void
  className?: string
}

/**
 * Pattern type to display name mapping
 */
const PATTERN_NAMES: Record<string, string> = {
  VAGUE_LANGUAGE: 'Vague Language',
  MISSING_CONTEXT: 'Missing Context',
  TOO_BROAD: 'Scope Too Broad',
  UNTESTABLE: 'Untestable Criteria',
  IMPLEMENTATION_DETAIL: 'Implementation Detail',
  MISSING_ACCEPTANCE_CRITERIA: 'Missing Acceptance Criteria',
  LOW_READABILITY: 'Low Readability',
}

export function QualityHint({
  patterns,
  hints,
  onDismiss,
  className,
}: QualityHintProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)

  if (isDismissed || patterns.length === 0) {
    return null
  }

  const highestConfidence = Math.max(...patterns.map(p => p.confidence))
  const severityLevel = highestConfidence >= 0.7 ? 'high' : highestConfidence >= 0.4 ? 'medium' : 'low'

  const handleDismiss = () => {
    setIsDismissed(true)
    onDismiss?.()
  }

  return (
    <div
      className={cn(
        'rounded-lg border p-3',
        severityLevel === 'high' && 'border-warning-border bg-warning-muted',
        severityLevel === 'medium' && 'border-yellow-500/50 bg-yellow-500/5',
        severityLevel === 'low' && 'border-blue-500/50 bg-blue-500/5',
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-2">
        <AlertTriangle
          className={cn(
            'h-4 w-4 mt-0.5 flex-shrink-0',
            severityLevel === 'high' && 'text-warning',
            severityLevel === 'medium' && 'text-yellow-500',
            severityLevel === 'low' && 'text-blue-500'
          )}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-medium text-foreground">
              Quality Hint
            </h4>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2"
                onClick={() => setIsExpanded(!isExpanded)}
              >
                {isExpanded ? (
                  <ChevronUp className="h-3 w-3" />
                ) : (
                  <ChevronDown className="h-3 w-3" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 px-2"
                onClick={handleDismiss}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>

          {/* Pattern summary */}
          <p className="text-xs text-muted-foreground mt-1">
            Detected: {patterns.map(p => PATTERN_NAMES[p.type] || p.type).join(', ')}
          </p>
        </div>
      </div>

      {/* Expanded content */}
      {isExpanded && (
        <div className="mt-3 space-y-3">
          {/* Patterns detail */}
          <div className="space-y-2">
            {patterns.map((pattern, index) => (
              <div
                key={index}
                className="text-xs bg-background/50 rounded p-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium">
                    {PATTERN_NAMES[pattern.type] || pattern.type}
                  </span>
                  <span className="text-muted-foreground">
                    {Math.round(pattern.confidence * 100)}% confidence
                  </span>
                </div>
                {pattern.matches.length > 0 && (
                  <p className="text-muted-foreground mt-1">
                    Found: {pattern.matches.slice(0, 5).map(m => `"${m}"`).join(', ')}
                    {pattern.matches.length > 5 && ` +${pattern.matches.length - 5} more`}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Hints */}
          {hints.length > 0 && (
            <div className="border-t pt-2">
              <div className="flex items-center gap-1.5 mb-2">
                <Lightbulb className="h-3 w-3 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground">
                  Suggestions
                </span>
              </div>
              <ul className="space-y-1.5">
                {hints.map((hint, index) => (
                  <li key={index} className="text-xs text-muted-foreground pl-4 relative">
                    <span className="absolute left-0">•</span>
                    {hint}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/**
 * Compact quality indicator for showing in card headers
 */
interface QualityIndicatorProps {
  patternsCount: number
  highestConfidence: number
  onClick?: () => void
}

export function QualityIndicator({
  patternsCount,
  highestConfidence,
  onClick,
}: QualityIndicatorProps) {
  if (patternsCount === 0) return null

  const severityLevel = highestConfidence >= 0.7 ? 'high' : highestConfidence >= 0.4 ? 'medium' : 'low'

  return (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium transition-colors',
        severityLevel === 'high' && 'bg-warning-muted text-warning hover:bg-warning-muted',
        severityLevel === 'medium' && 'bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20',
        severityLevel === 'low' && 'bg-blue-500/10 text-blue-500 hover:bg-blue-500/20'
      )}
    >
      <AlertTriangle className="h-3 w-3" />
      {patternsCount} {patternsCount === 1 ? 'issue' : 'issues'}
    </button>
  )
}
