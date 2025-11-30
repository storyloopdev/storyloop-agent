'use client'

import { Clock, Zap } from 'lucide-react'
import { cn } from '@shared/utils'

export type WorkerExecutionType = 'scheduled' | 'event'

export interface WorkerTypeBadgeProps {
  type: WorkerExecutionType
  className?: string
}

/**
 * Badge indicating worker execution type
 * - scheduled: runs on a timer (clock icon, blue tint)
 * - event: triggered by actions (zap icon, amber tint)
 */
export function WorkerTypeBadge({ type, className }: WorkerTypeBadgeProps) {
  const isScheduled = type === 'scheduled'

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded font-medium border',
        isScheduled
          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30'
          : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30',
        className
      )}
    >
      {isScheduled ? (
        <Clock className="h-3 w-3" />
      ) : (
        <Zap className="h-3 w-3" />
      )}
      {type}
    </span>
  )
}
