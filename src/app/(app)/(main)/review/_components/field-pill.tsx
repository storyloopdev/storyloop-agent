import { cn } from '@shared/utils'

interface FieldPillProps {
  /** Dynamic field label from configuration */
  label: string
  className?: string
}

export default function FieldPill({ label, className }: FieldPillProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-neutral-50 px-4 py-1 text-xs font-semibold uppercase tracking-[0.3em] text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300',
        className,
      )}
    >
      {label}
    </span>
  )
}

