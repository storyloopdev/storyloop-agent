import { cn } from '@shared/utils'

type BadgeVariant = 'solid' | 'soft' | 'outline' | 'default' | 'secondary'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantClassNames: Record<BadgeVariant, string> = {
  solid: 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900',
  soft: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200',
  outline: 'border border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-300',
  default: 'bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900',
  secondary: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200',
}

export function Badge({ className, variant = 'solid', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
        variantClassNames[variant],
        className,
      )}
      {...props}
    />
  )
}

