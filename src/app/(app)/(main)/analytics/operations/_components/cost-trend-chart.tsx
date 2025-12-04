'use client'

import { AreaChart } from '../../_components/area-chart'
import { Text } from '@/components/typography'
import { DollarSign } from 'lucide-react'

interface CostTrendPoint {
  date: string
  cost: number
  requests: number
  tokens: number
}

interface CostTrendChartProps {
  data: CostTrendPoint[]
}

/**
 * CostTrendChart - AI cost trend visualization
 *
 * Uses Recharts AreaChart with smooth bezier curves, tooltips, and animations.
 * Loading states are handled by Suspense in the parent.
 */
export function CostTrendChart({ data }: CostTrendChartProps) {
  if (data.length === 0) {
    return (
      <div className="flex h-[200px] flex-col items-center justify-center gap-2">
        <div className="rounded-full bg-muted p-2">
          <DollarSign className="h-4 w-4 text-muted-foreground" />
        </div>
        <Text variant="muted">No cost data available</Text>
        <Text variant="help" className="text-center max-w-[200px]">
          AI usage costs will appear here once suggestions are generated
        </Text>
      </div>
    )
  }

  // Reverse to show oldest first (left to right)
  const sortedData = [...data].reverse()
  const totalCost = sortedData.reduce((sum, d) => sum + d.cost, 0)

  return (
    <div className="space-y-2">
      <div className="flex justify-end">
        <Text variant="help" className="tabular-nums">
          Total: ${totalCost.toFixed(2)}
        </Text>
      </div>
      <AreaChart
        data={sortedData}
        xKey="date"
        yKey="cost"
        color="hsl(var(--chart-1))"
        height={180}
        xAxisFormatter={formatDate}
        yAxisFormatter={(value) => `$${value.toFixed(2)}`}
        tooltipLabelFormatter={formatTooltipDate}
        tooltipValueFormatter={(value) => `$${value.toFixed(3)}`}
      />
    </div>
  )
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function formatTooltipDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  })
}
