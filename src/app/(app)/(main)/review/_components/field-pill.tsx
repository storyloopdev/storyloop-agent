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
        'inline-flex items-center gap-2 rounded-full border border-border bg-muted px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.3em] text-muted-foreground shadow-sm',
        className,
      )}
    >
      {label}
    </span>
  )
}

