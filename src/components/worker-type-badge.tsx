'use client'

import { Clock, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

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
        'inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded font-medium',
        isScheduled
          ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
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
