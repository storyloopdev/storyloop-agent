import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { CheckCircle2, AlertTriangle, XCircle, Loader2 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@shared/utils'
import type { HealthState } from '@shared/resilience'

const serviceHealthVariants = cva(
  'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium shadow-sm',
  {
    variants: {
      state: {
        healthy: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        degraded: 'bg-amber-50 text-amber-700 border border-amber-200',
        unavailable: 'bg-red-50 text-red-700 border border-red-200',
        unknown: 'bg-neutral-50 text-muted-foreground border border-neutral-200',
      },
      size: {
        sm: 'px-2 py-1 text-xs gap-1.5',
        md: 'px-3 py-2 text-sm gap-2',
        lg: 'px-4 py-2.5 text-sm gap-2.5',
      },
    },
    defaultVariants: {
      state: 'unknown',
      size: 'md',
    },
  }
)

const stateIcons: Record<HealthState | 'unknown', LucideIcon> = {
  healthy: CheckCircle2,
  degraded: AlertTriangle,
  unavailable: XCircle,
  unknown: Loader2,
}

const stateLabels: Record<HealthState | 'unknown', string> = {
  healthy: 'Healthy',
  degraded: 'Degraded',
  unavailable: 'Unavailable',
  unknown: 'Unknown',
}

const iconSizeMap = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
}

/**
 * ARIA attributes based on state for accessibility
 * - unavailable: role="alert" with aria-live="assertive" (critical)
 * - degraded: role="alert" with aria-live="polite" (warning)
 * - healthy/unknown: role="status" with aria-live="off" (informational)
 */
const stateAriaProps: Record<HealthState | 'unknown', { role: 'alert' | 'status'; 'aria-live': 'assertive' | 'polite' | 'off' }> = {
  healthy: { role: 'status', 'aria-live': 'off' },
  degraded: { role: 'alert', 'aria-live': 'polite' },
  unavailable: { role: 'alert', 'aria-live': 'assertive' },
  unknown: { role: 'status', 'aria-live': 'off' },
}

export interface ServiceHealthIndicatorProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, 'children'>,
    VariantProps<typeof serviceHealthVariants> {
  /** Service health state */
  state?: HealthState | 'unknown'
  /** Service name to display */
  serviceName?: string
  /** Optional reason/message for current state */
  reason?: string
  /** Show the state label */
  showLabel?: boolean
  /** Show the reason text (if provided) */
  showReason?: boolean
  /** Loading state (shows spinner) */
  loading?: boolean
}

const ServiceHealthIndicator = React.forwardRef<HTMLDivElement, ServiceHealthIndicatorProps>(
  (
    {
      className,
      state = 'unknown',
      size = 'md',
      serviceName,
      reason,
      showLabel = true,
      showReason = false,
      loading = false,
      ...props
    },
    ref
  ) => {
    const effectiveState = loading ? 'unknown' : state
    const Icon = loading ? Loader2 : stateIcons[effectiveState]
    const label = stateLabels[effectiveState]
    const ariaProps = stateAriaProps[effectiveState]
    const iconSize = iconSizeMap[size as keyof typeof iconSizeMap]

    return (
      <div
        ref={ref}
        data-slot="service-health-indicator"
        className={cn(serviceHealthVariants({ state: effectiveState, size, className }))}
        {...ariaProps}
        {...props}
      >
        <Icon
          className={cn(iconSize, loading && 'animate-spin')}
          aria-hidden="true"
        />
        <span className="flex flex-col">
          <span className="flex items-center gap-1.5">
            {serviceName && <span className="font-semibold">{serviceName}</span>}
            {serviceName && showLabel && <span className="text-current/70">·</span>}
            {showLabel && <span>{label}</span>}
          </span>
          {showReason && reason && (
            <span className="text-xs font-normal opacity-80 mt-0.5">{reason}</span>
          )}
        </span>
      </div>
    )
  }
)
ServiceHealthIndicator.displayName = 'ServiceHealthIndicator'

export { ServiceHealthIndicator, serviceHealthVariants }
