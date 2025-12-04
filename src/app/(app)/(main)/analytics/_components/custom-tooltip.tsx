'use client'

import { cn } from '@shared/utils'

interface TooltipPayloadItem {
  value: number
  name: string
  color: string
  dataKey: string
  payload: Record<string, unknown>
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
  labelFormatter?: (label: string) => string
  valueFormatter?: (value: number, name: string) => string
  className?: string
}

/**
 * CustomTooltip - Dark themed tooltip for charts
 *
 * Features:
 * - Dark gradient background matching chart containers
 * - Colored accent bar on left edge
 * - Bold value typography
 * - Strong shadow for depth
 */
export function CustomTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
  className,
}: CustomTooltipProps) {
  if (!active || !payload?.length) return null

  const formattedLabel = labelFormatter ? labelFormatter(label ?? '') : label
  const primaryColor = payload[0]?.color

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl',
        'bg-gradient-to-br from-zinc-900 to-zinc-800',
        'border border-zinc-700/50',
        'px-3.5 py-2.5',
        'shadow-xl shadow-black/30',
        className
      )}
    >
      {/* Accent bar on left edge */}
      {primaryColor && (
        <div
          className="absolute left-0 top-0 bottom-0 w-1"
          style={{ backgroundColor: primaryColor }}
        />
      )}

      <div className="pl-2">
        {formattedLabel && (
          <p className="text-xs text-zinc-400 mb-1.5 font-medium">
            {formattedLabel}
          </p>
        )}
        <div className="space-y-1">
          {payload.map((entry, i) => {
            const formattedValue = valueFormatter
              ? valueFormatter(entry.value, entry.name)
              : entry.value

            return (
              <div key={i} className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0 ring-2 ring-white/10"
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-sm font-semibold text-zinc-100 tabular-nums">
                  {formattedValue}
                </span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
