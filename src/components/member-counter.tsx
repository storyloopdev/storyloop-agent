import * as React from 'react'
import { cn } from '@shared/utils'

interface MemberCounterProps {
  count: number
  label?: string
  className?: string
}

export function MemberCounter({ count, label, className }: MemberCounterProps) {
  return (
    <div className={cn('inline-flex items-center', className)}>
      <div className="flex items-center gap-1.5 rounded-full bg-neutral-50 px-2.5 py-1 border border-neutral-200/60">
        <span className="text-xs font-semibold text-neutral-700 tabular-nums">{count}</span>
        <span className="text-xs text-neutral-500">{label || (count === 1 ? 'member' : 'members')}</span>
      </div>
    </div>
  )
}

