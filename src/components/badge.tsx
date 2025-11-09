import { cn } from '@shared/utils'

type BadgeVariant = 'solid' | 'soft' | 'outline' | 'default' | 'secondary'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantClassNames: Record<BadgeVariant, string> = {
  solid: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900',
  soft: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200',
  outline: 'border border-zinc-300 text-zinc-600 dark:border-zinc-700 dark:text-zinc-300',
  default: 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900',
  secondary: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-900 dark:text-zinc-200',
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

