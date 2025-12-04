import { cn } from '@shared/utils'
import * as React from 'react'

interface ChartContainerProps {
  title: string
  subtitle?: string
  icon?: React.ReactNode
  children: React.ReactNode
  accentColor?: 'emerald' | 'amber' | 'red' | 'blue' | 'purple'
  insight?: string
  className?: string
}

const accentClasses = {
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  red: 'bg-red-500',
  blue: 'bg-blue-500',
  purple: 'bg-purple-500',
}

/**
 * ChartContainer - Light card container for charts
 *
 * Matches the hero stats visual language with:
 * - White background with shadow
 * - Subtle accent gradient
 * - Title/subtitle header
 * - Optional insight footer
 */
export function ChartContainer({
  title,
  subtitle,
  icon,
  children,
  accentColor = 'blue',
  insight,
  className,
}: ChartContainerProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl',
        'bg-brand-muted border border-zinc-100',
        'p-5 lg:p-6',
        className
      )}
    >
      {/* Blurred accent gradient */}
      <div
        className={cn(
          'absolute top-0 right-0 w-64 h-64 -translate-y-1/2 translate-x-1/3',
          'rounded-full blur-3xl opacity-5 pointer-events-none',
          accentClasses[accentColor]
        )}
      />

      {/* Content */}
      <div className="relative z-10">
        {/* Header with underline */}
        <div className="mb-4 pb-3 border-b border-zinc-200">
          <div className="flex items-center gap-2">
            {icon && (
              <span className="text-zinc-500">
                {React.isValidElement(icon)
                  ? React.cloneElement(icon, {
                      className: cn('h-4 w-4', (icon.props as { className?: string }).className)
                    } as React.HTMLAttributes<HTMLElement>)
                  : icon}
              </span>
            )}
            <h3 className="text-sm font-medium text-zinc-600 uppercase tracking-wide">{title}</h3>
          </div>
          {subtitle && (
            <p className="text-xs text-zinc-600 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Chart area */}
        {children}

        {/* Insight footer */}
        {insight && (
          <p className="text-xs text-zinc-600 mt-4 pt-3 border-t border-zinc-200">
            {insight}
          </p>
        )}
      </div>
    </div>
  )
}
