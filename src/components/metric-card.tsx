import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const metricCardVariants = cva('text-center py-3 px-2', {
  variants: {
    variant: {
      neutral: '',
      success: '',
      warning: '',
      error: '',
    },
  },
  defaultVariants: {
    variant: 'neutral',
  },
})

// Inline indicator dot next to label
const indicatorVariants = cva('inline-block h-1.5 w-1.5 rounded-full mr-1.5', {
  variants: {
    variant: {
      neutral: '',
      success: 'bg-emerald-500',
      warning: 'bg-amber-500',
      error: 'bg-red-500',
    },
  },
  defaultVariants: {
    variant: 'neutral',
  },
})

interface MetricCardProps extends VariantProps<typeof metricCardVariants> {
  value: string | number
  label: string
  className?: string
}

export function MetricCard({ value, label, variant, className }: MetricCardProps) {
  const showIndicator = variant && variant !== 'neutral'

  return (
    <div className={cn(metricCardVariants({ variant }), className)}>
      <div className="text-xl font-semibold tabular-nums text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">
        {showIndicator && <span className={indicatorVariants({ variant })} />}
        {label}
      </div>
    </div>
  )
}
