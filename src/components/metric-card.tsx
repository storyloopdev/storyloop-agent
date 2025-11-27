import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'

const metricCardVariants = cva('text-center p-4 rounded-lg', {
  variants: {
    variant: {
      neutral: 'bg-neutral-50',
      success: 'bg-green-50',
      warning: 'bg-yellow-50',
      error: 'bg-red-50',
    },
  },
  defaultVariants: {
    variant: 'neutral',
  },
})

const valueVariants = cva('text-2xl font-bold', {
  variants: {
    variant: {
      neutral: 'text-neutral-900',
      success: 'text-green-600',
      warning: 'text-yellow-600',
      error: 'text-red-600',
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
  return (
    <div className={cn(metricCardVariants({ variant }), className)}>
      <div className={valueVariants({ variant })}>{value}</div>
      <div className="text-xs text-muted-foreground mt-1">{label}</div>
    </div>
  )
}
