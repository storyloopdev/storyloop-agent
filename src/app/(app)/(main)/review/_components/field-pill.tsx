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
        'inline-flex items-center rounded-full border border-border/60 bg-muted px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-muted-foreground',
        className,
      )}
    >
      {label}
    </span>
  )
}

