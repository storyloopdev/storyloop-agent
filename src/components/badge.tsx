import { cn } from '@shared/utils'

type BadgeVariant = 'solid' | 'soft' | 'outline' | 'default' | 'secondary'

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant
}

const variantClassNames: Record<BadgeVariant, string> = {
  solid: 'bg-foreground text-background dark:bg-foreground dark:text-background',
  soft: 'bg-muted text-foreground dark:bg-muted dark:text-foreground',
  outline: 'border border-border text-muted-foreground dark:border-border dark:text-muted-foreground',
  default: 'bg-foreground text-background dark:bg-foreground dark:text-background',
  secondary: 'bg-muted text-foreground dark:bg-muted dark:text-foreground',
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

