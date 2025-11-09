import type { Field } from '@shared/types'
import { cn } from '@shared/utils'

interface FieldPillProps {
  field: Field
  className?: string
}

const FIELD_LABELS: Record<Field, string> = {
  TITLE: 'Title',
  DESCRIPTION: 'Description',
  ACCEPTANCE_CRITERIA: 'Acceptance Criteria',
}

export default function FieldPill({ field, className }: FieldPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-zinc-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300',
        className,
      )}
    >
      {FIELD_LABELS[field]}
    </span>
  )
}

