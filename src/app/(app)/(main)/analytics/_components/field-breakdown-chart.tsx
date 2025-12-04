'use client'

import { Stack, Inline } from '@/components/layout'
import { ChartContainer } from './chart-container'
import { ChartEmptyState } from '@/components/empty-state'
import { BarChart3 } from 'lucide-react'
import type { FieldBreakdown } from '@/lib/api/analytics'
import { cn } from '@shared/utils'
import { getAcceptanceRateColorBright } from '@/lib/utils/acceptance-rate'

interface FieldBreakdownChartProps {
  data: FieldBreakdown[]
}

// Warm categorical colors harmonized with peachy brand
const FIELD_CONFIG: Record<
  string,
  { label: string; color: string; bgColor: string }
> = {
  TITLE: {
    label: 'Title',
    color: 'bg-[var(--field-title)]',
    bgColor: 'bg-[var(--field-title)]/20',
  },
  DESCRIPTION: {
    label: 'Description',
    color: 'bg-[var(--field-description)]',
    bgColor: 'bg-[var(--field-description)]/20',
  },
  ACCEPTANCE_CRITERIA: {
    label: 'Acceptance Criteria',
    color: 'bg-[var(--field-acceptance)]',
    bgColor: 'bg-[var(--field-acceptance)]/20',
  },
}

/**
 * FieldBreakdownChart - Quality breakdown by field type
 *
 * Dark gradient container with custom horizontal bars.
 * Brighter colors for visibility against dark background.
 */
export function FieldBreakdownChart({ data }: FieldBreakdownChartProps) {
  if (data.length === 0) {
    return (
      <ChartContainer
        title="By Field"
        icon={<BarChart3 />}
        accentColor="purple"
      >
        <ChartEmptyState
          icon={<BarChart3 />}
          title="No field data available"
          description="Review work items to see quality by field type"
          height={120}
        />
      </ChartContainer>
    )
  }

  const maxTotal = Math.max(...data.map((d) => d.total), 1)

  return (
    <ChartContainer
      title="By Field"
      icon={<BarChart3 />}
      accentColor="purple"
    >
      <Stack gap={4}>
        {data.map((field) => {
          const config = FIELD_CONFIG[field.field_type] || {
            label: field.field_type,
            color: 'bg-zinc-400',
            bgColor: 'bg-zinc-400/20',
          }

          return (
            <FieldBar
              key={field.field_type}
              label={config.label}
              acceptanceRate={field.acceptance_rate}
              total={field.total}
              maxTotal={maxTotal}
              color={config.color}
              bgColor={config.bgColor}
            />
          )
        })}
      </Stack>
    </ChartContainer>
  )
}

interface FieldBarProps {
  label: string
  acceptanceRate: number
  total: number
  maxTotal: number
  color: string
  bgColor: string
}

function FieldBar({
  label,
  acceptanceRate,
  total,
  maxTotal,
  color,
  bgColor,
}: FieldBarProps) {
  const widthPercent = (total / maxTotal) * 100

  return (
    <div className="group">
      <Inline justify="between" className="mb-2">
        <span className="text-sm font-medium text-zinc-700">
          {label}
        </span>
        <Inline gap={2}>
          <span className={cn('text-sm font-semibold tabular-nums', getAcceptanceRateColorBright(acceptanceRate))}>
            {acceptanceRate}%
          </span>
          <span className="text-sm tabular-nums text-zinc-500">
            ({total})
          </span>
        </Inline>
      </Inline>
      <div
        className={cn(
          'h-2.5 w-full rounded-full overflow-hidden transition-all',
          bgColor
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700 ease-out',
            color
          )}
          style={{ width: `${widthPercent}%` }}
        />
      </div>
    </div>
  )
}
