'use client'

import { cn } from '@shared/utils'
import { cva, type VariantProps } from 'class-variance-authority'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Sparkline } from '@/app/(app)/(main)/analytics/_components/sparkline'

const metricCardVariants = cva(
  'text-center py-3 px-2 transition-all duration-200',
  {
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
  }
)

// Inline indicator dot next to label (uses theme colors)
const indicatorVariants = cva('inline-block h-1.5 w-1.5 rounded-full mr-1.5', {
  variants: {
    variant: {
      neutral: '',
      success: 'bg-success',
      warning: 'bg-warning',
      error: 'bg-error',
    },
  },
  defaultVariants: {
    variant: 'neutral',
  },
})

export interface Delta {
  value: number
  direction: 'up' | 'down' | 'neutral'
  label?: string // e.g., "vs last 30d"
}

interface MetricCardProps extends VariantProps<typeof metricCardVariants> {
  value: string | number
  label: string
  icon?: React.ReactNode
  delta?: Delta
  sparkline?: number[]
  className?: string
}

export function MetricCard({
  value,
  label,
  variant,
  icon,
  delta,
  sparkline,
  className,
}: MetricCardProps) {
  const showIndicator = variant && variant !== 'neutral'

  // Determine sparkline color based on variant
  const sparklineColor =
    variant === 'success'
      ? 'hsl(var(--chart-2))'
      : variant === 'error'
        ? 'hsl(var(--destructive))'
        : variant === 'warning'
          ? 'hsl(var(--chart-4))'
          : 'hsl(var(--muted-foreground))'

  return (
    <div className={cn(metricCardVariants({ variant }), className)}>
      {/* Optional icon */}
      {icon && (
        <div className="flex justify-center mb-2">
          <div className="text-muted-foreground">{icon}</div>
        </div>
      )}

      {/* Main value */}
      <div className="text-xl font-semibold tabular-nums text-foreground">
        {value}
      </div>

      {/* Label with optional indicator */}
      <div className="text-xs text-muted-foreground mt-0.5">
        {showIndicator && <span className={indicatorVariants({ variant })} />}
        {label}
      </div>

      {/* Delta indicator */}
      {delta && (
        <div
          className={cn(
            'flex items-center justify-center gap-1 mt-1.5 text-xs',
            delta.direction === 'up' && 'text-emerald-600 dark:text-emerald-400',
            delta.direction === 'down' && 'text-red-600 dark:text-red-400',
            delta.direction === 'neutral' && 'text-muted-foreground'
          )}
        >
          {delta.direction === 'up' && <TrendingUp className="h-3 w-3" />}
          {delta.direction === 'down' && <TrendingDown className="h-3 w-3" />}
          {delta.direction === 'neutral' && <Minus className="h-3 w-3" />}
          <span className="tabular-nums">
            {delta.direction === 'up' ? '+' : delta.direction === 'down' ? '-' : ''}
            {Math.abs(delta.value)}%
          </span>
          {delta.label && (
            <span className="text-muted-foreground ml-0.5">{delta.label}</span>
          )}
        </div>
      )}

      {/* Sparkline */}
      {sparkline && sparkline.length > 1 && (
        <div className="flex justify-center mt-2">
          <Sparkline
            data={sparkline}
            color={sparklineColor}
            width={56}
            height={20}
          />
        </div>
      )}
    </div>
  )
}
