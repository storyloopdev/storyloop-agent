import { cn } from '@shared/utils'

interface ChartContainerProps {
  title: string
  subtitle?: string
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
 * ChartContainer - Dark gradient container for charts
 *
 * Matches the hero stats visual language with:
 * - Dark gradient background
 * - Subtle dot pattern overlay
 * - Blurred accent gradient
 * - Title/subtitle header
 * - Optional insight footer
 */
export function ChartContainer({
  title,
  subtitle,
  children,
  accentColor = 'blue',
  insight,
  className,
}: ChartContainerProps) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl',
        'bg-gradient-to-br from-zinc-800 via-zinc-800 to-zinc-700',
        'border border-zinc-700',
        'p-5 lg:p-6',
        className
      )}
    >
      {/* Subtle dot pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.02] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, white 1px, transparent 0)`,
          backgroundSize: '24px 24px',
        }}
      />

      {/* Blurred accent gradient */}
      <div
        className={cn(
          'absolute top-0 right-0 w-64 h-64 -translate-y-1/2 translate-x-1/3',
          'rounded-full blur-3xl opacity-15 pointer-events-none',
          accentClasses[accentColor]
        )}
      />

      {/* Content */}
      <div className="relative z-10">
        {/* Header */}
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
          {subtitle && (
            <p className="text-xs text-zinc-300 mt-0.5">{subtitle}</p>
          )}
        </div>

        {/* Chart area */}
        {children}

        {/* Insight footer */}
        {insight && (
          <p className="text-xs text-zinc-300 mt-4 pt-3 border-t border-zinc-600">
            {insight}
          </p>
        )}
      </div>
    </div>
  )
}
